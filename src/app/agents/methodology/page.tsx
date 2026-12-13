'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { ActiveProjectBanner } from '@/components/academic/ActiveProjectBanner';
import { AgentLoader } from '@/components/agents/AgentLoader';
import {
  StoredDatasetAnalysis,
  StoredExperimentDesign,
  StoredExperimentLog,
  StoredProject,
  StoredResultsAnalysis,
} from '@/lib/server/storage';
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
  FlaskConical,
  BarChart3,
  Play,
  Clock,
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

export default function Agent3ExperimentLabResultsPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);
  const [activeTab, setActiveTab] = useState<'design' | 'lab' | 'results'>('design');
  const [track, setTrack] = useState<'software' | 'hardware'>('software');
  const [researchType, setResearchType] = useState<'Quantitative' | 'Qualitative' | 'Mixed-Methods'>('Quantitative');
  const [targetLanguage, setTargetLanguage] = useState<'ar' | 'en'>(isArabic ? 'ar' : 'en');
  const [topic, setTopic] = useState('');
  const [problemStatement, setProblemStatement] = useState('');

  // Tab 1: Decide & Design
  const [recommendation, setRecommendation] = useState<ExperimentRecommendation | null>(null);
  const [isRecommending, setIsRecommending] = useState(false);
  const [experimentDesign, setExperimentDesign] = useState<StoredExperimentDesign | null>(null);
  const [datasets, setDatasets] = useState<StoredDatasetAnalysis[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Tab 2: Lab & Conduct Experiment
  const [trialName, setTrialName] = useState('Trial #1 — Baseline vs Proposed');
  const [parameters, setParameters] = useState('');
  const [observations, setObservations] = useState('');
  const [logs, setLogs] = useState<StoredExperimentLog[]>([]);
  const [isRunningLab, setIsRunningLab] = useState(false);

  // Tab 3: Analyze Results
  const [results, setResults] = useState<StoredResultsAnalysis | null>(null);
  const [isAnalyzingResults, setIsAnalyzingResults] = useState(false);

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
      if (project.experimentDesign.variablesOrMetrics?.length) {
        setParameters(project.experimentDesign.variablesOrMetrics.join(', '));
      }
    }
    if (Array.isArray(project.datasets)) setDatasets(project.datasets);
    if (Array.isArray(project.experimentLogs)) setLogs(project.experimentLogs);
    if (project.resultsAnalysis) setResults(project.resultsAnalysis);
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
      if (data.experimentDesign?.variablesOrMetrics?.length) {
        setParameters(data.experimentDesign.variablesOrMetrics.join(', '));
      }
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

  const handleRunOrLogTrial = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRunningLab(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/agents/lab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject?.id,
          trialName,
          track,
          parametersOrConditions: parameters,
          observations,
          language: targetLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Could not record experiment trial.');
        return;
      }

      const nextLogs = [data.log, ...logs];
      setLogs(nextLogs);
      if (activeProject?.id) {
        patchCachedProject(activeProject.id, { experimentLogs: nextLogs });
      }
      setTrialName(`Trial #${nextLogs.length + 1}`);
      setObservations('');
    } catch {
      setErrorMsg(isArabic ? 'خطأ في الاتصال بالخادم.' : 'Network error while logging trial.');
    } finally {
      setIsRunningLab(false);
    }
  };

  const handleAnalyzeResults = async () => {
    setIsAnalyzingResults(true);
    setErrorMsg(null);
    setSavedSuccess(false);

    try {
      const res = await fetch('/api/agents/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject?.id,
          topic: topic || activeProject?.title,
          problemStatement,
          questions: activeProject?.proposal?.questions,
          experimentLogs: logs,
          datasets,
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
      setIsAnalyzingResults(false);
    }
  };

  return (
    <div className="space-y-6 pb-12" dir={direction}>
      <ActiveProjectBanner activeProjectId={activeProject?.id} onProjectSelect={handleProjectSelect} />

      {/* Header + 3 Unified Tabs */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0">
              <LineChart className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/60 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:text-emerald-200">
                  Agent 3 of 4
                </span>
                <span className="text-xs text-slate-400">
                  {isArabic ? 'التصميم والتجربة والنتائج' : 'Step 3 · Experiment, Lab & Results'}
                </span>
              </div>
              <h1 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                {isArabic ? 'تقسيم المشكلة وتصميم التجربة والمختبر وتحليل النتائج' : 'Experiment Decision, Lab Execution & Results Analysis'}
              </h1>
              <p className="mt-1 text-xs text-slate-500 max-w-2xl">
                {isArabic
                  ? 'قسّم المشكلة الكبيرة، اختر المسار (برمجي داخلي أو عملي/رفع بيانات)، نفّذ التجربة في المختبر، وحلل النتائج في مكان واحد.'
                  : 'Break down complex problems, design Software or Hardware experiments, run lab trials, and analyze results in one unified workspace.'}
              </p>
            </div>
          </div>

          {activeTab === 'design' && (
            <button
              type="button"
              onClick={handleDecideExperiment}
              disabled={isRecommending || (!topic.trim() && !problemStatement.trim())}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 py-3 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-md disabled:opacity-50 shrink-0"
            >
              {isRecommending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Compass className="h-4 w-4" />}
              <span>
                {isRecommending
                  ? (isArabic ? 'جاري تقسيم المشكلة...' : 'Breaking Down Problem...')
                  : (isArabic ? 'تقسيم المشكلة واختيار التجربة' : 'Break Down & Decide Experiment')}
              </span>
            </button>
          )}
        </div>

        {/* 2 Clean Sub-Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('design')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'design'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>{isArabic ? '1. تقسيم المشكلة وتصميم التجربة' : '1. Decide & Design Experiment'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('results')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'results'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>{isArabic ? `2. رفع النتائج وتحليلها (${datasets.length})` : `2. Upload Results & Analyze (${datasets.length})`}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* TAB 1: DECIDE & DESIGN EXPERIMENT */}
      {activeTab === 'design' && (
        <div className="space-y-6">
          {isRecommending && (
            <AgentLoader
              title={isArabic ? 'جاري تقسيم المشكلة الكبيرة ومقارنة خيارات التجربة...' : 'Breaking down problem statement & comparing experiment options...'}
              subtitle={isArabic ? 'يقوم الذكاء الاصطناعي باختيار المسار الأنسب' : 'AI Decision Advisor is evaluating Software vs. Hardware feasibility'}
              accent="purple"
            />
          )}

          {recommendation && !isRecommending && (
            <div className="rounded-3xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                  <Compass className="h-4 w-4 text-emerald-600" />
                  <span>{isArabic ? 'توصية الوكيل وتقسيم المشكلة' : 'Problem Breakdown & Experiment Decision'}</span>
                </h2>
                <span className="rounded-full bg-emerald-700 px-3 py-0.5 text-[11px] font-bold text-white">
                  {recommendation.recommendedTrack === 'software'
                    ? (isArabic ? 'الموصى به: مسار برمجي' : 'Recommended: Software / AI')
                    : (isArabic ? 'الموصى به: مسار عملي / أجهزة' : 'Recommended: Hardware / Data Upload')}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900/40 p-4 space-y-1">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {isArabic ? 'تقسيم المشكلة إلى أجزاء صغيرة' : 'Smaller Sub-Problems Breakdown'}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">{recommendation.problemBreakdown}</p>
                </div>
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900/40 p-4 space-y-1">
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
                        opt.recommended ? 'border-emerald-500 shadow-sm' : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase text-emerald-700">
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
                        className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2 font-bold text-[11px] transition"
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
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs focus:border-emerald-600 focus:outline-none"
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
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Cpu className="h-4 w-4 shrink-0 text-emerald-600" />
                    <div>
                      <div>{isArabic ? 'مسار برمجي' : 'Software / AI'}</div>
                      <div className="text-[10px] font-normal text-slate-500">
                        {isArabic ? 'تصميم داخلي' : 'Internal design'}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTrack('hardware')}
                    className={`flex items-center gap-2 rounded-2xl border p-3 text-xs font-bold transition text-start ${
                      track === 'hardware'
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Wrench className="h-4 w-4 shrink-0 text-emerald-600" />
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
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 text-xs focus:border-emerald-600 focus:outline-none"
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
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 text-xs focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="ar">العربية</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={isGenerating || (!topic.trim() && !problemStatement.trim())}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-md disabled:opacity-50"
              >
                {isGenerating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span>{isGenerating ? (isArabic ? 'جاري التصميم...' : 'Designing Experiment...') : (isArabic ? 'تصميم خطة التجربة' : 'Generate Experiment Design')}</span>
              </button>
            </form>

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

              {isGenerating ? (
                <AgentLoader
                  title={isArabic ? 'جاري بناء مخطط التجربة والخطوات...' : 'Generating Experiment Blueprint & Protocol...'}
                  subtitle={isArabic ? 'يتم إعداد الفرضية والمقاييس والخطوات' : 'Building hypothesis, setup, variables, and steps'}
                  accent="emerald"
                />
              ) : !experimentDesign ? (
                <div className="py-14 text-center space-y-2 text-slate-400">
                  <LineChart className="h-10 w-10 mx-auto text-emerald-500/40" />
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    {isArabic ? 'اضغط "تقسيم المشكلة" أو "تصميم خطة التجربة"' : 'Click "Break Down & Decide Experiment" or "Generate Experiment Design"'}
                  </p>
                </div>
              ) : (
                <div className="space-y-4 text-xs leading-relaxed">
                  <div className="rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-4">
                    <div className="text-[10px] font-bold uppercase text-emerald-700">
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
                    <button
                      type="button"
                      onClick={() => setActiveTab('lab')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      <span>{isArabic ? 'التالي: المختبر وتنفيذ التجربة' : 'Next: Lab & Conduct Experiment'}</span>
                      <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LAB & CONDUCT EXPERIMENT */}
      {activeTab === 'lab' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleRunOrLogTrial}
            className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4 h-fit"
          >
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {isArabic ? 'تسجيل / تشغيل تجربة جديدة' : 'Run or Log Experiment Trial'}
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {isArabic ? 'اسم التجربة / المحاولة' : 'Trial Name'} *
              </label>
              <input
                type="text"
                required
                value={trialName}
                onChange={(e) => setTrialName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {isArabic ? 'المعاملات / الظروف التجريبية' : 'Parameters / Lab Conditions'}
              </label>
              <input
                type="text"
                value={parameters}
                onChange={(e) => setParameters(e.target.value)}
                placeholder={isArabic ? 'مثال: حجم العينة، درجة الحرارة...' : 'e.g., Learning rate 0.001, 50 epochs...'}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {isArabic ? 'الملاحظات والنتائج الأولية' : 'Observations & Raw Measurements'}
              </label>
              <textarea
                rows={4}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder={isArabic ? 'اكتب ما لاحظته أثناء التنفيذ...' : 'Enter observed outputs or lab readings...'}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 text-xs focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {/* Dataset Upload moved here to Lab / Execution tab */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  <span>{isArabic ? 'رفع بيانات التجربة (CSV)' : 'Upload Experiment Data (CSV)'}</span>
                </span>
              </div>

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 transition">
                <Upload className="h-4 w-4" />
                <span>{isUploading ? (isArabic ? 'جاري الرفع و التحليل...' : 'Uploading & Analyzing CSV...') : (isArabic ? 'اختر ملف CSV للتحليل' : 'Select CSV Dataset to Upload')}</span>
                <input type="file" accept=".csv,.txt" onChange={handleDatasetUpload} className="hidden" />
              </label>

              {datasets.length > 0 && (
                <div className="space-y-1.5">
                  {datasets.map((ds) => (
                    <div key={ds.id} className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 p-2.5 text-[11px]">
                      <span className="font-bold text-slate-800 dark:text-slate-200 truncate">{ds.filename}</span>
                      <span className="text-emerald-700 font-semibold shrink-0">
                        {ds.rowCount} {isArabic ? 'صف' : 'rows'} · {ds.columnCount} {isArabic ? 'عمود' : 'cols'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isRunningLab}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-md disabled:opacity-50"
            >
              {isRunningLab ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              <span>{isRunningLab ? (isArabic ? 'جاري التسجيل...' : 'Executing & Logging...') : (isArabic ? 'تنفيذ وتوثيق التجربة' : 'Execute & Log Trial')}</span>
            </button>
          </form>

          <div className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isArabic ? `سجل التجارب المنفذة (${logs.length})` : `Experiment Execution Logs (${logs.length})`}
              </h2>
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('results')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  <span>{isArabic ? 'التالي: تحليل النتائج' : 'Next: Analyze Results'}</span>
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </button>
              )}
            </div>

            {isRunningLab && (
              <AgentLoader
                title={isArabic ? 'جاري توثيق التجربة والتحقق من القياسات...' : 'Evaluating & Logging Experiment Trial...'}
                subtitle={isArabic ? 'يتم تنظيم الملاحظات وملخص القياسات' : 'Structuring observations & metrics summary'}
                accent="purple"
              />
            )}

            {logs.length === 0 && !isRunningLab ? (
              <div className="py-14 text-center space-y-2 text-slate-400">
                <FlaskConical className="h-10 w-10 mx-auto text-emerald-500/40" />
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  {isArabic ? 'لا توجد تجارب مسجلة بعد' : 'No experiment trials logged yet'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {logs.map((log) => (
                  <div key={log.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold text-slate-900 dark:text-white">{log.trialName}</div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        {log.status === 'Completed' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                        <span>{log.status}</span>
                      </span>
                    </div>
                    <div className="text-slate-500">
                      <strong>{isArabic ? 'المعاملات:' : 'Parameters:'}</strong> {log.parametersOrConditions}
                    </div>
                    <p className="text-slate-700 dark:text-slate-200">{log.observations}</p>
                    <div className="rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 p-2.5 text-emerald-900 dark:text-emerald-200 font-medium">
                      <strong>{isArabic ? 'ملخص القياسات:' : 'Metrics Summary:'}</strong> {log.metricsSummary}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: UPLOAD RESULTS & ANALYZE */}
      {activeTab === 'results' && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isArabic ? 'رفع نتائج التجربة وتحليلها' : 'Upload Experiment Results & Analysis'}
              </h2>
              <p className="text-xs text-slate-500">
                {isArabic
                  ? 'ارفع ملف بيانات التجربة (CSV) ليحلله الذكاء الاصطناعي ويجيب على أسئلة البحث.'
                  : 'Conduct your experiment independently, upload your CSV results here, and let AI synthesize key findings.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAnalyzeResults}
              disabled={isAnalyzingResults}
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-md disabled:opacity-50"
            >
              {isAnalyzingResults ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span>{isAnalyzingResults ? (isArabic ? 'جاري التحليل...' : 'Analyzing Results...') : (isArabic ? 'تحليل النتائج الآن' : 'Analyze Experiment Results')}</span>
            </button>
          </div>

          {/* Direct CSV Results Upload Box */}
          <div className="space-y-2.5">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/25 p-6 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 transition">
              <Upload className="h-5 w-5" />
              <span>
                {isUploading
                  ? (isArabic ? 'جاري الرفع والتحليل...' : 'Uploading & Parsing CSV...')
                  : (isArabic ? 'ارفع ملف نتائج التجربة (CSV أو TXT)' : 'Upload Experiment Results (CSV / TXT)')}
              </span>
              <input type="file" accept=".csv,.txt" onChange={handleDatasetUpload} className="hidden" />
            </label>

            {datasets.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {datasets.map((ds) => (
                  <div key={ds.id} className="flex items-center justify-between rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20 px-3.5 py-2.5 text-xs">
                    <span className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200 truncate">
                      <FileSpreadsheet className="h-4 w-4 text-emerald-700 shrink-0" />
                      <span className="truncate">{ds.filename}</span>
                    </span>
                    <span className="text-emerald-700 font-semibold shrink-0 ms-2">
                      {ds.rowCount} {isArabic ? 'صف' : 'rows'} · {ds.columnCount} {isArabic ? 'عمود' : 'cols'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {isAnalyzingResults ? (
            <AgentLoader
              title={isArabic ? 'جاري تحليل النتائج وربطها بأسئلة البحث...' : 'Analyzing Experiment Results & Key Insights...'}
              subtitle={isArabic ? 'يقوم الذكاء الاصطناعي بتفسير البيانات المرفوعة' : 'Interpreting your uploaded CSV datasets'}
              accent="emerald"
            />
          ) : !results ? (
            <div className="py-14 text-center space-y-2 text-slate-400">
              <BarChart3 className="h-10 w-10 mx-auto text-emerald-500/40" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {isArabic ? 'اضغط "تحليل النتائج الآن" لتفسير نتائج تجاربك' : 'Click "Analyze Experiment Results" to generate your findings'}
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
                    {isArabic ? 'الاستنتاجات والنتائج المثيرة للاهتمام' : 'Key Insights & Findings'}
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-300">
                    {results.keyInsights.map((k, i) => (
                      <li key={i}>{k}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {isArabic ? 'المحددات' : 'Limitations'}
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
                  <span>{isArabic ? 'الانتقال للوكيل 4: التقرير الجامعي والنشر' : 'Continue to Agent 4: University Paper & Publishing'}</span>
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
