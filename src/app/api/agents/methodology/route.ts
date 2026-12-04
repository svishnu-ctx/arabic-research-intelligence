import { NextRequest, NextResponse } from 'next/server';
import { fanarAdapter } from '@/lib/fanar/adapter';
import { ServerStorage, StoredExperimentDesign, StoredMethodology } from '@/lib/server/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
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

    const researchType: 'Quantitative' | 'Qualitative' | 'Mixed-Methods' =
      String(body.researchType || '').toLowerCase().includes('qual')
        ? 'Qualitative'
        : String(body.researchType || '').toLowerCase().includes('mix')
          ? 'Mixed-Methods'
          : 'Quantitative';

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
      const jsonMatch = aiRes.content.match(/\{[\s\S]*\}/);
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
