'use client';

import React, { useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import {
  Lightbulb,
  Sparkles,
  Send,
  Save,
  CheckCircle2,
  RefreshCw,
  FileText,
  AlertCircle,
  ChevronDown,
  Layers,
  ArrowRight,
  ListOrdered,
  HelpCircle,
  Compass,
  BookmarkPlus,
  Bot,
  Sliders
} from 'lucide-react';
import AgentChatInterface from '@/components/agents/AgentChatInterface';
import { RichTextRenderer } from '@/components/agents/RichTextRenderer';
import { ActiveProjectBanner } from '@/components/academic/ActiveProjectBanner';
import { StoredProject } from '@/lib/server/storage';
import { patchCachedProject } from '@/lib/client/project-cache';
import { shouldUseChatFormat } from '@/lib/agents/chat-apply';

interface ProposalData {
  title: string;
  background: string;
  problemStatement: string;
  objectives: string[];
  researchQuestions: string[];
  hypotheses?: string[];
  methodologyOverview?: string;
  scopeAndLimitations: string;
  potentialContributions: string[];
  suggestedNextSteps: string[];
}

export default function ProposalAgentPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);
  const [field, setField] = useState('');
  const [academicLevel, setAcademicLevel] = useState<'UNDERGRADUATE' | 'MASTERS' | 'PHD'>('MASTERS');
  const [researchInterests, setResearchInterests] = useState('');
  const [initialIdea, setInitialIdea] = useState('');
  const [targetLanguage, setTargetLanguage] = useState<'ar' | 'en'>(isArabic ? 'ar' : 'en');
  const [viewMode, setViewMode] = useState<'FORM' | 'CHAT'>('FORM');

  React.useEffect(() => {
    setTargetLanguage(isArabic ? 'ar' : 'en');
  }, [isArabic]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [proposal, setProposal] = useState<ProposalData | null>(null);
  const [sources, setSources] = useState<Array<{ index: number; title: string; year?: number; url: string }>>([]);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [latestChatReply, setLatestChatReply] = useState<{ reply: string; userMessage: string } | null>(null);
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

  const toText = (val: unknown): string => {
    if (val === null || val === undefined) return '';
    if (typeof val === 'string') return val;
    if (Array.isArray(val)) return val.map(toText).filter(Boolean).join('. ');
    if (typeof val === 'object') return Object.values(val as Record<string, unknown>).map(toText).filter(Boolean).join(' — ');
    return String(val);
  };

  const handleProjectSelect = (project: StoredProject) => {
    setActiveProject(project);
    if (project.researchField) setField(project.researchField);
    if (project.academicLevel) {
      const lvl = project.academicLevel.toUpperCase();
      if (lvl.includes('UNDER')) setAcademicLevel('UNDERGRADUATE');
      else if (lvl.includes('PHD') || lvl.includes('DOCTOR')) setAcademicLevel('PHD');
      else setAcademicLevel('MASTERS');
    }
    if (project.description || project.title) {
      setInitialIdea(project.description || project.title);
    }
    if (project.proposal && project.proposal.title) {
      setProposal({
        title: project.proposal.title,
        background: project.proposal.background || '',
        problemStatement: project.proposal.problemStatement || '',
        objectives: project.proposal.objectives || [],
        researchQuestions: project.proposal.questions || [],
        hypotheses: project.proposal.hypotheses || [],
        scopeAndLimitations: project.proposal.scopeAndLimitations || '',
        potentialContributions: project.proposal.expectedContribution ? [project.proposal.expectedContribution] : [],
        suggestedNextSteps: project.proposal.suggestedNextSteps ? [project.proposal.suggestedNextSteps] : [],
      });
    }
  };

  // Section refinement state
  const [refiningSection, setRefiningSection] = useState<string | null>(null);
  const [refinementPrompt, setRefinementPrompt] = useState('');
  const [isRefining, setIsRefining] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    setProposal(null);
    setSavedSuccess(false);

    try {
      const res = await fetch('/api/agents/proposal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject?.id,
          field,
          academicLevel,
          level: academicLevel,
          interests: researchInterests,
          initialIdea,
          idea: initialIdea,
          language: targetLanguage,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setProposal(data.proposal);
        if (Array.isArray(data.sources) && data.sources.length > 0) {
          setSources(data.sources);
        }
        if (activeProject?.id && data.proposal) {
          patchCachedProject(activeProject.id, {
            proposal: data.proposal,
            title: data.proposal.title || activeProject.title,
          });
        }
      } else {
        const errorData = await res.json().catch(() => ({}));
        alert(errorData.error || (isArabic ? 'حدث خطأ أثناء معالجة الطلب' : 'Failed to generate proposal. Please try again.'));
      }
    } catch (err) {
      console.error('Error generating proposal:', err);
      alert(isArabic ? 'تعذر الاتصال بالخادم. يرجى المحاولة لاحقاً.' : 'Network error. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveToProject = async () => {
    if (!proposal) return;
    const targetId = activeProject?.id || 'proj_ai_alwaha_01';
    patchCachedProject(targetId, {
      proposal: proposal as any,
      title: proposal.title,
    });
    try {
      const res = await fetch(`/api/research-projects/${targetId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proposal,
          title: proposal.title,
        }),
      });

      if (res.ok) {
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    } catch {
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    }
  };

  const [isApplyingChat, setIsApplyingChat] = useState(false);

  const handleApplyChatToProposal = () => {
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

  return (
    <div className="space-y-6" dir={direction}>
      {/* Active Project Banner */}
      <ActiveProjectBanner onProjectSelect={handleProjectSelect} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <Lightbulb className="h-3.5 w-3.5" />
            <span>Agent 1 • Fanar AI Powered</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {isArabic ? 'موضوع ومقترح البحث' : 'Research Topic & Proposal Agent'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {isArabic
              ? 'توليد وصياغة مقترح أكاديمي منهجي معتمد لجامعة الواحة، مع فحص الجدوى وتحديد أهداف وأسئلة البحث.'
              : 'Brainstorm academic problems, formulate research objectives and questions, and structure complete research proposals.'}
          </p>
        </div>

        {proposal && (
          <button
            onClick={handleSaveToProject}
            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition"
          >
            {savedSuccess ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>{isArabic ? 'تم الحفظ في المشروع' : 'Saved to Project'}</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>{isArabic ? 'حفظ المقترح في المشروع' : 'Save Proposal to Project'}</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Dual Mode Switcher: Form & Proposal Generator vs Interactive Chatbot */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 w-fit">
        <button
          type="button"
          onClick={() => setViewMode('FORM')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            viewMode === 'FORM'
              ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm border border-slate-200/50 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>{isArabic ? 'نموذج المقترح المنظم' : 'Structured Proposal Generator'}</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('CHAT')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            viewMode === 'CHAT'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Bot className="w-4 h-4" />
          <span>{isArabic ? 'المحادثة التفاعلية لتطوير الفكرة (Chatbot)' : 'Interactive Idea Chatbot'}</span>
        </button>
      </div>

      {/* SIDE-BY-SIDE: Left = Form or Interactive Chatbot | Right = Always-Visible Structured Proposal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Chatbot OR Proposal Parameters Form */}
        <div className="lg:col-span-5 space-y-4">
          {viewMode === 'CHAT' ? (
            <div className="space-y-3">
              {latestChatReply && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3">
                  <div className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                    {isArabic
                      ? 'تم استلام رد جديد — طبّقه مباشرة على المقترح المهيكل:'
                      : 'New chat reply ready — apply it to the Structured Proposal on the right:'}
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyChatToProposal}
                    disabled={isApplyingChat}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition"
                  >
                    {isApplyingChat ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    <span>{isApplyingChat ? (isArabic ? 'جاري التحديث...' : 'Updating...') : (isArabic ? 'تطبيق على المقترح' : 'Apply to Right Panel')}</span>
                  </button>
                </div>
              )}
              <AgentChatInterface
                agentType="proposal"
                agentNameAr="مطور المقترحات البحثية وصياغة الفرضيات"
                agentNameEn="Research Proposal & Hypothesis Architect"
                agentRoleAr="بلورة مشكلة البحث، اشتقاق الأهداف الذكية، وتوليد الفرضيات الصفرية والبديلة"
                agentRoleEn="Problem statement crystallization, SMART objectives, null & directional hypotheses formulation"
                initialGreetingAr="أهلاً بك! أنا مطور المقترحات البحثية في جامعة الواحة. دعنا نعمل معاً على بلورة فكرتك البحثية، تحويلها إلى مشكلة علمية دقيقة، وصياغة فرضيات رصينة قابلة للقياس. ما هي فكرتك الأولية؟"
                initialGreetingEn="Welcome! I am your Research Proposal & Hypothesis Architect at Al-Waha University. Let us turn your research idea into a rigorous problem statement with SMART objectives and testable hypotheses. What is your initial idea?"
                suggestedPromptsAr={[
                  'ساعدني في صياغة مشكلة بحث حول تطبيقات الذكاء الاصطناعي في الاستدامة المائية.',
                  'كيف أحول هذا الهدف العام إلى 3 أهداف فرعية ذكية وقابلة للقياس؟',
                  'اقترح صياغة فرضيات صفرية وفرضيات بديلة لبحث مقارن.',
                  'ما هي العناصر الأساسية التي يجب أن يتضمنها مقترح الماجستير ليحظى بموافقة اللجنة؟',
                ]}
                suggestedPromptsEn={[
                  'Simplify this into 3 short bullet points.',
                  'Help me formulate a sharp problem statement on EV fast charging.',
                  'How do I convert a broad research aim into 3 measurable specific objectives?',
                  'Suggest directional and null hypotheses for a comparative experimental study.',
                ]}
                currentContext={
                  proposal
                    ? `Generated Proposal:\nTitle: ${toText(proposal.title)}\nBackground: ${toText(proposal.background)}\nProblem Statement: ${toText(proposal.problemStatement)}\nObjectives: ${toText(proposal.objectives)}\nQuestions: ${toText(proposal.researchQuestions)}\nScope & Limitations: ${toText(proposal.scopeAndLimitations)}`
                    : initialIdea
                    ? `Initial Idea: ${initialIdea}`
                    : ''
                }
                onReplyReceived={(reply, userMessage) => setLatestChatReply({ reply, userMessage })}
              />
            </div>
          ) : (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <Compass className="h-4 w-4 text-emerald-600" />
              <span>{isArabic ? 'محددات المقترح الأكاديمي' : 'Proposal Parameters'}</span>
            </h2>

            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isArabic ? 'المجال أو التخصص البحثي' : 'Research Field / Discipline'}
                </label>
                <input
                  type="text"
                  required
                  value={field}
                  onChange={(e) => setField(e.target.value)}
                  className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isArabic ? 'المستوى الأكاديمي للطالب' : 'Student Academic Level'}
                </label>
                <select
                  value={academicLevel}
                  onChange={(e) => setAcademicLevel(e.target.value as any)}
                  className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                >
                  <option value="UNDERGRADUATE">Final-Year Undergraduate (تخرج بكالوريوس)</option>
                  <option value="MASTERS">Master’s Thesis (أطروحة ماجستير)</option>
                  <option value="PHD">Ph.D. Dissertation (أطروحة دكتوراه)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isArabic ? 'الاهتمامات والكلمات المفتاحية' : 'Research Interests & Keywords'}
                </label>
                <input
                  type="text"
                  value={researchInterests}
                  onChange={(e) => setResearchInterests(e.target.value)}
                  className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isArabic ? 'الفكرة البحثية الأولية' : 'Initial Research Idea'}
                </label>
                <textarea
                  rows={4}
                  value={initialIdea}
                  onChange={(e) => setInitialIdea(e.target.value)}
                  placeholder={
                    isArabic
                      ? 'ما المشكلة التي ترغب في معالجتها؟ ما السياق المقترح؟'
                      : 'Describe the problem you want to address...'
                  }
                  className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isArabic ? 'لغة المقترح' : 'Proposal Language'}
                </label>
                <div className="mt-1 flex items-center gap-4 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="lang"
                      checked={targetLanguage === 'ar'}
                      onChange={() => setTargetLanguage('ar')}
                      className="text-emerald-700 focus:ring-emerald-600"
                    />
                    <span>العربية (Arabic)</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="lang"
                      checked={targetLanguage === 'en'}
                      onChange={() => setTargetLanguage('en')}
                      className="text-emerald-700 focus:ring-emerald-600"
                    />
                    <span>English</span>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-xs font-bold text-white shadow hover:bg-emerald-800 disabled:opacity-50 transition"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>{isArabic ? 'جاري الصياغة بواسطة نموذج فنار...' : 'Synthesizing with Fanar...'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>{isArabic ? 'توليد المقترح الأكاديمي' : 'Generate Structured Proposal'}</span>
                  </>
                )}
              </button>
            </form>
          </div>
          )}
        </div>

        {/* Structured Proposal Output (Right Column) */}
        <div className="lg:col-span-7">
          {isGenerating ? (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-12 text-center shadow-sm">
              <RefreshCw className="h-10 w-10 text-emerald-600 animate-spin mx-auto" />
              <h3 className="mt-4 text-base font-bold text-slate-800 dark:text-slate-200">
                {isArabic ? 'نموذج Fanar يقوم بصياغة المقترح...' : 'Fanar Model is Structuring Your Academic Proposal...'}
              </h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                {isArabic
                  ? 'جاري صياغة مشكلة البحث، الأهداف، أسئلة البحث، والفرضيات الأكاديمية بدقة.'
                  : 'Synthesizing background, problem statement, research questions, and scope.'}
              </p>
            </div>
          ) : proposal ? (
            <div className="space-y-4">
              {/* Proposal Title Header */}
              <div className="rounded-3xl border border-emerald-200 dark:border-emerald-800 bg-gradient-to-br from-emerald-50/50 to-white dark:to-slate-850 p-6 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                  {isArabic ? 'عنوان البحث المقترح' : 'Proposed Research Title'}
                </span>
                <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                  {toText(proposal.title)}
                </h2>
              </div>

              {/* Background and Context */}
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                  1. {isArabic ? 'الخلفية والسياق الأكاديمي (Background)' : 'Background and Context'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {toText(proposal.background)}
                </p>
              </div>

              {/* Research Problem Statement */}
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                  2. {isArabic ? 'مشكلة البحث (Problem Statement)' : 'Research Problem'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {toText(proposal.problemStatement)}
                </p>
              </div>

              {/* Objectives */}
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3">
                  3. {isArabic ? 'أهداف البحث (Research Objectives)' : 'Research Objectives'}
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {((Array.isArray(proposal.objectives) ? proposal.objectives : [proposal.objectives].filter(Boolean)) as unknown[]).map((obj, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        {i + 1}
                      </span>
                      <span>{toText(obj)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Research Questions */}
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3">
                  4. {isArabic ? 'أسئلة البحث (Research Questions)' : 'Research Questions'}
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {((Array.isArray(proposal.researchQuestions)
                    ? proposal.researchQuestions
                    : Array.isArray((proposal as any).questions)
                    ? (proposal as any).questions
                    : [(proposal.researchQuestions || (proposal as any).questions)].filter(Boolean)
                  ) as unknown[]).map((q, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold">
                        Q{i + 1}
                      </span>
                      <span>{toText(q)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Hypotheses */}
              {((Array.isArray(proposal.hypotheses) ? proposal.hypotheses : [proposal.hypotheses].filter(Boolean)) as unknown[]).length > 0 && (
                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3">
                    5. {isArabic ? 'الفرضيات البحثية (Hypotheses)' : 'Hypotheses'}
                  </h3>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    {((Array.isArray(proposal.hypotheses) ? proposal.hypotheses : [proposal.hypotheses].filter(Boolean)) as unknown[]).map((h, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold">
                          H{i + 1}
                        </span>
                        <span>{toText(h)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Scope & Potential Contribution */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                    {isArabic ? 'نطاق البحث ومحدداته' : 'Scope & Limitations'}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {toText(proposal.scopeAndLimitations)}
                  </p>
                </div>

                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                    {isArabic ? 'المساهمة الأكاديمية المتوقعة' : 'Potential Contributions'}
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {((Array.isArray(proposal.potentialContributions)
                      ? proposal.potentialContributions
                      : Array.isArray((proposal as any).expectedContribution)
                      ? (proposal as any).expectedContribution
                      : [(proposal.potentialContributions || (proposal as any).expectedContribution)].filter(Boolean)
                    ) as unknown[]).map((c, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-emerald-600">•</span>
                        <span>{toText(c)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Added Sections / Tables from Interactive Chat */}
              {chatAdditions.map((item, idx) => (
                <div key={idx} className="rounded-3xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isArabic ? 'إضافة من المحادثة:' : 'Added from Interactive Chat:'} {item.title}</span>
                    </h4>
                  </div>
                  <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                    <RichTextRenderer content={item.content} />
                  </div>
                </div>
              ))}

              {/* Source Model & Direct Clickable Paper References */}
              <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/30 px-4 py-3 space-y-2 text-[11px] text-slate-700 dark:text-slate-300">
                <div className="flex items-center justify-between gap-2 font-semibold">
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{isArabic ? 'النموذج المستخدم: Fanar AI (QCRI)' : 'Source Model: Fanar AI (QCRI Sovereign)'}</span>
                  </span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">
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
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-700 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 hover:border-emerald-500 hover:underline max-w-full"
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
              <FileText className="h-10 w-10 text-slate-400 mx-auto" />
              <h3 className="mt-3 text-sm font-bold text-slate-700 dark:text-slate-300">
                {isArabic ? 'لم يتم توليد مقترح بعد' : 'No Proposal Generated Yet'}
              </h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                {isArabic
                  ? 'املأ محددات البحث واضغط على زر "توليد المقترح الأكاديمي" لبدء الصياغة الذكية بنموذج فنار.'
                  : 'Enter your research topic and idea, then click "Generate Structured Proposal" to run Fanar.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
