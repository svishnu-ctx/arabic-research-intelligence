'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import {
  Lightbulb,
  Sparkles,
  Save,
  CheckCircle2,
  RefreshCw,
  BookOpen,
  Compass,
  ExternalLink,
  BookmarkPlus,
  BookmarkCheck,
  ArrowRight,
  Bot,
  Sliders,
  ListOrdered,
  HelpCircle,
} from 'lucide-react';
import AgentChatInterface from '@/components/agents/AgentChatInterface';
import { AgentLoader } from '@/components/agents/AgentLoader';
import { ActiveProjectBanner } from '@/components/academic/ActiveProjectBanner';
import { StoredProject, StoredPublication } from '@/lib/server/storage';
import { patchCachedProject } from '@/lib/client/project-cache';

interface ProposalData {
  title: string;
  background: string;
  problemStatement: string;
  objectives: string[];
  questions: string[];
  hypotheses?: string[];
  scopeAndLimitations: string;
  expectedContribution: string;
  suggestedNextSteps: string;
}

interface SourceItem {
  index: number;
  title: string;
  year?: number;
  url: string;
}

export default function Agent1ProposalPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);
  const [field, setField] = useState('Computer Science & AI');
  const [academicLevel, setAcademicLevel] = useState<'Undergraduate' | 'Masters' | 'PhD'>('Masters');
  const [initialIdea, setInitialIdea] = useState('');
  const [targetLanguage, setTargetLanguage] = useState<'ar' | 'en'>(isArabic ? 'ar' : 'en');
  const isOutputAr = targetLanguage === 'ar';
  const [viewMode, setViewMode] = useState<'FORM' | 'CHAT'>('FORM');
  const [activeTab, setActiveTab] = useState<'problem' | 'papers' | 'design'>('problem');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [proposal, setProposal] = useState<ProposalData | null>(null);
  const [sources, setSources] = useState<SourceItem[]>([]);
  const [savedUrls, setSavedUrls] = useState<Set<string>>(new Set());

  useEffect(() => {
    setTargetLanguage(isArabic ? 'ar' : 'en');
  }, [isArabic]);

  const toText = (val: unknown): string => {
    if (val === null || val === undefined) return '';
    if (typeof val === 'string') return val;
    if (Array.isArray(val)) return val.map(toText).filter(Boolean).join('. ');
    if (typeof val === 'object') return Object.values(val as Record<string, unknown>).map(toText).filter(Boolean).join(' — ');
    return String(val);
  };

  const handleProjectSelect = (project: StoredProject) => {
    setActiveProject(project);
    if (project.researchField) setField(project.researchField);
    if (project.academicLevel) setAcademicLevel(project.academicLevel);
    if (project.preferredLanguage) setTargetLanguage(project.preferredLanguage);
    if (project.description || project.title) {
      setInitialIdea(project.description || project.title);
    }
    if (project.proposal && (project.proposal.title || project.proposal.problemStatement)) {
      setProposal({
        title: project.proposal.title || project.title,
        background: project.proposal.background || '',
        problemStatement: project.proposal.problemStatement || '',
        objectives: Array.isArray(project.proposal.objectives) ? project.proposal.objectives : [],
        questions: Array.isArray(project.proposal.questions) ? project.proposal.questions : [],
        hypotheses: Array.isArray(project.proposal.hypotheses) ? project.proposal.hypotheses : [],
        scopeAndLimitations: project.proposal.scopeAndLimitations || '',
        expectedContribution: project.proposal.expectedContribution || '',
        suggestedNextSteps: project.proposal.suggestedNextSteps || '',
      });
    }
    if (Array.isArray(project.publications) && project.publications.length > 0) {
      setSavedUrls(new Set(project.publications.map((p) => p.url || p.title)));
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initialIdea.trim()) return;
    setIsGenerating(true);
    setErrorMsg(null);
    setSavedSuccess(false);

    try {
      const res = await fetch('/api/agents/proposal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject?.id,
          field,
          level: academicLevel,
          interests: field,
          idea: initialIdea.trim(),
          language: targetLanguage,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Failed to generate research foundation.');
        return;
      }

      const raw = data.proposal || {};
      const parsed: ProposalData = {
        title: toText(raw.title) || initialIdea.trim(),
        background: toText(raw.background),
        problemStatement: toText(raw.problemStatement),
        objectives: Array.isArray(raw.objectives) ? raw.objectives.map(toText) : [],
        questions: Array.isArray(raw.questions || raw.researchQuestions)
          ? (raw.questions || raw.researchQuestions).map(toText)
          : [],
        hypotheses: Array.isArray(raw.hypotheses) ? raw.hypotheses.map(toText) : [],
        scopeAndLimitations: toText(raw.scopeAndLimitations),
        expectedContribution: toText(raw.expectedContribution || raw.potentialContributions),
        suggestedNextSteps: toText(raw.suggestedNextSteps),
      };

      setProposal(parsed);
      setSources(Array.isArray(data.sources) ? data.sources : []);

      if (activeProject?.id) {
        patchCachedProject(activeProject.id, {
          proposal: {
            id: `prop_${Date.now()}`,
            ...parsed,
            updatedAt: new Date().toISOString(),
          },
        });
      }
      setSavedSuccess(true);
    } catch {
      setErrorMsg(isArabic ? 'حدث خطأ أثناء الاتصال بالخادم.' : 'Network error while generating.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveProposal = async () => {
    if (!proposal || !activeProject?.id) return;
    setIsSaving(true);
    try {
      const storedProposal = {
        id: `prop_${Date.now()}`,
        ...proposal,
        updatedAt: new Date().toISOString(),
      };
      await fetch(`/api/research-projects/${activeProject.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposal: storedProposal }),
      });
      patchCachedProject(activeProject.id, { proposal: storedProposal });
      setSavedSuccess(true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleSavePaper = async (src: SourceItem) => {
    if (!activeProject?.id) return;
    const key = src.url || src.title;
    if (savedUrls.has(key)) return;

    const newPub: StoredPublication = {
      id: `pub_${Date.now()}_${src.index}`,
      title: src.title,
      authors: 'OpenAlex / Crossref Indexed Author(s)',
      year: src.year,
      url: src.url,
      doi: src.url.includes('doi.org/') ? src.url.split('doi.org/')[1] : undefined,
      source: 'openalex',
      savedAt: new Date().toISOString(),
    };

    const existingPubs = Array.isArray(activeProject.publications) ? activeProject.publications : [];
    const updatedPubs = [newPub, ...existingPubs];

    await fetch(`/api/research-projects/${activeProject.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publications: updatedPubs }),
    }).catch(() => {});

    patchCachedProject(activeProject.id, { publications: updatedPubs });
    setActiveProject((prev) => (prev ? { ...prev, publications: updatedPubs } : prev));
    setSavedUrls((prev) => new Set(prev).add(key));
  };

  return (
    <div className="space-y-6 pb-12" dir={direction}>
      <ActiveProjectBanner
        activeProjectId={activeProject?.id}
        onProjectSelect={handleProjectSelect}
      />

      {/* Agent 1 Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0">
            <Lightbulb className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/60 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:text-emerald-200">
                Agent 1 of 6
              </span>
              <span className="text-xs text-slate-400">
                {isArabic ? 'الخطوة الأولى' : 'Step 1 · Foundation'}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
              {isArabic ? 'بيان المشكلة والأبحاث الحديثة وتصميم البحث' : 'Problem Statement, Recent Papers & Research Design'}
            </h1>
            <p className="mt-1 text-xs text-slate-500 max-w-2xl">
              {isArabic
                ? 'حوّل فكرتك الأولية إلى بيان مشكلة واضح، مدعوم بأبحاث حديثة حقيقية، مع تصميم مبدئي لخطة البحث.'
                : 'Turn your rough idea into a clear Problem Statement backed by real recent papers and an initial Research Design.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('FORM')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              viewMode === 'FORM'
                ? 'bg-emerald-700 text-white'
                : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>{isArabic ? 'النموذج' : 'Workspace'}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('CHAT')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              viewMode === 'CHAT'
                ? 'bg-emerald-700 text-white'
                : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Bot className="h-3.5 w-3.5" />
            <span>{isArabic ? 'محادثة ذكية' : 'AI Chat'}</span>
          </button>
        </div>
      </div>

      {viewMode === 'CHAT' ? (
        <AgentChatInterface
          agentType="proposal"
          agentNameAr="الوكيل 1: بيان المشكلة وتصميم البحث"
          agentNameEn="Agent 1: Problem Statement & Design"
          agentRoleAr="صياغة المشكلة البحثية وتصميم خطة البحث"
          agentRoleEn="Problem Statement & Initial Research Design"
          initialGreetingAr="مرحباً! اكتب فكرتك البحثية وسأساعدك في صياغة بيان المشكلة وتصميم البحث."
          initialGreetingEn="Hello! Share your research idea and I will help you refine your Problem Statement and Research Design."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Panel: Simple Student Input */}
          <form
            onSubmit={handleGenerate}
            className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4 h-fit"
          >
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              <span>{isArabic ? 'فكرة مشروعك' : 'Your Research Idea'}</span>
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {isArabic ? 'ما المشكلة التي تريد حلها؟' : 'What problem do you want to solve?'} *
              </label>
              <textarea
                rows={4}
                required
                value={initialIdea}
                onChange={(e) => setInitialIdea(e.target.value)}
                placeholder={
                  isArabic
                    ? 'اكتب فكرتك بكلمات بسيطة...'
                    : 'Describe your idea in simple words (e.g., Detecting solar panel dust accumulation using AI in Saudi Arabia)...'
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 text-xs text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {isArabic ? 'المجال' : 'Field'}
                </label>
                <input
                  type="text"
                  value={field}
                  onChange={(e) => setField(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 text-xs text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {isArabic ? 'اللغة' : 'Language'}
                </label>
                <select
                  value={targetLanguage}
                  onChange={(e) => setTargetLanguage(e.target.value as 'ar' | 'en')}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 text-xs text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                >
                  <option value="ar">العربية (Arabic)</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isGenerating}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-md disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>{isArabic ? 'جاري التحليل والبحث...' : 'Generating Plan & Finding Papers...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>{isArabic ? 'توليد خطة الوكيل 1' : 'Generate Agent 1 Foundation'}</span>
                </>
              )}
            </button>
          </form>

          {/* Right Panel: 3 Clean Tabs */}
          <div className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-5">
            {/* 3 Tabs Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('problem')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    activeTab === 'problem'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>{isArabic ? '1. بيان المشكلة' : '1. Problem Statement'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('papers')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    activeTab === 'papers'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>
                    {isArabic ? `2. الأبحاث الحديثة (${sources.length})` : `2. Recent Papers (${sources.length})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('design')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    activeTab === 'design'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>{isArabic ? '3. تصميم البحث' : '3. Research Design'}</span>
                </button>
              </div>

              {proposal && (
                <button
                  type="button"
                  onClick={handleSaveProposal}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 transition"
                >
                  {savedSuccess ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                  <span>{isSaving ? (isArabic ? 'حفظ...' : 'Saving...') : savedSuccess ? (isArabic ? 'تم الحفظ' : 'Saved') : (isArabic ? 'حفظ بالمشروع' : 'Save')}</span>
                </button>
              )}
            </div>

            {isGenerating ? (
              <AgentLoader
                title={isOutputAr ? 'جاري صياغة بيان المشكلة وجلب الأبحاث الحديثة...' : 'Generating Problem Statement, Recent Papers & Research Design...'}
                subtitle={isOutputAr ? 'الذكاء الاصطناعي يبحث في OpenAlex ويبني خطتك' : 'Querying AI & OpenAlex/Crossref real papers'}
                accent="emerald"
              />
            ) : !proposal ? (
              <div className="py-16 text-center space-y-2 text-slate-400">
                <Lightbulb className="h-10 w-10 mx-auto text-emerald-500/50" />
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  {isArabic ? 'أدخل فكرتك واضغط "توليد خطة الوكيل 1"' : 'Enter your idea and click "Generate Agent 1 Foundation"'}
                </p>
                <p className="text-xs">
                  {isArabic
                    ? 'ستظهر هنا 3 تبويبات: بيان المشكلة، الأبحاث الحديثة، وتصميم البحث.'
                    : 'Your Problem Statement, live Recent Papers, and initial Research Design will appear across these 3 tabs.'}
                </p>
              </div>
            ) : (
              <>
                {/* TAB 1: PROBLEM STATEMENT */}
                {activeTab === 'problem' && (
                  <div className="space-y-4 text-xs leading-relaxed" dir={isOutputAr ? 'rtl' : 'ltr'}>
                    <div className="rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-4">
                      <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                        {isOutputAr ? 'العنوان المقترح' : 'Refined Research Title'}
                      </div>
                      <h3 className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                        {proposal.title}
                      </h3>
                    </div>

                    <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {isOutputAr ? 'الخلفية والسياق' : 'Background & Context'}
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{proposal.background}</p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {isOutputAr ? 'بيان المشكلة البحثية' : 'Problem Statement'}
                      </div>
                      <p className="text-slate-700 dark:text-slate-200 font-medium">{proposal.problemStatement}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-2">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <HelpCircle className="h-3.5 w-3.5 text-emerald-600" />
                          <span>{isOutputAr ? 'أسئلة البحث' : 'Research Questions'}</span>
                        </div>
                        <ul className="space-y-1.5 list-disc list-inside text-slate-600 dark:text-slate-300">
                          {proposal.questions.map((q, i) => (
                            <li key={i}>{q}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-2">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <ListOrdered className="h-3.5 w-3.5 text-emerald-600" />
                          <span>{isOutputAr ? 'أهداف البحث' : 'Research Objectives'}</span>
                        </div>
                        <ul className="space-y-1.5 list-disc list-inside text-slate-600 dark:text-slate-300">
                          {proposal.objectives.map((o, i) => (
                            <li key={i}>{o}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: RECENT PAPERS */}
                {activeTab === 'papers' && (
                  <div className="space-y-3">
                    {sources.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
                        {isArabic
                          ? 'اضغط "توليد خطة الوكيل 1" لجلب أحدث الأوراق العلمية من OpenAlex و Crossref.'
                          : 'Click "Generate Agent 1 Foundation" to fetch recent published papers from OpenAlex & Crossref.'}
                      </div>
                    ) : (
                      sources.map((src) => {
                        const isSaved = savedUrls.has(src.url || src.title);
                        return (
                          <div
                            key={`${src.index}-${src.title}`}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 hover:border-emerald-300 transition"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="rounded-md bg-blue-50 dark:bg-blue-950 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300">
                                  {src.year || 'Recent'}
                                </span>
                                <a
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-bold text-slate-900 dark:text-white hover:text-emerald-700 flex items-center gap-1 truncate"
                                >
                                  <span className="truncate">{src.title}</span>
                                  <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
                                </a>
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">{src.url}</div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleSavePaper(src)}
                              disabled={isSaved}
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold shrink-0 transition ${
                                isSaved
                                  ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200'
                                  : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800'
                              }`}
                            >
                              {isSaved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
                              <span>{isSaved ? (isArabic ? 'محفوظ' : 'Saved') : (isArabic ? 'حفظ' : 'Save Paper')}</span>
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* TAB 3: RESEARCH DESIGN */}
                {activeTab === 'design' && (
                  <div className="space-y-4 text-xs leading-relaxed" dir={isOutputAr ? 'rtl' : 'ltr'}>
                    {proposal.hypotheses && proposal.hypotheses.length > 0 && (
                      <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {isOutputAr ? 'الفرضيات الأولية' : 'Initial Hypotheses'}
                        </div>
                        <ul className="space-y-1 list-disc list-inside text-slate-600 dark:text-slate-300">
                          {proposal.hypotheses.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {isOutputAr ? 'المساهمة العلمية المتوقعة' : 'Expected Contribution & Approach'}
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{proposal.expectedContribution}</p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {isOutputAr ? 'نطاق البحث ومحدداته' : 'Scope & Limitations'}
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{proposal.scopeAndLimitations}</p>
                    </div>

                    <div className="rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-emerald-900 dark:text-emerald-200">
                          {isOutputAr ? 'الخطوة التالية في رحلتك' : 'Next Step in Your Journey'}
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                          {proposal.suggestedNextSteps || (isOutputAr ? 'انتقل إلى الوكيل 2 لتحليل الأبحاث وتدقيق بيان المشكلة.' : 'Move to Agent 2 to analyze your saved papers and refine your Problem Statement.')}
                        </p>
                      </div>
                      <Link
                        href="/agents/literature"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 shrink-0"
                      >
                        <span>{isOutputAr ? 'الانتقال للوكيل 2' : 'Continue to Agent 2'}</span>
                        <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                      </Link>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
