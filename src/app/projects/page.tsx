'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n/context';
import { StoredProject } from '@/lib/server/storage';
import { AgentLoader } from '@/components/agents/AgentLoader';
import {
  mergeWithCachedProjects,
  upsertCachedProject,
  patchCachedProject,
  removeCachedProject,
} from '@/lib/client/project-cache';
import {
  FolderKanban,
  Plus,
  CheckCircle2,
  Trash2,
  Edit3,
  X,
  Sparkles,
  Award,
  BarChart3,
  FolderOpen,
  RefreshCw,
} from 'lucide-react';

const RESEARCH_FIELD_PRESETS = [
  'Computer Science & AI',
  'Engineering & Energy (Vision 2030)',
  'Health & Medical Sciences',
  'Business & Economics',
  'Arabic & Islamic Studies',
  'Education & Humanities',
  'Other',
];

function computeProjectProgress(proj: StoredProject): number {
  const hasProposal = Boolean(proj.proposal?.problemStatement || proj.proposal?.title);
  const pubCount = Array.isArray(proj.publications) ? proj.publications.length : 0;
  const hasLitSynthesis = Boolean(proj.literatureSynthesis?.refinedProblemStatement);
  const hasExpDesign = Boolean(proj.experimentDesign?.experimentTitle || proj.methodology?.suggestedDesign);
  const labCount = Array.isArray(proj.experimentLogs) ? proj.experimentLogs.length : 0;
  const hasResults = Boolean(proj.resultsAnalysis?.executiveSummary);
  const hasCompiledPaper = Boolean(proj.compiledPaper?.title);

  const s1 = hasProposal ? 100 : 0;
  const s2 = hasLitSynthesis ? 100 : pubCount > 0 ? 50 : 0;
  const s3 = hasExpDesign && labCount > 0 && hasResults ? 100 : hasExpDesign ? 50 : 0;
  const s4 = hasCompiledPaper ? 100 : 0;

  return Math.round((s1 + s2 + s3 + s4) / 4);
}

