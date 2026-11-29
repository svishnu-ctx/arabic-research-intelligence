'use client';

import React, { useState, useEffect } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { AcademicSubmissionPaper } from '@/components/academic/AcademicSubmissionPaper';
import { StoredProject, StudentProfile } from '@/lib/server/storage';
import {
  GraduationCap,
  Sparkles,
  FileText,
  Printer,
  CheckCircle2,
  RefreshCw,
  FolderOpen,
  Send,
  ShieldCheck,
  Award,
  Layers,
  ChevronRight,
  BookOpen,
  LineChart
} from 'lucide-react';

export default function UniversityPaperCompilerPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [projects, setProjects] = useState<StoredProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('proj_ai_alwaha_01');
  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);
  const [student, setStudent] = useState<StudentProfile | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);

  // Load project list
  useEffect(() => {
    fetch('/api/research-projects')
      .then((res) => res.json())
      .then((data) => {
        if (data.projects && data.projects.length > 0) {
          setProjects(data.projects);
          if (data.student) {
            setStudent(data.student);
          }
          const defaultProj = data.projects.find((p: StoredProject) => p.id === 'proj_ai_alwaha_01') || data.projects[0];
          setSelectedProjectId(defaultProj.id);
          setActiveProject(defaultProj);
        }
      })
      .catch((err) => console.error('Failed to load projects:', err))
      .finally(() => setLoading(false));
  }, []);

  // When project selector changes, fetch full project
  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setLoading(true);
    setSubmitSuccess(false);

    fetch(`/api/research-projects/${projectId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.project) {
          setActiveProject(data.project);
        }
      })
      .catch((err) => console.error('Failed to fetch project:', err))
      .finally(() => setLoading(false));
  };

  const handleSubmitToSupervisor = async () => {
    if (!activeProject) return;
    setSubmitting(true);
    try {
      // Record submission event
      await fetch('/api/supervisor/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: activeProject.id,
          projectTitle: activeProject.title,
          studentName: student?.fullName || 'Tariq Mansoor Al-Ketbi',
        }),
      });
      setSubmitSuccess(true);
    } catch (err) {
      console.error('Submission failed:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-8" dir={direction}>
      {/* SCREEN HEADER / HERO */}
      <div className="no-print max-w-5xl mx-auto space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="space-y-2 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-700/60 text-emerald-200 border border-emerald-500/30">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>{isArabic ? 'مُنسّق ومُخرِج الأوراق الأكاديمية الرسمي' : 'Official University Submission Compiler'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight font-serif">
              {isArabic ? 'صائغ وثيقة الأطروحة المعتمدة لجامعة الواحة' : 'Al-Waha Formatted Academic Submission Paper'}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-2xl leading-relaxed">
              {isArabic
                ? 'يجمع الوكيل كافة مخرجات الأبحاث من مقترح البحث، ومراجعة الأدبيات، والمنهجية النوعية، وفصول الأطروحة في وثيقة رسمية متوافقة مع معايير عمادة الدراسات العليا مع شعار الجامعة وجاهزة للطباعة والتسليم.'
                : 'Aggregates research output from Proposal, Literature, Qualitative Methodology, and Thesis Chapters into an official Al-Waha University submission paper with authentic institutional emblem and cover page.'}
            </p>
          </div>

          <div className="flex items-center gap-3 relative z-10 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg transition active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>{isArabic ? 'طباعة / حفظ كـ PDF' : 'Print Official PDF'}</span>
            </button>
          </div>
        </div>

        {/* WORKSPACE INTEGRATION STATUS BAR */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {isArabic ? 'وكيل المقترح والأهداف' : 'Proposal Agent'}
            </div>
            <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isArabic ? 'مُدمج بالفصل 1' : 'Synthesized (Ch. 1)'}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {isArabic ? 'وكيل مراجعة الأدبيات' : 'Literature Agent'}
            </div>
            <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isArabic ? 'دراسات موثقة (DOIs)' : 'Grounded DOIs (Ch. 2)'}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {isArabic ? 'وكيل المنهجية والأخلاقيات' : 'Methodology Agent'}
            </div>
            <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isArabic ? 'منهجية نوعية + إعفاء IRB' : 'Qualitative & IRB Exemption'}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {isArabic ? 'وكيل الأطروحة والمناقشة' : 'Thesis & Defense'}
            </div>
            <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isArabic ? 'الفصول وأسئلة المناقشة' : 'Chapters & Viva Qs'}</span>
            </div>
          </div>
        </div>

        {/* PROJECT SELECTOR BAR */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <FolderOpen className="w-4 h-4 text-emerald-700" />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
              {isArabic ? 'المشروع الأكاديمي النشط:' : 'Active Research Project:'}
            </span>
            <select
              value={selectedProjectId}
              onChange={(e) => handleSelectProject(e.target.value)}
              className="w-full sm:w-auto px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-emerald-500"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.academicLevel})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            {submitSuccess && (
              <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" />
                <span>{isArabic ? 'تم الإرسال للمشرف بنجاح!' : 'Submitted to Supervisor!'}</span>
              </span>
            )}

            <button
              type="button"
              onClick={handleSubmitToSupervisor}
              disabled={submitting || !activeProject}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 text-xs font-bold transition disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {submitting
                  ? (isArabic ? 'جارِ الإرسال...' : 'Submitting...')
                  : (isArabic ? 'إرسال للمشرف الأكاديمي' : 'Submit to Supervisor')}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* RENDER THE ACADEMIC SUBMISSION DOCUMENT */}
      {loading ? (
        <div className="p-16 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-500">
            {isArabic ? 'جارِ تجميع وثيقة الأطروحة الرسمية من الوكلاء...' : 'Compiling official university paper from research agents...'}
          </p>
        </div>
      ) : activeProject ? (
        <AcademicSubmissionPaper
          project={activeProject}
          student={student}
          initialLanguage={isArabic ? 'ar' : 'en'}
        />
      ) : (
        <div className="p-12 text-center text-slate-500 text-xs">
          {isArabic ? 'لم يتم العثور على مشروع بحثي.' : 'No research project found.'}
        </div>
      )}
    </div>
  );
}
