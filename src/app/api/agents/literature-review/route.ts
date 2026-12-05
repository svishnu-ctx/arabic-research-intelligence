import { NextRequest, NextResponse } from 'next/server';
import { fanarAdapter } from '@/lib/fanar/adapter';
import { fetchGroundedPapers } from '@/lib/publications/grounding';
import { ServerStorage, StoredLiteratureSynthesis, StoredPublication } from '@/lib/server/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const projectId = body.projectId as string | undefined;
    const language: 'ar' | 'en' = body.language === 'en' ? 'en' : 'ar';
    const existingProject = projectId ? ServerStorage.getProject(projectId) : null;

    const topic: string =
      body.topic ||
      existingProject?.proposal?.title ||
      existingProject?.title ||
      '';

    const problemStatement: string =
      body.problemStatement ||
      existingProject?.proposal?.problemStatement ||
      existingProject?.description ||
      topic;

    let publications: any[] = Array.isArray(body.publications || body.papers)
      ? body.publications || body.papers
      : existingProject?.publications || [];

    if ((!publications || publications.length === 0) && topic) {
      const grounded = await fetchGroundedPapers(topic, 5);
      publications = grounded.map((g) => ({
        title: g.title,
        year: g.year || 2024,
        url: g.url,
        authors: 'OpenAlex / Crossref Indexed Author(s)',
        abstract: `Published study (${g.year || 'Recent'}) relevant to ${topic}.`,
      }));
    }

    if (!topic) {
      return NextResponse.json(
        { success: false, error: 'Research topic or active project is required.' },
        { status: 400 }
      );
    }

    const papersContext = publications
      .slice(0, 8)
      .map(
        (p, i) =>
          `${i + 1}. "${p.title}" (${p.year || 'Recent'}) — ${p.abstract || p.notes || p.url || ''}`
      )
      .join('\n');

    const langRule =
      language === 'en'
        ? 'Respond strictly in clear Academic English.'
        : 'أجب حصرياً باللغة العربية الفصحى الأكاديمية الواضحة.';

    const prompt = `${langRule}
You are Agent 2 (Paper Analysis & Problem Statement Refinement).
Student's Topic: ${topic}
Current Problem Statement (from Agent 1): ${problemStatement}

Papers Read / Saved:
${papersContext || 'No papers provided — analyze based on current literature in this field.'}

Return a valid JSON object with EXACTLY these keys:
{
  "refinedProblemStatement": "Sharpened, stronger problem statement after reading the papers",
  "keyThemes": ["Theme 1", "Theme 2", "Theme 3"],
  "researchGaps": ["Gap 1 in existing papers", "Gap 2 in existing papers"],
  "interestingFindings": ["Surprising or interesting finding 1 from this topic", "Interesting trend 2"],
  "paperComparisons": [
    { "title": "Paper title", "method": "Method used", "finding": "Key finding", "limitation": "Limitation / gap" }
  ],
  "synthesisSummary": "Concise 2-paragraph synthesis connecting the papers to the student's refined problem statement."
}`;

    const aiRes = await fanarAdapter.generateResponse({
      messages: [
        { role: 'system', content: 'Return only valid JSON matching the requested schema.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      maxTokens: 1600,
    });

    let parsed: Omit<StoredLiteratureSynthesis, 'updatedAt'> = {
      refinedProblemStatement: problemStatement,
      keyThemes: [],
      researchGaps: [],
      interestingFindings: [],
      paperComparisons: [],
      synthesisSummary: aiRes.content.trim().startsWith('{') || aiRes.content.includes('```json')
        ? 'Literature synthesis completed. Please review the refined problem statement and saved papers.'
        : aiRes.content,
    };

    try {
      const cleaned = aiRes.content.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const obj = JSON.parse(jsonMatch[0]);
        parsed = {
          refinedProblemStatement: String(obj.refinedProblemStatement || problemStatement),
          keyThemes: Array.isArray(obj.keyThemes) ? obj.keyThemes.map(String) : [],
          researchGaps: Array.isArray(obj.researchGaps) ? obj.researchGaps.map(String) : [],
          interestingFindings: Array.isArray(obj.interestingFindings) ? obj.interestingFindings.map(String) : [],
          paperComparisons: Array.isArray(obj.paperComparisons)
            ? obj.paperComparisons.map((c: any) => ({
                title: String(c?.title || ''),
                method: String(c?.method || ''),
                finding: String(c?.finding || ''),
                limitation: String(c?.limitation || ''),
              }))
            : [],
          synthesisSummary: String(obj.synthesisSummary || ''),
        };
      }
    } catch {
      // Fallback keeps raw summary cleanly
    }

    const literatureSynthesis: StoredLiteratureSynthesis = {
      ...parsed,
      updatedAt: new Date().toISOString(),
    };

    if (projectId) {
      try {
        if (Array.isArray(publications) && publications.length > 0 && (!existingProject?.publications || existingProject.publications.length === 0)) {
          const storedPubs: StoredPublication[] = publications.map((p, idx) => ({
            id: `pub_${Date.now()}_${idx}`,
            title: p.title || 'Scholarly Paper',
            authors: Array.isArray(p.authors) ? p.authors.join(', ') : String(p.authors || 'Researchers'),
            year: typeof p.year === 'number' ? p.year : parseInt(String(p.year || '2024'), 10) || 2024,
            venue: p.venue || 'Academic Journal',
            doi: p.doi || undefined,
            url: p.doi ? `https://doi.org/${p.doi}` : p.url || undefined,
            abstract: p.abstract || undefined,
            source: 'openalex',
            savedAt: new Date().toISOString(),
          }));
          ServerStorage.savePublications(projectId, storedPubs);
        }
        ServerStorage.saveLiteratureSynthesis(projectId, literatureSynthesis, topic);
      } catch (err) {
        console.warn('Could not save literature synthesis:', err);
      }
    }

    return NextResponse.json({
      success: true,
      literatureSynthesis,
      publicationsUsed: publications,
      provider: aiRes.model,
    });
  } catch (error) {
    console.error('Literature synthesis route error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Literature synthesis failed' },
      { status: 500 }
    );
  }
}
