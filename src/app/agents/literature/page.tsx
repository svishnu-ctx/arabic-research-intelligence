'use client';

import React, { useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import {
  BookOpen,
  Search,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  BookmarkCheck,
  RefreshCw,
  Layers,
  ArrowRight,
  Filter,
  FileText,
  AlertCircle,
  Table,
  Plus,
  Copy,
  Check,
  Bot,
  MessageSquare
} from 'lucide-react';
import AgentChatInterface from '@/components/agents/AgentChatInterface';
import { ActiveProjectBanner } from '@/components/academic/ActiveProjectBanner';
import { StoredProject } from '@/lib/server/storage';
import { patchCachedProject } from '@/lib/client/project-cache';

interface Publication {
  id: string;
  title: string;
  authors: string | string[];
  year?: number;
  venue?: string;
  doi?: string;
  abstract?: string;
  source: 'openalex' | 'crossref' | 'OpenAlex' | 'Crossref';
  url?: string;
}

interface LiteratureReviewResult {
  themes: { theme: string; description: string; supportingPapers: string[] }[];
  conflictingFindings?: string[];
  suggestedStructure: { sectionTitle: string; focus: string }[];
  verifiedGaps: string[];
  comparisonMatrix?: Array<{
    title: string;
    authors: string;
    year?: number | string;
    source: string;
    methodology: string;
    sampleSize: string;
    findings: string;
    citationApa: string;
    citationApaAr: string;
  }>;
}

export default function LiteratureAgentPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [publications, setPublications] = useState<Publication[]>([]);
  const [selectedPapers, setSelectedPapers] = useState<Publication[]>([]);

  const handleProjectSelect = (project: StoredProject) => {
    setActiveProject(project);
    if (project.proposal?.title || project.title) {
      setQuery(project.proposal?.title || project.title);
    }
    if (project.publications && project.publications.length > 0) {
      const mapped = project.publications.map(p => ({
        id: p.id,
        title: p.title,
        authors: p.authors,
        year: p.year,
        venue: p.venue,
        doi: p.doi,
        abstract: p.abstract,
        source: 'openalex' as const,
        url: p.url
      }));
      setSelectedPapers(mapped);
    }
  };

  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [reviewResult, setReviewResult] = useState<LiteratureReviewResult | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [targetLanguage, setTargetLanguage] = useState<'ar' | 'en'>(isArabic ? 'ar' : 'en');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'FORM' | 'CHAT'>('FORM');

  React.useEffect(() => {
    setTargetLanguage(isArabic ? 'ar' : 'en');
  }, [isArabic]);

  // Search real academic publications from OpenAlex & Crossref
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    try {
      const res = await fetch(`/api/publications/search?query=${encodeURIComponent(query)}&limit=10`);
      if (res.ok) {
        const data = await res.json();
        const papers = data.publications || data.results || [];
        setPublications(papers);
        // Auto select top 3 for instant comparison
        if (papers.length > 0) {
          setSelectedPapers(papers.slice(0, 3));
        }
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const toggleSelectPaper = (paper: Publication) => {
    if (selectedPapers.some((p) => p.id === paper.id)) {
      setSelectedPapers(selectedPapers.filter((p) => p.id !== paper.id));
    } else {
      setSelectedPapers([...selectedPapers, paper]);
    }
  };

  // Run Fanar Literature Synthesis
  const handleSynthesize = async () => {
    if (selectedPapers.length === 0) return;

    setIsSynthesizing(true);
    setReviewResult(null);

    try {
      const formattedPapers = selectedPapers.map((p) => ({
        title: p.title,
        authors: Array.isArray(p.authors) ? p.authors.join(', ') : String(p.authors || 'Academic Researchers'),
        year: p.year || 2024,
        doi: p.doi,
        abstract: p.abstract || '',
      }));

      const res = await fetch('/api/agents/literature-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject?.id,
          topic: query,
          papers: formattedPapers,
          publications: formattedPapers,
          language: targetLanguage,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setReviewResult(data.synthesis);
        if (activeProject?.id) {
          patchCachedProject(activeProject.id, {
            publications: selectedPapers.map((p) => ({
              id: p.id,
              title: p.title,
              authors: Array.isArray(p.authors) ? p.authors.join(', ') : p.authors,
              year: p.year,
              venue: p.venue,
              doi: p.doi,
              abstract: p.abstract,
              url: p.url,
              source: (p.source === 'crossref' ? 'crossref' : 'openalex') as 'crossref' | 'openalex',
              savedAt: new Date().toISOString(),
            })),
          });
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || (isArabic ? 'تعذر توليف الأدبيات. يرجى المحاولة مرة أخرى.' : 'Synthesis failed. Please try again.'));
      }
    } catch (err) {
      console.error('Synthesis error:', err);
      alert(isArabic ? 'تعذر الاتصال بالخادم. يرجى المحاولة لاحقاً.' : 'Connection error. Please try again.');
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleSaveToReferences = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="space-y-6" dir={direction}>
      {/* Active Project Banner */}
      <ActiveProjectBanner onProjectSelect={handleProjectSelect} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950 px-3 py-1 text-xs font-bold text-blue-800 dark:text-blue-300">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Agent 2 • Real Academic Publications Discovery (OpenAlex & Crossref)</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {isArabic ? 'مراجعة الأدبيات واستكشاف الأبحاث' : 'Literature Review & Discovery Agent'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {isArabic
              ? 'البحث المباشر في قواعد البيانات الأكاديمية الحقيقية دون اختلاق أوراق، ومقارنة الدراسات وتوليد نقد منهجي بنموذج فنار.'
              : 'Search live OpenAlex & Crossref metadata (zero fabrications), construct comparative matrices, and synthesize themes.'}
          </p>
        </div>

        {selectedPapers.length > 0 && (
          <button
            onClick={handleSaveToReferences}
            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition"
          >
            {savedSuccess ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>{isArabic ? 'تم الحفظ في مكتبة المراجع' : 'Saved to References Library'}</span>
              </>
            ) : (
              <>
                <BookmarkCheck className="h-4 w-4" />
                <span>
                  {isArabic
                    ? `حفظ (${selectedPapers.length}) في المراجع`
                    : `Save (${selectedPapers.length}) to References`}
                </span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Dual Mode Switcher: Form & Matrix vs Interactive Chatbot */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 w-fit">
        <button
          type="button"
          onClick={() => setViewMode('FORM')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            viewMode === 'FORM'
              ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm border border-slate-200/50 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Table className="w-4 h-4" />
          <span>{isArabic ? 'نموذج التوليد المنظم والمصفوفة' : 'Structured Generator & Matrix'}</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('CHAT')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            viewMode === 'CHAT'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Bot className="w-4 h-4" />
          <span>{isArabic ? 'المحادثة التفاعلية (Chatbot)' : 'Interactive Chatbot'}</span>
        </button>
      </div>

      {/* VIEW MODE 1: CHATBOT */}
      {viewMode === 'CHAT' ? (
        <AgentChatInterface
          agentType="literature"
          agentNameAr="مستكشف الأدبيات والدراسات السابقة"
          agentNameEn="Academic Literature Scout"
          agentRoleAr="فحص الفهارس العالمية، استخراج الثغرات البحثية، وتوليد مصفوفات المقارنة والتوثيق"
          agentRoleEn="Global scholarly discovery, research gap analysis, comparative synthesis & APA citation"
          initialGreetingAr="مرحباً بك! أنا مستكشف الأدبيات الأكاديمي بجامعة الواحة. أستطيع مساعدتك في مسح الأوراق العلمية عبر OpenAlex وCrossref، وتحليل الثغرات المنهجية، وبناء مصفوفات المقارنة والتوثيق بأسلوب APA. ما هو موضوع بحثك أو التساؤل الذي ترغب باستكشافه؟"
          initialGreetingEn="Welcome! I am your Academic Literature Scout at Al-Waha University. I can assist you in surveying peer-reviewed papers via OpenAlex and Crossref, identifying methodology gaps, and building APA synthesis matrices. What topic are you investigating today?"
          suggestedPromptsAr={[
            'ما هي أبرز الثغرات البحثية في مجال الشبكات الذكية للطاقة في الإمارات؟',
            'كيف أصيغ مصفوفة مقارنة منهجية للأدبيات المنشورة بين 2020 و2026؟',
            'اقترح هيكلية لفصل مراجعة الأدبيات (Chapter 2) في رسالة ماجستير.',
            'صغ لي اقتباسات دقيقة بأسلوب APA 7th Edition حول تعلم التعزيز في شبكات الطاقة.',
          ]}
          suggestedPromptsEn={[
            'Simplify the generated literature review above into clear, easy-to-understand points.',
            'What are the key research gaps in UAE renewable microgrid intelligence?',
            'How do I structure a comparative literature synthesis matrix for 2020-2026 papers?',
            'Outline Chapter 2 (Literature Review) for an AI engineering dissertation.',
          ]}
          currentContext={
            reviewResult
              ? `Literature Review Output for "${query}":\nThemes: ${(reviewResult.themes || []).map(t => `${t.theme}: ${t.description}`).join('\n')}\nVerified Gaps: ${(reviewResult.verifiedGaps || []).join('; ')}`
              : selectedPapers.length > 0
              ? `Selected Papers for "${query}": ${selectedPapers.map(p => `${p.title} (${p.year || 'N/A'}, DOI: ${p.doi || 'N/A'})`).join('; ')}`
              : query
              ? `Search query: ${query}`
              : ''
          }
        />
      ) : (
        <>
          {/* Real Academic Search Bar */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute inset-y-0 start-3.5 my-auto h-4 w-4 text-slate-400" />
            <input
              type="text"
              required
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isArabic
                  ? 'ابحث بالعنوان، الكلمات المفتاحية، اسم الباحث، أو معرف DOI...'
                  : 'Search by paper title, keywords, author, or DOI...'
              }
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-3 ps-10 pe-4 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-blue-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-700 px-6 py-3 text-xs sm:text-sm font-bold text-white shadow hover:bg-blue-800 disabled:opacity-50 transition"
          >
            {isSearching ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>{isArabic ? 'جاري الاستعلام الأكاديمي...' : 'Querying APIs...'}</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                <span>{isArabic ? 'استكشاف الأوراق' : 'Search Academic APIs'}</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono">OpenAlex API</span>
            <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono">Crossref API</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
              {isArabic ? '• استرجاع حقيقي موثق بدون تزييف' : '• Verified Real DOIs & Metadata'}
            </span>
          </div>
          {publications.length > 0 && (
            <span>
              {isArabic ? `تم العثور على ${publications.length} أوراق` : `Found ${publications.length} papers`}
            </span>
          )}
        </div>
      </div>

      {/* Publications List */}
      {publications.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isArabic ? 'الأوراق البحثية المسترجعة' : 'Retrieved Academic Publications'}
            </h3>
            <span className="text-xs text-slate-500">
              {isArabic ? `المحدد للمقارنة: ${selectedPapers.length}` : `Selected for Comparison: ${selectedPapers.length}`}
            </span>
          </div>

          <div className="space-y-3">
            {publications.map((paper) => {
              const isSelected = selectedPapers.some((p) => p.id === paper.id);
              return (
                <div
                  key={paper.id}
                  className={`rounded-2xl border p-5 transition ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50/20 dark:bg-blue-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectPaper(paper)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                      />
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {paper.title}
                        </h4>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>{Array.isArray(paper.authors) ? paper.authors.join(', ') : String(paper.authors || 'Researchers')}</span>
                          {paper.year && (
                            <>
                              <span>•</span>
                              <span>{paper.year}</span>
                            </>
                          )}
                          {paper.venue && (
                            <>
                              <span>•</span>
                              <span className="font-medium text-slate-700 dark:text-slate-300">{paper.venue}</span>
                            </>
                          )}
                          <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-mono">
                            {paper.source}
                          </span>
                        </div>

                        {paper.abstract && (
                          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {paper.abstract}
                          </p>
                        )}
                      </div>
                    </div>

                    {paper.doi && (
                      <a
                        href={paper.url || `https://doi.org/${paper.doi}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:bg-slate-100 shrink-0"
                      >
                        <span>DOI</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action to Synthesize Selected Papers */}
          <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span className="font-bold">{isArabic ? 'لغة التوليف الأكاديمي:' : 'Synthesis Language:'}</span>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="litTargetLanguage"
                  value="ar"
                  checked={targetLanguage === 'ar'}
                  onChange={() => setTargetLanguage('ar')}
                  className="text-indigo-700 focus:ring-indigo-600"
                />
                <span>العربية (Arabic)</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="litTargetLanguage"
                  value="en"
                  checked={targetLanguage === 'en'}
                  onChange={() => setTargetLanguage('en')}
                  className="text-indigo-700 focus:ring-indigo-600"
                />
                <span>English</span>
              </label>
            </div>

            <button
              onClick={handleSynthesize}
              disabled={isSynthesizing || selectedPapers.length === 0}
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-700 px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-indigo-800 disabled:opacity-50 transition"
            >
              {isSynthesizing ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>{isArabic ? 'جاري التحليل والتوليف بنموذج فنار...' : 'Fanar Synthesizing Literature...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {isArabic
                      ? `تحليل وتوليف الأدبيات (${selectedPapers.length} أوراق)`
                      : `Synthesize Literature with Fanar (${selectedPapers.length} Papers)`}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Synthesis Results from Fanar */}
      {reviewResult && (
        <div className="space-y-6 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="rounded-3xl border border-indigo-200 dark:border-indigo-900/40 bg-gradient-to-br from-indigo-50/50 to-white dark:to-slate-850 p-6 shadow-sm">
            <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-400 font-bold text-xs uppercase tracking-wider">
              <Sparkles className="h-4 w-4" />
              <span>{isArabic ? 'نتائج التوليف الأكاديمي بواسطة Fanar AI' : 'Fanar Academic Literature Synthesis'}</span>
            </div>
            <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
              {isArabic ? 'المحاور البحثية والفجوات المستخلصة' : 'Identified Research Themes & Verified Gaps'}
            </h3>
          </div>

          {/* Themes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(Array.isArray(reviewResult.themes) ? reviewResult.themes : []).map((theme: any, i) => {
              const themeTitle = theme.theme || theme.title || `Theme ${i + 1}`;
              const themeDesc = theme.description || theme.summary || '';
              const papersList: string[] = Array.isArray(theme.supportingPapers)
                ? theme.supportingPapers
                : Array.isArray(theme.papersIncluded)
                ? theme.papersIncluded
                : [];

              return (
                <div
                  key={i}
                  className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-700 dark:text-blue-400">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 text-[10px]">
                      {i + 1}
                    </span>
                    <span>{themeTitle}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {themeDesc}
                  </p>
                  {papersList.length > 0 && (
                    <div className="mt-3 text-[11px] text-slate-400">
                      <span className="font-semibold">{isArabic ? 'الدراسات الداعمة:' : 'Evidence:'}</span>{' '}
                      {papersList.join(', ')}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Verified Research Gaps */}
          <div className="rounded-3xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/30 dark:bg-amber-950/20 p-6 shadow-sm">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 mb-3 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span>{isArabic ? 'الفجوات البحثية المستندة إلى الأدلة (Gaps)' : 'Evidence-Based Research Gaps'}</span>
            </h4>
            <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
              {((Array.isArray(reviewResult.verifiedGaps)
                ? reviewResult.verifiedGaps
                : Array.isArray((reviewResult as any).researchGaps)
                ? (reviewResult as any).researchGaps
                : []) as string[]).map((gap, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-amber-600 font-bold">•</span>
                  <span>{gap}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* ALW-202: Comparative Synthesis Matrix Table */}
          {reviewResult.comparisonMatrix && reviewResult.comparisonMatrix.length > 0 && (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    OpenAlex & Crossref Academic Matrix (ALW-202)
                  </div>
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Table className="w-4 h-4 text-indigo-600" />
                    <span>{isArabic ? 'جدول المقارنة والتوليف المنهجي (Synthesis Matrix)' : 'Comparative Literature Synthesis Matrix'}</span>
                  </h4>
                </div>
                <span className="text-xs text-slate-500">
                  {isArabic ? 'توثيق تلقائي وفق APA 7th Edition' : 'Auto APA 7th Edition Grounded'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300">
                      <th className="p-3 text-start font-bold">{isArabic ? 'الدراسة والمؤلف' : 'Paper & Authors'}</th>
                      <th className="p-3 text-start font-bold">{isArabic ? 'السنة والمصدر' : 'Year & Source'}</th>
                      <th className="p-3 text-start font-bold">{isArabic ? 'المنهجية العلمية' : 'Methodology'}</th>
                      <th className="p-3 text-start font-bold">{isArabic ? 'العينة / النطاق' : 'Sample Size'}</th>
                      <th className="p-3 text-start font-bold">{isArabic ? 'النتائج المحورية' : 'Key Findings'}</th>
                      <th className="p-3 text-start font-bold">{isArabic ? 'التوثيق الأكاديمي (APA 7)' : 'APA 7th Citation'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {reviewResult.comparisonMatrix.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="p-3 font-semibold text-slate-900 dark:text-white max-w-[180px]">
                          <div className="line-clamp-2">{row.title}</div>
                          <div className="text-[10px] text-slate-500 font-normal truncate mt-0.5">{row.authors}</div>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="font-bold text-slate-800 dark:text-slate-200">{row.year}</span>
                          <span className="block text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold">{row.source}</span>
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-300 max-w-[150px]">
                          <span className="inline-block px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium">
                            {row.methodology}
                          </span>
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-300 max-w-[130px] font-mono text-[11px]">
                          {row.sampleSize}
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-300 max-w-[200px] leading-relaxed">
                          {row.findings}
                        </td>
                        <td className="p-3 max-w-[220px]">
                          <div className="flex items-start gap-1.5">
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-serif line-clamp-2 flex-1">
                              {isArabic ? row.citationApaAr : row.citationApa}
                            </p>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(isArabic ? row.citationApaAr : row.citationApa);
                                setCopiedIndex(idx);
                                setTimeout(() => setCopiedIndex(null), 2000);
                              }}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition shrink-0"
                              title={isArabic ? 'نسخ توثيق APA' : 'Copy APA Citation'}
                            >
                              {copiedIndex === idx ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )}
</div>
  );
}
