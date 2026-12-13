'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n/context';
import AgentChatInterface from '@/components/agents/AgentChatInterface';
import { INITIAL_MARKETPLACE_AGENTS, MarketplaceAgent } from '@/lib/marketplace/data';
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
  MessageSquareText,
  X,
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

  // Structured Form State (matching Agent 1-4 UX)
  const [taskGoal, setTaskGoal] = useState('');
  const [outputFormat, setOutputFormat] = useState('Executive Brief');
  const [tone, setTone] = useState('Academic & Cited');
  const [extraNotes, setExtraNotes] = useState('');
  const [running, setRunning] = useState(false);
  const [resultText, setResultText] = useState('');
  const [copied, setCopied] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);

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
          if (!taskGoal) setTaskGoal(proj.title);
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
    if (!agent || !taskGoal.trim()) return;
    setRunning(true);
    try {
      const prompt = [
        `Act as ${agent.titleEn} (${agent.taglineEn}).`,
        `Task / Focus: ${taskGoal.trim()}`,
        `Desired Output Format: ${outputFormat}`,
        `Tone & Language: ${tone}`,
        extraNotes.trim() ? `Additional Notes: ${extraNotes.trim()}` : '',
        'Provide a clean, well-structured university-grade deliverable with clear headings and actionable takeaways.',
      ]
        .filter(Boolean)
        .join('\n');

      const res = await fetch('/api/agents/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentType: 'custom',
          agentId: agent.id,
          messages: [{ role: 'user', content: prompt }],
          context: activeProjectContext,
          language: tone.includes('Arabic') || isArabic ? 'ar' : 'en',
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
              onClick={() => setChatOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              <span>{isArabic ? 'دردشة الذكاء الاصطناعي' : 'AI Chat'}</span>
            </button>
            <button
              onClick={handleTogglePin}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition shrink-0 ${
                pinnedEntry
                  ? 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100'
                  : 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100'
              }`}
            >
              {pinnedEntry ? <Trash2 className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
              <span>
                {pinnedEntry
                  ? isArabic ? 'إزالة من القائمة الجانبية' : `Remove from Sidebar (${pinnedEntry.badge})`
                  : isArabic ? `تثبيت في القائمة (Agent ${5 + pinnedList.length})` : `Pin to Sidebar as Agent ${5 + pinnedList.length}`}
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

      {/* Full-Width Structured Agent Workspace (matching Agent 1-4 layout) */}
      <div className="space-y-5">
        <form
          onSubmit={handleRunStructuredAgent}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4"
        >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-700" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isArabic ? 'نموذج تشغيل الوكيل المنظم' : 'Structured Agent Workspace'}
                </h2>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
                Live Form
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {isArabic ? 'المهمة أو الموضوع البحثي' : 'Task / Research Focus'}
              </label>
              <input
                required
                value={taskGoal}
                onChange={(e) => setTaskGoal(e.target.value)}
                placeholder="Describe what you want this agent to produce..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {isArabic ? 'صيغة المخرج' : 'Output Format'}
                </label>
                <select
                  value={outputFormat}
                  onChange={(e) => setOutputFormat(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-xs"
                >
                  <option>Executive Brief</option>
                  <option>Structured Outline</option>
                  <option>Actionable Checklist</option>
                  <option>Comparative Summary</option>
                  <option>Detailed Academic Draft</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {isArabic ? 'الأسلوب واللغة' : 'Tone & Language'}
                </label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-xs"
                >
                  <option>Academic & Cited</option>
                  <option>Concise Summary</option>
                  <option>Bilingual (English + Arabic)</option>
                  <option>Arabic Formal Academic</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {isArabic ? 'ملاحظات أو قيود إضافية (اختياري)' : 'Additional Notes / Constraints (Optional)'}
              </label>
              <textarea
                rows={3}
                value={extraNotes}
                onChange={(e) => setExtraNotes(e.target.value)}
                placeholder="Paste draft notes, keywords, or specific evaluation criteria..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-xs focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={running}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 transition"
              >
                {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                <span>{running ? 'Generating...' : 'Run Agent'}</span>
              </button>
            </div>
          </form>

          {/* Generated Output Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-3">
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
                rows={12}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-100 focus:border-emerald-600 focus:outline-none"
              />
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 p-8 text-center text-xs text-slate-500">
                Fill the structured form above and click <strong className="text-emerald-700">Run Agent</strong> to generate a tailored, project-aware deliverable here — or click <strong className="text-emerald-700">AI Chat</strong> anytime.
              </div>
            )}
          </div>
      </div>

      {/* Floating AI Chat Button (matching Agents 1-4) */}
      {!chatOpen && (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-800 px-5 py-3 text-xs font-bold text-white shadow-xl shadow-emerald-900/25 transition"
        >
          <MessageSquareText className="h-4 w-4" />
          <span>{isArabic ? 'دردشة الذكاء' : 'AI Chat'}</span>
        </button>
      )}

      {/* Slide-Over AI Chat Drawer */}
      {chatOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-slate-850 h-full shadow-2xl border-s border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-emerald-800 text-white shrink-0">
              <div className="flex items-center gap-2">
                <MessageSquareText className="h-4 w-4" />
                <span className="text-sm font-bold">{isArabic ? agent.titleAr : agent.titleEn} — AI Chat</span>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="rounded-lg p-1 text-white/80 hover:bg-white/10 hover:text-white transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 p-3 overflow-hidden">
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
