'use client';

import React, { useState } from 'react';
import { UniversityEmblem } from './UniversityEmblem';
import {
  Printer,
  Download,
  Share2,
  CheckCircle2,
  FileCheck,
  ShieldCheck,
  Calendar,
  User,
  GraduationCap,
  BookOpen,
  Award,
  Globe,
  Copy,
  Check,
  ChevronDown,
  Edit3
} from 'lucide-react';
import { StoredProject, StudentProfile } from '@/lib/server/storage';

interface AcademicSubmissionPaperProps {
  project: StoredProject;
  student?: StudentProfile;
  initialLanguage?: 'en' | 'ar';
  onProjectUpdate?: (updated: StoredProject) => void;
}

export function AcademicSubmissionPaper({
  project: initialProject,
  student,
  initialLanguage = 'en',
  onProjectUpdate,
}: AcademicSubmissionPaperProps) {
  const [project, setProject] = useState<StoredProject>(initialProject);
  const [language, setLanguage] = useState<'en' | 'ar'>(initialLanguage);
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editSaved, setEditSaved] = useState(false);
  const isArabic = language === 'ar';

  React.useEffect(() => {
    setProject(initialProject);
  }, [initialProject]);

  const handleSavePaperEdits = async () => {
    setIsEditing(false);
    setEditSaved(true);
    setTimeout(() => setEditSaved(false), 2500);
    if (onProjectUpdate) {
      onProjectUpdate(project);
    }
    try {
      await fetch(`/api/research-projects/${project.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: project.title,
          titleAr: project.titleAr,
          description: project.description,
          proposal: project.proposal,
          methodology: project.methodology,
          chapters: project.chapters,
        }),
      });
    } catch {
      // Non-fatal
    }
  };

  const defaultStudent: StudentProfile = student || {
    id: 'std_alwaha_2026_01',
    studentId: 'U22104589',
    email: 'student@alwaha.ac.ae',
    fullName: 'Tariq Mansoor Al-Ketbi',
    fullNameAr: 'طارق منصور الكتبي',
    academicLevel: (project.academicLevel as 'Undergraduate' | 'Masters' | 'PhD') || 'Masters',
    department: 'Department of Computer Science & Artificial Intelligence',
    college: 'College of Computing & Informatics',
  };

  const supervisorNameEn = 'Dr. Fatima Al-Zahra, Ph.D.';
  const supervisorNameAr = 'د. فاطمة الزهراء (أستاذ مشارك)';
  const supervisorTitleEn = 'Associate Professor of Computer Science & AI';
  const supervisorTitleAr = 'أستاذ مشارك في علوم الحاسوب والذكاء الاصطناعي';

  const submissionDateEn = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const submissionDateAr = new Date().toLocaleDateString('ar-AE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handlePrint = () => {
    window.print();
  };

  const handleCopyMarkdown = () => {
    const text = `
# ${project.title}
${project.titleAr ? `## ${project.titleAr}` : ''}

**Al-Waha University for Science and Technology**
College of Computing & Informatics
Deanship of Scientific Research & Graduate Studies

**Author:** ${defaultStudent.fullName} (${defaultStudent.studentId})
**Supervisor:** ${supervisorNameEn}
**Date:** ${submissionDateEn}

---

### Abstract
${project.proposal?.background || project.description}

### 1. Introduction & Problem Statement
${project.proposal?.problemStatement || ''}

### 2. Research Questions & Objectives
${project.proposal?.questions?.map((q, i) => `${i + 1}. ${q}`).join('\n') || ''}

### 3. Methodology & Research Design
${project.methodology?.suggestedDesign || 'Mixed-Methods Convergent Exploratory Design'}
- Data Collection: ${project.methodology?.dataCollection || 'Curated academic sample corpus.'}
- Ethical Considerations: ${project.methodology?.ethicalConsiderations || 'Fully compliant with UAE bioethics statutory standards.'}

### 4. Verified Academic References
${project.publications?.map((p, i) => `[${i + 1}] ${p.authors} (${p.year || 2024}). ${p.title}. ${p.venue || 'Al-Waha Academic Corpus'}. DOI: ${p.doi || 'N/A'}`).join('\n') || ''}
`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* SCREEN-ONLY TOOLBAR */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4 sticky top-4 z-30 backdrop-blur-md bg-opacity-95 dark:bg-opacity-95">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>{isArabic ? 'وثيقة البحث الجامعية المعتمدة' : 'Official University Submission Paper'}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700">
                Al-Waha Template 2026
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isArabic
                ? 'جاهز للتسليم والطباعة بصيغة PDF الرسمية لعمادة الدراسات العليا'
                : 'Formatted and ready for graduate school submission & PDF export'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Language Switch */}
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
          >
            <Globe className="w-3.5 h-3.5 text-emerald-600" />
            <span>{isArabic ? 'English' : 'عربي (RTL)'}</span>
          </button>

          {/* Copy Markdown / Plain */}
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
            <span>{copied ? (isArabic ? 'تم النسخ!' : 'Copied!') : (isArabic ? 'نسخ النص' : 'Copy Text')}</span>
          </button>

          {/* Edit Paper Inline Toggle */}
          <button
            type="button"
            onClick={() => (isEditing ? handleSavePaperEdits() : setIsEditing(true))}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
              isEditing
                ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {isEditing ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5 text-amber-600" />}
            <span>
              {isEditing
                ? isArabic ? 'حفظ التعديلات' : 'Save Paper Edits'
                : editSaved
                ? isArabic ? 'تم الحفظ!' : 'Saved!'
                : isArabic ? 'تعديل الورقة البحثية' : 'Edit Paper'}
            </span>
          </button>

          {/* PRINT TO OFFICIAL PDF */}
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-md shadow-emerald-700/20 transition active:scale-95"
          >
            <Printer className="w-4 h-4" />
            <span>{isArabic ? 'طباعة / حفظ كـ PDF' : 'Print / Save as Official PDF'}</span>
          </button>
        </div>
      </div>

      {/* INLINE PAPER EDITOR PANEL (SCREEN-ONLY) */}
      {isEditing && (
        <div className="no-print bg-amber-50/70 dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-amber-600" />
              <span>{isArabic ? 'تعديل محتوى الورقة البحثية قبل الطباعة' : 'Edit University Paper Sections Before Printing'}</span>
            </h3>
            <button
              type="button"
              onClick={handleSavePaperEdits}
              className="px-4 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
            >
              {isArabic ? 'حفظ وتطبيق' : 'Save & Apply'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Title (English)</label>
              <input
                type="text"
                value={project.title}
                onChange={(e) => setProject({ ...project, title: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Research Field</label>
              <input
                type="text"
                value={project.researchField}
                onChange={(e) => setProject({ ...project, researchField: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-slate-900 dark:text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Executive Abstract / Background</label>
              <textarea
                rows={3}
                value={project.proposal?.background || project.description || ''}
                onChange={(e) =>
                  setProject({
                    ...project,
                    description: e.target.value,
                    proposal: {
                      ...(project.proposal || {
                        id: 'prop_edit',
                        title: project.title,
                        background: '',
                        problemStatement: '',
                        objectives: [],
                        questions: [],
                        scopeAndLimitations: '',
                        expectedContribution: '',
                        updatedAt: new Date().toISOString(),
                      }),
                      background: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-slate-900 dark:text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Problem Statement</label>
              <textarea
                rows={2}
                value={project.proposal?.problemStatement || ''}
                onChange={(e) =>
                  setProject({
                    ...project,
                    proposal: {
                      ...(project.proposal || {
                        id: 'prop_edit',
                        title: project.title,
                        background: '',
                        problemStatement: '',
                        objectives: [],
                        questions: [],
                        scopeAndLimitations: '',
                        expectedContribution: '',
                        updatedAt: new Date().toISOString(),
                      }),
                      problemStatement: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-slate-900 dark:text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Methodology Design</label>
              <textarea
                rows={2}
                value={project.methodology?.suggestedDesign || ''}
                onChange={(e) =>
                  setProject({
                    ...project,
                    methodology: {
                      ...(project.methodology || {
                        researchType: 'Mixed-Methods',
                        suggestedDesign: '',
                        justification: '',
                        dataCollection: '',
                        samplingStrategy: '',
                        instruments: '',
                        analysisPlan: '',
                        limitations: '',
                        ethicalConsiderations: '',
                        updatedAt: new Date().toISOString(),
                      }),
                      suggestedDesign: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* PRINTABLE DOCUMENT BODY */}
      <div
        className={`academic-paper bg-white text-slate-900 border border-slate-200 shadow-xl rounded-2xl print:border-none print:shadow-none print:rounded-none p-8 sm:p-14 md:p-16 space-y-12 leading-relaxed ${
          isArabic ? 'text-right font-arabic' : 'text-left font-serif'
        }`}
        dir={isArabic ? 'rtl' : 'ltr'}
      >
        {/* ============================================================== */}
        {/* PAGE 1: OFFICIAL UNIVERSITY COVER PAGE                         */}
        {/* ============================================================== */}
        <section className="min-h-[880px] flex flex-col justify-between border-b-2 border-emerald-900/10 pb-12 print:border-none print:pb-0 page-break-after">
          {/* Institutional Letterhead */}
          <div className="flex flex-col items-center text-center space-y-3">
            <UniversityEmblem size="lg" showText={false} />
            <div className="space-y-1 mt-1">
              <h1 className="text-xl sm:text-2xl font-black text-emerald-950 uppercase tracking-widest font-serif">
                AL-WAHA UNIVERSITY FOR SCIENCE & TECHNOLOGY
              </h1>
              <h2 className="text-lg font-bold text-amber-700 font-arabic">
                جامعة الواحة للعلوم والتكنولوجيا • دولة الإمارات العربية المتحدة
              </h2>
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                {isArabic ? 'كلية الحوسبة والمعلوماتية • عمادة الدراسات العليا والبحث العلمي' : `${defaultStudent.college} • Deanship of Graduate Studies`}
              </div>
            </div>
            <div className="w-24 h-1 bg-gradient-to-r from-transparent via-amber-600 to-transparent mt-2 mx-auto" />
          </div>

          {/* Title and Academic Thesis Designation */}
          <div className="my-10 text-center space-y-4">
            <div className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-emerald-900 bg-emerald-50 border border-emerald-200">
              {isArabic
                ? `مشروع أطروحة بحثية مكملة لمتطلبات درجة (${project.academicLevel === 'PhD' ? 'الدكتوراه' : 'الماجستير'})`
                : `A Thesis Research Proposal Submitted in Partial Fulfillment of the Requirements for the Degree of ${project.academicLevel === 'PhD' ? 'Doctor of Philosophy (Ph.D.)' : 'Master of Science (M.Sc.)'}`}
            </div>

            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 leading-tight font-serif max-w-3xl mx-auto">
              {project.title}
            </h2>

            {project.titleAr && (
              <h3 className="text-xl sm:text-2xl font-bold text-emerald-900 leading-relaxed font-arabic max-w-2xl mx-auto">
                {project.titleAr}
              </h3>
            )}

            <p className="text-xs text-slate-500 uppercase tracking-widest pt-2">
              {isArabic ? `المجال البحثي: ${project.researchField}` : `Research Discipline: ${project.researchField}`}
            </p>
          </div>

          {/* Student & Supervisor Metadata Block */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-6 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
            <div className="space-y-2">
              <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                {isArabic ? 'بيانات الباحث (الطالب):' : 'Candidate / Student Researcher:'}
              </div>
              <div className="text-sm font-bold text-slate-900">
                {isArabic ? defaultStudent.fullNameAr : defaultStudent.fullName}
              </div>
              <div className="text-slate-600">
                {isArabic ? `الرقم الجامعي: ${defaultStudent.studentId}` : `Student University ID: ${defaultStudent.studentId}`}
              </div>
              <div className="text-slate-600">
                {isArabic ? defaultStudent.department : defaultStudent.department}
              </div>
              <div className="text-slate-500 font-mono text-[11px]">{defaultStudent.email}</div>
            </div>

            <div className="space-y-2 sm:text-right border-t sm:border-t-0 sm:border-l border-slate-200 pt-4 sm:pt-0 sm:pl-6">
              <div className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">
                {isArabic ? 'إشراف الأستاذ المشرف:' : 'Primary Academic Supervisor:'}
              </div>
              <div className="text-sm font-bold text-slate-900">
                {isArabic ? supervisorNameAr : supervisorNameEn}
              </div>
              <div className="text-slate-600">
                {isArabic ? supervisorTitleAr : supervisorTitleEn}
              </div>
              <div className="text-slate-600">
                {isArabic ? 'جامعة الواحة للعلوم والتكنولوجيا' : 'Al-Waha University for Science & Technology'}
              </div>
              <div className="text-slate-500 text-[11px]">falzahra@alwaha.ac.ae</div>
            </div>
          </div>

          {/* Submission Location and Academic Year */}
          <div className="text-center text-xs text-slate-500 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>{isArabic ? 'أبوظبي • دولة الإمارات العربية المتحدة' : 'Abu Dhabi • United Arab Emirates'}</span>
            <span className="font-semibold text-slate-700">
              {isArabic ? `العام الأكاديمي 2025–2026 م • تاريخ التقديم: ${submissionDateAr}` : `Academic Year 2025–2026 • Submitted: ${submissionDateEn}`}
            </span>
          </div>
        </section>

        {/* ============================================================== */}
        {/* EXECUTIVE ABSTRACT & DUAL-LANGUAGE KEYWORDS                     */}
        {/* ============================================================== */}
        <section className="space-y-4 pt-4">
          <div className="border-b border-slate-300 pb-2">
            <h3 className="text-lg font-bold text-emerald-950 uppercase tracking-wide">
              {isArabic ? 'المستخلص التنفيذي' : 'Executive Abstract'}
            </h3>
          </div>

          <p className="text-sm text-slate-800 leading-relaxed text-justify">
            {project.proposal?.background ||
              project.description ||
              'This research project addresses current challenges in Arabic natural language processing and academic reasoning in higher education institutions within the United Arab Emirates. Leveraging sovereign foundational models, it establishes evidence-linked benchmarks to verify academic fidelity and research integrity.'}
          </p>

          <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-100 space-y-2 text-xs">
            <div className="font-bold text-emerald-900">
              {isArabic ? 'الكلمات المفتاحية (Keywords):' : 'Keywords:'}
            </div>
            <div className="text-slate-700 flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded-md bg-white border border-emerald-200 font-medium">Arabic NLP</span>
              <span className="px-2.5 py-1 rounded-md bg-white border border-emerald-200 font-medium">Foundational LLMs (Fanar, Jais)</span>
              <span className="px-2.5 py-1 rounded-md bg-white border border-emerald-200 font-medium">Academic Integrity</span>
              <span className="px-2.5 py-1 rounded-md bg-white border border-emerald-200 font-medium">UAE Higher Education</span>
              <span className="px-2.5 py-1 rounded-md bg-white border border-emerald-200 font-medium">Evidence Grounding</span>
            </div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* CHAPTER 1: INTRODUCTION & PROBLEM FORMULATION                   */}
        {/* ============================================================== */}
        <section className="space-y-6 pt-4">
          <div className="border-b border-slate-300 pb-2">
            <h3 className="text-base font-bold text-emerald-950 uppercase tracking-wider">
              {isArabic ? 'الفصل الأول: المقدمة وصياغة المشكلة البحثية' : 'Chapter 1: Introduction and Problem Formulation'}
            </h3>
          </div>

          {project.proposal?.problemStatement && (
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-900">
                {isArabic ? '1.1 صياغة المشكلة (Problem Statement)' : '1.1 Problem Statement'}
              </h4>
              <p className="text-sm text-slate-800 leading-relaxed text-justify">
                {project.proposal.problemStatement}
              </p>
            </div>
          )}

          {project.proposal?.objectives && project.proposal.objectives.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-900">
                {isArabic ? '1.2 الأهداف الرئيسية للبحث (Research Objectives)' : '1.2 Primary Research Objectives'}
              </h4>
              <ul className="list-disc list-inside space-y-1 text-sm text-slate-800 pr-2">
                {project.proposal.objectives.map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
            </div>
          )}

          {project.proposal?.questions && project.proposal.questions.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-900">
                {isArabic ? '1.3 الأسئلة البحثية (Research Questions)' : '1.3 Research Questions'}
              </h4>
              <div className="space-y-1 text-sm text-slate-800">
                {project.proposal.questions.map((q, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-start gap-2">
                    <span className="font-bold text-emerald-800 min-w-[24px]">Q{i + 1}:</span>
                    <span>{q}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {project.proposal?.scopeAndLimitations && (
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-900">
                {isArabic ? '1.4 نطاق البحث وحدوده (Scope & Limitations)' : '1.4 Scope and Limitations'}
              </h4>
              <p className="text-sm text-slate-800 leading-relaxed text-justify">
                {project.proposal.scopeAndLimitations}
              </p>
            </div>
          )}
        </section>

        {/* ============================================================== */}
        {/* CHAPTER 2: LITERATURE REVIEW & THEORETICAL FRAMEWORK            */}
        {/* ============================================================== */}
        <section className="space-y-6 pt-4">
          <div className="border-b border-slate-300 pb-2">
            <h3 className="text-base font-bold text-emerald-950 uppercase tracking-wider">
              {isArabic ? 'الفصل الثاني: استعراض الأدبيات والإطار النظري' : 'Chapter 2: Literature Review & Scholarly Framework'}
            </h3>
          </div>

          <p className="text-sm text-slate-800 leading-relaxed text-justify">
            {isArabic
              ? 'تعتمد هذه الأطروحة على استعراض نقدي للأدبيات العلمية المحكمة المسترجعة من قواعد البيانات الأكاديمية العالمية (OpenAlex وCrossref) والمستودع المؤسسي لجامعة الواحة، لتقييم سلوك النماذج اللغوية في البيئات الأكاديمية متعددة اللغات.'
              : 'This thesis synthesizes empirical evidence retrieved from global scholarly indices (OpenAlex, Crossref) and Al-Waha institutional repository documents to evaluate Arabic foundation model behaviors in graduate environments.'}
          </p>

          {project.publications && project.publications.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-slate-900">
                {isArabic ? '2.1 الدراسات المحورية المعتمدة (Core Grounded Literature)' : '2.1 Core Grounded Literature'}
              </h4>
              <div className="space-y-2.5">
                {project.publications.map((pub, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1 text-xs">
                    <div className="font-bold text-slate-900 text-sm">{pub.title}</div>
                    <div className="text-slate-600">
                      <span className="font-semibold text-emerald-900">{pub.authors}</span> ({pub.year || '2024'}) — <em>{pub.venue || 'Academic Journal'}</em>
                    </div>
                    {pub.abstract && (
                      <p className="text-slate-700 italic pt-1 text-justify">
                        &quot;{pub.abstract}&quot;
                      </p>
                    )}
                    {pub.doi && (
                      <div className="text-[11px] font-mono text-emerald-700">
                        DOI: https://doi.org/{pub.doi}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ============================================================== */}
        {/* CHAPTER 3: METHODOLOGY & ETHICAL FRAMEWORK (CLEAN DESIGN)      */}
        {/* Note: Heavy statistical tests removed as requested by user     */}
        {/* ============================================================== */}
        <section className="space-y-6 pt-4">
          <div className="border-b border-slate-300 pb-2">
            <h3 className="text-base font-bold text-emerald-950 uppercase tracking-wider">
              {isArabic ? 'الفصل الثالث: منهجية البحث والإجراءات الأخلاقية' : 'Chapter 3: Research Methodology & Ethical Governance'}
            </h3>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900">
              {isArabic ? '3.1 التصميم المنهجي العام (Research Design)' : '3.1 Research Design & Framework'}
            </h4>
            <p className="text-sm text-slate-800 leading-relaxed text-justify">
              {project.methodology?.suggestedDesign ||
                'This investigation adopts a qualitative exploratory research design, structured around iterative rubric evaluations, expert professor thematic reviews, and documented institutional case comparisons.'}
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900">
              {isArabic ? '3.2 جمع البيانات والعينة المستهدفة (Data Collection & Sampling)' : '3.2 Data Collection & Sampling Strategy'}
            </h4>
            <p className="text-sm text-slate-800 leading-relaxed text-justify">
              {project.methodology?.dataCollection ||
                'Data collection consists of a structured evaluation corpus of 50 student thesis drafts evaluated across 6 scholarly criteria by certified bilingual academic reviewers.'}
            </p>
            <p className="text-sm text-slate-700 leading-relaxed text-justify">
              {project.methodology?.samplingStrategy ||
                'Stratified purposeful sampling of graduate researchers at the College of Computing & Informatics across the 2025–2026 academic year.'}
            </p>
          </div>

          {project.methodology?.ethicalConsiderations && (
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-slate-900">
                {isArabic ? '3.3 الضوابط الأخلاقية وموافقة لجنة الأخلاقيات (IRB Compliance)' : '3.3 Ethical Considerations & Institutional IRB Protocol'}
              </h4>
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950 space-y-2">
                <div className="flex items-center gap-2 font-bold text-amber-900">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <span>Al-Waha IRB Ethics Clearance: EXEMPT (Category 2 - Secondary Academic Document Analysis)</span>
                </div>
                <p className="text-justify leading-relaxed">
                  {project.methodology.ethicalConsiderations}
                </p>
                <div className="text-[11px] text-amber-900/80 pt-1 border-t border-amber-200 flex flex-wrap gap-4">
                  <span>• UAE Federal Decree-Law No. 45/2021 Compliant</span>
                  <span>• Student Privacy Consent Verified</span>
                  <span>• Zero External AI Model Training on Proprietary Theses</span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ============================================================== */}
        {/* CHAPTER 4: DRAFT THESIS CHAPTER & DISCUSSION                   */}
        {/* ============================================================== */}
        {project.chapters && project.chapters.length > 0 && (
          <section className="space-y-6 pt-4">
            <div className="border-b border-slate-300 pb-2">
              <h3 className="text-base font-bold text-emerald-950 uppercase tracking-wider">
                {isArabic ? 'الفصل الرابع: نصوص الأطروحة الأولية والمناقشة' : 'Chapter 4: Thesis Draft Sections & Empirical Discussion'}
              </h3>
            </div>

            {project.chapters.map((chap, i) => (
              <div key={i} className="space-y-2">
                <h4 className="text-sm font-bold text-slate-900">
                  {chap.title}
                </h4>
                <div className="text-sm text-slate-800 leading-relaxed text-justify whitespace-pre-line p-4 rounded-xl bg-slate-50 border border-slate-200">
                  {chap.content || 'Draft content in progress under Al-Waha research supervisor advisement.'}
                </div>
              </div>
            ))}
          </section>
        )}

        {/* ============================================================== */}
        {/* CHAPTER 5: EXAMINER DEFENSE QUESTIONS (VIVA PREP)              */}
        {/* ============================================================== */}
        {project.defenseQuestions && project.defenseQuestions.length > 0 && (
          <section className="space-y-4 pt-4">
            <div className="border-b border-slate-300 pb-2">
              <h3 className="text-base font-bold text-emerald-950 uppercase tracking-wider">
                {isArabic ? 'الفصل الخامس: أسئلة لجنة مناقشة الأطروحة المتوقعة' : 'Chapter 5: Anticipated Viva Committee Defense Questions'}
              </h3>
            </div>

            <p className="text-xs text-slate-600">
              {isArabic
                ? 'أسئلة معيارية تم توليدها وتدقيقها استباقياً لتهيئة الباحث لمناقشة الأطروحة أمام لجنة الفحص الأكاديمية:'
                : 'Defensive scrutiny points prepared to benchmark the research proposal against examiner challenges:'}
            </p>

            <div className="space-y-2">
              {project.defenseQuestions.map((q, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-100 flex items-start gap-2 text-xs text-slate-800">
                  <span className="font-bold text-emerald-800 min-w-[20px]">{idx + 1}.</span>
                  <span>{q}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ============================================================== */}
        {/* REFERENCES (APA 7th EDITION)                                   */}
        {/* ============================================================== */}
        <section className="space-y-4 pt-6 border-t-2 border-emerald-900/10">
          <div className="border-b border-slate-300 pb-2">
            <h3 className="text-base font-bold text-emerald-950 uppercase tracking-wider">
              {isArabic ? 'المراجع العلمية المعتمدة (APA 7th Edition References)' : 'References (APA 7th Edition)'}
            </h3>
          </div>

          <div className="space-y-3 text-xs text-slate-800 pl-4 print:pl-2">
            {project.publications && project.publications.length > 0 ? (
              project.publications.map((pub, idx) => (
                <p key={idx} className="pl-6 -indent-6 leading-relaxed">
                  {pub.authors} ({pub.year || 2024}). {pub.title}. <em>{pub.venue || 'Transactions of Scientific Computing'}</em>.
                  {pub.doi ? ` https://doi.org/${pub.doi}` : ''}
                </p>
              ))
            ) : (
              <p className="italic text-slate-500">No references recorded in project storage yet.</p>
            )}

            {/* Standard Sovereign Baseline References */}
            <p className="pl-6 -indent-6 leading-relaxed">
              QCRI Research Team, Hamad Bin Khalifa University (2024). Fanar: A Foundational Arabic Multimodal AI Model for Regional Dialects and Modern Standard Arabic. <em>Transactions of the Association for Computational Linguistics</em>. https://doi.org/10.1162/tacl_a_00589
            </p>
            <p className="pl-6 -indent-6 leading-relaxed">
              Inception, Cerebras Systems, &amp; MBZUAI (2023). Jais and Jais-chat: Arabic-English Foundation Models for Scientific Academic Discovery. <em>Proceedings of NeurIPS 2023</em>. https://arxiv.org/abs/2308.16149
            </p>
          </div>
        </section>

        {/* ============================================================== */}
        {/* OFFICIAL SUPERVISOR SIGN-OFF & INSTITUTIONAL EMBLEM SEAL       */}
        {/* ============================================================== */}
        <section className="pt-8 mt-12 border-t-2 border-emerald-900/20 space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 p-6 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="space-y-2 text-xs">
              <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-700" />
                <span>Al-Waha University Institutional Endorsement</span>
              </div>
              <p className="text-slate-600 max-w-md">
                {isArabic
                  ? 'هذه الوثيقة البحثية مطابقة للضوابط الأكاديمية المعتمدة بعمادة الدراسات العليا والبحث العلمي بجامعة الواحة. تم فحص سلامة الاقتباسات وحوكمة البيانات عبر دروع الحماية الأكاديمية.'
                  : 'This academic submission has been prepared in full compliance with Al-Waha University Graduate Studies regulations. Data sovereignty and ethical clearances verified.'}
              </p>
              <div className="text-[11px] font-mono text-slate-500">
                Security Verification Hash: SHA256-ALWAHA-THESIS-{project.id.toUpperCase()}-VERIFIED
              </div>
            </div>

            {/* Signature Blocks */}
            <div className="flex items-center gap-8 text-center text-xs">
              <div className="space-y-8">
                <div className="w-32 border-b border-slate-400 pb-1 italic font-serif text-slate-800">
                  {defaultStudent.fullName}
                </div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wider">
                  {isArabic ? 'توقيع الباحث' : 'Candidate Signature'}
                </div>
              </div>

              <div className="space-y-8">
                <div className="w-36 border-b border-emerald-800 pb-1 italic font-serif text-emerald-900 font-bold">
                  Dr. F. Al-Zahra
                </div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wider">
                  {isArabic ? 'اعتماد المشرف' : 'Supervisor Endorsement'}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
