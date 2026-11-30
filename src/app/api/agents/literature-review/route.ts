import { NextRequest, NextResponse } from 'next/server';
import { generateLiteratureSynthesis } from '@/lib/agents/literature';
import { ServerStorage, StoredPublication } from '@/lib/server/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const topic = body.topic;
    const publications = body.publications || body.papers || [];
    const language = body.language || 'ar';
    const projectId = body.projectId;

    if (!topic || !Array.isArray(publications) || publications.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Topic and at least one retrieved publication are required.' },
        { status: 400 }
      );
    }

    const synthesis = await generateLiteratureSynthesis({
      topic,
      publications,
      language: language === 'en' ? 'en' : 'ar',
    });

    if (projectId) {
      try {
        const storedPubs: StoredPublication[] = publications.map((p, idx) => ({
          id: `pub_${Date.now()}_${idx}`,
          title: p.title || 'Scholarly Paper',
          authors: Array.isArray(p.authors) ? p.authors.join(', ') : String(p.authors || 'Researchers'),
          year: typeof p.year === 'number' ? p.year : parseInt(String(p.year || '2024'), 10) || 2024,
          venue: p.venue || 'Academic Journal',
          doi: p.doi || undefined,
          url: p.doi ? `https://doi.org/${p.doi}` : p.url || undefined,
          abstract: p.abstract || undefined,
          source: 'manual',
          savedAt: new Date().toISOString()
        }));
        ServerStorage.savePublications(projectId, storedPubs);
      } catch (err) {
        console.warn('Could not save publications to project:', err);
      }
    }

    return NextResponse.json({
      success: true,
      synthesis,
      provider: 'Fanar AI (QCRI)',
    });
  } catch (error) {
    console.error('Literature synthesis route error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Literature synthesis failed' },
      { status: 500 }
    );
  }
}