export default function ProjectsManagementPage() {
  const { language, direction } = useI18n();
  const router = useRouter();
  const isArabic = language === 'ar';

  const [projects, setProjects] = useState<StoredProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Create Project Modal State
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState('');
  const [newField, setNewField] = useState('Computer Science & AI');
  const [customField, setCustomField] = useState('');
  const [newLevel, setNewLevel] = useState<'Masters' | 'PhD' | 'Undergraduate'>('Masters');
  const [newLang, setNewLang] = useState<'ar' | 'en'>(language === 'ar' ? 'ar' : 'en');
  const [newDescription, setNewDescription] = useState('');
  const [launchAfterCreate, setLaunchAfterCreate] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Edit Project Modal State
  const [editingProject, setEditingProject] = useState<StoredProject | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editField, setEditField] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const loadProjects = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/research-projects', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const list: StoredProject[] = mergeWithCachedProjects(data.projects || []);
        setProjects(list);
        if (typeof window !== 'undefined') {
          const savedId = localStorage.getItem('alwaha_active_project_id') || '';
          if (savedId && list.some((p) => p.id === savedId)) {
            setActiveProjectId(savedId);
          } else if (list.length > 0) {
            setActiveProjectId(list[0].id);
            localStorage.setItem('alwaha_active_project_id', list[0].id);
          } else {
            setActiveProjectId('');
          }
        }
      }
    } catch {
      // Handled by empty state
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const setProjectActive = (id: string) => {
    setActiveProjectId(id);
    if (typeof window !== 'undefined') {
      localStorage.setItem('alwaha_active_project_id', id);
      window.dispatchEvent(new Event('alwaha-project-changed'));
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const resolvedField = newField === 'Other' ? (customField.trim() || 'General Research') : newField;
    setIsCreating(true);
    try {
      const res = await fetch('/api/research-projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          researchField: resolvedField,
          academicLevel: newLevel,
          preferredLanguage: newLang,
          description: newDescription.trim(),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        upsertCachedProject(data.project);
        setProjectActive(data.project.id);
        setShowCreateModal(false);
        setNewTitle('');
        setCustomField('');
        setNewDescription('');
        setActionSuccessMsg(
          isArabic
            ? `تم إنشاء المشروع "${data.project.title}" وتعيينه كمشروع نشط.`
            : `Project "${data.project.title}" created and set as active.`
        );
        await loadProjects();
        if (launchAfterCreate) {
          setLaunchAfterCreate(false);
          router.push('/agents/proposal');
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsCreating(false);
      setTimeout(() => setActionSuccessMsg(null), 4000);
    }
  };

  const handleDeleteProject = async (projectId: string, projectTitle: string) => {
    if (!confirm(isArabic ? `هل أنت متأكد من حذف المشروع "${projectTitle}"؟` : `Delete project "${projectTitle}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/research-projects/${projectId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        removeCachedProject(projectId);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('alwaha-project-changed'));
        }
        setActionSuccessMsg(isArabic ? 'تم حذف المشروع بنجاح.' : 'Project deleted successfully.');
        await loadProjects();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setActionSuccessMsg(null), 4000);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingProject) return;
    setIsSavingEdit(true);
    try {
      const res = await fetch(`/api/research-projects/${editingProject.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle.trim() || editingProject.title,
          researchField: editField.trim() || editingProject.researchField,
        }),
      });
      if (res.ok) {
        const nextTitle = editTitle.trim() || editingProject.title;
        const nextField = editField.trim() || editingProject.researchField;
        patchCachedProject(editingProject.id, { title: nextTitle, researchField: nextField });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('alwaha-project-changed'));
        }
        setActionSuccessMsg(isArabic ? 'تم تحديث بيانات المشروع بنجاح.' : 'Project updated successfully.');
        setEditingProject(null);
        await loadProjects();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingEdit(false);
      setTimeout(() => setActionSuccessMsg(null), 4000);
    }
  };

  const avgProgress =
    projects.length > 0
      ? Math.round(projects.reduce((sum, p) => sum + computeProjectProgress(p), 0) / projects.length)
      : 0;

  const activeProjectTitle =
    projects.find((p) => p.id === activeProjectId)?.title ||
    projects[0]?.title ||
    (isArabic ? 'لا يوجد مشروع نشط' : 'None yet');

  const formatLevelLabel = (lvl: string) => {
    const upper = String(lvl || '').toUpperCase();
    if (upper.includes('PHD')) return isArabic ? 'دكتوراه' : 'Ph.D.';
    if (upper.includes('UNDERGRAD')) return isArabic ? 'بكالوريوس' : 'Bachelor’s';
    return isArabic ? 'ماجستير' : 'Master’s';
  };

  return (
    <div className="space-y-8 pb-12" dir={direction}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <FolderKanban className="h-3.5 w-3.5" />
            <span>{isArabic ? 'مساحة المشاريع البحثية' : 'Student Research Workspace'}</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {isArabic ? 'مشاريعي البحثية' : 'My Research Projects'}
          </h1>
          <p className="mt-1 text-xs text-slate-500 max-w-2xl leading-relaxed">
            {isArabic
              ? 'أنشئ مشاريعك البحثية، تابع نسبة الإنجاز، وانتقل مباشرة للعمل مع وكلاء الذكاء الاصطناعي.'
              : 'Create your research projects, track completion progress, and jump straight into your AI research agents.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadProjects}
            title={isArabic ? 'تحديث' : 'Refresh'}
            className="inline-flex items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>{isArabic ? 'مشروع بحثي جديد' : 'New Research Project'}</span>
          </button>
        </div>
      </div>

      {/* Success Alert Banner */}
      {actionSuccessMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <p className="text-sm font-semibold">{actionSuccessMsg}</p>
          </div>
          <button onClick={() => setActionSuccessMsg(null)} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Clean Student Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
              {isArabic ? 'إجمالي المشاريع' : 'Total Projects'}
            </span>
            <FolderOpen className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black text-emerald-900 dark:text-emerald-200">
            {projects.length} {isArabic ? 'مشاريع' : projects.length === 1 ? 'Project' : 'Projects'}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-blue-200 dark:border-blue-900/40 bg-blue-50/50 dark:bg-blue-950/20 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-800 dark:text-blue-300">
              {isArabic ? 'المشروع النشط' : 'Active Project'}
            </span>
            <Sparkles className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-sm font-bold text-blue-900 dark:text-blue-200 truncate">
            {activeProjectTitle}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/50 dark:bg-amber-950/20 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
              {isArabic ? 'متوسط الإنجاز' : 'Average Progress'}
            </span>
            <BarChart3 className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-black text-amber-900 dark:text-amber-200">
            {avgProgress}%
          </div>
        </div>
      </div>

      {/* Projects List Grid */}
      {isLoading && projects.length === 0 ? (
        <AgentLoader
          title={isArabic ? 'جاري تحميل مشاريعك البحثية...' : 'Loading your research projects...'}
          subtitle={isArabic ? 'يرجى الانتظار لحظة' : 'Fetching from backend API'}
          accent="emerald"
        />
      ) : projects.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-700">
          <FolderKanban className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">
            {isArabic ? 'لا توجد مشاريع بحثية حالياً' : 'No research projects yet'}
          </h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            {isArabic
              ? 'ابدأ بإنشاء مشروعك البحثي الأول للعمل مع وكلاء الذكاء الاصطناعي.'
              : 'Create your first research project to start working with your AI agents.'}
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            <Plus className="w-4 h-4" />
            <span>{isArabic ? 'إنشاء مشروع جديد' : 'Create Project'}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((proj) => {
            const isActive = proj.id === activeProjectId;
            const progress = computeProjectProgress(proj);

            return (
              <div
                key={proj.id}
                className={`rounded-3xl border p-6 bg-white dark:bg-slate-850 shadow-sm transition flex flex-col justify-between ${
                  isActive
                    ? 'border-emerald-400 dark:border-emerald-700'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-4">
                  {/* Header Pills & Edit/Delete */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>{isArabic ? 'نشط' : 'Active'}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setProjectActive(proj.id)}
                          className="rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:border-emerald-400 hover:text-emerald-700 transition"
                        >
                          {isArabic ? 'تعيين كنشط' : 'Set Active'}
                        </button>
                      )}

                      <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                        {formatLevelLabel(proj.academicLevel)}
                      </span>

                      <span className="rounded-full bg-blue-50 dark:bg-blue-950 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300 uppercase">
                        {proj.preferredLanguage === 'en' ? 'EN' : 'AR'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => {
                          setEditingProject(proj);
                          setEditTitle(proj.title);
                          setEditField(proj.researchField);
                        }}
                        className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
                        title={isArabic ? 'تعديل' : 'Edit Project'}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteProject(proj.id, proj.title)}
                        className="p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600"
                        title={isArabic ? 'حذف' : 'Delete Project'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Title & Field */}
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                      {proj.title}
                    </h3>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {proj.researchField}
                    </div>
                  </div>

                  {/* Live Completion Progress */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-slate-500">{isArabic ? 'نسبة الإنجاز' : 'Research Progress'}</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold">{progress}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-emerald-100 dark:bg-emerald-950 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 flex-wrap">
                  <Link
                    href="/agents/proposal"
                    onClick={() => setProjectActive(proj.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 text-xs font-bold transition shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                    <span>{isArabic ? 'العمل بالوكلاء' : 'Work with AI Agents'}</span>
                  </Link>

                  <Link
                    href="/agents/paper-compiler"
                    onClick={() => setProjectActive(proj.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs font-bold transition shadow-sm"
                  >
                    <Award className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{isArabic ? 'وثيقة الجامعة' : 'University Paper'}</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE PROJECT MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FolderKanban className="w-5 h-5 text-emerald-600" />
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                  {isArabic ? 'إنشاء مشروع بحثي جديد' : 'Create New Research Project'}
                </h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {isArabic ? 'عنوان البحث المقترح' : 'Proposed Research Title'} *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={
                    isArabic
                      ? 'مثال: تحسين شبكات الطاقة الذكية وفق رؤية السعودية 2030'
                      : 'e.g., AI Smart Grid Optimization for Vision 2030'
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 outline-none focus:border-emerald-500 font-sans"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isArabic ? 'المجال الأكاديمي' : 'Research Field'}
                  </label>
                  <select
                    value={newField}
                    onChange={(e) => setNewField(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 outline-none focus:border-emerald-500"
                  >
                    {RESEARCH_FIELD_PRESETS.map((fieldOpt) => (
                      <option key={fieldOpt} value={fieldOpt}>
                        {fieldOpt === 'Other' ? (isArabic ? 'أخرى (تحديد يدوي)' : 'Other (Custom)') : fieldOpt}
                      </option>
                    ))}
                  </select>
                  {newField === 'Other' && (
                    <input
                      type="text"
                      required
                      value={customField}
                      onChange={(e) => setCustomField(e.target.value)}
                      placeholder={isArabic ? 'اكتب تخصصك البحثي...' : 'Enter your research field...'}
                      className="mt-2 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2 outline-none focus:border-emerald-500"
                    />
                  )}
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isArabic ? 'المستوى الدراسي' : 'Academic Level'}
                  </label>
                  <select
                    value={newLevel}
                    onChange={(e: any) => setNewLevel(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 outline-none focus:border-emerald-500"
                  >
                    <option value="Undergraduate">
                      {isArabic ? 'مشروع تخرج (بكالوريوس)' : 'Bachelor’s Graduation Project'}
                    </option>
                    <option value="Masters">
                      {isArabic ? 'رسالة ماجستير' : 'Master’s Thesis'}
                    </option>
                    <option value="PhD">
                      {isArabic ? 'أطروحة دكتوراه' : 'Ph.D. Dissertation'}
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {isArabic ? 'لغة البحث المفضلة' : 'Preferred Research Language'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewLang('ar')}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      newLang === 'ar'
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    العربية (Arabic)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewLang('en')}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      newLang === 'en'
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {isArabic ? 'فكرة البحث الأولية (اختياري)' : 'Initial Research Idea (Optional)'}
                </label>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder={
                    isArabic
                      ? 'صف المشكلة البحثية باختصار...'
                      : 'Briefly describe the research problem or motivation...'
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100"
                >
                  {isArabic ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  onClick={() => setLaunchAfterCreate(false)}
                  disabled={isCreating}
                  className="px-4 py-2 rounded-xl text-xs font-bold border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 disabled:opacity-50"
                >
                  {isCreating ? (isArabic ? 'جارِ الحفظ...' : 'Saving...') : (isArabic ? 'حفظ المشروع' : 'Save Project')}
                </button>
                <button
                  type="submit"
                  onClick={() => setLaunchAfterCreate(true)}
                  disabled={isCreating}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 shadow-sm disabled:opacity-50"
                >
                  {isCreating ? (isArabic ? 'جارِ البدء...' : 'Starting...') : (isArabic ? 'حفظ وبدء المقترح' : 'Save & Start Proposal')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PROJECT MODAL */}
      {editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                {isArabic ? 'تعديل بيانات المشروع' : 'Edit Project Details'}
              </h3>
              <button onClick={() => setEditingProject(null)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {isArabic ? 'عنوان المشروع' : 'Project Title'}
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 outline-none focus:border-emerald-500 font-sans"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {isArabic ? 'مجال البحث' : 'Research Field'}
                </label>
                <input
                  type="text"
                  value={editField}
                  onChange={(e) => setEditField(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 outline-none focus:border-emerald-500 font-sans"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                className="px-3 py-1.5 rounded-xl font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100"
              >
                {isArabic ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={isSavingEdit}
                className="px-4 py-1.5 rounded-xl font-bold text-white bg-emerald-700 hover:bg-emerald-800 shadow-sm"
              >
                {isSavingEdit ? (isArabic ? 'جارِ الحفظ...' : 'Saving...') : (isArabic ? 'حفظ التعديل' : 'Save Changes')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
