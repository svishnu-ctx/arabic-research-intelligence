'use client';

import React, { useState, useEffect } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { ActiveProjectBanner } from '@/components/academic/ActiveProjectBanner';
import { StoredCompiledPaper, StoredProject } from '@/lib/server/storage';
import { patchCachedProject } from '@/lib/client/project-cache';
import {
  Award,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  Clock,
  Printer,
  Download,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';

export default function Agent6PaperCompilerPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);
  const [reportType, setReportType] = useState<'university_paper' | 'journal_article' | 'executive_summary'>('university_paper');
  const [targetLanguage, setTargetLanguage] = useState<'ar' | 'en'>(isArabic ? 'ar' : 'en');
  const [compiled, setCompiled] = useState<StoredCompiledPaper | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setTargetLanguage(isArabic ? 'ar' : 'en');
  }, [isArabic]);

  const handleProjectSelect = (project: StoredProject) => {
    setActiveProject(project);
    if (project.preferredLanguage) setTargetLanguage(project.preferredLanguage);
    if (project.compiledPaper) {
      setCompiled(project.compiledPaper);
      setReportType(project.compiledPaper.reportType);
    }
  };

  const readinessChecks = [
    { label: isArabic ? 'الوكيل 1: بيان المشكلة' : 'Agent 1: Problem Statement', ready: Boolean(activeProject?.proposal?.problemStatement) },
    { label: isArabic ? 'الوكيل 2: تحليل الأبحاث' : 'Agent 2: Paper Analysis', ready: Boolean(activeProject?.literatureSynthesis || (activeProject?.publications?.length || 0) > 0) },
    { label: isArabic ? 'الوكيل 3: تصميم التجربة' : 'Agent 3: Experiment Design', ready: Boolean(activeProject?.experimentDesign || activeProject?.methodology) },
    { label: isArabic ? 'الوكيل 4: سجل المختبر' : 'Agent 4: Lab Logs', ready: (activeProject?.experimentLogs?.length || 0) > 0 },
    { label: isArabic ? 'الوكيل 5: تحليل النتائج' : 'Agent 5: Results Analysis', ready: Boolean(activeProject?.resultsAnalysis) },
  ];

  const handleSynthesize = async () => {
    if (!activeProject) return;
    setIsCompiling(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/agents/paper-compiler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject.id,
          projectSnapshot: activeProject,
          reportType,
          language: targetLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Could not synthesize report.');
        return;
      }

      setCompiled(data.compiledPaper);
      patchCachedProject(activeProject.id, { compiledPaper: data.compiledPaper });
    } catch {
      setErrorMsg(isArabic ? 'خطأ في الاتصال بالخادم.' : 'Network error during report synthesis.');
    } finally {
      setIsCompiling(false);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!compiled) return;
    const refs = (activeProject?.publications || [])
      .map((p, i) => `${i + 1}. ${p.authors || 'Author'} (${p.year || 'n.d.'}). ${p.title}. ${p.url || ''}`)
      .join('\n');

    const md = `# ${compiled.title}\n\n## Abstract\n${compiled.abstract}\n\n${compiled.sections
      .map((s) => `## ${s.heading}\n${s.content}`)
      .join('\n\n')}\n\n## References\n${refs || 'No saved references.'}\n`;

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${compiled.title.slice(0, 40).replace(/\s+/g, '_')}_Report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-12" dir={direction}>
      <ActiveProjectBanner activeProjectId={activeProject?.id} onProjectSelect={handleProjectSelect} />

      {/* Header */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/60 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:text-emerald-200">
                  Agent 6 of 6
                </span>
                <span className="text-xs text-slate-400">
                  {isArabic ? 'الخطوة النهائية' : 'Step 6 · University Format & Publishing'}
                </span>
              </div>
              <h1 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                {isArabic ? 'التنسيق الجامعي وتجميع التقرير النهائي من الوكلاء 1-5' : 'University Format & Publishing Synthesizer'}
              </h1>
              <p className="mt-1 text-xs text-slate-500 max-w-2xl">
                {isArabic
                  ? 'يسترد مخرجات الوكلاء 1 إلى 5 المحفوظة تلقائياً ويصيغها في تقرير جامعي متكامل أو ورقة علمية جاهزة للنشر.'
                  : 'Automatically retrieves saved responses from Agents 1–5 and synthesizes them into your chosen University Report or Journal format.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSynthesize}
            disabled={isCompiling || !activeProject}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 py-3 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-md disabled:opacity-50 shrink-0"
          >
            {isCompiling ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>
              {isCompiling
                ? (isArabic ? 'جاري التجميع والصياغة...' : 'Synthesizing Agents 1–5...')
                : (isArabic ? 'تجميع الوكلاء 1-5 وبناء التقرير' : 'Retrieve & Synthesize Report')}
            </span>
          </button>
        </div>

        {/* Saved Agents 1-5 Retrieval Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          {readinessChecks.map((chk, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-2 rounded-xl border p-2.5 text-[11px] font-semibold ${
                chk.ready
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500'
              }`}
            >
              {chk.ready ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> : <Clock className="h-3.5 w-3.5 shrink-0" />}
              <span className="truncate">{chk.label}</span>
            </div>
          ))}
        </div>

        {/* Output Format Options */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {isArabic ? 'صيغة التقرير:' : 'Output Option:'}
          </span>
          {[
            { id: 'university_paper', label: isArabic ? 'تقرير جامعة رسمي' : 'University Thesis Report' },
            { id: 'journal_article', label: isArabic ? 'ورقة نشر علمي (IEEE/Journal)' : 'Journal / Conference Paper' },
            { id: 'executive_summary', label: isArabic ? 'ملخص تنفيذي للمناقشة' : 'Executive Defense Brief' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setReportType(opt.id as any)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                reportType === opt.id
                  ? 'bg-emerald-700 text-white'
                  : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Compiled Output */}
      {compiled && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <div className="text-[11px] font-bold uppercase text-emerald-700">
                {isArabic ? `جاهزية النشر: ${compiled.publishingReadinessScore}%` : `Publishing Readiness: ${compiled.publishingReadinessScore}%`}
              </div>
              <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">{compiled.title}</h2>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isArabic ? 'تنزيل Markdown' : 'Download .md'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-white dark:text-slate-900"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{isArabic ? 'طباعة / PDF' : 'Print / Save PDF'}</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-1.5 text-xs leading-relaxed">
            <div className="font-bold text-emerald-900 dark:text-emerald-200">
              {isArabic ? 'الملخص (Abstract)' : 'Abstract'}
            </div>
            <p className="text-slate-700 dark:text-slate-200">{compiled.abstract}</p>
          </div>

          <div className="space-y-4">
            {compiled.sections.map((sec, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-100 dark:border-slate-800 p-5 space-y-2">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{sec.heading}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {sec.content}
                </p>
              </div>
            ))}
          </div>

          {/* Saved References with Clickable DOIs */}
          {(activeProject?.publications?.length || 0) > 0 && (
            <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-5 space-y-2.5">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {isArabic ? 'قائمة المراجع العلمية (References)' : 'Verified References'}
              </h3>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {activeProject?.publications?.map((pub, i) => (
                  <li key={pub.id || i} className="flex items-start justify-between gap-2">
                    <span>
                      [{i + 1}] {pub.authors} ({pub.year || 'n.d.'}). <strong>{pub.title}</strong>.
                    </span>
                    {pub.url && (
                      <a
                        href={pub.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-700 hover:underline inline-flex items-center gap-1 shrink-0"
                      >
                        <span>DOI</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {compiled.suggestedVenues.length > 0 && (
            <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 text-xs space-y-1.5">
              <div className="font-bold text-slate-900 dark:text-white">
                {isArabic ? 'مجلات ومؤتمرات مقترحة للنشر' : 'Suggested Publishing Venues'}
              </div>
              <div className="flex flex-wrap gap-2">
                {compiled.suggestedVenues.map((v, i) => (
                  <span key={i} className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 font-semibold text-slate-700 dark:text-slate-300">
                    {v}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
