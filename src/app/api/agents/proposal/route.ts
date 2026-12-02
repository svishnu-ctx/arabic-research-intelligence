import { NextRequest, NextResponse } from 'next/server';
import { generateResearchProposal } from '@/lib/agents/proposal';
import { searchOpenAlex } from '@/lib/publications/openalex';
import { ServerStorage } from '@/lib/server/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const field = body.field;
    const idea = body.idea || body.initialIdea;
    const level = body.level || body.academicLevel || 'Masters';
    const interests = body.interests || body.researchInterests || field;
    const language = body.language || 'ar';
    const projectId = body.projectId;

    if (!idea || !field) {
      return NextResponse.json(
        { success: false, error: 'Field and Research Idea are required.' },
        { status: 400 }
      );
    }

    const [proposal, livePapers] = await Promise.all([
      generateResearchProposal({
        field,
        level,
        interests,
        idea,
        language: language === 'en' ? 'en' : 'ar',
      }),
      Promise.race([
        searchOpenAlex(`${field} ${idea}`.slice(0, 90), 3),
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
        ServerStorage.saveProposal(projectId, proposal);
      } catch (storageErr) {
        console.warn('Non-fatal proposal storage warning:', storageErr);
      }
    }

    return NextResponse.json({
      success: true,
      proposal,
      sources,
      provider: 'Fanar AI (QCRI)',
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Proposal generation failed' },
      { status: 500 }
    );
  }
}
