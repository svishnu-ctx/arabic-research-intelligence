import { NextRequest, NextResponse } from 'next/server';
import { fanarAdapter } from '@/lib/fanar/adapter';
import { ServerStorage, StoredExperimentDesign, StoredMethodology } from '@/lib/server/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action as 'recommend' | 'design' | undefined;
    const projectId = body.projectId as string | undefined;
    const track: 'software' | 'hardware' = body.track === 'hardware' ? 'hardware' : 'software';
    const language: 'ar' | 'en' = body.language === 'en' ? 'en' : 'ar';
    const existingProject = projectId ? ServerStorage.getProject(projectId) : null;

    const topic: string =
      body.topic ||
      existingProject?.proposal?.title ||
      existingProject?.title ||
      '';

    const problemStatement: string =
      body.problemStatement ||
      existingProject?.literatureSynthesis?.refinedProblemStatement ||
      existingProject?.proposal?.problemStatement ||
      topic;

    if (!topic) {
      return NextResponse.json(
        { success: false, error: 'Topic or active project is required.' },
        { status: 400 }
      );
    }

    const langRule =
      language === 'en'
        ? 'Respond strictly in clear Academic English.'
        : 'أجب حصرياً باللغة العربية الفصحى الأكاديمية الواضحة.';

    if (action === 'recommend') {
      const gaps = existingProject?.literatureSynthesis?.researchGaps?.join(' | ') || '';
      const recPrompt = `${langRule}
You are Agent 3 (Experiment Decision Advisor).
A student has a complex/big problem statement and needs help:
1) Breaking down the bigger problem into smaller, manageable sub-problems.
2) Deciding WHICH experiment to run ("software" for internal simulation/AI/code vs "hardware" for physical/lab/survey/field data collection) and WHY.
3) Comparing 3 candidate experiment options.

Topic: ${topic}
Complex Problem Statement: ${problemStatement}
${gaps ? `Research Gaps Identified: ${gaps}` : ''}

Return ONLY a valid JSON object (no markdown fences) with EXACTLY this structure:
{
  "problemBreakdown": "1. Sub-problem A... 2. Sub-problem B... 3. Sub-problem C... (clear breakdown of the bigger problem into smaller parts)",
  "recommendedTrack": "software",
  "recommendedResearchType": "Quantitative",
  "decisionReason": "Clear explanation of why this experiment design is the strongest fit",
  "options": [
    {
      "title": "Option 1 Title",
      "track": "software",
      "researchType": "Quantitative",
      "pros": "Main strengths",
      "cons": "Main trade-offs",
      "feasibility": "High",
      "recommended": true
    }
  ]
}`;

      const recRes = await fanarAdapter.generateResponse({
        messages: [
          { role: 'system', content: 'Return only valid JSON matching the requested schema.' },
          { role: 'user', content: recPrompt },
        ],
        temperature: 0.3,
        maxTokens: 1600,
      });

      let recObj: any = {};
      try {
        const cleaned = recRes.content.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
        const m = cleaned.match(/\{[\s\S]*\}/);
        if (m) recObj = JSON.parse(m[0]);
      } catch {
        recObj = {};
      }

      const safeDecisionReason =
        recObj.decisionReason
          ? String(recObj.decisionReason)
          : recRes.content.trim().startsWith('{') || recRes.content.includes('```json')
            ? 'Recommended based on your refined problem statement and experimental feasibility.'
            : recRes.content;

      const recommendation = {
        problemBreakdown: String(recObj.problemBreakdown || problemStatement),
        recommendedTrack: recObj.recommendedTrack === 'hardware' ? 'hardware' : 'software',
        recommendedResearchType: String(recObj.recommendedResearchType || 'Quantitative'),
        decisionReason: safeDecisionReason,
        options: Array.isArray(recObj.options)
          ? recObj.options.map((o: any, idx: number) => ({
              title: String(o?.title || `Experiment Option ${idx + 1}`),
              track: o?.track === 'hardware' ? 'hardware' : 'software',
              researchType: String(o?.researchType || 'Quantitative'),
              pros: String(o?.pros || ''),
              cons: String(o?.cons || ''),
              feasibility: String(o?.feasibility || 'High'),
              recommended: Boolean(o?.recommended ?? idx === 0),
            }))
          : [],
      };

      return NextResponse.json({
        success: true,
        recommendation,
        provider: recRes.model,
      });
    }

    const researchType: 'Quantitative' | 'Qualitative' | 'Mixed-Methods' =
      String(body.researchType || '').toLowerCase().includes('qual')
        ? 'Qualitative'
        : String(body.researchType || '').toLowerCase().includes('mix')
          ? 'Mixed-Methods'
          : 'Quantitative';

    const trackInstruction =
      track === 'software'
        ? 'The student is doing a SOFTWARE / AI / SIMULATION experiment that will be designed and executed INTERNALLY. Include softwareSpec (stack, baselineModel, evaluationMetrics, pseudoPipeline).'
        : 'The student is doing a HARDWARE / LAB / FIELD experiment where they will collect & upload external data. Include hardwareSpec (equipmentOrParticipants, dataCollectionMethod, safetyAndEthics).';

    const prompt = `${langRule}
You are Agent 3 (Experiment Design & Data Setup).
${trackInstruction}

Topic: ${topic}
Refined Problem Statement: ${problemStatement}
Research Type: ${researchType}

Return valid JSON with EXACTLY this structure:
{
  "experimentTitle": "Clear experiment title",
  "hypothesis": "Testable hypothesis",
  "setupOrArchitecture": "Overview of the experimental setup or software architecture",
  "variablesOrMetrics": ["Metric or variable 1", "Metric or variable 2", "Metric or variable 3"],
  "protocolSteps": ["Step 1", "Step 2", "Step 3", "Step 4"],
  "softwareSpec": {
    "stack": "Python / PyTorch / Simulation tools",
    "baselineModel": "Baseline to compare against",
    "evaluationMetrics": ["Accuracy", "F1-Score", "Latency"],
    "pseudoPipeline": "1. Load data -> 2. Train baseline -> 3. Evaluate proposed method"
  },
  "hardwareSpec": {
    "equipmentOrParticipants": "Sensors, lab apparatus, or target sample",
    "dataCollectionMethod": "How measurements / CSV logs will be recorded",
    "safetyAndEthics": "Calibration, safety, and IRB/privacy compliance"
  },
  "dataCollection": "Summary of data collection",
  "samplingStrategy": "Sampling or dataset split strategy",
  "instruments": "Tools / instruments used",
  "analysisPlan": "How collected data will be analyzed in Agent 5",
  "limitations": "Key experimental limitations",
  "ethicalConsiderations": "Ethical & data privacy considerations"
}`;

    const aiRes = await fanarAdapter.generateResponse({
      messages: [
        { role: 'system', content: 'Return only valid JSON matching the requested schema.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      maxTokens: 1600,
    });

    let parsedObj: any = {};
    try {
      const cleaned = aiRes.content.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      if (jsonMatch) parsedObj = JSON.parse(jsonMatch[0]);
    } catch {
      parsedObj = {};
    }

    const now = new Date().toISOString();
    const experimentDesign: StoredExperimentDesign = {
      track,
      experimentTitle: String(parsedObj.experimentTitle || `${topic} Experiment`),
      hypothesis: String(parsedObj.hypothesis || problemStatement),
      setupOrArchitecture: String(parsedObj.setupOrArchitecture || aiRes.content),
      variablesOrMetrics: Array.isArray(parsedObj.variablesOrMetrics) ? parsedObj.variablesOrMetrics.map(String) : [],
      protocolSteps: Array.isArray(parsedObj.protocolSteps) ? parsedObj.protocolSteps.map(String) : [],
      softwareSpec: track === 'software' ? parsedObj.softwareSpec : undefined,
      hardwareSpec: track === 'hardware' ? parsedObj.hardwareSpec : undefined,
      updatedAt: now,
    };

    const methodology: StoredMethodology = {
      researchType,
      suggestedDesign: experimentDesign.setupOrArchitecture,
      justification: experimentDesign.hypothesis,
      dataCollection: String(parsedObj.dataCollection || ''),
      samplingStrategy: String(parsedObj.samplingStrategy || ''),
      instruments: String(parsedObj.instruments || ''),
      analysisPlan: String(parsedObj.analysisPlan || ''),
      limitations: String(parsedObj.limitations || ''),
      ethicalConsiderations: String(parsedObj.ethicalConsiderations || ''),
      updatedAt: now,
    };

    if (projectId) {
      try {
        ServerStorage.saveExperimentDesign(projectId, experimentDesign, topic);
        ServerStorage.saveMethodology(projectId, methodology);
      } catch (err) {
        console.warn('Non-fatal experiment design storage warning:', err);
      }
    }

    return NextResponse.json({
      success: true,
      experimentDesign,
      methodology,
      provider: aiRes.model,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Experiment design failed' },
      { status: 500 }
    );
  }
}
