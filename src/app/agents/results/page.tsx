'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { ActiveProjectBanner } from '@/components/academic/ActiveProjectBanner';
import { StoredProject, StoredResultsAnalysis } from '@/lib/server/storage';
import { patchCachedProject } from '@/lib/client/project-cache';
import {
  BarChart3,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

export default function Agent5ResultsPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);
  const [targetLanguage, setTargetLanguage] = useState<'ar' | 'en'>(isArabic ? 'ar' : 'en');
  const [results, setResults] = useState<StoredResultsAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setTargetLanguage(isArabic ? 'ar' : 'en');
  }, [isArabic]);

  const handleProjectSelect = (project: StoredProject) => {
    setActiveProject(project);
    if (project.preferredLanguage) setTargetLanguage(project.preferredLanguage);
    if (project.resultsAnalysis) setResults(project.resultsAnalysis);
  };

  const handleAnalyzeResults = async () => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    setSavedSuccess(false);

    try {
      const res = await fetch('/api/agents/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject?.id,
          topic: activeProject?.proposal?.title || activeProject?.title,
          problemStatement:
            activeProject?.literatureSynthesis?.refinedProblemStatement ||
            activeProject?.proposal?.problemStatement,
          questions: activeProject?.proposal?.questions,
          experimentLogs: activeProject?.experimentLogs,
          datasets: activeProject?.datasets,
          language: targetLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Could not analyze results.');
        return;
      }

      setResults(data.resultsAnalysis);
      if (activeProject?.id) {
        patchCachedProject(activeProject.id, { resultsAnalysis: data.resultsAnalysis });
      }
      setSavedSuccess(true);
    } catch {
      setErrorMsg(isArabic ? 'خطأ في الاتصال بالخادم.' : 'Network error during results analysis.');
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
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0">
            <BarChart3 className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/60 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:text-emerald-200">
                Agent 5 of 6
              </span>
              <span className="text-xs text-slate-400">
                {isArabic ? 'الخطوة الخامسة' : 'Step 5 · Results Analysis'}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
              {isArabic ? 'تحليل النتائج واستخلاص الاستنتاجات' : 'Analyze Results & Answer Research Questions'}
            </h1>
            <p className="mt-1 text-xs text-slate-500 max-w-2xl">
              {isArabic
                ? 'يسحب سجلات التجارب من الوكيل 4 والبيانات المرفوعة ليحلل النتائج ويربطها بأسئلة البحث.'
                : 'Pulls your experiment logs from Agent 4 & datasets from Agent 3 to interpret findings and answer your research questions.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAnalyzeResults}
          disabled={isAnalyzing}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 py-3 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-md disabled:opacity-50 shrink-0"
        >
          {isAnalyzing ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          <span>{isAnalyzing ? (isArabic ? 'جاري التحليل...' : 'Analyzing Results...') : (isArabic ? 'تحليل النتائج الآن' : 'Analyze Experiment Results')}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {isArabic ? 'تقرير تحليل النتائج' : 'Results Interpretation & Findings'}
          </h2>
          {savedSuccess && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{isArabic ? 'تم الحفظ' : 'Saved to Project'}</span>
            </span>
          )}
        </div>

        {!results ? (
          <div className="py-14 text-center space-y-2 text-slate-400">
            <BarChart3 className="h-10 w-10 mx-auto text-emerald-500/40" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              {isArabic ? 'اضغط "تحليل النتائج الآن" لتفسير نتائج تجاربك' : 'Click "Analyze Experiment Results" to synthesize your findings'}
            </p>
          </div>
        ) : (
          <div className="space-y-4 text-xs leading-relaxed">
            <div className="rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-1.5">
              <div className="font-bold text-emerald-900 dark:text-emerald-200">
                {isArabic ? 'الملخص التنفيذي للنتائج' : 'Executive Results Summary'}
              </div>
              <p className="text-slate-700 dark:text-slate-200">{results.executiveSummary}</p>
            </div>

            {results.answeredQuestions.length > 0 && (
              <div className="space-y-2">
                <div className="font-bold text-slate-900 dark:text-white">
                  {isArabic ? 'الإجابة على أسئلة البحث' : 'Research Questions Answered'}
                </div>
                {results.answeredQuestions.map((aq, idx) => (
                  <div key={idx} className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">{aq.question}</span>
                      <span className="rounded-full bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 shrink-0">
                        {aq.hypothesisStatus}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{aq.finding}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
                <div className="font-bold text-slate-900 dark:text-white">
                  {isArabic ? 'الاستنتاجات الرئيسية' : 'Key Insights'}
                </div>
                <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-300">
                  {results.keyInsights.map((k, i) => (
                    <li key={i}>{k}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
                <div className="font-bold text-slate-900 dark:text-white">
                  {isArabic ? 'المحددات والتوصيات' : 'Limitations'}
                </div>
                <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-300">
                  {results.limitations.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Link
                href="/agents/paper-compiler"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <span>{isArabic ? 'الانتقال للوكيل 6: التنسيق الجامعي والنشر' : 'Continue to Agent 6: University Format & Publishing'}</span>
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
