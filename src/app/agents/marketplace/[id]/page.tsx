'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n/context';
import AgentChatInterface from '@/components/agents/AgentChatInterface';
import { INITIAL_MARKETPLACE_AGENTS, MarketplaceAgent } from '@/lib/marketplace/data';
import { getAgentFieldSchema } from '@/lib/marketplace/form-schemas';
import {
  ArrowLeft,
  FolderOpen,
  ShieldCheck,
  Sparkles,
  Trash2,
  Pin,
  Play,
  Loader2,
  Copy,
  Check,
  Download,
  BookmarkPlus,
  CheckCircle2,
  Sliders,
  Bot,
} from 'lucide-react';

interface PinnedAgent {
  id: string;
  label: string;
  labelAr: string;
  badge: string;
}

const STORAGE_KEY = 'alwaha_sidebar_agents';

export default function MarketplaceAgentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const agentId = params?.id || '';
  const [agent, setAgent] = useState<MarketplaceAgent | null>(
    INITIAL_MARKETPLACE_AGENTS.find((a) => a.id === agentId) || null
  );
  const [activeProjectTitle, setActiveProjectTitle] = useState('Active Research Project');
  const [activeProjectContext, setActiveProjectContext] = useState('');
  const [pinnedList, setPinnedList] = useState<PinnedAgent[]>([]);

  // Dynamic per-agent structured form state
  const fields = getAgentFieldSchema(agentId);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [running, setRunning] = useState(false);
  const [resultText, setResultText] = useState('');
  const [copied, setCopied] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'FORM' | 'CHAT'>('FORM');

  // Initialize field defaults whenever agentId changes
  useEffect(() => {
    const initial: Record<string, string> = {};
    getAgentFieldSchema(agentId).forEach((f) => {
      initial[f.key] = f.defaultValue || '';
    });
    setFormValues(initial);
  }, [agentId]);

  useEffect(() => {
    fetch('/api/marketplace')
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.agents)) {
          const found = d.agents.find((a: MarketplaceAgent) => a.id === agentId);
          if (found) setAgent(found);
        }
      })
      .catch(() => {});

    fetch('/api/research-projects', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d.projects?.length > 0) {
          const savedId = typeof window !== 'undefined' ? localStorage.getItem('alwaha_active_project_id') : null;
          const proj = d.projects.find((p: any) => p.id === savedId) || d.projects[0];
          setActiveProjectTitle(proj.title);
          const firstKey = getAgentFieldSchema(agentId)[0]?.key;
          if (firstKey) {
            setFormValues((prev) => (prev[firstKey] ? prev : { ...prev, [firstKey]: proj.title }));
          }
          const ctxParts = [
            `Active Research Project: ${proj.title}`,
            proj.researchField ? `Field: ${proj.researchField}` : '',
            proj.academicLevel ? `Level: ${proj.academicLevel}` : '',
            proj.guideName ? `Guide: ${proj.guideName}` : '',
            proj.description ? `Notes/Idea: ${proj.description}` : '',
            proj.proposal?.problemStatement ? `Problem Statement: ${proj.proposal.problemStatement}` : '',
          ].filter(Boolean);
          setActiveProjectContext(ctxParts.join('\n'));
        }
      })
      .catch(() => {});

    const loadPinned = () => {
      try {
        setPinnedList(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
      } catch {
        setPinnedList([]);
      }
    };
    loadPinned();
    window.addEventListener('alwaha-sidebar-agents-changed', loadPinned);
    return () => window.removeEventListener('alwaha-sidebar-agents-changed', loadPinned);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentId]);

  const pinnedEntry = pinnedList.find((p) => p.id === agentId);

  const handleTogglePin = () => {
    if (!agent) return;
    let next: PinnedAgent[];
    if (pinnedEntry) {
      next = pinnedList
        .filter((p) => p.id !== agent.id)
        .map((p, i) => ({ ...p, badge: `Agent ${5 + i}` }));
    } else {
      const num = 5 + pinnedList.length;
      next = [
        ...pinnedList,
        { id: agent.id, label: agent.titleEn, labelAr: agent.titleAr, badge: `Agent ${num}` },
      ];
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setPinnedList(next);
    window.dispatchEvent(new Event('alwaha-sidebar-agents-changed'));
  };

  const handleRunStructuredAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agent) return;
    setRunning(true);
    try {
      const formattedFields = fields
        .map((f) => {
          const val = (formValues[f.key] || '').trim();
          return val ? `${f.label}: ${val}` : '';
        })
        .filter(Boolean)
        .join('\n');

      const prompt = [
        `Act as ${agent.titleEn} (${agent.taglineEn}).`,
        formattedFields,
        'Provide a clean, well-structured university-grade deliverable tailored to these exact inputs, with clear headings and actionable recommendations.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const res = await fetch('/api/agents/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentType: 'custom',
          agentId: agent.id,
          messages: [{ role: 'user', content: prompt }],
          context: activeProjectContext,
          language: isArabic || JSON.stringify(formValues).includes('Formal Arabic') ? 'ar' : 'en',
        }),
      });
      const data = await res.json();
      setResultText(data.reply || data.error || 'No output returned from model.');
    } catch {
      setResultText('Failed to reach the AI gateway. Please try again.');
    } finally {
      setRunning(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(resultText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([resultText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${agent?.id || 'agent'}_output.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToProject = () => {
    try {
      const key = 'alwaha_saved_agent_outputs';
      const existing = JSON.parse(localStorage.getItem(key) || '[]');
      existing.unshift({
        agentId,
        agentTitle: agent?.titleEn || agentId,
        projectTitle: activeProjectTitle,
        content: resultText,
        savedAt: new Date().toISOString(),
      });
      localStorage.setItem(key, JSON.stringify(existing.slice(0, 20)));
    } catch {}
    setSavedToast(`Saved output to "${activeProjectTitle}"`);
    setTimeout(() => setSavedToast(null), 2600);
  };

  if (!agent) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-10 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          {isArabic ? 'لم يتم العثور على الوكيل.' : 'Agent not found.'}
        </p>
        <Link href="/marketplace" className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const combinedChatContext = [
    activeProjectContext,
    resultText ? `Latest Generated Output:\n${resultText.slice(0, 1200)}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  return (
    <div className="space-y-5">
      {/* Header matching Agent 1-4 style */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => router.push('/marketplace')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-emerald-700 transition"
              >
                <ArrowLeft className={`h-3.5 w-3.5 ${isArabic ? 'rotate-180' : ''}`} />
                {isArabic ? 'سوق الوكلاء' : 'Marketplace'}
              </button>
              <span className="text-slate-300">/</span>
              <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                {pinnedEntry ? pinnedEntry.badge : 'Marketplace Agent'}
              </span>
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-mono text-slate-600 dark:text-slate-300">
                {agent.currentVersion}
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {isArabic ? agent.titleAr : agent.titleEn}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {isArabic ? agent.taglineAr : agent.taglineEn}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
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
            <button
              onClick={handleTogglePin}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition shrink-0 ${
                pinnedEntry
                  ? 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100'
                  : 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100'
              }`}
            >
              {pinnedEntry ? <Trash2 className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
              <span>
                {pinnedEntry
                  ? isArabic ? 'إزالة من القائمة' : `Unpin (${pinnedEntry.badge})`
                  : isArabic ? `تثبيت (Agent ${5 + pinnedList.length})` : `Pin as Agent ${5 + pinnedList.length}`}
              </span>
            </button>
          </div>
        </div>

        {/* Attached Project Context Banner */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200">
            <FolderOpen className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>
              <strong>{isArabic ? 'المشروع النشط المرفق:' : 'Active Project Context Attached:'}</strong>{' '}
              {activeProjectTitle}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300 text-[11px]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Gemini 3.5 Flash-Lite · Guardrails Active
          </span>
        </div>
      </div>

      {savedToast && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{savedToast}</span>
        </div>
      )}

      {viewMode === 'CHAT' ? (
        <AgentChatInterface
          agentType="custom"
          agentId={agent.id}
          agentNameAr={agent.titleAr}
          agentNameEn={agent.titleEn}
          agentRoleAr={agent.ownerRoleAr}
          agentRoleEn={agent.ownerRoleEn}
          initialGreetingAr={`مرحباً بك! أنا ${agent.titleAr}، مرتبط الآن بمشروعك "${activeProjectTitle}". اسألني أي سؤال لتطوير النتيجة.`}
          initialGreetingEn={`Ready! I am ${agent.titleEn}, connected to "${activeProjectTitle}". Ask follow-up questions to refine your output!`}
          suggestedPromptsAr={agent.samplePromptsAr}
          suggestedPromptsEn={agent.samplePromptsEn}
          currentContext={combinedChatContext || undefined}
          accentColor="emerald"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Panel: Compact Input Form (matching Agent 1-4 lg:col-span-4) */}
          <form
            onSubmit={handleRunStructuredAgent}
            className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-700" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isArabic ? 'إدخالات الوكيل' : 'Agent Inputs'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  const filled: Record<string, string> = {};
                  fields.forEach((f) => {
                    if (f.type === 'select') {
                      filled[f.key] = f.defaultValue || f.options?.[0] || '';
                    } else if (f.placeholder) {
                      filled[f.key] = f.placeholder.replace(/^e\.g\.\s*/i, '');
                    } else {
                      filled[f.key] = activeProjectTitle || 'AI-Powered Solar Microgrid Optimization for UAE Smart Campuses';
                    }
                  });
                  setFormValues(filled);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 transition"
              >
                <Sparkles className="h-3 w-3" />
                <span>{isArabic ? 'تعبئة تجريبية' : 'Fill Demo'}</span>
              </button>
            </div>

            <div className="space-y-3.5">
              {fields.map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {isArabic ? field.labelAr : field.label}
                  </label>
                  {field.type === 'select' ? (
                    <select
                      value={formValues[field.key] || field.defaultValue || ''}
                      onChange={(e) => setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                    >
                      {(field.options || []).map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : field.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      required={field.required}
                      value={formValues[field.key] || ''}
                      onChange={(e) => setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      placeholder={field.placeholder}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                    />
                  ) : (
                    <input
                      required={field.required}
                      value={formValues[field.key] || ''}
                      onChange={(e) => setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      placeholder={field.placeholder}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                    />
                  )}
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={running}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 transition"
            >
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              <span>{running ? 'Generating...' : 'Run Agent'}</span>
            </button>
          </form>

          {/* Right Panel: Generated Output Card (matching Agent 1-4 lg:col-span-8) */}
          <div className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isArabic ? 'النتيجة المولّدة (قابلة للتعديل)' : 'Generated Deliverable (Editable)'}
              </h3>
              {resultText && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSaveToProject}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    Save to Project
                  </button>
                  <button
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500"
                  >
                    <Download className="h-3.5 w-3.5" />
                    .md
                  </button>
                </div>
              )}
            </div>

            {resultText ? (
              <textarea
                value={resultText}
                onChange={(e) => setResultText(e.target.value)}
                rows={16}
                className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-100 focus:border-emerald-600 focus:outline-none"
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 p-12 text-center text-xs text-slate-500">
                Fill the inputs on the left and click <strong className="text-emerald-700">Run Agent</strong> to generate a tailored, project-aware deliverable — or switch to <strong className="text-emerald-700">AI Chat</strong> above.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
