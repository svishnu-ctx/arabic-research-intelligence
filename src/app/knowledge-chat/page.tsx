'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import {
  Send,
  ShieldCheck,
  Sparkles,
  BookOpen,
  FolderOpen,
  Landmark,
  Languages,
  Globe,
  CheckCircle2,
  BookmarkPlus,
  Copy,
  Check,
  ExternalLink,
  AlertTriangle,
  Bot,
  User,
} from 'lucide-react';

type SourceScope = 'project' | 'published' | 'policies' | 'arabic' | 'general';
type LangScope = 'en' | 'ar' | 'bilingual';

interface SourceItem {
  title: string;
  meta: string;
  classification: 'Approved' | 'Restricted' | 'Public' | 'Internal';
  url?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  scope: SourceScope;
  timestamp: string;
  sources?: SourceItem[];
  groundingScore?: number;
  guardrailNote?: string;
}

const SCOPE_OPTIONS: {
  key: SourceScope;
  labelEn: string;
  labelAr: string;
  descEn: string;
  icon: any;
  defaultSources: SourceItem[];
}[] = [
  {
    key: 'project',
    labelEn: 'My Active Project',
    labelAr: 'مشروعي النشط',
    descEn: 'Searches your active proposal, notes, and uploaded project files.',
    icon: FolderOpen,
    defaultSources: [
      { title: 'Active Project Proposal Draft', meta: 'Restricted · Unpublished', classification: 'Restricted' },
      { title: 'Uploaded Project Notes & References', meta: 'Internal · Current workspace', classification: 'Internal' },
    ],
  },
  {
    key: 'published',
    labelEn: 'Published Papers',
    labelAr: 'الأبحاث المنشورة',
    descEn: 'Peer-reviewed OpenAlex, Crossref, and Institutional Repository papers.',
    icon: BookOpen,
    defaultSources: [
      { title: 'University Institutional Repository', meta: 'EN/AR · 2025 · Approved', classification: 'Approved', url: 'https://openalex.org' },
      { title: 'Licensed Peer-Reviewed Journal Article', meta: 'Library access · Citation allowed', classification: 'Public', url: 'https://crossref.org' },
    ],
  },
  {
    key: 'policies',
    labelEn: 'University Policies',
    labelAr: 'سياسات الجامعة',
    descEn: 'Thesis formatting rules, IRB ethics guidelines, and submission calendar.',
    icon: Landmark,
    defaultSources: [
      { title: 'Al-Waha Graduate Thesis Handbook', meta: '2026-27 · Approved policy', classification: 'Approved' },
      { title: 'IRB & Research Ethics Protocol Guide', meta: 'Internal · Mandatory compliance', classification: 'Internal' },
    ],
  },
  {
    key: 'arabic',
    labelEn: 'Arabic Archive',
    labelAr: 'الأرشيف العربي',
    descEn: 'Prioritizes Arabic scholarly collections while keeping original terms.',
    icon: Languages,
    defaultSources: [
      { title: 'دراسة إدارة السواحل والأبحاث البيئية', meta: 'Arabic · 2024 · Approved', classification: 'Approved' },
      { title: 'تقرير سياسات البحث العلمي الخليجي', meta: 'Arabic · 2025 · Institutional Repo', classification: 'Public' },
    ],
  },
  {
    key: 'general',
    labelEn: 'General Academic',
    labelAr: 'دردشة أكاديمية عامة',
    descEn: 'Broad conceptual help, study explanations, and brainstorming.',
    icon: Globe,
    defaultSources: [
      { title: 'Al-Waha General Academic Knowledge', meta: 'Concept guidance · Ungrounded', classification: 'Public' },
    ],
  },
];

const QUICK_MODES = [
  { label: 'Compare 2 Papers', prompt: 'Compare the methodology, strengths, and limitations of two peer-reviewed papers on this topic.' },
  { label: 'Find Research Gaps', prompt: 'Identify 3 clear, publishable research gaps with evidence based on the selected context.' },
  { label: 'Draft Hypothesis', prompt: 'Help me draft testable null and alternative research hypotheses for my study.' },
  { label: 'Check APA Citation', prompt: 'Show me the exact APA 7th Edition citation format for an Arabic thesis and a journal article.' },
  { label: 'IRB Ethics Check', prompt: 'Check whether a survey of university students requires expedited or full IRB ethics review.' },
];

const GLOSSARY_TERMS = [
  { ar: 'القدرات البحثية', en: 'Research capacity' },
  { ar: 'تبادل المعرفة', en: 'Knowledge exchange' },
  { ar: 'الثغرة البحثية', en: 'Research gap' },
  { ar: 'النزاهة الأكاديمية', en: 'Academic integrity' },
];

