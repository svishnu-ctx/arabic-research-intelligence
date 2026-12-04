'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { ActiveProjectBanner } from '@/components/academic/ActiveProjectBanner';
import { StoredDatasetAnalysis, StoredExperimentDesign, StoredProject } from '@/lib/server/storage';
import { patchCachedProject } from '@/lib/client/project-cache';
import {
  LineChart,
  Cpu,
  Wrench,
  Upload,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  FileSpreadsheet,
  Compass,
} from 'lucide-react';

interface ExperimentOption {
  title: string;
  track: 'software' | 'hardware';
  researchType: string;
  pros: string;
  cons: string;
  feasibility: string;
  recommended: boolean;
}

interface ExperimentRecommendation {
  problemBreakdown: string;
  recommendedTrack: 'software' | 'hardware';
  recommendedResearchType: string;
  decisionReason: string;
  options: ExperimentOption[];
}

export default function Agent3ExperimentDesignPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);
  const [track, setTrack] = useState<'software' | 'hardware'>('software');
  const [researchType, setResearchType] = useState<'Quantitative' | 'Qualitative' | 'Mixed-Methods'>('Quantitative');
  const [targetLanguage, setTargetLanguage] = useState<'ar' | 'en'>(isArabic ? 'ar' : 'en');
  const [topic, setTopic] = useState('');
  const [problemStatement, setProblemStatement] = useState('');

  const [recommendation, setRecommendation] = useState<ExperimentRecommendation | null>(null);
  const [isRecommending, setIsRecommending] = useState(false);

  const [experimentDesign, setExperimentDesign] = useState<StoredExperimentDesign | null>(null);
  const [datasets, setDatasets] = useState<StoredDatasetAnalysis[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setTargetLanguage(isArabic ? 'ar' : 'en');
  }, [isArabic]);

  const handleProjectSelect = (project: StoredProject) => {
    setActiveProject(project);
    setTopic(project.proposal?.title || project.title || '');
    setProblemStatement(
      project.literatureSynthesis?.refinedProblemStatement ||
        project.proposal?.problemStatement ||
        project.description ||
        ''
    );
    if (project.preferredLanguage) setTargetLanguage(project.preferredLanguage);
    if (project.experimentDesign) {
      setExperimentDesign(project.experimentDesign);
      setTrack(project.experimentDesign.track);
    }
    if (Array.isArray(project.datasets)) {
      setDatasets(project.datasets);
    }
  };

  const handleDecideExperiment = async () => {
    if (!topic.trim() && !problemStatement.trim()) return;
    setIsRecommending(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/agents/methodology', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'recommend',
          projectId: activeProject?.id,
          topic: topic || problemStatement,
          problemStatement: problemStatement || topic,
          language: targetLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Could not analyze problem statement.');
        return;
      }
      setRecommendation(data.recommendation);
      if (data.recommendation?.recommendedTrack) {
        setTrack(data.recommendation.recommendedTrack);
      }
      const rType = String(data.recommendation?.recommendedResearchType || '');
      if (rType.toLowerCase().includes('qual')) setResearchType('Qualitative');
      else if (rType.toLowerCase().includes('mix')) setResearchType('Mixed-Methods');
      else setResearchType('Quantitative');
    } catch {
      setErrorMsg(isArabic ? 'خطأ في الاتصال بالخادم.' : 'Network error while recommending experiment.');
    } finally {
      setIsRecommending(false);
    }
  };

  const runDesignGeneration = async (
    chosenTrack: 'software' | 'hardware',
    chosenType: 'Quantitative' | 'Qualitative' | 'Mixed-Methods',
    selectedOption?: string
  ) => {
    if (!topic.trim() && !problemStatement.trim()) return;
    setIsGenerating(true);
    setErrorMsg(null);
    setSavedSuccess(false);

    try {
      const res = await fetch('/api/agents/methodology', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'design',
          projectId: activeProject?.id,
          track: chosenTrack,
          researchType: chosenType,
          topic: topic || problemStatement,
          problemStatement: problemStatement || topic,
          selectedOption,
          language: targetLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Could not generate experiment design.');
        return;
      }

      setExperimentDesign(data.experimentDesign);
      if (activeProject?.id) {
        patchCachedProject(activeProject.id, {
          experimentDesign: data.experimentDesign,
          methodology: data.methodology,
        });
      }
      setSavedSuccess(true);
    } catch {
      setErrorMsg(isArabic ? 'خطأ في الاتصال بالخادم.' : 'Network error while designing experiment.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    await runDesignGeneration(track, researchType);
  };

  const handleDatasetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (activeProject?.id) formData.append('projectId', activeProject.id);

      const res = await fetch('/api/datasets/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Dataset upload failed.');
        return;
      }

      const analysis: StoredDatasetAnalysis = data.analysis || data.dataset;
      if (analysis) {
        const next = [analysis, ...datasets];
        setDatasets(next);
        if (activeProject?.id) {
          patchCachedProject(activeProject.id, { datasets: next });
        }
      }
    } catch {
      setErrorMsg(isArabic ? 'تعذر رفع ملف البيانات.' : 'Could not upload dataset.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12" dir={direction}>
      <ActiveProjectBanner activeProjectId={activeProject?.id} onProjectSelect={handleProjectSelect} />

      {/* Header */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 shrink-0">
            <LineChart className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-purple-100 dark:bg-purple-900/60 px-2.5 py-0.5 text-[10px] font-extrabold text-purple-800 dark:text-purple-200">
                Agent 3 of 6
              </span>
              <span className="text-xs text-slate-400">
                {isArabic ? 'الخطوة الثالثة' : 'Step 3 · Experiment Decision & Design'}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
              {isArabic ? 'اختيار وتصميم التجارب (برمجي داخلي أو عملي/رفع بيانات)' : 'Decide & Design Experiments (Software or Hardware Upload)'}
            </h1>
            <p className="mt-1 text-xs text-slate-500 max-w-2xl">
              {isArabic
                ? 'للمشكلات المعقدة: يحلل الوكيل بيان المشكلة ويقترح أفضل تجربة مع الأسباب، ثم يصممها برمجياً أو عبر رفع البيانات.'
                : 'For complex problem statements: AI recommends the best experiment & explains why, then builds the Software (internal) or Hardware (data upload) blueprint.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDecideExperiment}
          disabled={isRecommending || (!topic.trim() && !problemStatement.trim())}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-purple-700 px-5 py-3 text-xs font-bold text-white hover:bg-purple-800 transition shadow-md disabled:opacity-50 shrink-0"
        >
          {isRecommending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Compass className="h-4 w-4" />}
          <span>
            {isRecommending
              ? (isArabic ? 'جاري تحليل المشكلة...' : 'Analyzing Problem...')
              : (isArabic ? 'اقترح أفضل تجربة تلقائياً' : 'Auto-Decide Best Experiment')}
          </span>
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* AI Experiment Decision Advisor Results */}
      {recommendation && (
        <div className="rounded-3xl border border-purple-200 dark:border-purple-900/50 bg-purple-50/40 dark:bg-purple-950/20 p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-purple-900 dark:text-purple-200 flex items-center gap-2">
              <Compass className="h-4 w-4 text-purple-600" />
              <span>{isArabic ? 'توصية الوكيل لاختيار التجربة' : 'AI Experiment Decision Analysis'}</span>
            </h2>
            <span className="rounded-full bg-purple-700 px-3 py-0.5 text-[11px] font-bold text-white">
              {recommendation.recommendedTrack === 'software'
                ? (isArabic ? 'الموصى به: مسار برمجي' : 'Recommended: Software / AI')
                : (isArabic ? 'الموصى به: مسار عملي / أجهزة' : 'Recommended: Hardware / Data Upload')}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-purple-100 dark:border-purple-900/40 p-4 space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                {isArabic ? 'تحليل تعقيد المشكلة' : 'Complex Problem Breakdown'}
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{recommendation.problemBreakdown}</p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-purple-100 dark:border-purple-900/40 p-4 space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                {isArabic ? 'لماذا هذه التجربة؟' : 'Why This Experiment Fits Best'}
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{recommendation.decisionReason}</p>
            </div>
          </div>

          {recommendation.options.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {recommendation.options.map((opt, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl border p-4 bg-white dark:bg-slate-900 text-xs space-y-2 flex flex-col justify-between ${
                    opt.recommended ? 'border-purple-500 shadow-sm' : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase text-purple-700">
                        {opt.track === 'software' ? 'Software' : 'Hardware'} · {opt.researchType}
                      </span>
                      {opt.recommended && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          {isArabic ? 'الأفضل' : 'Best Fit'}
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white">{opt.title}</div>
                    <div className="text-slate-600 dark:text-slate-300"><strong>+</strong> {opt.pros}</div>
                    <div className="text-slate-500"><strong>–</strong> {opt.cons}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const nextType: 'Quantitative' | 'Qualitative' | 'Mixed-Methods' =
                        opt.researchType.toLowerCase().includes('qual')
                          ? 'Qualitative'
                          : opt.researchType.toLowerCase().includes('mix')
                          ? 'Mixed-Methods'
                          : 'Quantitative';
                      setTrack(opt.track);
                      setResearchType(nextType);
                      runDesignGeneration(opt.track, nextType, opt.title);
                    }}
                    className="w-full rounded-xl bg-purple-700 hover:bg-purple-800 text-white py-2 font-bold text-[11px] transition"
                  >
                    {isArabic ? 'اعتماد وتصميم هذه التجربة' : 'Select & Design Experiment'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Track Switcher + Problem Input + Data Upload */}
        <form
          onSubmit={handleGenerateDesign}
          className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4 h-fit"
        >
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              {isArabic ? 'بيان المشكلة البحثية' : 'Problem Statement'}
            </label>
            <textarea
              rows={3}
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              placeholder={isArabic ? 'اكتب أو عدّل بيان المشكلة...' : 'Paste or refine your complex problem statement...'}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs focus:border-purple-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              {isArabic ? 'نوع التجربة' : 'Experiment Track'}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTrack('software')}
                className={`flex items-center gap-2 rounded-2xl border p-3 text-xs font-bold transition text-start ${
                  track === 'software'
                    ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/50 text-purple-900 dark:text-purple-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Cpu className="h-4 w-4 shrink-0 text-purple-600" />
                <div>
                  <div>{isArabic ? 'مسار برمجي' : 'Software / AI'}</div>
                  <div className="text-[10px] font-normal text-slate-500">
                    {isArabic ? 'تصميم وتشغيل داخلي' : 'Internal design'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTrack('hardware')}
                className={`flex items-center gap-2 rounded-2xl border p-3 text-xs font-bold transition text-start ${
                  track === 'hardware'
                    ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/50 text-purple-900 dark:text-purple-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Wrench className="h-4 w-4 shrink-0 text-purple-600" />
                <div>
                  <div>{isArabic ? 'أجهزة / أخرى' : 'Hardware / Other'}</div>
                  <div className="text-[10px] font-normal text-slate-500">
                    {isArabic ? 'رفع البيانات' : 'Upload external data'}
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {isArabic ? 'نوع المنهج' : 'Method Type'}
              </label>
              <select
                value={researchType}
                onChange={(e) => setResearchType(e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 text-xs focus:border-purple-600 focus:outline-none"
              >
                <option value="Quantitative">{isArabic ? 'كمي' : 'Quantitative'}</option>
                <option value="Qualitative">{isArabic ? 'نوعي' : 'Qualitative'}</option>
                <option value="Mixed-Methods">{isArabic ? 'مختلط' : 'Mixed-Methods'}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {isArabic ? 'اللغة' : 'Language'}
              </label>
              <select
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value as 'ar' | 'en')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 text-xs focus:border-purple-600 focus:outline-none"
              >
                <option value="ar">العربية</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isGenerating || (!topic.trim() && !problemStatement.trim())}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-purple-700 px-4 py-3 text-xs font-bold text-white hover:bg-purple-800 transition shadow-md disabled:opacity-50"
          >
            {isGenerating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{isGenerating ? (isArabic ? 'جاري التصميم...' : 'Designing Experiment...') : (isArabic ? 'تصميم خطة التجربة' : 'Generate Experiment Design')}</span>
          </button>

          {/* Hardware / External Data Upload Box */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <FileSpreadsheet className="h-4 w-4 text-purple-600" />
                <span>{isArabic ? 'رفع بيانات التجربة (CSV)' : 'Upload Experiment Data (CSV)'}</span>
              </span>
              <span className="text-[10px] text-slate-400">
                {track === 'hardware' ? (isArabic ? 'موصى به' : 'Recommended') : (isArabic ? 'اختياري' : 'Optional')}
              </span>
            </div>

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-purple-300 dark:border-purple-800 bg-purple-50/40 dark:bg-purple-950/20 p-4 text-xs font-semibold text-purple-800 dark:text-purple-300 hover:bg-purple-50 transition">
              <Upload className="h-4 w-4" />
              <span>{isUploading ? (isArabic ? 'جاري الرفع...' : 'Uploading...') : (isArabic ? 'اختر ملف CSV للتحليل' : 'Select CSV Dataset to Upload')}</span>
              <input type="file" accept=".csv,.txt" onChange={handleDatasetUpload} className="hidden" />
            </label>

            {datasets.length > 0 && (
              <div className="space-y-1.5">
                {datasets.map((ds) => (
                  <div key={ds.id} className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 p-2.5 text-[11px]">
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate">{ds.filename}</span>
                    <span className="text-purple-700 font-semibold shrink-0">
                      {ds.rowCount} {isArabic ? 'صف' : 'rows'} · {ds.columnCount} {isArabic ? 'عمود' : 'cols'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>

        {/* Right: Generated Experiment Blueprint */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {isArabic ? 'مخطط التجربة العلمية' : 'Experiment Design Blueprint'}
            </h2>
            {savedSuccess && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{isArabic ? 'تم الحفظ' : 'Saved to Project'}</span>
              </span>
            )}
          </div>

          {!experimentDesign ? (
            <div className="py-14 text-center space-y-2 text-slate-400">
              <LineChart className="h-10 w-10 mx-auto text-purple-500/40" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {isArabic ? 'اضغط "اقترح أفضل تجربة تلقائياً" أو "تصميم خطة التجربة"' : 'Click "Auto-Decide Best Experiment" or "Generate Experiment Design"'}
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-xs leading-relaxed">
              <div className="rounded-2xl border border-purple-100 dark:border-purple-900/40 bg-purple-50/40 dark:bg-purple-950/20 p-4">
                <div className="text-[10px] font-bold uppercase text-purple-700">
                  {experimentDesign.track === 'software'
                    ? (isArabic ? 'تصميم برمجي داخلي' : 'Internal Software / AI Design')
                    : (isArabic ? 'تصميم عملي / أجهزة' : 'Hardware / Field Protocol')}
                </div>
                <h3 className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                  {experimentDesign.experimentTitle}
                </h3>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{experimentDesign.hypothesis}</p>
              </div>

              <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
                <div className="font-bold text-slate-900 dark:text-white">
                  {isArabic ? 'البنية / الإعداد التجريبي' : 'Setup & Architecture'}
                </div>
                <p className="text-slate-600 dark:text-slate-300">{experimentDesign.setupOrArchitecture}</p>
              </div>

              {experimentDesign.softwareSpec && (
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {isArabic ? 'المواصفات البرمجية الداخلية' : 'Internal Software Specifications'}
                  </div>
                  <div><strong>Stack:</strong> {experimentDesign.softwareSpec.stack}</div>
                  <div><strong>Baseline:</strong> {experimentDesign.softwareSpec.baselineModel}</div>
                  <div><strong>Pipeline:</strong> {experimentDesign.softwareSpec.pseudoPipeline}</div>
                </div>
              )}

              {experimentDesign.hardwareSpec && (
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {isArabic ? 'مواصفات الأجهزة والبيانات الميدانية' : 'Hardware & Data Collection Specs'}
                  </div>
                  <div><strong>Equipment / Sample:</strong> {experimentDesign.hardwareSpec.equipmentOrParticipants}</div>
                  <div><strong>Collection Method:</strong> {experimentDesign.hardwareSpec.dataCollectionMethod}</div>
                  <div><strong>Safety & Ethics:</strong> {experimentDesign.hardwareSpec.safetyAndEthics}</div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {isArabic ? 'المقاييس والمتغيرات' : 'Variables & Metrics'}
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-300">
                    {experimentDesign.variablesOrMetrics.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {isArabic ? 'خطوات التنفيذ' : 'Protocol Steps'}
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-slate-600 dark:text-slate-300">
                    {experimentDesign.protocolSteps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Link
                  href="/agents/lab"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-purple-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-purple-800"
                >
                  <span>{isArabic ? 'الانتقال للوكيل 4: المختبر وتنفيذ التجربة' : 'Continue to Agent 4: Lab & Conduct Experiment'}</span>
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
