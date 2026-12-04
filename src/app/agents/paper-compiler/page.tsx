'use client';

import React, { useState, useEffect } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { ActiveProjectBanner } from '@/components/academic/ActiveProjectBanner';
import { AcademicSubmissionPaper } from '@/components/academic/AcademicSubmissionPaper';
import { StoredCompiledPaper, StoredProject, MOCK_STUDENT_PROFILE } from '@/lib/server/storage';
import { patchCachedProject } from '@/lib/client/project-cache';
import { AgentLoader } from '@/components/agents/AgentLoader';
import {
  Award,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  Clock,
  Printer,
  Download,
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
    { label: isArabic ? 'الوكيل 1: بيان المشكلة والتصميم' : 'Agent 1: Problem & Design', ready: Boolean(activeProject?.proposal?.problemStatement) },
    { label: isArabic ? 'الوكيل 2: تحليل الأبحاث' : 'Agent 2: Paper Analysis', ready: Boolean(activeProject?.literatureSynthesis || (activeProject?.publications?.length || 0) > 0) },
    { label: isArabic ? 'الوكيل 3: التجربة والمختبر والنتائج' : 'Agent 3: Experiment, Lab & Results', ready: Boolean(activeProject?.experimentDesign || (activeProject?.experimentLogs?.length || 0) > 0 || activeProject?.resultsAnalysis) },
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

      const nextCompiled: StoredCompiledPaper = data.compiledPaper;
      setCompiled(nextCompiled);

      // Sync synthesized sections into project chapters so the official University Template renders them seamlessly
      const mappedChapters = (nextCompiled.sections || []).map((sec, idx) => ({
        id: `chap_synth_${idx + 1}`,
        chapterNumber: idx + 1,
        title: sec.heading,
        content: sec.content,
        wordCount: sec.content.split(/\s+/).filter(Boolean).length,
        version: 1,
        updatedAt: nextCompiled.updatedAt,
        reviews: [],
      }));

      const updatedProj: StoredProject = {
        ...activeProject,
        compiledPaper: nextCompiled,
        chapters: mappedChapters.length > 0 ? mappedChapters : activeProject.chapters,
        completionProgress: 100,
      };
      setActiveProject(updatedProj);
      patchCachedProject(activeProject.id, {
        compiledPaper: nextCompiled,
        chapters: updatedProj.chapters,
        completionProgress: 100,
      });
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
    <div className="space-y-6 pb-16" dir={direction}>
      <div className="print:hidden space-y-6">
        <ActiveProjectBanner activeProjectId={activeProject?.id} onProjectSelect={handleProjectSelect} />

        {/* Official Emerald University Compiler Header */}
        <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950 p-6 md:p-8 text-white shadow-xl border border-emerald-800/40 relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-700/60 text-emerald-200 border border-emerald-500/30">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>
                {isArabic
                  ? 'الوكيل 4: مُنسّق ومُخرِج الأوراق الأكاديمية الرسمي'
                  : 'Agent 4 · Official University Submission Compiler'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight font-serif">
              {isArabic ? 'صائغ وثيقة الأطروحة المعتمدة لجامعة الواحة' : 'Al-Waha Formatted Academic Submission Paper'}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
              {isArabic
                ? 'يسترد مخرجات الوكلاء 1 إلى 3 تلقائياً ويحولها إلى ورقة بحثية رسمية معتمدة بشعار جامعة الواحة وصفحة الغلاف والمراجع جاهزة للطباعة.'
                : 'Retrieves saved outputs from Agents 1–3 and compiles them into an official Al-Waha University submission paper with authentic crest, cover page, and APA references.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 relative z-10 shrink-0">
            {compiled && (
              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isArabic ? 'تنزيل Markdown' : 'Download .md'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg transition active:scale-95 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isArabic ? 'طباعة / حفظ كـ PDF' : 'Print Official PDF'}</span>
            </button>
          </div>
        </div>

        {/* Agent 1-5 Retrieval & Output Option Controls */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {isArabic ? 'صيغة التقرير:' : 'Output Option:'}
              </span>
              {[
                { id: 'university_paper', label: isArabic ? 'تقرير جامعة رسمي' : 'University Thesis Report' },
                { id: 'journal_article', label: isArabic ? 'ورقة نشر علمي (Journal)' : 'Journal / Conference Paper' },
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

            <button
              type="button"
              onClick={handleSynthesize}
              disabled={isCompiling || !activeProject}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-md disabled:opacity-50 shrink-0"
            >
              {isCompiling ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span>
                {isCompiling
                  ? (isArabic ? 'جاري التجميع والصياغة...' : 'Synthesizing Agents 1–3...')
                  : (isArabic ? 'تجميع الوكلاء 1-3 وتحديث الوثيقة' : 'Retrieve Agents 1–3 & Synthesize')}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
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

          {compiled && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-4 py-2 text-xs">
              <span className="font-bold text-emerald-900 dark:text-emerald-200">
                {isArabic ? `جاهزية النشر: ${compiled.publishingReadinessScore}%` : `Publishing Readiness Score: ${compiled.publishingReadinessScore}%`}
              </span>
              {compiled.suggestedVenues.length > 0 && (
                <span className="text-slate-600 dark:text-slate-300">
                  <strong>{isArabic ? 'مجلات مقترحة:' : 'Suggested Venues:'}</strong> {compiled.suggestedVenues.join(' · ')}
                </span>
              )}
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs font-semibold text-rose-700 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Official Formatted University Submission Paper (with Crest / Logo & Cover Page) */}
      {isCompiling ? (
        <AgentLoader
          title={isArabic ? 'جاري استرداد مخرجات الوكلاء 1-3 وصياغة التقرير الجامعي...' : 'Retrieving Agents 1–3 & Synthesizing Official University Paper...'}
          subtitle={isArabic ? 'يتم تنسيق الفصول والمراجع بشعار الجامعة' : 'Formatting chapters, findings, and APA references with University Crest'}
          accent="emerald"
        />
      ) : activeProject ? (
        <AcademicSubmissionPaper
          project={activeProject}
          student={MOCK_STUDENT_PROFILE}
          initialLanguage={targetLanguage}
          onProjectUpdate={(updated: StoredProject) => {
            setActiveProject(updated);
            patchCachedProject(updated.id, updated);
          }}
        />
      ) : (
        <div className="p-12 text-center text-slate-500 text-xs">
          {isArabic ? 'لم يتم العثور على مشروع بحثي نشط.' : 'No active research project found. Create a project first.'}
        </div>
      )}
    </div>
  );
}
