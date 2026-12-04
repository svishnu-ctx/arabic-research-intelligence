'use client';

import React, { useState, useEffect } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { StoredProject, StoredPublication } from '@/lib/server/storage';
import { mergeWithCachedProjects } from '@/lib/client/project-cache';
import { AgentLoader } from '@/components/agents/AgentLoader';
import {
  BookmarkCheck,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
} from 'lucide-react';

export default function ReferencesPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [references, setReferences] = useState<StoredPublication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadReferences = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/research-projects', { cache: 'no-store' });
      const data = res.ok ? await res.json() : { projects: [] };
      const projects: StoredProject[] = mergeWithCachedProjects(data.projects || []);
      const seen = new Set<string>();
      const pubs: StoredPublication[] = [];

      for (const proj of projects) {
        if (Array.isArray(proj.publications)) {
          for (const p of proj.publications) {
            const key = p.url || p.title;
            if (!seen.has(key)) {
              seen.add(key);
              pubs.push(p);
            }
          }
        }
      }
      setReferences(pubs);
    } catch {
      setReferences([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReferences();
  }, []);

  const handleCopyApa = (pub: StoredPublication) => {
    const apa = `${pub.authors || 'Researcher'} (${pub.year || 'n.d.'}). ${pub.title}. ${pub.venue || ''} ${pub.url || ''}`.trim();
    navigator.clipboard.writeText(apa);
    setCopiedId(pub.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6 pb-12" dir={direction}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950 px-3 py-1 text-xs font-bold text-blue-800 dark:text-blue-300">
            <BookmarkCheck className="h-3.5 w-3.5" />
            <span>{isArabic ? 'مكتبة المراجع والمصادر' : 'Academic References Library'}</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {isArabic ? 'المراجع الموثقة (DOIs)' : 'References Library'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {isArabic
              ? 'جميع المراجع الحقيقية المحفوظة من الوكيل 1 والوكيل 2 عبر OpenAlex و Crossref.'
              : 'All verified academic papers and DOIs saved from Agents 1 & 2 across your projects.'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadReferences}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition self-start"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isArabic ? 'تحديث' : 'Refresh'}</span>
        </button>
      </div>

      {isLoading ? (
        <AgentLoader
          title={isArabic ? 'جاري تحميل مكتبة المراجع...' : 'Loading your saved references...'}
          subtitle={isArabic ? 'يتم جلب المراجع من مشاريعك' : 'Syncing verified OpenAlex & Crossref citations'}
          accent="blue"
        />
      ) : references.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-12 text-center space-y-2">
          <BookmarkCheck className="h-10 w-10 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
            {isArabic ? 'لا توجد مراجع محفوظة بعد' : 'No saved references yet'}
          </div>
          <p className="text-xs text-slate-500">
            {isArabic
              ? 'احفظ أوراقاً علمية من الوكيل 1 أو الوكيل 2 وستظهر هنا مع صيغة APA.'
              : 'Save papers in Agent 1 or Agent 2 and they will appear here ready to cite.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {references.map((pub) => (
            <div
              key={pub.id}
              className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-blue-50 dark:bg-blue-950 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300">
                    {pub.year || 'Recent'}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase">{pub.source || 'OpenAlex'}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{pub.title}</h3>
                <div className="text-xs text-slate-500">{pub.authors}</div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyApa(pub)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                >
                  {copiedId === pub.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedId === pub.id ? (isArabic ? 'تم النسخ' : 'Copied') : 'APA'}</span>
                </button>
                {pub.url && (
                  <a
                    href={pub.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                  >
                    <span>DOI</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
