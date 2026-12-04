'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { StoredProject } from '@/lib/server/storage';
import { mergeWithCachedProjects } from '@/lib/client/project-cache';
import { AgentLoader } from '@/components/agents/AgentLoader';
import {
  FileText,
  FileSpreadsheet,
  Award,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';

interface DocItem {
  id: string;
  name: string;
  projectTitle: string;
  type: string;
  updatedAt: string;
  status: string;
  href: string;
  kind: 'proposal' | 'dataset' | 'paper';
}

export default function DocumentsPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [documents, setDocuments] = useState<DocItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadDocuments = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/research-projects', { cache: 'no-store' });
      const data = res.ok ? await res.json() : { projects: [] };
      const projects: StoredProject[] = mergeWithCachedProjects(data.projects || []);
      const items: DocItem[] = [];

      for (const proj of projects) {
        if (proj.proposal?.title || proj.proposal?.problemStatement) {
          items.push({
            id: `doc-prop-${proj.id}`,
            name: `${proj.proposal.title || proj.title} — Proposal`,
            projectTitle: proj.title,
            type: isArabic ? 'بيان المشكلة والمقترح' : 'Problem Statement & Proposal',
            updatedAt: proj.proposal.updatedAt || proj.updatedAt,
            status: isArabic ? 'محفوظ (الوكيل 1)' : 'Saved (Agent 1)',
            href: '/agents/proposal',
            kind: 'proposal',
          });
        }
        if (Array.isArray(proj.datasets)) {
          for (const ds of proj.datasets) {
            items.push({
              id: `doc-ds-${ds.id}`,
              name: ds.filename,
              projectTitle: proj.title,
              type: isArabic ? `ملف بيانات (${ds.rowCount} صف)` : `CSV Dataset (${ds.rowCount} rows)`,
              updatedAt: ds.uploadedAt || proj.updatedAt,
              status: isArabic ? 'تم التحليل (الوكيل 3)' : 'Analyzed (Agent 3)',
              href: '/agents/methodology',
              kind: 'dataset',
            });
          }
        }
        if (proj.compiledPaper?.title) {
          items.push({
            id: `doc-paper-${proj.id}`,
            name: `${proj.compiledPaper.title} — Official Paper`,
            projectTitle: proj.title,
            type: isArabic ? 'التقرير الجامعي الرسمي' : 'Official University Paper',
            updatedAt: proj.compiledPaper.updatedAt || proj.updatedAt,
            status: isArabic ? 'جاهز للطباعة (الوكيل 4)' : 'Ready (Agent 4)',
            href: '/agents/paper-compiler',
            kind: 'paper',
          });
        }
      }

      setDocuments(items);
    } catch {
      setDocuments([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  return (
    <div className="space-y-6 pb-12" dir={direction}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <FileText className="h-3.5 w-3.5" />
            <span>{isArabic ? 'المستودع الأكاديمي' : 'Academic Documents Repository'}</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {isArabic ? 'المستندات البحثية' : 'Research Documents'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {isArabic
              ? 'جميع المقترحات، ملفات البيانات المرفوعة، والتقارير الجامعية المحفوظة من مشاريعك.'
              : 'All proposals, uploaded CSV datasets, and compiled university papers saved across your projects.'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadDocuments}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition self-start"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isArabic ? 'تحديث' : 'Refresh'}</span>
        </button>
      </div>

      {isLoading ? (
        <AgentLoader
          title={isArabic ? 'جاري تحميل مستنداتك من الخادم...' : 'Loading your research documents...'}
          subtitle={isArabic ? 'يتم جلب الملفات من مشاريعك' : 'Fetching saved proposals, datasets & papers'}
          accent="emerald"
        />
      ) : documents.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-12 text-center space-y-2">
          <FileText className="h-10 w-10 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
            {isArabic ? 'لا توجد مستندات محفوظة بعد' : 'No saved documents yet'}
          </div>
          <p className="text-xs text-slate-500">
            {isArabic
              ? 'أنشئ مشروعاً وابدأ بالوكيل 1 أو ارفع ملف CSV في الوكيل 3 لتظهر مستنداتك هنا.'
              : 'Create a project and run Agent 1 or upload a CSV in Agent 3 to see your documents here.'}
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 overflow-hidden shadow-sm divide-y divide-slate-100 dark:divide-slate-800">
          {documents.map((doc) => (
            <div key={doc.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950 p-2.5 text-emerald-700 shrink-0">
                  {doc.kind === 'dataset' ? (
                    <FileSpreadsheet className="h-4 w-4" />
                  ) : doc.kind === 'paper' ? (
                    <Award className="h-4 w-4" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{doc.name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {doc.type} · {doc.projectTitle} · {new Date(doc.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="rounded-full bg-emerald-50 dark:bg-emerald-950 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  {doc.status}
                </span>
                <Link
                  href={doc.href}
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-slate-100 px-3 py-1.5 text-xs font-bold text-white dark:text-slate-900 hover:bg-slate-800"
                >
                  <span>{isArabic ? 'فتح' : 'Open'}</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
