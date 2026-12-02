import { searchOpenAlex } from './openalex';
import { searchCrossref } from './crossref';

export interface GroundedPaperSource {
  index: number;
  title: string;
  authors?: string;
  year?: number;
  venue?: string;
  doi?: string;
  url: string;
}

function buildSearchKeywords(raw: string): string {
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'about',
    'simplify', 'explain', 'short', 'bullet', 'points', 'write', 'create',
    'generate', 'research', 'study', 'using', 'based', 'impact', 'how', 'what',
  ]);
  const words = raw
    .replace(/[^\w\s\u0600-\u06FF]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 2 && !stopWords.has(w.toLowerCase()));

  const unique = Array.from(new Set(words)).slice(0, 5);
  return unique.join(' ') || raw.slice(0, 60).trim() || 'artificial intelligence education';
}

export async function fetchGroundedPapers(rawQuery: string, limit = 3): Promise<GroundedPaperSource[]> {
  const cleanQuery = buildSearchKeywords(rawQuery);
  const timeout = (ms: number) => new Promise<never[]>((resolve) => setTimeout(() => resolve([]), ms));

  try {
    let papers = await Promise.race([searchOpenAlex(cleanQuery, limit), timeout(4000)]);

    // Fallback to CrossRef if OpenAlex returns empty or times out
    if (!papers || papers.length === 0) {
      papers = await Promise.race([searchCrossref(cleanQuery, limit), timeout(3500)]);
    }

    // Broader 2-word fallback if query was too narrow
    if ((!papers || papers.length === 0) && cleanQuery.includes(' ')) {
      const broadQuery = cleanQuery.split(' ').slice(0, 2).join(' ');
      papers = await Promise.race([searchOpenAlex(broadQuery, limit), timeout(3000)]);
    }

    if (papers && papers.length > 0) {
      return papers.slice(0, limit).map((p, idx) => ({
        index: idx + 1,
        title: p.title,
        authors: p.authors,
        year: p.year,
        venue: p.venue,
        doi: p.doi,
        url: p.url || (p.doi ? `https://doi.org/${p.doi}` : `https://openalex.org/works?search=${encodeURIComponent(p.title)}`),
      }));
    }
  } catch {
    // Fall through to direct OpenAlex search link
  }

  return [
    {
      index: 1,
      title: `OpenAlex Literature: ${cleanQuery}`,
      url: `https://openalex.org/works?search=${encodeURIComponent(cleanQuery)}`,
    },
    {
      index: 2,
      title: `CrossRef DOI Search: ${cleanQuery}`,
      url: `https://search.crossref.org/?q=${encodeURIComponent(cleanQuery)}&from_ui=yes`,
    },
  ];
}
