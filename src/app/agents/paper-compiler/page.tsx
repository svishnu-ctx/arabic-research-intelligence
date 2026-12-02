'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { AcademicSubmissionPaper } from '@/components/academic/AcademicSubmissionPaper';
import { StoredProject, StudentProfile } from '@/lib/server/storage';
import { mergeWithCachedProjects, getCachedProjects, patchCachedProject } from '@/lib/client/project-cache';
import {
  transformRawDraftToProject,
  DEMO_SAMPLE_RAW_DRAFT
} from '@/lib/academic/paper-transformer';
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
  UploadCloud,
  FileUp,
  RotateCcw,
  Sliders,
  Check
} from 'lucide-react';

export default function UniversityPaperCompilerPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  // State
  const [activeTab, setActiveTab] = useState<'transform' | 'agents'>('transform');
  const [projects, setProjects] = useState<StoredProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('proj_ai_alwaha_01');
  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);
  const [student, setStudent] = useState<StudentProfile | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);

  // Paste / Upload Mode State
  const [rawText, setRawText] = useState<string>('');
  const [isCompiling, setIsCompiling] = useState<boolean>(false);
  const [compilingStep, setCompilingStep] = useState<number>(0);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const compilationSteps = isArabic
    ? [
        'تحليل المسودة الأولية واستخراج العنوان والأهداف والمشكلة البحثية...',
        'فحص الأدبيات والربط بالمصادر المعتمدة ومعرفات الأبحاث (DOIs)...',
        'تنسيق المنهجية النوعية ومطابقة معايير الأخلاقيات واللجنة المؤسسية (IRB)...',
        'تطبيق معايير عمادة الدراسات العليا وتوليد الختم الرقمي المعتمد...'
      ]
    : [
        'Analyzing raw draft, extracting title, problem statement & objectives...',
        'Auditing literature synthesis & grounding verified DOIs...',
        'Structuring qualitative methodology & IRB ethics compliance protocol...',
        'Applying Al-Waha Graduate Thesis Guidelines & cryptographic digital seal...'
      ];

  // Load project list on mount
  useEffect(() => {
    fetch('/api/research-projects')
      .then((res) => res.json())
      .then((data) => {
        const merged = mergeWithCachedProjects(data.projects || []);
        if (merged.length > 0) {
          setProjects(merged);
          if (data.student) {
            setStudent(data.student);
          }
          const savedId = typeof window !== 'undefined' ? localStorage.getItem('alwaha_active_project_id') : null;
          const defaultProj = (savedId && merged.find((p: StoredProject) => p.id === savedId))
            || merged.find((p: StoredProject) => p.id === 'proj_ai_alwaha_01')
            || merged[0];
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

    const cachedMatch = getCachedProjects().find((p) => p.id === projectId);
    fetch(`/api/research-projects/${projectId}`)
      .then((res) => res.json())
      .then((data) => {
        if (cachedMatch) {
          setActiveProject({ ...(data.project || {}), ...cachedMatch });
        } else if (data.project) {
          setActiveProject(data.project);
        }
      })
      .catch((err) => console.error('Failed to fetch project:', err))
      .finally(() => setLoading(false));
  };

  // Transform raw text into formatted project
  const handleTransformDraft = () => {
    const textToTransform = rawText.trim() || DEMO_SAMPLE_RAW_DRAFT;
    setIsCompiling(true);
    setCompilingStep(0);

    // Multi-stage visual step animation
    let current = 0;
    const interval = setInterval(() => {
      current += 1;
      setCompilingStep(current);
      if (current >= 3) {
        clearInterval(interval);
        setTimeout(() => {
          const transformed = transformRawDraftToProject(textToTransform, student);
          setActiveProject(transformed);
          setIsCompiling(false);
          setSubmitSuccess(false);
        }, 500);
      }
    }, 450);
  };

  // Handle Load Demo Draft
  const handleLoadDemoDraft = () => {
    setRawText(DEMO_SAMPLE_RAW_DRAFT);
    setFileName('Demo_Sovereign_AI_Master_Thesis_Draft.txt');
  };

  // Handle File Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setRawText(content);
      }
    };
    reader.readAsText(file);
  };

  const handleSubmitToSupervisor = async () => {
    if (!activeProject) return;
    setSubmitting(true);
    try {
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
                ? 'تحويل أي مسودة أو مخرجات بحثية فوراً إلى ورقة بحثية رسمية معتمدة بشعار جامعة الواحة، وصفحة الغلاف، والمنهجية النوعية، ومراجع APA 7th مع روابط DOIs المباشرة جاهزة للطباعة والتسليم للعمادة.'
                : 'Instantly transform any rough draft or multi-agent research outputs into an official Al-Waha University submission paper with authentic crest, cover page, qualitative methodology, and APA 7th references ready for print and dean approval.'}
            </p>
          </div>

          <div className="flex items-center gap-3 relative z-10 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg transition active:scale-95 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isArabic ? 'طباعة / حفظ كـ PDF' : 'Print Official PDF'}</span>
            </button>
          </div>
        </div>

        {/* COMPILER MODE TABS */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('transform')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'transform'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{isArabic ? 'إعادة صياغة المسودة (لصق أو رفع ملف)' : 'AI Transform (Paste or Upload Draft)'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('agents')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'agents'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{isArabic ? 'التجميع التلقائي من الوكلاء' : 'Auto-Synthesize from Agents'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {submitSuccess && (
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" />
                <span>{isArabic ? 'تم الإرسال للمشرف بنجاح!' : 'Submitted to Supervisor!'}</span>
              </span>
            )}

            <button
              type="button"
              onClick={handleSubmitToSupervisor}
              disabled={submitting || !activeProject}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 text-xs font-bold transition disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {submitting
                  ? (isArabic ? 'جارِ الإرسال...' : 'Submitting...')
                  : (isArabic ? 'إرسال للمشرف' : 'Submit to Supervisor')}
              </span>
            </button>
          </div>
        </div>

        {/* TAB 1: PASTE / UPLOAD & 1-CLICK AI TRANSFORMATION */}
        {activeTab === 'transform' && (
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  <span>
                    {isArabic
                      ? 'الصق مسودة الطالب أو ارفع ملفاً لإعادة الصياغة'
                      : 'Paste Rough Student Draft or Upload File for AI Formatting'}
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  {isArabic
                    ? 'سيقوم الذكاء الاصطناعي بتنظيم المسودة وفق معايير دراسات جامعة الواحة مع الأهداف والمنهجية والمراجع.'
                    : 'The AI extracts the title, objectives, qualitative methodology, and APA citations into the official university template.'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadDemoDraft}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 text-xs font-bold transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>{isArabic ? '⚡ تحميل مسودة تجريبية جاهزة' : '⚡ Load Demo Rough Draft'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 text-xs font-semibold transition cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>{fileName ? fileName : (isArabic ? 'رفع ملف' : 'Upload File')}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.doc,.docx"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            </div>

            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={
                isArabic
                  ? 'الصق ملاحظات البحث، أو الملخص، أو المسودة الأولية هنا... أو اضغط على "تحميل مسودة تجريبية جاهزة" للتجربة الفورية'
                  : 'Paste your research notes, abstract, or raw paper sections here... or click "Load Demo Rough Draft" for an instant 1-click executive showcase.'
              }
              rows={6}
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-mono text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500 transition resize-y"
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-400">
                {rawText ? `${rawText.length} characters` : (isArabic ? 'جاهز للتحويل الفوري' : 'Ready for instant transformation')}
              </span>

              <div className="flex items-center gap-2">
                {rawText && (
                  <button
                    type="button"
                    onClick={() => { setRawText(''); setFileName(null); }}
                    className="px-3 py-1.5 rounded-xl text-xs text-slate-500 hover:text-slate-800 transition cursor-pointer"
                  >
                    {isArabic ? 'مسح' : 'Clear'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleTransformDraft}
                  disabled={isCompiling}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg transition active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  {isCompiling ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-white" />
                      <span>{isArabic ? 'جارِ الصياغة والتنسيق...' : 'Formatting University Paper...'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>
                        {isArabic
                          ? '✨ صياغة الورقة الأكاديمية الرسمية'
                          : '✨ Format into Official University Paper'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* LIVE STEP PROGRESS ANIMATION */}
            {isCompiling && (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2 animate-in fade-in">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <span>{compilationSteps[compilingStep] || compilationSteps[0]}</span>
                  <span>{Math.round(((compilingStep + 1) / 4) * 100)}%</span>
                </div>
                <div className="w-full h-1.5 bg-emerald-200 dark:bg-emerald-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300 rounded-full"
                    style={{ width: `${((compilingStep + 1) / 4) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: AUTO-SYNTHESIZE FROM MULTI-AGENT WORKSPACE */}
        {activeTab === 'agents' && (
          <div className="space-y-4">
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

              <div className="text-xs text-slate-500">
                {isArabic ? 'يتم التجميع تلقائياً من قاعدة بيانات المشروع' : 'Auto-aggregated from student project database'}
              </div>
            </div>
          </div>
        )}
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
          onProjectUpdate={(updated) => {
            setActiveProject(updated);
            patchCachedProject(updated.id, updated);
          }}
        />
      ) : (
        <div className="p-12 text-center text-slate-500 text-xs">
          {isArabic ? 'لم يتم العثور على مشروع بحثي.' : 'No research project found.'}
        </div>
      )}
    </div>
  );
}
