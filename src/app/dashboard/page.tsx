'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/context';
import { useI18n } from '@/lib/i18n/context';
import { mergeWithCachedProjects, upsertCachedProject } from '@/lib/client/project-cache';
import {
  Sparkles,
  GraduationCap,
  Lightbulb,
  BookOpen,
  LineChart,
  FileText,
  Plus,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  ChevronRight,
  Layers,
  FolderOpen,
  BarChart3,
  Bot,
  AlertCircle,
  X,
  RefreshCw,
  FlaskConical,
  Award
} from 'lucide-react';

import { StoredProject } from '@/lib/server/storage';

interface DashboardProject extends Omit<Partial<StoredProject>, 'academicLevel' | 'preferredLanguage'> {
  id: string;
  title: string;
  field?: string;
  researchField?: string;
  academicLevel: 'Undergraduate' | 'Masters' | 'PhD' | string;
  preferredLanguage?: string;
  status?: string;
  createdAt?: string;
  updatedAt: string;
}

const RESEARCH_FIELD_PRESETS = [
  'Computer Science & AI',
  'Engineering & Energy (Vision 2030)',
  'Health & Medical Sciences',
  'Business & Economics',
  'Arabic & Islamic Studies',
  'Education & Humanities',
  'Other',
];

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const { language, direction } = useI18n();
  const router = useRouter();
  const isArabic = language === 'ar';

  const [projects, setProjects] = useState<DashboardProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // New project modal form state
  const [newTitle, setNewTitle] = useState('');
  const [newField, setNewField] = useState('Computer Science & AI');
  const [customField, setCustomField] = useState('');
  const [newLevel, setNewLevel] = useState<'UNDERGRADUATE' | 'MASTERS' | 'PHD'>('MASTERS');
  const [newLang, setNewLang] = useState<'ar' | 'en'>(language === 'ar' ? 'ar' : 'en');
  const [newIdea, setNewIdea] = useState('');
  const [launchAfterCreate, setLaunchAfterCreate] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // Load projects from backend
  const loadProjects = async (manual = false) => {
    if (manual) setIsRefreshing(true);
    try {
      const res = await fetch('/api/research-projects', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const list = mergeWithCachedProjects(data.projects || []) as unknown as DashboardProject[];
        setProjects(list);
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        if (typeof window !== 'undefined') {
          const savedId = localStorage.getItem('alwaha_active_project_id');
          if (savedId && list.some((p) => p.id === savedId)) {
            setActiveProjectId(savedId);
          } else if (list.length > 0) {
            setActiveProjectId(list[0].id);
          }
        }
      }
    } catch {
      // Fallback handled by empty-state default
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const resolvedField = newField === 'Other' ? (customField.trim() || 'General Research') : newField;
    setIsCreating(true);
    setCreateError(null);
    const levelMap: Record<string, 'Undergraduate' | 'Masters' | 'PhD'> = {
      UNDERGRADUATE: 'Undergraduate',
      MASTERS: 'Masters',
      PHD: 'PhD',
    };
    try {
      const res = await fetch('/api/research-projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          researchField: resolvedField,
          field: resolvedField,
          academicLevel: levelMap[newLevel] || 'Masters',
          preferredLanguage: newLang,
          description: newIdea.trim(),
          initialIdea: newIdea.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.project) {
        upsertCachedProject(data.project);
        setActiveProjectId(data.project.id);
        if (typeof window !== 'undefined') {
          localStorage.setItem('alwaha_active_project_id', data.project.id);
          window.dispatchEvent(new Event('alwaha-project-changed'));
        }
        setShowCreateModal(false);
        setNewTitle('');
        setCustomField('');
        setNewIdea('');
        await loadProjects();
        if (launchAfterCreate) {
          setLaunchAfterCreate(false);
          router.push('/agents/proposal');
        }
      } else {
        setCreateError(data.error || (isArabic ? 'تعذر إنشاء المشروع' : 'Failed to create project'));
      }
    } catch {
      setCreateError(isArabic ? 'خطأ في الاتصال بالخادم' : 'Network error while creating project');
    } finally {
      setIsCreating(false);
    }
  };

  const activeProject: DashboardProject =
    projects.find((p) => p.id === activeProjectId) ||
    projects[projects.length - 1] ||
    projects[0] || {
      id: '',
      title: isArabic
        ? 'لم يتم إنشاء مشروع بحثي بعد — أنشئ مشروعك الأول'
        : 'No Research Project Yet — Create Your First Project',
      researchField: isArabic ? 'اختر مجالك البحثي' : 'Select your research field',
      academicLevel: 'Masters',
      preferredLanguage: 'ar',
      status: 'NEW',
      updatedAt: '',
    };

  const projectField = activeProject.researchField || activeProject.field || 'Computer Science & AI';
  const projectLevelLabel =
    String(activeProject.academicLevel || '').toUpperCase().includes('PHD')
      ? isArabic ? 'دكتوراه (Ph.D.)' : 'Ph.D. Dissertation'
      : String(activeProject.academicLevel || '').toUpperCase().includes('UNDERGRAD')
      ? isArabic ? 'بكالوريوس (Undergraduate)' : 'Undergraduate'
      : isArabic ? 'ماجستير (Master’s Thesis)' : 'Master’s Thesis';

  // Compute live 6-Agent stage progress from backend project data
  const hasProposal = Boolean(activeProject?.proposal?.problemStatement || activeProject?.proposal?.title);
  const pubs = Array.isArray(activeProject?.publications) ? activeProject.publications : [];
  const pubCount = pubs.length;
  const hasLitSynthesis = Boolean(activeProject?.literatureSynthesis?.refinedProblemStatement);
  const hasExpDesign = Boolean(activeProject?.experimentDesign?.experimentTitle || activeProject?.methodology?.suggestedDesign);
  const datasets = Array.isArray(activeProject?.datasets) ? activeProject.datasets : [];
  const datasetCount = datasets.length;
  const expLogs = Array.isArray(activeProject?.experimentLogs) ? activeProject.experimentLogs : [];
  const labCount = expLogs.length;
  const hasResults = Boolean(activeProject?.resultsAnalysis?.executiveSummary);
  const hasCompiledPaper = Boolean(activeProject?.compiledPaper?.title);
  const chapters = Array.isArray(activeProject?.chapters) ? activeProject.chapters : [];
  const chapterCount = chapters.length;

  const proposalPct = hasProposal ? 100 : 0;
  const literaturePct = hasLitSynthesis ? 100 : pubCount > 0 ? Math.min(80, pubCount * 30) : 0;
  const methodologyPct = hasExpDesign ? 100 : datasetCount > 0 ? 50 : 0;
  const labPct = labCount > 0 ? 100 : 0;
  const resultsPct = hasResults ? 100 : 0;
  const thesisPct = hasCompiledPaper ? 100 : chapterCount > 0 ? 50 : 0;

  const overallProgress = Math.round((proposalPct + literaturePct + methodologyPct + labPct + resultsPct + thesisPct) / 6);

  const handleSelectProject = (id: string) => {
    setActiveProjectId(id);
    if (typeof window !== 'undefined') {
      localStorage.setItem('alwaha_active_project_id', id);
      window.dispatchEvent(new Event('alwaha-project-changed'));
    }
  };

  const formatTimeAgo = (iso?: string) => {
    if (!iso) return isArabic ? 'حديثاً' : 'Recently';
    const ts = new Date(iso).getTime();
    if (Number.isNaN(ts)) return isArabic ? 'حديثاً' : 'Recently';
    const diffMs = Math.max(0, Date.now() - ts);
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return isArabic ? `منذ ${Math.max(1, mins)} د` : `${Math.max(1, mins)}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return isArabic ? `منذ ${hrs} س` : `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return isArabic ? `منذ ${days} ي` : `${days}d ago`;
  };

  // Build real recent activity list from activeProject
  const recentActivities = [
    hasProposal
      ? {
          id: 'act-proposal',
          icon: Lightbulb,
          iconBg: 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700',
          title: isArabic ? 'تم حفظ مقترح البحث' : 'Research Proposal Saved',
          subtitle: activeProject.proposal?.title || activeProject.title,
          time: formatTimeAgo(activeProject.proposal?.updatedAt || activeProject.updatedAt),
        }
      : null,
    pubCount > 0
      ? {
          id: 'act-lit',
          icon: BookOpen,
          iconBg: 'bg-blue-50 dark:bg-blue-950 text-blue-700',
          title: isArabic ? `تم حفظ ${pubCount} مراجع علمية` : `${pubCount} Academic Sources Saved`,
          subtitle: activeProject.publications?.[0]?.title || (isArabic ? 'مراجعة الأدبيات' : 'Literature Review'),
          time: formatTimeAgo(activeProject.publications?.[0]?.savedAt || activeProject.updatedAt),
        }
      : null,
    hasExpDesign
      ? {
          id: 'act-method',
          icon: LineChart,
          iconBg: 'bg-purple-50 dark:bg-purple-950 text-purple-700',
          title: isArabic ? 'تم حفظ تصميم التجربة' : `Experiment Design Saved (${activeProject.experimentDesign?.track || 'Design'})`,
          subtitle: activeProject.experimentDesign?.experimentTitle || projectField,
          time: formatTimeAgo(activeProject.experimentDesign?.updatedAt || activeProject.updatedAt),
        }
      : null,
    labCount > 0
      ? {
          id: 'act-lab',
          icon: FlaskConical,
          iconBg: 'bg-amber-50 dark:bg-amber-950 text-amber-700',
          title: isArabic ? `تم تسجيل ${labCount} تجارب في المختبر` : `${labCount} Lab Trial(s) Logged`,
          subtitle: expLogs[0]?.trialName || (isArabic ? 'المختبر' : 'Lab Execution'),
          time: formatTimeAgo(expLogs[0]?.loggedAt),
        }
      : null,
    hasResults
      ? {
          id: 'act-results',
          icon: BarChart3,
          iconBg: 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700',
          title: isArabic ? 'تم تحليل النتائج البحثية' : 'Experiment Results Analyzed',
          subtitle: activeProject.resultsAnalysis?.executiveSummary?.slice(0, 70) || projectField,
          time: formatTimeAgo(activeProject.resultsAnalysis?.updatedAt),
        }
      : null,
    hasCompiledPaper
      ? {
          id: 'act-paper',
          icon: Award,
          iconBg: 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700',
          title: isArabic ? 'تم تجميع التقرير الجامعي النهائي' : 'University Report Synthesized',
          subtitle: activeProject.compiledPaper?.title || activeProject.title,
          time: formatTimeAgo(activeProject.compiledPaper?.updatedAt),
        }
      : null,
  ].filter(Boolean) as Array<{
    id: string;
    icon: React.ComponentType<{ className?: string }>;
    iconBg: string;
    title: string;
    subtitle: string;
    time: string;
  }>;

  // Build real student-friendly 6-step journey from activeProject
  const nextSteps = [
    {
      id: 'step-1',
      label: isArabic ? '1. بيان المشكلة والأبحاث الحديثة' : '1. Problem Statement & Recent Papers',
      done: proposalPct === 100,
      href: '/agents/proposal',
      tag: proposalPct === 100 ? (isArabic ? 'مكتمل' : 'Done') : (isArabic ? 'ابدأ هنا' : 'Start Here'),
    },
    {
      id: 'step-2',
      label: isArabic ? '2. تحليل الأبحاث وبيان المشكلة' : '2. Analyze Papers & Problem',
      done: literaturePct === 100,
      href: '/agents/literature',
      tag: literaturePct === 100 ? (isArabic ? 'مكتمل' : 'Done') : `${literaturePct}%`,
    },
    {
      id: 'step-3',
      label: isArabic ? '3. تصميم التجارب (برمجي / عملي)' : '3. Design Experiments (Software / Hardware)',
      done: methodologyPct === 100,
      href: '/agents/methodology',
      tag: methodologyPct === 100 ? (isArabic ? 'مكتمل' : 'Done') : `${methodologyPct}%`,
    },
    {
      id: 'step-4',
      label: isArabic ? '4. المختبر وتنفيذ التجربة' : '4. Lab & Conduct Experiment',
      done: labPct === 100,
      href: '/agents/lab',
      tag: labPct === 100 ? (isArabic ? 'مكتمل' : 'Done') : `${labCount} trials`,
    },
    {
      id: 'step-5',
      label: isArabic ? '5. تحليل النتائج' : '5. Analyze Results',
      done: resultsPct === 100,
      href: '/agents/results',
      tag: resultsPct === 100 ? (isArabic ? 'مكتمل' : 'Done') : `${resultsPct}%`,
    },
    {
      id: 'step-6',
      label: isArabic ? '6. التنسيق الجامعي والنشر' : '6. University Format & Publish',
      done: thesisPct === 100,
      href: '/agents/paper-compiler',
      tag: thesisPct === 100 ? (isArabic ? 'مكتمل' : 'Done') : `${thesisPct}%`,
    },
  ];
  const pendingCount = nextSteps.filter((s) => !s.done).length;
  const nextIncompleteStep = nextSteps.find((s) => !s.done) || {
    href: '/agents/paper-compiler',
    label: isArabic ? 'تصدير التقرير النهائي' : 'Compile Final Paper',
  };

  return (
    <div className="space-y-8" dir={direction}>
      {/* Top Welcome & Academic Profile Banner */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                <span>{isArabic ? 'جامعة الواحة • المملكة العربية السعودية (رؤية 2030)' : 'Al-Waha University • Saudi Arabia (Vision 2030)'}</span>
              </span>
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                {projectLevelLabel}
              </span>
              <span className="rounded-full bg-blue-50 dark:bg-blue-950 px-2.5 py-0.5 text-[10px] font-bold text-blue-800 dark:text-blue-300">
                {projectField}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {isArabic
                ? `أهلاً بك، ${user?.displayName || 'طالب جامعة الواحة'}`
                : `Welcome, ${user?.displayName || 'Student'}`}
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
              {isArabic
                ? 'منصتك الأكاديمية للطلبة في المملكة العربية السعودية: خطط لمشروعك، استكشف الأوراق العلمية، حلل بياناتك، وأعد أطروحتك خطوة بخطوة.'
                : 'Built for students in Saudi Arabia: plan your thesis or graduation project, discover real papers, analyze your data, and prepare for defense step by step.'}
            </p>
          </div>

          {/* Primary Action Button */}
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-emerald-800 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{isArabic ? 'مشروع بحثي جديد' : 'New Research Project'}</span>
            </button>
            <Link
              href="/projects"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition"
            >
              <FolderOpen className="h-4 w-4 text-emerald-600" />
              <span>{isArabic ? 'مشاريعي' : 'My Projects'}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Active Research Project Progress Card */}
      <div className="rounded-3xl border border-emerald-100 dark:border-emerald-900/40 bg-gradient-to-br from-emerald-50/70 via-white dark:via-slate-850 to-teal-50/40 p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-emerald-100 dark:border-emerald-900/30">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                {isArabic ? 'المشروع البحثي النشط' : 'Active Research Project'}
              </span>
              {projects.length > 1 && (
                <select
                  aria-label="Switch active research project"
                  value={activeProject.id}
                  onChange={(e) => handleSelectProject(e.target.value)}
                  className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 focus:outline-none"
                >
                  {projects.map((p) => {
                    const safeTitle = String(p.title || 'Untitled Project');
                    return (
                      <option key={p.id} value={p.id}>
                        {safeTitle.length > 48 ? `${safeTitle.slice(0, 48)}…` : safeTitle}
                      </option>
                    );
                  })}
                </select>
              )}
            </div>
            <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              {activeProject.title}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>{projectField}</span>
              <span>•</span>
              <span>{projectLevelLabel}</span>
              <span>•</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                {isLoading
                  ? (isArabic ? 'جاري التحميل...' : 'Syncing...')
                  : overallProgress === 100
                  ? (isArabic ? 'مكتمل' : 'Completed')
                  : (isArabic ? 'قيد التقدم' : 'In Progress')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-start md:text-end">
              <div className="text-2xl font-black text-emerald-800 dark:text-emerald-300">
                {overallProgress}%
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                {isArabic ? 'نسبة الإنجاز' : 'Overall Progress'}
                {lastSyncedAt ? ` · ${lastSyncedAt}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => loadProjects(true)}
              disabled={isRefreshing}
              title={isArabic ? 'تحديث من الخادم' : 'Sync from server'}
              className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-2 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 transition disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <Link
              href={nextIncompleteStep.href}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition"
            >
              <span>{isArabic ? 'متابعة' : 'Continue'}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </Link>
          </div>
        </div>

        {/* Progress Bars */}
        <div className="mt-4 space-y-2">
          <div className="h-2.5 w-full rounded-full bg-emerald-100 dark:bg-emerald-950 overflow-hidden">
            <div className="h-full rounded-full bg-emerald-600 transition-all duration-500" style={{ width: `${overallProgress}%` }}></div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
            <div className={`flex items-center gap-1.5 ${proposalPct === 100 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500'}`}>
              {proposalPct === 100 ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
              <span>{isArabic ? `1. المقترح (${proposalPct}%)` : `1. Proposal (${proposalPct}%)`}</span>
            </div>
            <div className={`flex items-center gap-1.5 ${literaturePct === 100 ? 'text-emerald-700 dark:text-emerald-400' : literaturePct > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500'}`}>
              {literaturePct === 100 ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
              <span>{isArabic ? `2. الأدبيات (${literaturePct}%)` : `2. Literature (${literaturePct}%)`}</span>
            </div>
            <div className={`flex items-center gap-1.5 ${methodologyPct === 100 ? 'text-emerald-700 dark:text-emerald-400' : methodologyPct > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500'}`}>
              {methodologyPct === 100 ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
              <span>{isArabic ? `3. المنهجية (${methodologyPct}%)` : `3. Methodology (${methodologyPct}%)`}</span>
            </div>
            <div className={`flex items-center gap-1.5 ${thesisPct === 100 ? 'text-emerald-700 dark:text-emerald-400' : thesisPct > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`}>
              {thesisPct === 100 ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
              <span>{isArabic ? `4. الأطروحة (${thesisPct}%)` : `4. Thesis (${thesisPct}%)`}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Project Stats Row (Backend Synced) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/agents/proposal"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-4 shadow-sm hover:border-emerald-400 transition"
        >
          <div className="text-[11px] font-semibold text-slate-500">
            {isArabic ? 'المقترح البحثي' : 'Proposal'}
          </div>
          <div className="mt-1 text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
            {hasProposal ? (isArabic ? 'محفوظ' : 'Saved') : (isArabic ? 'لم يبدأ' : 'Not Started')}
          </div>
        </Link>

        <Link
          href="/agents/literature"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-4 shadow-sm hover:border-blue-400 transition"
        >
          <div className="text-[11px] font-semibold text-slate-500">
            {isArabic ? 'المراجع العلمية' : 'Saved Papers'}
          </div>
          <div className="mt-1 text-lg font-extrabold text-blue-700 dark:text-blue-400">
            {pubCount} {isArabic ? 'ورقة' : pubCount === 1 ? 'Paper' : 'Papers'}
          </div>
        </Link>

        <Link
          href="/agents/methodology"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-4 shadow-sm hover:border-purple-400 transition"
        >
          <div className="text-[11px] font-semibold text-slate-500">
            {isArabic ? 'البيانات المحللة' : 'Datasets'}
          </div>
          <div className="mt-1 text-lg font-extrabold text-purple-700 dark:text-purple-400">
            {datasetCount} {isArabic ? 'ملف' : datasetCount === 1 ? 'File' : 'Files'}
          </div>
        </Link>

        <Link
          href="/agents/thesis"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-4 shadow-sm hover:border-amber-400 transition"
        >
          <div className="text-[11px] font-semibold text-slate-500">
            {isArabic ? 'فصول الأطروحة' : 'Chapters Reviewed'}
          </div>
          <div className="mt-1 text-lg font-extrabold text-amber-700 dark:text-amber-400">
            {chapterCount} {isArabic ? 'فصل' : chapterCount === 1 ? 'Chapter' : 'Chapters'}
          </div>
        </Link>
      </div>

      {/* Six AI Agents Quick Access Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              {isArabic ? 'رحلة البحث العلمي عبر 6 وكلاء ذكاء اصطناعي' : '6-Agent Student Research Journey'}
            </h3>
            <p className="text-xs text-slate-500">
              {isArabic
                ? 'اتبع الخطوات من الوكيل 1 حتى التقرير الجامعي النهائي في الوكيل 6'
                : 'Follow Agents 1 to 6 step by step — from Problem Statement to Final University Paper'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Agent 1 Card */}
          <Link
            href="/agents/proposal"
            className="group rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm hover:border-emerald-500 dark:hover:border-emerald-600 hover:shadow-md transition text-start"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                <Lightbulb className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/60 px-2.5 py-1 text-[10px] font-extrabold text-emerald-800 dark:text-emerald-200">
                {hasProposal ? (isArabic ? 'Agent 1 • مكتمل' : 'Agent 1 • Saved') : 'Agent 1'}
              </span>
            </div>
            <h4 className="mt-4 text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 transition">
              {isArabic ? 'بيان المشكلة والأبحاث وتصميم البحث' : 'Problem, Papers & Design'}
            </h4>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isArabic
                ? 'صياغة المشكلة البحثية، جلب أبحاث حديثة، ووضع تصميم البحث المبدئي.'
                : 'Define your Problem Statement, fetch recent papers, and plan your Research Design.'}
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <span>{isArabic ? 'فتح الوكيل 1' : 'Open Agent 1'}</span>
              <ChevronRight className={`h-4 w-4 ${isArabic ? 'rotate-180' : ''}`} />
            </div>
          </Link>

          {/* Agent 2 Card */}
          <Link
            href="/agents/literature"
            className="group rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm hover:border-blue-500 dark:hover:border-blue-600 hover:shadow-md transition text-start"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                <BookOpen className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-blue-100 dark:bg-blue-900/60 px-2.5 py-1 text-[10px] font-extrabold text-blue-800 dark:text-blue-200">
                {hasLitSynthesis ? (isArabic ? 'Agent 2 • مكتمل' : 'Agent 2 • Saved') : 'Agent 2'}
              </span>
            </div>
            <h4 className="mt-4 text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-700 transition">
              {isArabic ? 'تحليل الأبحاث وبيان المشكلة' : 'Paper & Problem Analysis'}
            </h4>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isArabic
                ? 'قراءة الأوراق العلمية ومقارنتها لاستخراج الفجوات وتدقيق بيان المشكلة.'
                : 'Analyze saved papers, spot research gaps, and refine your Problem Statement.'}
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-400">
              <span>{isArabic ? 'فتح الوكيل 2' : 'Open Agent 2'}</span>
              <ChevronRight className={`h-4 w-4 ${isArabic ? 'rotate-180' : ''}`} />
            </div>
          </Link>

          {/* Agent 3 Card */}
          <Link
            href="/agents/methodology"
            className="group rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm hover:border-purple-500 dark:hover:border-purple-600 hover:shadow-md transition text-start"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                <LineChart className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-purple-100 dark:bg-purple-900/60 px-2.5 py-1 text-[10px] font-extrabold text-purple-800 dark:text-purple-200">
                {hasExpDesign ? (isArabic ? 'Agent 3 • محفوظ' : 'Agent 3 • Saved') : 'Agent 3'}
              </span>
            </div>
            <h4 className="mt-4 text-base font-bold text-slate-900 dark:text-white group-hover:text-purple-700 transition">
              {isArabic ? 'تصميم التجارب (برمجي / عملي)' : 'Experiment Design'}
            </h4>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isArabic
                ? 'تصميم تجارب برمجية داخلياً أو إعداد تجارب عملية ورفع ملفات البيانات.'
                : 'Design software experiments internally or upload hardware/field CSV datasets.'}
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-purple-700 dark:text-purple-400">
              <span>{isArabic ? 'فتح الوكيل 3' : 'Open Agent 3'}</span>
              <ChevronRight className={`h-4 w-4 ${isArabic ? 'rotate-180' : ''}`} />
            </div>
          </Link>

          {/* Agent 4 Card */}
          <Link
            href="/agents/lab"
            className="group rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm hover:border-amber-500 dark:hover:border-amber-600 hover:shadow-md transition text-start"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                <FlaskConical className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-amber-100 dark:bg-amber-900/60 px-2.5 py-1 text-[10px] font-extrabold text-amber-800 dark:text-amber-200">
                {labCount > 0 ? (isArabic ? `Agent 4 • ${labCount} تجارب` : `Agent 4 • ${labCount} Trials`) : 'Agent 4'}
              </span>
            </div>
            <h4 className="mt-4 text-base font-bold text-slate-900 dark:text-white group-hover:text-amber-700 transition">
              {isArabic ? 'المختبر وتنفيذ التجربة' : 'Lab & Conduct Experiment'}
            </h4>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isArabic
                ? 'تشغيل وتوثيق محاولات التجربة والملاحظات والقياسات المخبرية.'
                : 'Execute simulation trials or log lab observations and experimental metrics.'}
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
              <span>{isArabic ? 'فتح الوكيل 4' : 'Open Agent 4'}</span>
              <ChevronRight className={`h-4 w-4 ${isArabic ? 'rotate-180' : ''}`} />
            </div>
          </Link>

          {/* Agent 5 Card */}
          <Link
            href="/agents/results"
            className="group rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm hover:border-emerald-500 dark:hover:border-emerald-600 hover:shadow-md transition text-start"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                <BarChart3 className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/60 px-2.5 py-1 text-[10px] font-extrabold text-emerald-800 dark:text-emerald-200">
                {hasResults ? (isArabic ? 'Agent 5 • مكتمل' : 'Agent 5 • Saved') : 'Agent 5'}
              </span>
            </div>
            <h4 className="mt-4 text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 transition">
              {isArabic ? 'تحليل النتائج' : 'Analyze Results'}
            </h4>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isArabic
                ? 'تفسير نتائج المختبر والبيانات والإجابة على أسئلة البحث والفرضيات.'
                : 'Interpret lab outputs and datasets to answer your research questions.'}
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <span>{isArabic ? 'فتح الوكيل 5' : 'Open Agent 5'}</span>
              <ChevronRight className={`h-4 w-4 ${isArabic ? 'rotate-180' : ''}`} />
            </div>
          </Link>

          {/* Agent 6 Card */}
          <Link
            href="/agents/paper-compiler"
            className="group rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm hover:border-blue-500 dark:hover:border-blue-600 hover:shadow-md transition text-start"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                <Award className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-blue-100 dark:bg-blue-900/60 px-2.5 py-1 text-[10px] font-extrabold text-blue-800 dark:text-blue-200">
                {hasCompiledPaper ? (isArabic ? 'Agent 6 • جاهز' : 'Agent 6 • Ready') : 'Agent 6'}
              </span>
            </div>
            <h4 className="mt-4 text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-700 transition">
              {isArabic ? 'التنسيق الجامعي والنشر' : 'University Format & Publish'}
            </h4>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isArabic
                ? 'استرداد مخرجات الوكلاء 1-5 وصياغة التقرير الجامعي النهائي أو ورقة النشر.'
                : 'Retrieve Agents 1–5 responses and synthesize your official University Report.'}
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-400">
              <span>{isArabic ? 'فتح الوكيل 6' : 'Open Agent 6'}</span>
              <ChevronRight className={`h-4 w-4 ${isArabic ? 'rotate-180' : ''}`} />
            </div>
          </Link>
        </div>
      </div>

      {/* Two Column Section: Recent AI Activity & Pending Research Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent AI Activity */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isArabic ? 'النشاط الأخير في مشروعك' : 'Recent Project Activity'}
            </h3>
            <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
              {isArabic ? `${recentActivities.length} تحديثات` : `${recentActivities.length} Live Updates`}
            </span>
          </div>

          <div className="mt-4 space-y-3.5">
            {recentActivities.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-5 text-center text-xs text-slate-500">
                {isArabic
                  ? 'لا يوجد نشاط محفوظ بعد لهذا المشروع. ابدأ بوكيل المقترح (Agent 1).'
                  : 'No saved activity yet for this project. Start with Agent 1 to build your proposal.'}
              </div>
            ) : (
              recentActivities.map((act) => {
                const Icon = act.icon;
                return (
                  <div key={act.id} className="flex items-start gap-3 text-xs">
                    <div className={`rounded-xl p-2 shrink-0 ${act.iconBg}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white">{act.title}</div>
                      <div className="text-[11px] text-slate-500 truncate">{act.subtitle}</div>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">{act.time}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Student Next Steps */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isArabic ? 'خطواتك القادمة' : 'Your Next Steps'}
            </h3>
            <span className="rounded-md bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
              {pendingCount === 0
                ? (isArabic ? 'مكتمل بالكامل' : 'All Done!')
                : (isArabic ? `${pendingCount} متبقية` : `${pendingCount} Remaining`)}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {nextSteps.map((step) => (
              <Link
                key={step.id}
                href={step.href}
                className={`flex items-center justify-between p-3 rounded-2xl border text-xs transition hover:border-emerald-400 ${
                  step.done
                    ? 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50'
                    : 'border-amber-200 dark:border-amber-900/50 bg-amber-50/30 dark:bg-amber-950/20'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                  )}
                  <span
                    className={`font-semibold truncate ${
                      step.done
                        ? 'text-slate-400 line-through'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                <span
                  className={`text-[10px] font-bold shrink-0 ms-2 ${
                    step.done ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {step.tag}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Create New Research Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-850 p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950 p-2 text-emerald-700">
                  <Plus className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {isArabic ? 'إنشاء مشروع بحثي جديد' : 'Create New Research Project'}
                </h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="mt-4 space-y-4">
              {createError && (
                <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-900 p-3 text-xs font-semibold text-red-700 dark:text-red-300">
                  {createError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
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
                  className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isArabic ? 'المجال الأكاديمي' : 'Research Field'}
                  </label>
                  <select
                    value={newField}
                    onChange={(e) => setNewField(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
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
                      className="mt-2 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 text-xs text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isArabic ? 'المستوى الدراسي' : 'Academic Level'}
                  </label>
                  <select
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value as any)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="UNDERGRADUATE">
                      {isArabic ? 'مشروع تخرج (بكالوريوس)' : 'Bachelor’s Graduation Project'}
                    </option>
                    <option value="MASTERS">
                      {isArabic ? 'رسالة ماجستير' : 'Master’s Thesis'}
                    </option>
                    <option value="PHD">
                      {isArabic ? 'أطروحة دكتوراه' : 'Ph.D. Dissertation'}
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isArabic ? 'لغة البحث المفضلة' : 'Preferred Research Language'}
                </label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewLang('ar')}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      newLang === 'ar'
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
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
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isArabic ? 'الفكرة البحثية الأولية أو الملاحظات' : 'Initial Research Idea / Notes'}
                </label>
                <textarea
                  rows={3}
                  value={newIdea}
                  onChange={(e) => setNewIdea(e.target.value)}
                  placeholder={
                    isArabic
                      ? 'صف الفكرة باختصار، ما هي المشكلة التي تريد حلها؟'
                      : 'Briefly describe the research problem or motivation...'
                  }
                  className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {isArabic ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  onClick={() => setLaunchAfterCreate(false)}
                  disabled={isCreating}
                  className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 disabled:opacity-50"
                >
                  {isCreating
                    ? (isArabic ? 'جاري الحفظ...' : 'Saving...')
                    : (isArabic ? 'حفظ المشروع' : 'Save Project')}
                </button>
                <button
                  type="submit"
                  onClick={() => setLaunchAfterCreate(true)}
                  disabled={isCreating}
                  className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {isCreating
                    ? (isArabic ? 'جاري البدء...' : 'Starting...')
                    : (isArabic ? 'حفظ وبدء المقترح' : 'Save & Start Proposal')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
