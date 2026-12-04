'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { ActiveProjectBanner } from '@/components/academic/ActiveProjectBanner';
import { StoredLiteratureSynthesis, StoredProject, StoredPublication } from '@/lib/server/storage';
import { patchCachedProject } from '@/lib/client/project-cache';
import { AgentLoader } from '@/components/agents/AgentLoader';
import {
  BookOpen,
  Sparkles,
  Search,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  AlertCircle,
  Layers,
  BookmarkPlus,
  BookmarkCheck,
} from 'lucide-react';

export default function Agent2LiteraturePage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);
  const [topic, setTopic] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [targetLanguage, setTargetLanguage] = useState<'ar' | 'en'>(isArabic ? 'ar' : 'en');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [savedPapers, setSavedPapers] = useState<StoredPublication[]>([]);
  const [synthesis, setSynthesis] = useState<StoredLiteratureSynthesis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setTargetLanguage(isArabic ? 'ar' : 'en');
  }, [isArabic]);

  const handleProjectSelect = (project: StoredProject) => {
    setActiveProject(project);
    setTopic(project.proposal?.title || project.title || '');
    setProblemStatement(project.literatureSynthesis?.refinedProblemStatement || project.proposal?.problemStatement || project.description || '');
    setSavedPapers(Array.isArray(project.publications) ? project.publications : []);
    if (project.preferredLanguage) setTargetLanguage(project.preferredLanguage);
    if (project.literatureSynthesis) {
      setSynthesis(project.literatureSynthesis);
    }
    setSearchQuery(project.title || '');
  };

  const handleSearchPapers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/publications/search?q=${encodeURIComponent(searchQuery.trim())}&limit=6`);
      const data = await res.json();
      setSearchResults(data.results || data.papers || []);
    } catch {
      setErrorMsg(isArabic ? 'تعذر البحث عن الأوراق العلمية.' : 'Could not search academic papers.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddPaper = async (paper: any) => {
    if (!activeProject?.id) return;
    if (savedPapers.some((p) => p.title === paper.title)) return;

    const newPub: StoredPublication = {
      id: `pub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: paper.title || 'Scholarly Paper',
      authors: Array.isArray(paper.authors) ? paper.authors.join(', ') : String(paper.authors || 'Researchers'),
      year: paper.year,
      venue: paper.venue,
      doi: paper.doi,
      url: paper.url || (paper.doi ? `https://doi.org/${paper.doi}` : undefined),
      abstract: paper.abstract,
      source: 'openalex',
      savedAt: new Date().toISOString(),
    };

    const updated = [newPub, ...savedPapers];
    setSavedPapers(updated);
    patchCachedProject(activeProject.id, { publications: updated });
    await fetch(`/api/research-projects/${activeProject.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publications: updated }),
    }).catch(() => {});
  };

  const handleAnalyzeProblem = async () => {
    if (!topic.trim()) return;
    setIsAnalyzing(true);
    setErrorMsg(null);
    setSavedSuccess(false);

    try {
      const res = await fetch('/api/agents/literature-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject?.id,
          topic,
          problemStatement,
          publications: savedPapers,
          language: targetLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Analysis failed.');
        return;
      }

      setSynthesis(data.literatureSynthesis);
      if (data.literatureSynthesis?.refinedProblemStatement) {
        setProblemStatement(data.literatureSynthesis.refinedProblemStatement);
      }
      if (Array.isArray(data.publicationsUsed) && savedPapers.length === 0) {
        setSavedPapers(data.publicationsUsed);
      }

      if (activeProject?.id) {
        patchCachedProject(activeProject.id, {
          literatureSynthesis: data.literatureSynthesis,
          ...(Array.isArray(data.publicationsUsed) && savedPapers.length === 0
            ? { publications: data.publicationsUsed }
            : {}),
        });
      }
      setSavedSuccess(true);
    } catch {
      setErrorMsg(isArabic ? 'خطأ في الاتصال بالخادم.' : 'Network error during analysis.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6 pb-12" dir={direction}>
      <ActiveProjectBanner activeProjectId={activeProject?.id} onProjectSelect={handleProjectSelect} />

      {/* Header */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 shrink-0">
            <BookOpen className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-blue-100 dark:bg-blue-900/60 px-2.5 py-0.5 text-[10px] font-extrabold text-blue-800 dark:text-blue-200">
                Agent 2 of 6
              </span>
              <span className="text-xs text-slate-400">
                {isArabic ? 'الخطوة الثانية' : 'Step 2 · Literature & Problem Analysis'}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
              {isArabic ? 'قراءة الأبحاث وتحليل وتدقيق بيان المشكلة' : 'Analyze Papers & Refine Problem Statement'}
            </h1>
            <p className="mt-1 text-xs text-slate-500 max-w-2xl">
              {isArabic
                ? 'بعد قراءة الأوراق العلمية المحفوظة، يقوم الوكيل بمقارنتها واستخراج الفجوات البحثية لتقوية بيان المشكلة.'
                : 'Read and compare saved papers, uncover research gaps, and sharpen your Problem Statement from Agent 1.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAnalyzeProblem}
          disabled={isAnalyzing || !topic.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-700 px-5 py-3 text-xs font-bold text-white hover:bg-blue-800 transition shadow-md disabled:opacity-50 shrink-0"
        >
          {isAnalyzing ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          <span>{isAnalyzing ? (isArabic ? 'جاري التحليل...' : 'Analyzing Papers...') : (isArabic ? 'تحليل الأبحاث وبيان المشكلة' : 'Analyze Papers & Problem')}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Saved Papers + Search More */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isArabic ? `الأوراق المحفوظة (${savedPapers.length})` : `Saved Papers (${savedPapers.length})`}
              </h2>
              <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                {isArabic ? 'من الوكيل 1 والبحث' : 'From Agent 1 & Search'}
              </span>
            </div>

            {savedPapers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-4 text-xs text-slate-500 text-center">
                {isArabic
                  ? 'ابحث عن أوراق أدناه أو اضغط "تحليل الأبحاث" لجلب أوراق تلقائياً.'
                  : 'Search for papers below or click "Analyze Papers & Problem" to auto-fetch recent papers.'}
              </div>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {savedPapers.map((p, idx) => (
                  <div key={p.id || idx} className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs space-y-1">
                    <div className="font-bold text-slate-900 dark:text-white line-clamp-2">{p.title}</div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{p.year || 'Recent'}</span>
                      {p.url && (
                        <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline inline-flex items-center gap-1">
                          <span>DOI / Link</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Quick Search */}
            <form onSubmit={handleSearchPapers} className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                {isArabic ? 'إضافة أبحاث حديثة أخرى (OpenAlex)' : 'Find More Recent Papers (OpenAlex)'}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isArabic ? 'ابحث بالكلمات المفتاحية...' : 'Search by topic keywords...'}
                  className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isSearching}
                  className="rounded-xl bg-slate-900 dark:bg-slate-100 px-3 py-2 text-xs font-bold text-white dark:text-slate-900 hover:bg-slate-800"
                >
                  <Search className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>

            {searchResults.length > 0 && (
              <div className="space-y-2 max-h-56 overflow-y-auto pt-2">
                {searchResults.map((r, i) => {
                  const already = savedPapers.some((p) => p.title === r.title);
                  return (
                    <div key={i} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 p-2.5 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">{r.title}</div>
                        <div className="text-[10px] text-slate-400">{r.year || 'Recent'}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddPaper(r)}
                        disabled={already}
                        className="rounded-lg bg-blue-50 dark:bg-blue-950 px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:text-blue-300 shrink-0"
                      >
                        {already ? <BookmarkCheck className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Problem Statement Analysis & Literature Synthesis */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-600" />
              <span>{isArabic ? 'تحليل بيان المشكلة والفجوات البحثية' : 'Problem Analysis & Literature Gaps'}</span>
            </h2>
            {savedSuccess && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{isArabic ? 'تم الحفظ' : 'Saved to Project'}</span>
              </span>
            )}
          </div>

          {isAnalyzing ? (
            <AgentLoader
              title={isArabic ? 'جاري تحليل الأبحاث واستخراج الفجوات والنتائج المثيرة للاهتمام...' : 'Analyzing papers, uncovering gaps & interesting findings...'}
              subtitle={isArabic ? 'الوكيل 2 يقرأ الدراسات ويُنقّح بيان المشكلة' : 'Agent 2 is comparing studies and refining your Problem Statement'}
              accent="blue"
            />
          ) : !synthesis ? (
            <div className="py-12 text-center space-y-2 text-slate-400">
              <BookOpen className="h-10 w-10 mx-auto text-blue-500/40" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {isArabic ? 'اضغط "تحليل الأبحاث وبيان المشكلة"' : 'Click "Analyze Papers & Problem" above'}
              </p>
              <p className="text-xs max-w-md mx-auto">
                {isArabic
                  ? 'سيقوم الوكيل بمقارنة الدراسات السابقة واستخراج الفجوات البحثية وصياغة بيان مشكلة محدث.'
                  : 'Agent 2 will compare your saved papers, extract research gaps, and strengthen your Problem Statement.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-xs leading-relaxed">
              <div className="rounded-2xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 p-4 space-y-1.5">
                <div className="text-[11px] font-bold uppercase text-blue-800 dark:text-blue-300">
                  {isArabic ? 'بيان المشكلة المُنقّح بعد قراءة الأبحاث' : 'Refined Problem Statement (Post-Literature)'}
                </div>
                <p className="text-slate-800 dark:text-slate-200 font-medium">{synthesis.refinedProblemStatement}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {isArabic ? 'الفجوات البحثية المكتشفة' : 'Identified Research Gaps'}
                  </div>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-600 dark:text-slate-300">
                    {synthesis.researchGaps.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {isArabic ? 'المحاور الرئيسية' : 'Key Themes'}
                  </div>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-600 dark:text-slate-300">
                    {synthesis.keyThemes.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {synthesis.interestingFindings && synthesis.interestingFindings.length > 0 && (
                <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 p-4 space-y-1.5">
                  <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                    <span>{isArabic ? 'نتائج واكتشافات مثيرة للاهتمام من الموضوع' : 'Interesting & Novel Findings from Topic'}</span>
                  </div>
                  <ul className="space-y-1 list-disc list-inside text-slate-700 dark:text-slate-200">
                    {synthesis.interestingFindings.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}

              {synthesis.paperComparisons.length > 0 && (
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
                  <div className="bg-slate-50 dark:bg-slate-900 px-4 py-2.5 font-bold text-slate-800 dark:text-slate-200">
                    {isArabic ? 'جدول مقارنة الدراسات' : 'Paper Comparison Matrix'}
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {synthesis.paperComparisons.map((c, idx) => (
                      <div key={idx} className="p-3.5 space-y-1">
                        <div className="font-bold text-slate-900 dark:text-white">{c.title}</div>
                        <div className="text-slate-600 dark:text-slate-300">
                          <strong>{isArabic ? 'المنهج:' : 'Method:'}</strong> {c.method} ·{' '}
                          <strong>{isArabic ? 'النتيجة:' : 'Finding:'}</strong> {c.finding}
                        </div>
                        <div className="text-amber-700 dark:text-amber-400">
                          <strong>{isArabic ? 'القصور/الفجوة:' : 'Limitation:'}</strong> {c.limitation}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
                <div className="font-bold text-slate-900 dark:text-white">
                  {isArabic ? 'ملخص المراجعة الأدبية' : 'Synthesis Summary'}
                </div>
                <p className="text-slate-600 dark:text-slate-300">{synthesis.synthesisSummary}</p>
              </div>

              <div className="flex justify-end pt-2">
                <Link
                  href="/agents/methodology"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
                >
                  <span>{isArabic ? 'الانتقال للوكيل 3: تصميم التجارب' : 'Continue to Agent 3: Experiment Design'}</span>
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
