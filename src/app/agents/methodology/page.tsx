'use client';

import React, { useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import {
  LineChart,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Layers,
  ChevronRight,
  ShieldCheck,
  Send,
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

interface MethodologyAdvice {
  addressedLimitation?: string;
  methodologicalSolution?: string;
  researchDesign: string;
  justification: string;
  dataCollectionApproach: string;
  samplingStrategy: string;
  instruments: string[];
  dataAnalysisPlan: string[];
  limitations: string[];
  ethicalConsiderations: string[];
}

export default function MethodologyAgentPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);

  // Methodology form state (starts empty; prefilled from active project & proposal response)
  const [topic, setTopic] = useState('');
  const [targetLimitation, setTargetLimitation] = useState('');
  const [researchType, setResearchType] = useState<'QUANTITATIVE' | 'QUALITATIVE' | 'MIXED'>('QUALITATIVE');
  const [researchObjectives, setResearchObjectives] = useState('');

  const [isAdvising, setIsAdvising] = useState(false);
  const [methodologyAdvice, setMethodologyAdvice] = useState<MethodologyAdvice | null>(null);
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
  const [targetLanguage, setTargetLanguage] = useState<'ar' | 'en'>(isArabic ? 'ar' : 'en');
  const [viewMode, setViewMode] = useState<'FORM' | 'CHAT'>('FORM');

  const toText = (val: unknown): string => {
    if (val === null || val === undefined) return '';
    if (typeof val === 'string') return val;
    if (Array.isArray(val)) return val.map(toText).filter(Boolean).join('. ');
    if (typeof val === 'object') return Object.values(val as Record<string, unknown>).map(toText).filter(Boolean).join(' - ');
    return String(val);
  };

  const handleProjectSelect = (project: StoredProject) => {
    setActiveProject(project);
    if (project.proposal?.title || project.title) {
      setTopic(project.proposal?.title || project.title);
    }
    if (project.proposal?.scopeAndLimitations) {
      setTargetLimitation(toText(project.proposal.scopeAndLimitations));
    }
    const rawObjectives: unknown = project.proposal?.objectives;
    if (Array.isArray(rawObjectives) && rawObjectives.length > 0) {
      setResearchObjectives(rawObjectives.map((o, i) => `${i + 1}. ${toText(o)}`).join('\n'));
    } else if (typeof rawObjectives === 'string' && rawObjectives.trim()) {
      setResearchObjectives(rawObjectives);
    }
    if (project.methodology && project.methodology.suggestedDesign) {
      const meth = project.methodology;
      const rawPlan = meth.analysisPlan;
      const parsedPlan = Array.isArray(rawPlan)
        ? rawPlan.map(toText).filter(Boolean)
        : typeof rawPlan === 'string'
        ? rawPlan.split('\n').filter(Boolean)
        : rawPlan
        ? [toText(rawPlan)]
        : [];

      setMethodologyAdvice({
        addressedLimitation: toText((meth as any).addressedLimitation) || undefined,
        methodologicalSolution: toText((meth as any).methodologicalSolution) || undefined,
        researchDesign: toText(meth.suggestedDesign),
        justification: toText(meth.justification),
        dataCollectionApproach: toText(meth.dataCollection),
        samplingStrategy: toText(meth.samplingStrategy),
        instruments: Array.isArray(meth.instruments)
          ? meth.instruments.map(toText)
          : meth.instruments
          ? [toText(meth.instruments)]
          : [],
        dataAnalysisPlan: parsedPlan,
        limitations: Array.isArray(meth.limitations)
          ? meth.limitations.map(toText)
          : meth.limitations
          ? [toText(meth.limitations)]
          : [],
        ethicalConsiderations: Array.isArray(meth.ethicalConsiderations)
          ? meth.ethicalConsiderations.map(toText)
          : meth.ethicalConsiderations
          ? [toText(meth.ethicalConsiderations)]
          : [],
      });
      if (meth.researchType === 'Qualitative') setResearchType('QUALITATIVE');
      else if (meth.researchType === 'Quantitative') setResearchType('QUANTITATIVE');
      else setResearchType('MIXED');
    }
  };

  React.useEffect(() => {
    setTargetLanguage(isArabic ? 'ar' : 'en');
  }, [isArabic]);

  // Generate Methodology Advice via Fanar
  const handleGetMethodologyAdvice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAdvising(true);
    setMethodologyAdvice(null);

    try {
      const res = await fetch('/api/agents/methodology', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject?.id,
          topic,
          targetLimitation,
          researchType,
          objectives: researchObjectives.split('\n').filter(Boolean),
          academicLevel: 'MASTERS',
          level: 'Masters',
          language: targetLanguage,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setMethodologyAdvice(data.methodology);
        if (Array.isArray(data.sources) && data.sources.length > 0) {
          setSources(data.sources);
        }
        if (activeProject?.id && data.methodology) {
          patchCachedProject(activeProject.id, {
            methodology: {
              researchType: researchType === 'QUANTITATIVE' ? 'Quantitative' : researchType === 'QUALITATIVE' ? 'Qualitative' : 'Mixed-Methods',
              suggestedDesign: data.methodology.researchDesign || data.methodology.suggestedDesign || '',
              justification: data.methodology.justification || '',
              dataCollection: data.methodology.dataCollectionApproach || data.methodology.dataCollection || '',
              samplingStrategy: data.methodology.samplingStrategy || '',
              instruments: Array.isArray(data.methodology.instruments) ? data.methodology.instruments.join(', ') : (data.methodology.instruments || ''),
              analysisPlan: Array.isArray(data.methodology.dataAnalysisPlan) ? data.methodology.dataAnalysisPlan.join('\n') : (data.methodology.analysisPlan || ''),
              limitations: Array.isArray(data.methodology.limitations) ? data.methodology.limitations.join('; ') : (data.methodology.limitations || ''),
              ethicalConsiderations: Array.isArray(data.methodology.ethicalConsiderations) ? data.methodology.ethicalConsiderations.join('; ') : (data.methodology.ethicalConsiderations || ''),
              updatedAt: new Date().toISOString(),
            },
          });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAdvising(false);
    }
  };

  const handleApplyChatToMethodology = async () => {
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
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 dark:bg-purple-950 px-3 py-1 text-xs font-bold text-purple-800 dark:text-purple-300">
          <LineChart className="h-3.5 w-3.5" />
          <span>Agent 3 • Fanar Methodology & Research Design Advisor</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          {isArabic ? 'المنهجية العلمية وتصميم البحث' : 'Research Methodology & Academic Design Advisor'}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          {isArabic
            ? 'توجيه وتصميم منهجية البحث (نوعية، كمية، مختلطة)، صياغة خطط جمع البيانات وأسلوب العينات، وضمان الالتزام بأخلاقيات البحث الجامعي.'
            : 'Formulate rigorous research designs (qualitative, quantitative, or mixed-methods), participant sampling strategies, data collection protocols, and university ethical standards.'}
        </p>
      </div>

      {/* View Mode Toggle: Form vs Chat */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 w-fit">
        <button
          type="button"
          onClick={() => setViewMode('FORM')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            viewMode === 'FORM'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>{isArabic ? 'مستشار المنهجية الموجه' : 'Methodology Advisor'}</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('CHAT')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            viewMode === 'CHAT'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Bot className="w-4 h-4" />
          <span>{isArabic ? 'المحادثة التفاعلية (Chatbot)' : 'Interactive Chatbot'}</span>
        </button>
      </div>

      {/* SIDE-BY-SIDE: Left = Form or Interactive Chatbot | Right = Always-Visible Methodology */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          {viewMode === 'CHAT' ? (
            <div className="space-y-3">
              {latestChatReply && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/40 px-4 py-3">
                  <div className="text-xs font-semibold text-purple-900 dark:text-purple-200">
                    {isArabic
                      ? 'تم استلام رد جديد — طبّقه مباشرة على المنهجية:'
                      : 'New chat reply ready — apply it to the Methodology panel on the right:'}
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyChatToMethodology}
                    disabled={isApplyingChat}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 disabled:opacity-50 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition"
                  >
                    {isApplyingChat ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    <span>{isApplyingChat ? (isArabic ? 'جاري التحديث...' : 'Updating...') : (isArabic ? 'تطبيق على المنهجية' : 'Apply to Right Panel')}</span>
                  </button>
                </div>
              )}
              <AgentChatInterface
                agentType="methodology"
                agentNameAr="مستشار المنهجية وتصميم البحث"
                agentNameEn="Methodology & Research Design Advisor"
                agentRoleAr="تصميم المنهجيات البحثية، فحص العينات، ومواءمة أخلاقيات البحث العلمي"
                agentRoleEn="Qualitative, quantitative, and mixed-methods research design, participant sampling, and ethics"
                initialGreetingAr="أهلاً بك! أنا مستشار المنهجية البحثية في جامعة الواحة. كيف يمكنني مساعدتك في صياغة خطتك المنهجية، تحديد استراتيجية العينات، أو التأكد من سلامة بروتوكول الأخلاقيات؟"
                initialGreetingEn="Welcome! I am your Research Methodology Advisor at Al-Waha University. How can I assist you with structuring your qualitative or quantitative research design, sampling strategy, or ethical compliance?"
                suggestedPromptsAr={[
                  'كيف أصمم دراسة نوعية لمقابلات شبه مهيكلة حول تبني الذكاء الاصطناعي؟',
                  'ما هي استراتيجية اختيار العينة الأنسب لبحث يستهدف طلبة الدراسات العليا؟',
                  'ما هي الضوابط الأخلاقية المطلوبة لحماية خصوصية المشاركين وبياناتهم؟'
                ]}
                suggestedPromptsEn={[
                  'Simplify this into 3 short bullet points.',
                  'How should I justify a qualitative phenomenological design for my study?',
                  'What is the appropriate sampling strategy for graduate student research interviews?',
                  'What ethical considerations and consent forms are required under UAE data laws?'
                ]}
                currentContext={
                  methodologyAdvice
                    ? `Generated Methodology for "${topic}":\nDesign: ${toText(methodologyAdvice.researchDesign)}\nJustification: ${toText(methodologyAdvice.justification)}\nData Collection: ${toText(methodologyAdvice.dataCollectionApproach)}\nSampling: ${toText(methodologyAdvice.samplingStrategy)}\nAnalysis Plan: ${toText(methodologyAdvice.dataAnalysisPlan)}\nEthics: ${toText(methodologyAdvice.ethicalConsiderations)}`
                    : topic
                    ? `Research Topic: ${topic}\nApproach: ${researchType}`
                    : ''
                }
                onReplyReceived={(reply, userMessage) => setLatestChatReply({ reply, userMessage })}
              />
            </div>
          ) : (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                <Layers className="h-4 w-4 text-purple-600" />
                <span>{isArabic ? 'تصميم المنهجية وخطة التحليل' : 'Methodology Design & Strategy'}</span>
              </h2>

              <form onSubmit={handleGetMethodologyAdvice} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isArabic ? 'موضوع أو سؤال البحث' : 'Research Topic / Problem'}
                  </label>
                  <input
                    type="text"
                    required
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-purple-600 focus:outline-none"
                  />
                </div>

                {/* Target Limitation / Gap from Prior Literature */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {isArabic ? '🎯 القصور أو الفجوة في الأوراق السابقة (Limitation to Solve)' : '🎯 Target Literature Limitation / Gap to Solve'}
                    </label>
                    <span className="text-[10px] text-purple-600 dark:text-purple-400 font-medium">
                      {isArabic ? 'جوهر المنهجية كحل' : 'Methodology as Solution'}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={targetLimitation}
                    onChange={(e) => setTargetLimitation(e.target.value)}
                    placeholder={
                      isArabic
                        ? 'مثال: الدراسات السابقة اعتمدت على استبيانات عامة ولم تبحث في تجربة طلبة الجامعات في الإمارات نوعياً...'
                        : 'e.g., Prior studies only measured test scores and lacked qualitative depth in UAE higher education contexts...'
                    }
                    className="mt-1 block w-full rounded-xl border border-purple-200 dark:border-purple-800/60 bg-purple-50/30 dark:bg-purple-950/20 p-2.5 text-xs text-slate-900 dark:text-white focus:border-purple-600 focus:outline-none"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    {isArabic
                      ? 'المنهجية هي الحل العلمي والإجرائي المباشر لتخطي هذا القصور في الأدبيات السابقة.'
                      : 'Your methodology is designed as the operational scientific solution resolving this exact gap.'}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isArabic ? 'النمط المنهجي للدراسة' : 'Methodological Approach'}
                  </label>
                  <select
                    value={researchType}
                    onChange={(e) => setResearchType(e.target.value as any)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-purple-600 focus:outline-none"
                  >
                    <option value="QUALITATIVE">
                      {isArabic ? 'منهج نوعي (Qualitative: مقابلات، مجموعات تركيز، تحليل موضوعي)' : 'Qualitative (Interviews, Focus Groups, Thematic Analysis)'}
                    </option>
                    <option value="QUANTITATIVE">
                      {isArabic ? 'منهج كمي (Quantitative: استبانات، نمذجة، قياسات تجريبية)' : 'Quantitative (Surveys, Empirical Measurements)'}
                    </option>
                    <option value="MIXED">
                      {isArabic ? 'منهج مختلط (Mixed-Methods: هجين كمي ونوعي متزامن)' : 'Mixed-Methods (Combined Qualitative & Quantitative)'}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isArabic ? 'أهداف وتساؤلات البحث' : 'Research Objectives & Inquiries'}
                  </label>
                  <textarea
                    rows={4}
                    value={researchObjectives}
                    onChange={(e) => setResearchObjectives(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-purple-600 focus:outline-none"
                  />
                </div>

                {/* Target Language Toggle */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {isArabic ? 'لغة المخرجات الأكاديمية' : 'Output Language'}
                  </label>
                  <div className="flex items-center gap-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="methTargetLanguage"
                        value="ar"
                        checked={targetLanguage === 'ar'}
                        onChange={() => setTargetLanguage('ar')}
                        className="text-purple-700 focus:ring-purple-600"
                      />
                      <span>العربية (Arabic)</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="methTargetLanguage"
                        value="en"
                        checked={targetLanguage === 'en'}
                        onChange={() => setTargetLanguage('en')}
                        className="text-purple-700 focus:ring-purple-600"
                      />
                      <span>English</span>
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isAdvising}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-purple-700 py-3 text-xs font-bold text-white shadow hover:bg-purple-800 disabled:opacity-50 transition cursor-pointer"
                >
                  {isAdvising ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>{isArabic ? 'جاري تخطيط المنهجية بنموذج فنار...' : 'Fanar Generating Advice...'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>{isArabic ? 'توليد وتخطيط المنهجية' : 'Generate Methodology Architecture'}</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
          </div>

          {/* Methodology Output Display */}
          <div className="lg:col-span-7 space-y-4">
            {showChatFormat && refinedChatView ? (
              <div className="rounded-3xl border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {isArabic ? 'خطة المنهجية المبسّطة (من المحادثة)' : 'Refined Methodology Output (Chat Format)'}
                    </h3>
                  </div>
                  {methodologyAdvice && (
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
            ) : methodologyAdvice ? (
              <div className="rounded-3xl border border-purple-200 dark:border-purple-900/40 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-5 animate-in fade-in">
                {/* 1. Addressed Literature Limitation Banner */}
                {methodologyAdvice.addressedLimitation && (
                  <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 p-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5 mb-1">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      {isArabic ? '🎯 القصور في الدراسات السابقة الذي يعالجه هذا البحث' : '🎯 Addressed Literature Limitation / Gap'}
                    </span>
                    <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed font-medium">
                      {toText(methodologyAdvice.addressedLimitation)}
                    </p>
                  </div>
                )}

                {/* 2. Proposed Methodological Solution Banner */}
                {methodologyAdvice.methodologicalSolution && (
                  <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 p-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 mb-1">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      {isArabic ? '💡 الحل المنهجي المقترح والتطبيق العملي' : '💡 Proposed Methodological Solution & Scientific Approach'}
                    </span>
                    <p className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed font-medium">
                      {toText(methodologyAdvice.methodologicalSolution)}
                    </p>
                  </div>
                )}

                <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-800 dark:text-purple-300">
                      {isArabic ? 'التصميم المنهجي المعتمد' : 'Validated Research Design'}
                    </span>
                    <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                      {toText(methodologyAdvice.researchDesign || (methodologyAdvice as any).suggestedDesign)}
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-[10px] font-bold border border-purple-200 dark:border-purple-800">
                    {researchType}
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    {isArabic ? 'المبرر العلمي والأكاديمي' : 'Methodological Justification'}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {toText(methodologyAdvice.justification)}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    {isArabic ? 'خطة جمع البيانات وأسلوب العينات' : 'Data Collection & Sampling Strategy'}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {toText(methodologyAdvice.samplingStrategy || (methodologyAdvice as any).dataCollectionApproach || (methodologyAdvice as any).dataCollection)}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                    {isArabic ? 'خطوات التحليل المنهجي' : 'Analysis Steps & Coding Plan'}
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {(Array.isArray(methodologyAdvice.dataAnalysisPlan)
                      ? methodologyAdvice.dataAnalysisPlan
                      : [methodologyAdvice.dataAnalysisPlan].filter(Boolean)
                    ).map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-purple-600 font-bold">•</span>
                        <span>{toText(step)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Ethical Considerations */}
                {methodologyAdvice.ethicalConsiderations && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{isArabic ? 'الاعتبارات الأخلاقية وحماية البيانات' : 'Ethical Considerations & Consent'}</span>
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {toText(methodologyAdvice.ethicalConsiderations)}
                    </p>
                  </div>
                )}

                {/* Added Sections / Tables from Interactive Chat */}
                {chatAdditions.map((item, idx) => (
                  <div key={idx} className="rounded-3xl border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-850 p-5 shadow-sm space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-purple-800 dark:text-purple-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isArabic ? 'إضافة من المحادثة:' : 'Added from Interactive Chat:'} {item.title}</span>
                    </h4>
                    <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                      <RichTextRenderer content={item.content} />
                    </div>
                  </div>
                ))}

                {/* Source Model & Direct Clickable Paper References */}
                <div className="rounded-2xl border border-purple-200/80 dark:border-purple-900/50 bg-purple-50/50 dark:bg-purple-950/30 px-4 py-3 space-y-2 text-[11px] text-slate-700 dark:text-slate-300">
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                      <span>{isArabic ? 'النموذج المستخدم: Fanar AI (QCRI)' : 'Source Model: Fanar AI (QCRI Sovereign)'}</span>
                    </span>
                    <span className="text-[10px] text-purple-800 dark:text-purple-300 font-bold">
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
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-700 text-[10px] font-semibold text-purple-800 dark:text-purple-300 hover:border-purple-500 hover:underline max-w-full"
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
              <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 p-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center min-h-[300px]">
                <Layers className="w-10 h-10 text-slate-300 dark:text-slate-700 mb-2" />
                <p className="font-bold text-slate-600 dark:text-slate-300">
                  {isArabic ? 'لم يتم توليد المنهجية بعد' : 'No methodology generated yet'}
                </p>
                <p className="text-[11px] mt-1 max-w-xs">
                  {isArabic
                    ? 'حدد موضوع البحث والنمط المنهجي واضغط على "توليد وتخطيط المنهجية" لبدء الاستشارة.'
                    : 'Choose your research topic and approach, then click "Generate Methodology Architecture" to view the output.'}
                </p>
              </div>
            )}
          </div>
        </div>
    </div>
  );
}
