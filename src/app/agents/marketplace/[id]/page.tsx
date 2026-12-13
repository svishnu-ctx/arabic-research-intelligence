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
              onClick={handleTogglePin}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition ${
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

      {/* Dedicated Full-Page Agent Workspace */}
      <div className="h-[68vh] min-h-[520px]">
        <AgentChatInterface
          agentType="custom"
          agentId={agent.id}
          agentNameAr={agent.titleAr}
          agentNameEn={agent.titleEn}
          agentRoleAr={agent.ownerRoleAr}
          agentRoleEn={agent.ownerRoleEn}
          initialGreetingAr={`مرحباً بك! أنا ${agent.titleAr}، مرتبط الآن بمشروعك "${activeProjectTitle}". اسألني أي سؤال وسأساعدك مباشرة.`}
          initialGreetingEn={`Ready! I am ${agent.titleEn}, now running inside your active project: "${activeProjectTitle}". Ask me anything about your research!`}
          suggestedPromptsAr={agent.samplePromptsAr}
          suggestedPromptsEn={agent.samplePromptsEn}
          currentContext={activeProjectContext || undefined}
          accentColor="emerald"
        />
      </div>
    </div>
  );
}
