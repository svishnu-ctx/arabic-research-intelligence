import { NextRequest, NextResponse } from 'next/server';
import { generateMethodologyPlan } from '@/lib/agents/methodology';
import { searchOpenAlex } from '@/lib/publications/openalex';
import { ServerStorage } from '@/lib/server/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const topic = body.topic;
    const rawType = String(body.researchType || 'Quantitative');
    const researchType: 'Quantitative' | 'Qualitative' | 'Mixed-Methods' =
      rawType.toUpperCase().includes('QUANT')
        ? 'Quantitative'
        : rawType.toUpperCase().includes('QUAL')
        ? 'Qualitative'
        : 'Mixed-Methods';
    const level = body.level || body.academicLevel || 'Masters';
    const targetLimitation = body.targetLimitation || body.paperLimitation || body.limitation;
    const questions = body.questions;
    const objectives = body.objectives;
    const projectId = body.projectId;

    if (!topic) {
      return NextResponse.json(
        { success: false, error: 'Topic is required.' },
        { status: 400 }
      );
    }

    const language = body.language || 'en';

    const [methodology, livePapers] = await Promise.all([
      generateMethodologyPlan({
        topic,
        researchType,
        level,
        targetLimitation,
        questions,
        objectives,
        language: language === 'ar' ? 'ar' : 'en',
      }),
      Promise.race([
        searchOpenAlex(`${topic} ${researchType} methodology`.slice(0, 90), 3),
        new Promise<never[]>((resolve) => setTimeout(() => resolve([]), 2500)),
      ]),
    ]);

    const sources = livePapers.map((p, idx) => ({
      index: idx + 1,
      title: p.title,
      authors: p.authors,
      year: p.year,
      doi: p.doi,
      url: p.url || (p.doi ? `https://doi.org/${p.doi}` : 'https://openalex.org'),
    }));

    if (projectId) {
      try {
        ServerStorage.saveMethodology(projectId, methodology);
      } catch (storageErr) {
        console.warn('Non-fatal methodology storage warning:', storageErr);
      }
    }

    return NextResponse.json({
      success: true,
      methodology,
      sources,
      provider: 'Fanar AI (QCRI)',
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Methodology generation failed' },
      { status: 500 }
    );
  }
}
