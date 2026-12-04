import { NextRequest, NextResponse } from 'next/server';
import { fanarAdapter } from '@/lib/fanar/adapter';
import { ServerStorage, StoredExperimentLog } from '@/lib/server/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const projectId = body.projectId as string | undefined;
    const trialName = String(body.trialName || 'Experiment Trial #1').trim();
    const track: 'software' | 'hardware' = body.track === 'hardware' ? 'hardware' : 'software';
    const parametersOrConditions = String(body.parametersOrConditions || '').trim();
    const observations = String(body.observations || '').trim();
    const language: 'ar' | 'en' = body.language === 'en' ? 'en' : 'ar';

    const existingProject = projectId ? ServerStorage.getProject(projectId) : null;
    const designTitle =
      existingProject?.experimentDesign?.experimentTitle ||
      existingProject?.title ||
      'Research Experiment';

    const langRule =
      language === 'en'
        ? 'Respond strictly in clear Academic English.'
        : 'أجب حصرياً باللغة العربية الفصحى الأكاديمية الواضحة.';

    const prompt = `${langRule}
You are Agent 4 (Lab & Experiment Execution Advisor).
Experiment: ${designTitle} (${track} track)
Trial Name: ${trialName}
Parameters / Conditions: ${parametersOrConditions || 'Standard baseline vs proposed setup'}
Student Observations / Raw Notes: ${observations || 'Conducting initial trial run.'}

Return a valid JSON object summarizing the execution check & structured metrics summary:
{
  "observations": "Clear, structured lab/execution observation summary",
  "metricsSummary": "Concise metrics or measurement summary (e.g., Baseline vs Proposed comparison or sensor readings)",
  "status": "Completed"
}`;

    const aiRes = await fanarAdapter.generateResponse({
      messages: [
        { role: 'system', content: 'Return only valid JSON matching the requested schema.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      maxTokens: 900,
    });

    let parsed: any = {};
    try {
      const cleaned = aiRes.content.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
      const m = cleaned.match(/\{[\s\S]*\}/);
      if (m) parsed = JSON.parse(m[0]);
    } catch {
      parsed = {};
    }

    const log: StoredExperimentLog = {
      id: `exp_${Date.now()}`,
      trialName,
      track,
      parametersOrConditions: parametersOrConditions || 'Default experimental parameters',
      observations: String(parsed.observations || observations || aiRes.content),
      metricsSummary: String(parsed.metricsSummary || 'Trial executed and recorded.'),
      status: parsed.status === 'Needs Calibration' ? 'Needs Calibration' : 'Completed',
      loggedAt: new Date().toISOString(),
    };

    if (projectId) {
      try {
        ServerStorage.addExperimentLog(projectId, log, designTitle);
      } catch (err) {
        console.warn('Non-fatal lab log warning:', err);
      }
    }

    return NextResponse.json({
      success: true,
      log,
      provider: aiRes.model,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Experiment logging failed' },
      { status: 500 }
    );
  }
}
