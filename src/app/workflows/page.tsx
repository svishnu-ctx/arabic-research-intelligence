'use client';

import React, { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import {
  Workflow,
  Play,
  CheckCircle2,
  Loader2,
  Circle,
  ShieldCheck,
  ArrowRight,
  Copy,
  Check,
  RotateCcw,
} from 'lucide-react';

interface WorkflowStep {
  title: string;
  agentLabel: string;
  promptTemplate: string;
}

interface WorkflowRecipe {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  badge: string;
  durationLabel: string;
  steps: WorkflowStep[];
}

const RECIPES: WorkflowRecipe[] = [
  {
    id: 'thesis-pipeline',
    name: 'Thesis Research Pipeline',
    nameAr: 'مسار البحث الأكاديمي الكامل',
    description: 'Chains the 4 core student agents from problem statement to publishable manuscript outline.',
    descriptionAr: 'يربط وكلاء البحث الأربعة من صياغة المشكلة حتى هيكل الورقة الجامعية.',
    badge: 'Agents 1 → 4',
    durationLabel: '4 steps',
    steps: [
      {
        title: '1. Problem & Design',
        agentLabel: 'Agent 1',
        promptTemplate: 'Draft a crisp 3-sentence problem statement and 2 research objectives for this topic: {topic}.',
      },
      {
        title: '2. Paper Analysis & Gaps',
        agentLabel: 'Agent 2',
        promptTemplate: 'Identify 3 key research gaps and summarize what prior literature typically misses for: {topic}.',
      },
      {
        title: '3. Experiment & Method',
        agentLabel: 'Agent 3',
        promptTemplate: 'Recommend the best research design, sample size rationale, and evaluation metrics for: {topic}.',
      },
      {
        title: '4. Paper Outline & Publish',
        agentLabel: 'Agent 4',
        promptTemplate: 'Create a university-ready paper outline with section titles and 2 target venue types for: {topic}.',
      },
    ],
  },
  {
    id: 'lit-gap-brief',
    name: 'Literature Review & Gap Brief',
    nameAr: 'ملخص مراجعة الأدبيات والثغرات',
    description: 'Search scholarly themes, synthesize patterns, check citation readiness, and produce a brief.',
    descriptionAr: 'استخلاص المحاور البحثية وتحديد الثغرات وفحص جاهزية التوثيق.',
    badge: 'Research',
    durationLabel: '3 steps',
    steps: [
      {
        title: '1. Core Themes',
        agentLabel: 'Literature Scout',
        promptTemplate: 'List the 4 major scholarly themes and keywords to search on OpenAlex/CrossRef for: {topic}.',
      },
      {
        title: '2. Gap Synthesis',
        agentLabel: 'Paper Analyst',
        promptTemplate: 'Synthesize 2 concrete research gaps that justify a new study on: {topic}.',
      },
      {
        title: '3. Citation Checklist',
        agentLabel: 'Evidence Guard',
        promptTemplate: 'Give a 4-point APA 7th Edition citation verification checklist for a review on: {topic}.',
      },
    ],
  },
  {
    id: 'arabic-policy',
    name: 'Arabic Policy Summary',
    nameAr: 'تلخيص السياسات العربية ثنائي اللغة',
    description: 'Summarize an Arabic or GCC policy topic while preserving terminology and bilingual key terms.',
    descriptionAr: 'تلخيص السياسات العربية مع الحفاظ على المصطلحات الأصلية وقائمة ثنائية اللغة.',
    badge: 'Bilingual',
    durationLabel: '3 steps',
    steps: [
      {
        title: '1. Executive Summary',
        agentLabel: 'Arabic Specialist',
        promptTemplate: 'Provide a concise bilingual (English + Arabic) executive summary of: {topic}.',
      },
      {
        title: '2. Key Terminology',
        agentLabel: 'Terminology Guard',
        promptTemplate: 'List 5 key academic terms (Arabic ↔ English) relevant to: {topic}.',
      },
      {
        title: '3. Policy Risks',
        agentLabel: 'Governance Reviewer',
        promptTemplate: 'Highlight 2 governance or implementation considerations for decision-makers regarding: {topic}.',
      },
    ],
  },
  {
    id: 'ethics-quality',
    name: 'Pre-Submission Ethics & Quality Check',
    nameAr: 'فحص الأخلاقيات والجودة قبل التسليم',
    description: 'Run IRB ethics screening, PII safety check, and scholarly readiness review before submitting.',
    descriptionAr: 'فحص أخلاقيات البحث وحماية البيانات وجاهزية الورقة قبل التسليم النهائي.',
    badge: 'Governance',
    durationLabel: '3 steps',
    steps: [
      {
        title: '1. IRB Ethics Screen',
        agentLabel: 'IRB Validator',
        promptTemplate: 'Assess whether this research requires Exempt, Expedited, or Full IRB ethics review and explain why: {topic}.',
      },
      {
        title: '2. Data & PII Boundary Check',
        agentLabel: 'Guardrail Harness',
        promptTemplate: 'Identify any sensitive data, personal identifiers, or export restrictions to watch for in: {topic}.',
      },
      {
        title: '3. Readiness Report',
        agentLabel: 'Quality Examiner',
        promptTemplate: 'Give a 3-point final pre-submission readiness checklist for: {topic}.',
      },
    ],
  },
];

type StepState = 'pending' | 'running' | 'done' | 'error';

export default function WorkflowsPage() {
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const [selectedId, setSelectedId] = useState(RECIPES[0].id);
  const [topic, setTopic] = useState('');
  const [stepStates, setStepStates] = useState<StepState[]>([]);
  const [stepOutputs, setStepOutputs] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  const selected = RECIPES.find((r) => r.id === selectedId) || RECIPES[0];

  useEffect(() => {
    fetch('/api/research-projects', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d.projects?.length > 0 && !topic) {
          const savedId = localStorage.getItem('alwaha_active_project_id');
          const proj = d.projects.find((p: any) => p.id === savedId) || d.projects[0];
          setTopic(proj.title);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setStepStates(selected.steps.map(() => 'pending'));
    setStepOutputs(selected.steps.map(() => ''));
  }, [selectedId, selected.steps]);

  const runWorkflow = async () => {
    const cleanTopic = topic.trim() || 'AI Governance in Higher Education';
    setRunning(true);
    const states: StepState[] = selected.steps.map(() => 'pending');
    const outputs: string[] = selected.steps.map(() => '');
    setStepStates([...states]);
    setStepOutputs([...outputs]);

    let accumulatedContext = `Workflow: ${selected.name}\nTopic: ${cleanTopic}`;

    for (let i = 0; i < selected.steps.length; i++) {
      states[i] = 'running';
      setStepStates([...states]);

      const prompt = selected.steps[i].promptTemplate.replace('{topic}', cleanTopic);
      try {
        const res = await fetch('/api/agents/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            agentType: 'knowledge',
            messages: [{ role: 'user', content: prompt }],
            context: accumulatedContext,
            language: isArabic ? 'ar' : 'en',
          }),
        });
        const data = await res.json();
        const text = data.reply || data.error || 'Step completed.';
        outputs[i] = text;
        states[i] = res.ok && data.success !== false ? 'done' : 'error';
        accumulatedContext += `\n\n[Step ${i + 1} output]: ${text.slice(0, 400)}`;
      } catch {
        outputs[i] = 'Failed to reach AI gateway for this step.';
        states[i] = 'error';
      }

      setStepStates([...states]);
      setStepOutputs([...outputs]);
    }
    setRunning(false);
  };

  const copyCombined = () => {
    const combined = selected.steps
      .map((s, i) => `## ${s.title}\n${stepOutputs[i] || ''}`)
      .join('\n\n');
    navigator.clipboard?.writeText(combined).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const doneCount = stepStates.filter((s) => s === 'done').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-md shadow-emerald-700/20">
              <Workflow className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {isArabic ? 'مسارات العمل الذكية' : 'Agent Workflows'}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  Gemini 3.5 Flash-Lite · Guardrails Active
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                {isArabic
                  ? 'شغّل سلاسل بحثية موثوقة خطوة بخطوة مع تمرير السياق تلقائياً بين الوكلاء.'
                  : 'Run repeatable, governed multi-agent research pipelines with automatic context hand-off between steps.'}
              </p>
            </div>
          </div>

          {doneCount > 0 && (
            <button
              onClick={copyCombined}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 transition"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied Brief!' : 'Copy Full Brief'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Recipe Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {RECIPES.map((r) => {
          const active = r.id === selected.id;
          return (
            <button
              key={r.id}
              type="button"
              disabled={running}
              onClick={() => setSelectedId(r.id)}
              className={`text-start rounded-2xl border p-4 shadow-sm transition ${
                active
                  ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 ring-1 ring-emerald-500/30'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 hover:border-emerald-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                  {r.badge}
                </span>
                <span className="text-[10px] text-slate-400 font-semibold">{r.durationLabel}</span>
              </div>
              <h2 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                {isArabic ? r.nameAr : r.name}
              </h2>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {isArabic ? r.descriptionAr : r.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Run Input Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm flex flex-col md:flex-row md:items-center gap-3">
        <div className="flex-1">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            {isArabic ? 'الموضوع أو المشروع النشط' : 'Research Topic / Active Project'}
          </label>
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Evaluating LLMs in Arabic Higher Education"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2 md:pt-4">
          <button
            type="button"
            disabled={running}
            onClick={() => {
              setStepStates(selected.steps.map(() => 'pending'));
              setStepOutputs(selected.steps.map(() => ''));
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            disabled={running}
            onClick={runWorkflow}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 transition"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            <span>{running ? 'Running Pipeline...' : 'Run Workflow'}</span>
          </button>
        </div>
      </div>

      {/* Horizontal Step Indicator */}
      <div className="flex flex-wrap items-center gap-2">
        {selected.steps.map((s, i) => {
          const st = stepStates[i] || 'pending';
          return (
            <React.Fragment key={s.title}>
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  st === 'done'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                    : st === 'running'
                    ? 'border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                    : 'border-slate-200 bg-white text-slate-500 dark:bg-slate-850 dark:border-slate-700'
                }`}
              >
                {st === 'done' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                ) : st === 'running' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-slate-300" />
                )}
                <span>{s.title}</span>
              </div>
              {i < selected.steps.length - 1 && <ArrowRight className="h-3.5 w-3.5 text-slate-300" />}
            </React.Fragment>
          );
        })}
      </div>

      {/* Step Output Cards */}
      <div className="space-y-4">
        {selected.steps.map((s, i) => {
          const st = stepStates[i] || 'pending';
          const out = stepOutputs[i];
          return (
            <div
              key={s.title}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {st === 'done' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : st === 'running' ? (
                    <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-300" />
                  )}
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{s.title}</h3>
                  <span className="rounded-md bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    {s.agentLabel}
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase text-slate-400">{st}</span>
              </div>

              {out ? (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {out}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  {st === 'running' ? 'Executing step via Gemini 3.5 Flash-Lite...' : 'Waiting to run.'}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
