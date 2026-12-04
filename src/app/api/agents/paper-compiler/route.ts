import { NextRequest, NextResponse } from 'next/server';
import { fanarAdapter } from '@/lib/fanar/adapter';
import { ServerStorage, StoredCompiledPaper } from '@/lib/server/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const projectId = body.projectId as string | undefined;
    const reportType: 'university_paper' | 'journal_article' | 'executive_summary' =
      body.reportType === 'journal_article' || body.reportType === 'executive_summary'
        ? body.reportType
        : 'university_paper';
    const language: 'ar' | 'en' = body.language === 'en' ? 'en' : 'ar';

    const serverProj = projectId ? ServerStorage.getProject(projectId) : null;
    const snap = body.projectSnapshot || {};
    const project = { ...serverProj, ...snap };

    const title = project.proposal?.title || project.title || 'Academic Research Study';
    const problemStatement =
      project.literatureSynthesis?.refinedProblemStatement ||
      project.proposal?.problemStatement ||
      project.description ||
      '';
    const papers = Array.isArray(project.publications) ? project.publications : [];
    const litSummary = project.literatureSynthesis?.synthesisSummary || '';
    const expDesign = project.experimentDesign;
    const expLogs = Array.isArray(project.experimentLogs) ? project.experimentLogs : [];
    const results = project.resultsAnalysis;

    const formatInstruction =
      reportType === 'journal_article'
        ? 'Format as a concise, publication-ready IEEE/Scopus Journal Article (Abstract, Introduction, Related Work, Methodology, Experimental Results, Conclusion).'
        : reportType === 'executive_summary'
        ? 'Format as a crisp Executive Research Brief for committee/CEO review (Executive Overview, Problem & Gap, Experiment Highlights, Key Findings, Strategic Impact).'
        : 'Format as an official Saudi University Thesis / Graduation Research Report (Abstract, Chapter 1: Introduction & Problem Statement, Chapter 2: Literature Review, Chapter 3: Experiment Design & Methodology, Chapter 4: Lab Execution & Results Analysis, Chapter 5: Conclusion & Recommendations).';

    const langRule =
      language === 'en'
        ? 'Respond strictly in formal Academic English.'
        : 'أجب حصرياً باللغة العربية الفصحى الأكاديمية الرصينة المعتمدة في الجامعات السعودية.';

    const prompt = `${langRule}
You are Agent 6 (University Paper Compiler & Publishing Advisor).
${formatInstruction}

Synthesize ALL saved outputs from Agents 1 to 5 below (do NOT invent fake data or fake citations):
- Title: ${title}
- Problem Statement (Agent 1 & 2): ${problemStatement}
- Saved Papers (${papers.length}): ${papers.map((p: any) => `${p.title} (${p.year || ''}) ${p.url || ''}`).join(' | ')}
- Literature Synthesis (Agent 2): ${litSummary}
- Experiment Design (Agent 3): ${expDesign ? `${expDesign.track} track — ${expDesign.experimentTitle}: ${expDesign.setupOrArchitecture}` : 'Not specified'}
- Experiment Logs (Agent 4, ${expLogs.length} trials): ${expLogs.map((l: any) => `${l.trialName}: ${l.observations} (${l.metricsSummary})`).join(' | ')}
- Results Analysis (Agent 5): ${results ? results.executiveSummary : 'Not specified'}

Return a valid JSON object with EXACTLY this structure:
{
  "title": "Formal paper/report title",
  "abstract": "Concise academic abstract (120-180 words)",
  "sections": [
    { "heading": "Section 1 heading", "content": "Detailed well-structured academic section text" }
  ],
  "publishingReadinessScore": 88,
  "suggestedVenues": ["Journal or Conference 1", "Journal or Conference 2"]
}`;

    const aiRes = await fanarAdapter.generateResponse({
      messages: [
        { role: 'system', content: 'Return only valid JSON matching the requested schema.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      maxTokens: 2200,
    });

    let parsed: any = {};
    try {
      const cleaned = aiRes.content.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
      const m = cleaned.match(/\{[\s\S]*\}/);
      if (m) parsed = JSON.parse(m[0]);
    } catch {
      parsed = {};
    }

    const compiledPaper: StoredCompiledPaper = {
      reportType,
      title: String(parsed.title || title),
      abstract: String(parsed.abstract || aiRes.content),
      sections: Array.isArray(parsed.sections)
        ? parsed.sections.map((s: any) => ({
            heading: String(s?.heading || 'Section'),
            content: String(s?.content || ''),
          }))
        : [{ heading: language === 'ar' ? 'التقرير البحثي' : 'Research Report', content: aiRes.content }],
      publishingReadinessScore:
        typeof parsed.publishingReadinessScore === 'number'
          ? Math.min(100, Math.max(0, parsed.publishingReadinessScore))
          : 85,
      suggestedVenues: Array.isArray(parsed.suggestedVenues) ? parsed.suggestedVenues.map(String) : [],
      updatedAt: new Date().toISOString(),
    };

    if (projectId) {
      try {
        ServerStorage.saveCompiledPaper(projectId, compiledPaper, title);
      } catch (err) {
        console.warn('Non-fatal compiled paper storage warning:', err);
      }
    }

    return NextResponse.json({
      success: true,
      compiledPaper,
      provider: aiRes.model,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Paper compilation failed' },
      { status: 500 }
    );
  }
}
