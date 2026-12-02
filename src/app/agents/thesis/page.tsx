'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import {
  GraduationCap,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  FileCheck2,
  Printer,
  ChevronRight,
  ShieldCheck,
  Send,
  Download,
  BookOpen,
  Bot,
  Sliders,
  Award
} from 'lucide-react';
import AgentChatInterface from '@/components/agents/AgentChatInterface';
import { RichTextRenderer } from '@/components/agents/RichTextRenderer';
import { ActiveProjectBanner } from '@/components/academic/ActiveProjectBanner';
import { StoredProject } from '@/lib/server/storage';
import { patchCachedProject } from '@/lib/client/project-cache';
import { shouldUseChatFormat } from '@/lib/agents/chat-apply';

interface ThesisReviewResult {
  overallAssessment: string;
  academicTone: string;
  structuralCompleteness: string;
  coherenceAndFlow: string;
  citationRigor: string;
  actionableRevisions: string[];
}

interface DefenseQuestion {
  question: string;
  category: 'METHODOLOGY' | 'LITERATURE' | 'FINDINGS' | 'LIMITATIONS';
  examinerIntent: string;
  suggestedDefense: string;
}

export default function ThesisAgentPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);
  const [activeTab, setActiveTab] = useState<'REVIEW' | 'DEFENSE'>('REVIEW');
  const [viewMode, setViewMode] = useState<'FORM' | 'CHAT'>('FORM');

  // Chapter Review Form (starts empty; prefilled from active project & saved chapters)
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterType, setChapterType] = useState('INTRODUCTION');
  const [chapterText, setChapterText] = useState('');
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewResult, setReviewResult] = useState<ThesisReviewResult | null>(null);
  const [sources, setSources] = useState<Array<{ index: number; title: string; year?: number; url: string }>>([]);
  const [latestChatReply, setLatestChatReply] = useState<{ reply: string; userMessage: string } | null>(null);
  const [isApplyingChat, setIsApplyingChat] = useState(false);
  const [refinedChatView, setRefinedChatView] = useState<string | null>(null);
  const [showChatFormat, setShowChatFormat] = useState(false);
  const [chatAdditions, setChatAdditions] = useState<Array<{ title: string; content: string }>>([]);

  const renderBoldText = (text: string) =>
    text.split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
      /^\*\*[^*]+\*\*$/.test(part) ? (
        <strong key={idx} className="font-bold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );

  const handleApplyChatToThesis = async () => {
    if (!latestChatReply) return;
    if (shouldUseChatFormat(latestChatReply.userMessage)) {
      setRefinedChatView(latestChatReply.reply);
      setShowChatFormat(true);
      setLatestChatReply(null);
      return;
    }
    setShowChatFormat(false);
    setChatAdditions((prev) => [
      ...prev,
      { title: latestChatReply.userMessage, content: latestChatReply.reply },
    ]);
    setLatestChatReply(null);
  };

  // Viva Defense Form
  const [thesisTitle, setThesisTitle] = useState('');
  const [isSimulatingDefense, setIsSimulatingDefense] = useState(false);
  const [defenseQuestions, setDefenseQuestions] = useState<DefenseQuestion[]>([]);
  const [targetLanguage, setTargetLanguage] = useState<'ar' | 'en'>(isArabic ? 'ar' : 'en');

  const buildDraftFromAgents123 = (project: StoredProject): string => {
    const sections: string[] = [];
    if (project.proposal) {
      sections.push(`1. Introduction & Background:\n${project.proposal.background || ''}`);
      if (project.proposal.problemStatement) {
        sections.push(`Problem Statement:\n${project.proposal.problemStatement}`);
      }
      if (Array.isArray(project.proposal.objectives) && project.proposal.objectives.length > 0) {
        sections.push(`Objectives:\n${project.proposal.objectives.map((o, i) => `${i + 1}. ${o}`).join('\n')}`);
      }
    }
    if (Array.isArray(project.publications) && project.publications.length > 0) {
      sections.push(
        `2. Literature Synthesis (${project.publications.length} Verified Papers):\n` +
          project.publications
            .slice(0, 4)
            .map((p, i) => `[${i + 1}] ${p.title} (${p.year || 'N/A'}) — DOI: ${p.doi || p.url || 'Verified'}`)
            .join('\n')
      );
    }
    if (project.methodology && project.methodology.suggestedDesign) {
      sections.push(
        `3. Methodology (${project.methodology.researchType || 'Mixed-Methods'}):\n${project.methodology.suggestedDesign}\nSampling: ${project.methodology.samplingStrategy || ''}\nEthics: ${project.methodology.ethicalConsiderations || ''}`
      );
    }
    return sections.join('\n\n').trim();
  };

  const handleProjectSelect = (project: StoredProject) => {
    setActiveProject(project);
    if (project.proposal?.title || project.title) {
      setThesisTitle(project.proposal?.title || project.title);
    }
    if (project.chapters && project.chapters.length > 0 && project.chapters[0].content?.trim()) {
      const firstChap = project.chapters[0];
      setChapterTitle(firstChap.title || 'Chapter 1: Integrated Thesis Draft');
      setChapterText(firstChap.content);
    } else {
      const assembled = buildDraftFromAgents123(project);
      if (assembled) {
        setChapterTitle('Integrated Draft (From Agents 1, 2 & 3)');
        setChapterText(assembled);
      }
    }
  };

  React.useEffect(() => {
    setTargetLanguage(isArabic ? 'ar' : 'en');
  }, [isArabic]);

  // Run Chapter Review with Fanar
  const handleReviewChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapterText.trim()) return;

    setIsReviewing(true);
    setReviewResult(null);

    try {
      const res = await fetch('/api/agents/thesis-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject?.id,
          chapterTitle,
          chapterType,
          content: chapterText,
          chapterContent: chapterText,
          academicLevel: 'MASTERS',
          language: targetLanguage,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setReviewResult(data.review);
        if (Array.isArray(data.sources) && data.sources.length > 0) {
          setSources(data.sources);
        }
        if (activeProject?.id) {
          patchCachedProject(activeProject.id, {
            chapters: [
              {
                id: 'chap_01',
                chapterNumber: 1,
                title: chapterTitle,
                content: chapterText,
                wordCount: chapterText.split(/\s+/).filter(Boolean).length,
                version: 1,
                updatedAt: new Date().toISOString(),
                reviews: data.review
                  ? [{ reviewedAt: new Date().toISOString(), feedback: data.review.overallAssessment || '', suggestions: data.review.suggestions || [] }]
                  : [],
              },
            ],
          });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsReviewing(false);
    }
  };

  // Run Viva Defense Simulation with Fanar
  const handleSimulateDefense = async () => {
    setIsSimulatingDefense(true);
    setDefenseQuestions([]);

    try {
      const res = await fetch('/api/agents/thesis-defense', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject?.id,
          thesisTitle,
          methodologySummary: activeProject?.methodology?.suggestedDesign || 'Empirical and qualitative evaluation across academic cohorts',
          academicLevel: 'MASTERS',
          language: targetLanguage,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const qs = data.questions || [];
        setDefenseQuestions(qs);
        if (activeProject?.id && qs.length > 0) {
          patchCachedProject(activeProject.id, {
            defenseQuestions: qs.map((q: DefenseQuestion) => q.question),
          });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSimulatingDefense(false);
    }
  };

  return (
    <div className="space-y-6" dir={direction}>
      {/* Active Project Banner */}
      <ActiveProjectBanner onProjectSelect={handleProjectSelect} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Agent 4 • Fanar Thesis Review & Viva Defense Simulator</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {isArabic ? 'مراجعة الأطروحة ومحاكاة المناقشة' : 'Thesis Review & Defense Preparation'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {isArabic
              ? 'تقييم نقدي لفصول الأطروحة، فحص النبرة العلمية والاستشهادات، واختبار الطالب عبر محاكاة أسئلة لجان المناقشة الصعبة.'
              : 'Critique thesis drafts, verify citations and coherence, and prepare for viva defense with simulated examiner questions.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/agents/paper-compiler"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-md shadow-emerald-700/20 transition active:scale-95"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isArabic ? 'صياغة وثيقة الجامعة (PDF)' : 'Official University Paper (PDF)'}</span>
          </Link>

          {/* Tab Switcher */}
          <div className="inline-flex rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-1 shadow-sm">
            <button
              onClick={() => setActiveTab('REVIEW')}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${activeTab === 'REVIEW'
                ? 'bg-amber-700 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                }`}
            >
              {isArabic ? 'مراجعة فصول الأطروحة' : 'Chapter Review'}
            </button>
            <button
              onClick={() => setActiveTab('DEFENSE')}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${activeTab === 'DEFENSE'
                ? 'bg-amber-700 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                }`}
            >
              {isArabic ? 'محاكاة لجنة الدفاع (Viva)' : 'Viva Defense Simulator'}
            </button>
          </div>
        </div>
      </div>

      {/* Dual Mode Switcher: Form & Viva Simulator vs Interactive Chatbot */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 w-fit">
        <button
          type="button"
          onClick={() => setViewMode('FORM')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${viewMode === 'FORM'
            ? 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-400 shadow-sm border border-slate-200/50 dark:border-slate-700'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
        >
          <Sliders className="w-4 h-4" />
          <span>{isArabic ? 'نموذج التدقيق المنظم ومحاكي اللجنة' : 'Structured Review & Viva Matrix'}</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('CHAT')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${viewMode === 'CHAT'
            ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
        >
          <Bot className="w-4 h-4" />
          <span>{isArabic ? 'المحادثة التفاعلية مع لجنة المناقشة (Viva Chatbot)' : 'Interactive Viva Chatbot'}</span>
        </button>
      </div>

      {/* SIDE-BY-SIDE: Left = Form or Interactive Chatbot | Right = Always-Visible Critique / Refined Output */}
      {activeTab === 'REVIEW' || viewMode === 'CHAT' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            {viewMode === 'CHAT' ? (
              <div className="space-y-3">
                {latestChatReply && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3">
                    <div className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                      {isArabic
                        ? 'تم استلام رد جديد — طبّقه مباشرة على اللوحة اليمنى:'
                        : 'New chat reply ready — apply it to the right panel:'}
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyChatToThesis}
                      disabled={isApplyingChat}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 disabled:opacity-50 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition"
                    >
                      {isApplyingChat ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      <span>{isApplyingChat ? (isArabic ? 'جاري التحديث...' : 'Updating...') : (isArabic ? 'تطبيق على اللوحة اليمنى' : 'Apply to Right Panel')}</span>
                    </button>
                  </div>
                )}
                <AgentChatInterface
                  agentType="thesis"
                  agentNameAr="مدقق الرسائل ومحاكي لجان المناقشة"
                  agentNameEn="Thesis Reviewer & Viva Defense Examiner"
                  agentRoleAr="نقد الفصول الأكاديمية، محاكاة أسئلة لجان المناقشة العلنية، وتدريب الباحثين على الدفاع العلمي"
                  agentRoleEn="Dissertation chapter evaluation, challenging viva voce simulation, and scholarly defense coaching"
                  initialGreetingAr="مرحباً بك في منصة محاكاة لجان المناقشة والتدقيق الأكاديمي بجامعة الواحة. أنا مستعد لتدريبك على أصعب أسئلة لجان التحكيم ونقد فصول رسالتك. ما هو عنوان رسالتك أو الفصل الذي ترغب بمناقشته؟"
                  initialGreetingEn="Welcome to the Thesis Review & Viva Defense Simulator at Al-Waha University. I am ready to challenge and coach you through the most rigorous external examiner questions and chapter reviews. What is your dissertation title or draft focus?"
                  suggestedPromptsAr={[
                    'وجه لي أصعب 3 أسئلة قد يطرحها الممتحن الخارجي حول حدود دراستي الميدانية.',
                    'راجع هذا المقطع من الفصل الثالث ونبهني إلى أي ضعف في تبرير اختيار العينة.',
                    'كيف أجيب بثقة إذا سألني الممتحن: "ما هي القيمة المضافة الحقيقية لبحثك مقارنة بدراسة فلان؟"',
                    'هل صياغة فرضياتي الأكاديمية دقيقة وقابلة للاختبار التجريبي؟',
                  ]}
                  suggestedPromptsEn={[
                    'Simplify this into 3 short bullet points.',
                    'Ask me the 3 most challenging Viva questions regarding my empirical limitations.',
                    'Review this paragraph from Chapter 3 and flag weaknesses in sample justification.',
                    'How should I respond if an examiner asks: "What is your novel theoretical contribution?"',
                  ]}
                  currentContext={
                    reviewResult
                      ? `Thesis: ${thesisTitle}\nChapter: ${chapterTitle}\nGenerated Critique: ${JSON.stringify(reviewResult)}`
                      : defenseQuestions.length > 0
                        ? `Thesis: ${thesisTitle}\nGenerated Viva Questions: ${defenseQuestions.map(q => q.question).join('; ')}`
                        : thesisTitle
                          ? `Thesis: ${thesisTitle}\nDraft Excerpt: ${chapterText.slice(0, 500)}`
                          : ''
                  }
                  onReplyReceived={(reply, userMessage) => setLatestChatReply({ reply, userMessage })}
                />
              </div>
            ) : (
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                  <FileCheck2 className="h-4 w-4 text-amber-600" />
                  <span>{isArabic ? 'فحص ونقد مسودة الفصل' : 'Input Chapter Draft'}</span>
                </h2>

                <form onSubmit={handleReviewChapter} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {isArabic ? 'عنوان الفصل' : 'Chapter Title'}
                    </label>
                    <input
                      type="text"
                      required
                      value={chapterTitle}
                      onChange={(e) => setChapterTitle(e.target.value)}
                      className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-amber-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {isArabic ? 'نوع الفصل' : 'Chapter Type'}
                    </label>
                    <select
                      value={chapterType}
                      onChange={(e) => setChapterType(e.target.value)}
                      className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-amber-600 focus:outline-none"
                    >
                      <option value="INTRODUCTION">Introduction (المقدمة والخلفية)</option>
                      <option value="LITERATURE_REVIEW">Literature Review (مراجعة الأدبيات)</option>
                      <option value="METHODOLOGY">Methodology (المنهجية العلمية)</option>
                      <option value="RESULTS">Results & Findings (النتائج والتحليل)</option>
                      <option value="DISCUSSION">Discussion & Limitations (المناقشة والمحددات)</option>
                      <option value="CONCLUSION">Conclusion (الخاتمة والتوصيات)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {isArabic ? 'نص الفصل الأكاديمي' : 'Chapter Draft Text'}
                    </label>
                    <textarea
                      rows={8}
                      required
                      value={chapterText}
                      onChange={(e) => setChapterText(e.target.value)}
                      className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 text-xs text-slate-900 dark:text-white focus:border-amber-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      {isArabic ? 'لغة المراجعة النقدية' : 'Critique Language'}
                    </label>
                    <div className="flex items-center gap-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="thesisCritiqueLang"
                          value="ar"
                          checked={targetLanguage === 'ar'}
                          onChange={() => setTargetLanguage('ar')}
                          className="text-amber-700 focus:ring-amber-600"
                        />
                        <span>العربية (Arabic)</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="thesisCritiqueLang"
                          value="en"
                          checked={targetLanguage === 'en'}
                          onChange={() => setTargetLanguage('en')}
                          className="text-amber-700 focus:ring-amber-600"
                        />
                        <span>English</span>
                      </label>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isReviewing}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-700 py-3 text-xs font-bold text-white shadow hover:bg-amber-800 disabled:opacity-50 transition"
                  >
                    {isReviewing ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>{isArabic ? 'جاري الفحص الأكاديمي بواسطة نموذج فنار...' : 'Fanar Critiquing Draft...'}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>{isArabic ? 'بدء الفحص والمراجعة النقدية' : 'Critique Chapter with Fanar'}</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Chapter Review Output */}
          <div className="lg:col-span-7 space-y-4">
            {showChatFormat && refinedChatView ? (
              <div className="rounded-3xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {isArabic ? 'المراجعة المبسّطة (من المحادثة)' : 'Refined Review Output (Chat Format)'}
                    </h3>
                  </div>
                  {reviewResult && (
                    <button
                      type="button"
                      onClick={() => setShowChatFormat(false)}
                      className="px-3 py-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {isArabic ? 'العودة للعرض المنظم' : 'Back to Structured'}
                    </button>
                  )}
                </div>
                <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  <RichTextRenderer content={refinedChatView} />
                </div>
              </div>
            ) : reviewResult ? (
              <div className="space-y-4">
                <div className="rounded-3xl border border-amber-200 dark:border-amber-900/40 bg-gradient-to-br from-amber-50/50 to-white dark:to-slate-850 p-6 shadow-sm">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                    {isArabic ? 'التقييم الأكاديمي الإجمالي' : 'Overall Academic Critique'}
                  </span>
                  <p className="mt-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {reviewResult.overallAssessment || (reviewResult as any).critique}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                      {isArabic ? 'النبرة العلمية' : 'Academic Tone'}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {reviewResult.academicTone || (isArabic ? 'نبرة علمية متزنة ورصينة' : 'Formal scholarly tone')}
                    </p>
                  </div>

                  <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                      {isArabic ? 'الترابط والتدفق المنطقي' : 'Coherence & Flow'}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {reviewResult.coherenceAndFlow || (isArabic ? 'تسلسل منطقي بين الفرضيات والنتائج' : 'Clear logical flow between sections')}
                    </p>
                  </div>
                </div>

                <div className="rounded-3xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/20 dark:bg-emerald-950/20 p-6 shadow-sm">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400 mb-3 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{isArabic ? 'توصيات التعديل الإجرائية' : 'Actionable Revision Recommendations'}</span>
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                    {((Array.isArray(reviewResult.actionableRevisions)
                      ? reviewResult.actionableRevisions
                      : Array.isArray((reviewResult as any).suggestions)
                        ? (reviewResult as any).suggestions
                        : [(reviewResult.actionableRevisions || (reviewResult as any).suggestions)].filter(Boolean)
                    ) as string[]).map((rev, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-600 font-bold">•</span>
                        <span>{rev}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Added Sections / Tables from Interactive Chat */}
                {chatAdditions.map((item, idx) => (
                  <div key={idx} className="rounded-3xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-850 p-5 shadow-sm space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isArabic ? 'إضافة من المحادثة:' : 'Added from Interactive Chat:'} {item.title}</span>
                    </h4>
                    <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                      <RichTextRenderer content={item.content} />
                    </div>
                  </div>
                ))}

                {/* Source Model & Direct Clickable Paper References */}
                <div className="rounded-2xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/30 px-4 py-3 space-y-2 text-[11px] text-slate-700 dark:text-slate-300">
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>{isArabic ? 'النموذج المستخدم: Fanar AI (QCRI)' : 'Source Model: Fanar AI (QCRI Sovereign)'}</span>
                    </span>
                    <span className="text-[10px] text-amber-800 dark:text-amber-300 font-bold">
                      {isArabic ? 'المراجع المباشرة:' : 'Direct Paper References:'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(sources.length > 0
                      ? sources
                      : (activeProject?.publications || []).slice(0, 3).map((p, idx) => ({
                        index: idx + 1,
                        title: p.title,
                        year: p.year,
                        url: p.url || (p.doi ? `https://doi.org/${p.doi}` : ''),
                      })).filter((s) => s.url)
                    ).map((src) => (
                      <a
                        key={src.index}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-700 text-[10px] font-semibold text-amber-800 dark:text-amber-300 hover:border-amber-500 hover:underline max-w-full"
                        title={src.url}
                      >
                        <span className="font-bold">[{src.index}]</span>
                        <span className="truncate max-w-[260px]">{src.title}{src.year ? ` (${src.year})` : ''}</span>
                        <span>↗</span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-850/50 p-12 text-center">
                <FileCheck2 className="h-10 w-10 text-slate-400 mx-auto" />
                <h3 className="mt-3 text-sm font-bold text-slate-700 dark:text-slate-300">
                  {isArabic ? 'بانتظار مسودة الفصل' : 'No Chapter Critiqued Yet'}
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  {isArabic
                    ? 'أدخل نص الفصل واضغط على "بدء الفحص والمراجعة النقدية" لتحليله بدقة.'
                    : 'Paste your draft text and run the critique engine.'}
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Viva Defense Simulator Mode */
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {isArabic ? 'محاكي مناقشة الأطروحة (Viva Defense Simulator)' : 'Simulated Viva Examination'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isArabic
                    ? 'يقوم نموذج فنار بمحاكاة أسئلة ممتحن خارجي صارم لاختبار متانة منهجيتك، استشهاداتك، وتفسيرك للنتائج.'
                    : 'Simulates rigorous viva defense questions with examiner intent and model defense answers.'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <span className="font-bold">{isArabic ? 'لغة الأسئلة:' : 'Questions Language:'}</span>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="thesisVivaLang"
                      value="ar"
                      checked={targetLanguage === 'ar'}
                      onChange={() => setTargetLanguage('ar')}
                      className="text-amber-700 focus:ring-amber-600"
                    />
                    <span>العربية (Arabic)</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="thesisVivaLang"
                      value="en"
                      checked={targetLanguage === 'en'}
                      onChange={() => setTargetLanguage('en')}
                      className="text-amber-700 focus:ring-amber-600"
                    />
                    <span>English</span>
                  </label>
                </div>

                <button
                  onClick={handleSimulateDefense}
                  disabled={isSimulatingDefense}
                  className="inline-flex items-center gap-2 rounded-2xl bg-amber-700 px-6 py-3 text-xs sm:text-sm font-bold text-white shadow hover:bg-amber-800 disabled:opacity-50 transition shrink-0"
                >
                  {isSimulatingDefense ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>{isArabic ? 'جاري توليد أسئلة اللجنة...' : 'Generating Questions...'}</span>
                    </>
                  ) : (
                    <>
                      <HelpCircle className="h-4 w-4" />
                      <span>{isArabic ? 'توليد أسئلة المناقشة الحية' : 'Simulate Viva Questions'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Defense Questions Grid */}
          {defenseQuestions.length > 0 && (
            <div className="space-y-4">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {isArabic ? `تم إعداد ${defenseQuestions.length} أسئلة تحدي` : `${defenseQuestions.length} Challenging Questions Prepared`}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {defenseQuestions.map((q: any, i) => (
                  <div
                    key={i}
                    className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-amber-100 dark:bg-amber-950 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                        {typeof q === 'object' ? (q.category || 'METHODOLOGY') : 'METHODOLOGY'}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">Q{i + 1}</span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      "{typeof q === 'object' ? (q.question || String(q)) : String(q)}"
                    </h4>

                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-400">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                        {isArabic ? 'هدف الممتحن من السؤال:' : 'Examiner Intent:'}
                      </div>
                      <div>
                        {typeof q === 'object' && q.examinerIntent
                          ? q.examinerIntent
                          : (isArabic ? 'فحص الرصانة المنهجية وقابلية تعميم النتائج.' : 'Testing methodological rigor and generalizability.')}
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 text-xs text-emerald-900 dark:text-emerald-300">
                      <div className="font-bold text-emerald-800 dark:text-emerald-200 mb-1">
                        {isArabic ? 'استراتيجية الإجابة المقترحة للطالب:' : 'Suggested Defense Argument:'}
                      </div>
                      <div>
                        {typeof q === 'object' && q.suggestedDefense
                          ? q.suggestedDefense
                          : (isArabic ? 'بيّن المعايير التجريبية والأدلة الإحصائية التي تدعم قرارك.' : 'Cite your empirical validation data and comparative benchmarks.')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
