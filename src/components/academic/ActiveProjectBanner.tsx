'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/lib/i18n/context';
import { StoredProject } from '@/lib/server/storage';
import { mergeWithCachedProjects, upsertCachedProject } from '@/lib/client/project-cache';
import {
  FolderOpen,
  Plus,
  CheckCircle2,
  ChevronRight,
  FileText,
  BookOpen,
  Sliders,
  Award,
  Sparkles,
  Layers,
  GraduationCap
} from 'lucide-react';

interface ActiveProjectBannerProps {
  onProjectSelect?: (project: StoredProject) => void;
  activeProjectId?: string;
}

export function ActiveProjectBanner({
  onProjectSelect,
  activeProjectId: propActiveId,
}: ActiveProjectBannerProps) {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';
  const pathname = usePathname();

  const [projects, setProjects] = useState<StoredProject[]>([]);
  const [selectedId, setSelectedId] = useState<string>(propActiveId || '');
  const [loading, setLoading] = useState<boolean>(true);
  const [showQuickCreate, setShowQuickCreate] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newField, setNewField] = useState<string>('Artificial Intelligence & Computer Science');
  const [isCreating, setIsCreating] = useState<boolean>(false);

  // Load projects list
  const loadProjects = async () => {
    try {
      const res = await fetch('/api/research-projects');
      const data = await res.json();
      const merged = mergeWithCachedProjects(data.projects || []);
      if (merged.length > 0) {
        setProjects(merged);

        // Check localStorage or default
        const savedId = typeof window !== 'undefined' ? localStorage.getItem('alwaha_active_project_id') : null;
        const targetId = propActiveId || savedId;
        const validId = targetId && merged.some((p: StoredProject) => p.id === targetId)
          ? targetId
          : merged[0].id;

        setSelectedId(validId);
        const active = merged.find((p: StoredProject) => p.id === validId) || merged[0];
        if (onProjectSelect) {
          onProjectSelect(active);
        }
      }
    } catch (err) {
      console.error('Failed to load projects for banner:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, [propActiveId]);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    if (typeof window !== 'undefined') {
      localStorage.setItem('alwaha_active_project_id', id);
    }
    const matched = projects.find((p) => p.id === id);
    if (matched && onProjectSelect) {
      onProjectSelect(matched);
    }
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setIsCreating(true);
    try {
      const res = await fetch('/api/research-projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          researchField: newField,
          academicLevel: 'Masters',
          description: newTitle.trim(),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const created: StoredProject = data.project;
        upsertCachedProject(created);
        setProjects((prev) => [created, ...prev]);
        setSelectedId(created.id);
        if (typeof window !== 'undefined') {
          localStorage.setItem('alwaha_active_project_id', created.id);
        }
        if (onProjectSelect) {
          onProjectSelect(created);
        }
        setShowQuickCreate(false);
        setNewTitle('');
      }
    } catch (err) {
      console.error('Failed to create quick project:', err);
    } finally {
      setIsCreating(false);
    }
  };

  const activeProject = projects.find((p) => p.id === selectedId);

  const steps = [
    {
      href: '/agents/proposal',
      labelEn: '1. Problem & Design',
      labelAr: '1. المشكلة والتصميم',
      completed: Boolean(activeProject?.proposal?.problemStatement || activeProject?.proposal?.title),
    },
    {
      href: '/agents/literature',
      labelEn: '2. Paper Analysis',
      labelAr: '2. تحليل الأبحاث',
      completed: Boolean(activeProject?.literatureSynthesis?.refinedProblemStatement || (activeProject?.publications && activeProject.publications.length > 0)),
    },
    {
      href: '/agents/methodology',
      labelEn: '3. Experiment Design',
      labelAr: '3. تصميم التجربة',
      completed: Boolean(activeProject?.experimentDesign?.experimentTitle || activeProject?.methodology?.suggestedDesign),
    },
    {
      href: '/agents/lab',
      labelEn: '4. Lab & Experiment',
      labelAr: '4. المختبر والتنفيذ',
      completed: Boolean(activeProject?.experimentLogs && activeProject.experimentLogs.length > 0),
    },
    {
      href: '/agents/results',
      labelEn: '5. Analyze Results',
      labelAr: '5. تحليل النتائج',
      completed: Boolean(activeProject?.resultsAnalysis?.executiveSummary),
    },
    {
      href: '/agents/paper-compiler',
      labelEn: '6. University Paper (PDF)',
      labelAr: '6. وثيقة الجامعة (PDF)',
      completed: Boolean(activeProject?.compiledPaper?.title),
    },
  ];

  return (
    <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-sm space-y-3" dir={direction}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Project Selector */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
            <FolderOpen className="w-3.5 h-3.5 text-emerald-600" />
            <span>{isArabic ? 'المشروع النشط:' : 'Active Project:'}</span>
          </div>

          <select
            value={selectedId}
            onChange={(e) => handleSelect(e.target.value)}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-emerald-500 max-w-xs sm:max-w-md truncate"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.academicLevel})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowQuickCreate(!showQuickCreate)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-dashed border-emerald-400 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-bold transition"
            title={isArabic ? 'إنشاء موضوع بحثي جديد' : 'Create new research topic'}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isArabic ? 'مشروع جديد' : '+ New Topic'}</span>
          </button>
        </div>

        {/* Links to Projects page */}
        <div className="flex items-center gap-2">
          <Link
            href="/projects"
            className="text-[11px] font-semibold text-slate-500 hover:text-emerald-600 transition"
          >
            {isArabic ? 'إدارة كافة المشاريع ↗' : 'All Projects ↗'}
          </Link>
        </div>
      </div>

      {/* QUICK INLINE CREATE FORM */}
      {showQuickCreate && (
        <form onSubmit={handleQuickCreate} className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row items-center gap-2 animate-in fade-in">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={isArabic ? 'عنوان الموضوع البحثي الجديد...' : 'Enter new research project title...'}
            className="w-full sm:flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500 font-medium"
            required
          />
          <button
            type="submit"
            disabled={isCreating || !newTitle.trim()}
            className="w-full sm:w-auto px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {isCreating ? (isArabic ? 'جارِ الحفظ...' : 'Saving...') : (isArabic ? 'إنشاء وبدء العمل' : 'Create & Start')}
          </button>
          <button
            type="button"
            onClick={() => setShowQuickCreate(false)}
            className="text-xs text-slate-500 hover:text-slate-700 px-2 cursor-pointer"
          >
            {isArabic ? 'إلغاء' : 'Cancel'}
          </button>
        </form>
      )}

      {/* MULTI-AGENT WORKFLOW PIPELINE BAR */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5 scrollbar-none text-[11px]">
        {steps.map((step, idx) => {
          const isActive = pathname === step.href;
          return (
            <React.Fragment key={step.href}>
              <Link
                href={step.href}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl whitespace-nowrap font-bold transition ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : step.completed
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                {step.completed && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                <span>{isArabic ? step.labelAr : step.labelEn}</span>
              </Link>
              {idx < steps.length - 1 && (
                <ChevronRight className="w-3 h-3 text-slate-300 dark:text-slate-700 shrink-0" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