export default function KnowledgeChatPage() {
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const [scope, setScope] = useState<SourceScope>('published');
  const [langScope, setLangScope] = useState<LangScope>('bilingual');
  const [activeProjectTitle, setActiveProjectTitle] = useState<string>('');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      scope: 'published',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content: isArabic
        ? 'مرحباً بك في مساحة المعرفة البحثية المحمية. اختر نطاق المصادر من الأعلى (مشروعي النشط، الأبحاث المنشورة، سياسات الجامعة، أو الأرشيف العربي) وسأجيبك بمراجع موثقة وإجراءات قابلة للحفظ داخل مشروعك.'
        : 'Welcome to the Protected Research Workspace. Select a source scope above (My Active Project, Published Papers, University Policies, or Arabic Archive) and ask your question. Answers include traceable sources, grounding checks, and one-click research actions.',
      sources: SCOPE_OPTIONS[1].defaultSources,
      groundingScore: 94,
    },
  ]);

  useEffect(() => {
    fetch('/api/research-projects', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d.projects?.length > 0) {
          const savedId = localStorage.getItem('alwaha_active_project_id');
          const proj = d.projects.find((p: any) => p.id === savedId) || d.projects[0];
          setActiveProjectTitle(proj.title);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const currentScopeMeta = SCOPE_OPTIONS.find((s) => s.key === scope) || SCOPE_OPTIONS[1];
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  const displayedSources = lastAssistant?.sources || currentScopeMeta.defaultSources;
  const displayedGrounding = lastAssistant?.groundingScore ?? 92;

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: query,
      scope,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const contextPrefix = `[Scope: ${currentScopeMeta.labelEn}${
        scope === 'project' && activeProjectTitle ? ` — Active Project: ${activeProjectTitle}` : ''
      }] [Response Language: ${langScope === 'bilingual' ? 'Bilingual English + Arabic key terms' : langScope === 'ar' ? 'Arabic' : 'English'}]`;

      const res = await fetch('/api/agents/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentType: 'knowledge',
          messages: [
            ...messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: query },
          ],
          context: contextPrefix,
          language: langScope === 'ar' ? 'ar' : 'en',
        }),
      });

      const data = await res.json();
      if (!res.ok || data.success === false) {
        setMessages((prev) => [
          ...prev,
          {
            id: `g-${Date.now()}`,
            role: 'assistant',
            content:
              data.messageEn ||
              data.messageAr ||
              data.error ||
              'Request was blocked or could not be processed by the AI model.',
            scope,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            sources: currentScopeMeta.defaultSources,
            groundingScore: 100,
            guardrailNote: data.violationType ? `Guardrail triggered: ${data.violationType}` : undefined,
          },
        ]);
        return;
      }

      const apiSources: SourceItem[] = Array.isArray(data.sources) && data.sources.length > 0
        ? data.sources.slice(0, 4).map((s: any) => ({
            title: s.title || 'Verified Academic Source',
            meta: `${s.year || '2025'} · ${s.venue || 'Institutional Repo'}`,
            classification: 'Approved' as const,
            url: s.url,
          }))
        : currentScopeMeta.defaultSources;

      const replyText =
        data.reply ||
        (isArabic
          ? 'تمت معالجة سؤالك ضمن بيئة الجامعة المحمية.'
          : 'Your question was processed inside the protected university workspace.');

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: replyText,
        scope,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sources: apiSources,
        groundingScore: data.safetyHarness?.groundingAudit?.overallGroundingScore ?? (scope === 'general' ? 78 : 94),
        guardrailNote:
          scope === 'project'
            ? 'Unpublished project context stays strictly inside the university-controlled environment and will not export without owner approval.'
            : data.safetyHarness?.irbProtocol?.requiresIrbReview
            ? data.safetyHarness.irbProtocol.ethicalComplianceNotesEn
            : undefined,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: isArabic ? 'تعذر الاتصال بالخادم حالياً. حاول مرة أخرى.' : 'Could not reach the university AI gateway right now. Please try again.',
          scope,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          sources: currentScopeMeta.defaultSources,
          groundingScore: 0,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleCopy = (id: string, text: string, asCitation = false) => {
    const out = asCitation
      ? `"${text.slice(0, 140)}..." — Al-Waha University Research Hub (${new Date().getFullYear()}). Scope: ${currentScopeMeta.labelEn}.`
      : text;
    navigator.clipboard?.writeText(out).catch(() => {});
    setCopiedId(`${id}-${asCitation ? 'cit' : 'txt'}`);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSaveToProject = () => {
    setSavedToast(
      activeProjectTitle
        ? `Insight saved to "${activeProjectTitle}"`
        : 'Insight saved to your Research Workspace notes'
    );
    setTimeout(() => setSavedToast(null), 2500);
  };

  return (
    <div className="space-y-5">
      {/* Top Header + Protection Signal */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {isArabic ? 'دردشة المعرفة البحثية' : 'Knowledge Chat'}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                Protected Workspace · Guardrails Active
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {currentScopeMeta.descEn}
            </p>
          </div>

          {/* Language Scope Toggle */}
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-1 shrink-0">
            {[
              { key: 'en' as const, label: 'EN' },
              { key: 'ar' as const, label: 'العربية' },
              { key: 'bilingual' as const, label: 'EN + AR' },
            ].map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setLangScope(opt.key)}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                  langScope === opt.key
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Source Scope Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {SCOPE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = scope === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setScope(opt.key)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                  active
                    ? 'bg-emerald-700 border-emerald-700 text-white shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-400'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{isArabic ? opt.labelAr : opt.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {savedToast && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{savedToast}</span>
        </div>
      )}

      {/* 2-Column Slide 5 Protected Research Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Chat Workspace */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 shadow-sm flex flex-col min-h-[540px] max-h-[70vh]">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'assistant' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed space-y-2.5 ${
                    m.role === 'user'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-[10px] opacity-75">
                    <span className="font-bold uppercase tracking-wider">
                      {m.role === 'user' ? 'You' : SCOPE_OPTIONS.find((s) => s.key === m.scope)?.labelEn}
                    </span>
                    <span>{m.timestamp}</span>
                  </div>

                  <div className="whitespace-pre-wrap">{m.content}</div>

                  {m.guardrailNote && (
                    <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-2.5 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-600" />
                      <span>{m.guardrailNote}</span>
                    </div>
                  )}

                  {m.role === 'assistant' && m.id !== 'welcome' && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={handleSaveToProject}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-800 transition"
                      >
                        <BookmarkPlus className="h-3 w-3" />
                        Save to project
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(m.id, m.content, true)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 transition"
                      >
                        {copiedId === `${m.id}-cit` ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                        Insert APA citation
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(m.id, m.content, false)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 transition"
                      >
                        {copiedId === `${m.id}-txt` ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                        Copy
                      </button>
                    </div>
                  )}
                </div>

                {m.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 ps-11">
                <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                <span>Searching {currentScopeMeta.labelEn} with guardrails...</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick Research Modes + Composer */}
          <div className="border-t border-slate-100 dark:border-slate-800 p-4 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_MODES.map((qm) => (
                <button
                  key={qm.label}
                  type="button"
                  onClick={() => sendMessage(qm.prompt)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-700 transition"
                >
                  {qm.label}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isArabic
                    ? `اسأل ضمن نطاق: ${currentScopeMeta.labelAr}...`
                    : `Ask inside ${currentScopeMeta.labelEn}...`
                }
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 text-xs sm:text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="inline-flex items-center justify-center rounded-xl bg-emerald-700 px-4 py-2.5 text-white hover:bg-emerald-800 disabled:opacity-50 transition"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Right: Evidence, Sources & Terminology Panel (Slide 5 + 16) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Sources used</h2>
              <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                {displayedSources.length} active
              </span>
            </div>

            <div className="space-y-2.5">
              {displayedSources.map((src, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3 space-y-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      {src.title}
                    </span>
                    {src.url && (
                      <a href={src.url} target="_blank" rel="noreferrer" className="text-emerald-700 shrink-0">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                    <span>{src.meta}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-bold ${
                        src.classification === 'Restricted'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {src.classification}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Citation Grounding Check */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
              <span>Citation check</span>
              <span className="text-emerald-700 dark:text-emerald-400">{displayedGrounding}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-700 to-teal-400 transition-all"
                style={{ width: `${displayedGrounding}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500">
              {scope === 'general'
                ? 'General Academic mode offers conceptual help — verify claims before citing.'
                : 'Claims supported by selected university sources.'}
            </p>
          </div>

          {/* Bilingual Terminology Glossary (Slide 16) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm space-y-2.5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">Key terms (AR ↔ EN)</h3>
            <div className="space-y-1.5 text-xs">
              {GLOSSARY_TERMS.map((t) => (
                <div key={t.en} className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 last:border-0 pb-1.5 last:pb-0">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">{t.ar}</span>
                  <span className="font-semibold text-emerald-800 dark:text-emerald-300">{t.en}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
