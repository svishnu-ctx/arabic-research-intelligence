import { NextRequest, NextResponse } from 'next/server';
import { fanarAdapter } from '@/lib/fanar/adapter';
import { ServerStorage, StoredResultsAnalysis } from '@/lib/server/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const projectId = body.projectId as string | undefined;
    const language: 'ar' | 'en' = body.language === 'en' ? 'en' : 'ar';
    const existingProject = projectId ? ServerStorage.getProject(projectId) : null;

    const topic = body.topic || existingProject?.proposal?.title || existingProject?.title || 'Research Study';
    const problemStatement =
      body.problemStatement ||
      existingProject?.literatureSynthesis?.refinedProblemStatement ||
      existingProject?.proposal?.problemStatement ||
      topic;

    const questions: string[] =
      (Array.isArray(body.questions) && body.questions.length > 0
        ? body.questions
        : existingProject?.proposal?.questions) || [`How effectively does the proposed approach address ${topic}?`];

    const logs = Array.isArray(body.experimentLogs)
      ? body.experimentLogs
      : existingProject?.experimentLogs || [];

    const datasets = Array.isArray(body.datasets)
      ? body.datasets
      : existingProject?.datasets || [];

    const logsSummary = logs
      .map((l: any, i: number) => `${i + 1}. ${l.trialName}: ${l.observations} | Metrics: ${l.metricsSummary}`)
      .join('\n');

    const datasetSummary = datasets
      .map((d: any) => `Dataset ${d.filename}: ${d.rowCount} rows, columns [${(d.columns || []).join(', ')}]`)
      .join('\n');

    const langRule =
      language === 'en'
        ? 'Respond strictly in clear Academic English.'
        : 'أجب حصرياً باللغة العربية الفصحى الأكاديمية الواضحة.';

    const prompt = `${langRule}
You are Agent 5 (Research Results Analyst).
Topic: ${topic}
Problem Statement: ${problemStatement}
Research Questions: ${questions.join(' | ')}

Experiment Logs (from Agent 4):
${logsSummary || 'No formal lab logs recorded yet — provide analytical framework.'}

Uploaded Datasets (from Agent 3):
${datasetSummary || 'No CSV datasets uploaded.'}

Return valid JSON with EXACTLY this structure:
{
  "executiveSummary": "Clear 2-paragraph analysis of what the results show",
  "answeredQuestions": [
    { "question": "Research question", "finding": "Direct answer supported by results", "hypothesisStatus": "Supported" }
  ],
  "keyInsights": ["Key insight 1", "Key insight 2", "Key insight 3"],
  "limitations": ["Limitation 1", "Limitation 2"],
  "recommendedNextActions": ["Next action 1 for university paper"]
}`;

    const aiRes = await fanarAdapter.generateResponse({
      messages: [
        { role: 'system', content: 'Return only valid JSON matching the requested schema.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      maxTokens: 1600,
    });

    let parsed: any = {};
    try {
      const cleaned = aiRes.content.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
      const m = cleaned.match(/\{[\s\S]*\}/);
      if (m) parsed = JSON.parse(m[0]);
    } catch {
      parsed = {};
    }

    const resultsAnalysis: StoredResultsAnalysis = {
      executiveSummary: String(parsed.executiveSummary || aiRes.content),
      answeredQuestions: Array.isArray(parsed.answeredQuestions)
        ? parsed.answeredQuestions.map((aq: any) => ({
            question: String(aq?.question || questions[0]),
            finding: String(aq?.finding || ''),
            hypothesisStatus:
              aq?.hypothesisStatus === 'Partially Supported' || aq?.hypothesisStatus === 'Needs More Data'
                ? aq.hypothesisStatus
                : 'Supported',
          }))
        : [],
      keyInsights: Array.isArray(parsed.keyInsights) ? parsed.keyInsights.map(String) : [],
      limitations: Array.isArray(parsed.limitations) ? parsed.limitations.map(String) : [],
      recommendedNextActions: Array.isArray(parsed.recommendedNextActions)
        ? parsed.recommendedNextActions.map(String)
        : [],
      updatedAt: new Date().toISOString(),
    };

    if (projectId) {
      try {
        ServerStorage.saveResultsAnalysis(projectId, resultsAnalysis, topic);
      } catch (err) {
        console.warn('Non-fatal results analysis storage warning:', err);
      }
    }

    return NextResponse.json({
      success: true,
      resultsAnalysis,
      provider: aiRes.model,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Results analysis failed' },
      { status: 500 }
    );
  }
}
