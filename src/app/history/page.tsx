'use client';

import React, { useState, useEffect } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { StoredProject } from '@/lib/server/storage';
import { mergeWithCachedProjects } from '@/lib/client/project-cache';
import { AgentLoader } from '@/components/agents/AgentLoader';
import {
  History,
  Lightbulb,
  BookOpen,
  LineChart,
  FlaskConical,
  BarChart3,
  Award,
  RefreshCw,
} from 'lucide-react';

interface HistoryEvent {
  id: string;
  action: string;
  agent: string;
  projectTitle: string;
  timestamp: string;
  icon: React.ComponentType<{ className?: string }>;
}

export default function HistoryPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [historyItems, setHistoryItems] = useState<HistoryEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/research-projects', { cache: 'no-store' });
      const data = res.ok ? await res.json() : { projects: [] };
      const projects: StoredProject[] = mergeWithCachedProjects(data.projects || []);
      const events: HistoryEvent[] = [];

      for (const proj of projects) {
        if (proj.proposal?.updatedAt) {
          events.push({
            id: `h-prop-${proj.id}`,
            action: isArabic ? 'حفظ بيان المشكلة وتصميم البحث' : 'Saved Problem Statement & Research Design',
            agent: isArabic ? 'الوكيل 1' : 'Agent 1',
            projectTitle: proj.title,
            timestamp: proj.proposal.updatedAt,
            icon: Lightbulb,
          });
        }
        if (proj.literatureSynthesis?.updatedAt) {
          events.push({
            id: `h-lit-${proj.id}`,
            action: isArabic ? 'تحليل الأبحاث وتدقيق بيان المشكلة' : 'Analyzed Papers & Refined Problem Statement',
            agent: isArabic ? 'الوكيل 2' : 'Agent 2',
            projectTitle: proj.title,
            timestamp: proj.literatureSynthesis.updatedAt,
            icon: BookOpen,
          });
        }
        if (proj.experimentDesign?.updatedAt) {
          events.push({
            id: `h-exp-${proj.id}`,
            action: isArabic ? `تصميم التجربة (${proj.experimentDesign.track})` : `Designed Experiment (${proj.experimentDesign.track})`,
            agent: isArabic ? 'الوكيل 3' : 'Agent 3',
            projectTitle: proj.title,
            timestamp: proj.experimentDesign.updatedAt,
            icon: LineChart,
          });
        }
        if (Array.isArray(proj.experimentLogs)) {
          for (const log of proj.experimentLogs) {
            events.push({
              id: `h-log-${log.id}`,
              action: `${isArabic ? 'تجربة المختبر:' : 'Lab Trial:'} ${log.trialName}`,
              agent: isArabic ? 'الوكيل 3 (المختبر)' : 'Agent 3 (Lab)',
              projectTitle: proj.title,
              timestamp: log.loggedAt,
              icon: FlaskConical,
            });
          }
        }
        if (proj.resultsAnalysis?.updatedAt) {
          events.push({
            id: `h-res-${proj.id}`,
            action: isArabic ? 'تحليل نتائج التجربة' : 'Analyzed Experiment Results & Insights',
            agent: isArabic ? 'الوكيل 3 (النتائج)' : 'Agent 3 (Results)',
            projectTitle: proj.title,
            timestamp: proj.resultsAnalysis.updatedAt,
            icon: BarChart3,
          });
        }
        if (proj.compiledPaper?.updatedAt) {
          events.push({
            id: `h-pap-${proj.id}`,
            action: isArabic ? 'تجميع التقرير الجامعي النهائي' : 'Synthesized Official University Report',
            agent: isArabic ? 'الوكيل 4' : 'Agent 4',
            projectTitle: proj.title,
            timestamp: proj.compiledPaper.updatedAt,
            icon: Award,
          });
        }
      }

      events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setHistoryItems(events);
    } catch {
      setHistoryItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  return (
    <div className="space-y-6 pb-12" dir={direction}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-bold text-slate-800 dark:text-slate-300">
            <History className="h-3.5 w-3.5 text-emerald-600" />
            <span>{isArabic ? 'سجل العمليات والذكاء' : 'AI Research History'}</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {isArabic ? 'سجل نشاط الوكلاء' : 'Agent Activity Timeline'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {isArabic
              ? 'متابعة زمنية حقيقية لجميع المخرجات المحفوظة عبر الوكلاء 1 إلى 4.'
              : 'Live timeline of all saved outputs across Agents 1–4 in your workspace.'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadHistory}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition self-start"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isArabic ? 'تحديث' : 'Refresh'}</span>
        </button>
      </div>

      {isLoading ? (
        <AgentLoader
          title={isArabic ? 'جاري تحميل سجل العمليات...' : 'Loading your research activity history...'}
          subtitle={isArabic ? 'يتم جلب السجلات من مشاريعك' : 'Syncing events across Agents 1–4'}
          accent="emerald"
        />
      ) : historyItems.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-12 text-center space-y-2">
          <History className="h-10 w-10 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
            {isArabic ? 'لا يوجد سجل عمليات بعد' : 'No research activity yet'}
          </div>
          <p className="text-xs text-slate-500">
            {isArabic
              ? 'ابدأ باستخدام الوكيل 1 وسيظهر كل تقدمك هنا تلقائياً.'
              : 'Start using Agent 1 and your timeline will populate automatically.'}
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 divide-y divide-slate-100 dark:divide-slate-800 shadow-sm">
          {historyItems.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.id} className="p-4 sm:p-5 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950 p-2.5 text-emerald-700 shrink-0">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 dark:text-white truncate">{item.action}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {item.agent} · {item.projectTitle}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {new Date(item.timestamp).toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
