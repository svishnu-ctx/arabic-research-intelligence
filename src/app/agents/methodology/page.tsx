'use client';

import React, { useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import {
  LineChart,
  Upload,
  FileSpreadsheet,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  BarChart2,
  Table,
  Layers,
  ChevronRight,
  ShieldCheck,
  Send,
  Bot,
  Sliders
} from 'lucide-react';
import AgentChatInterface from '@/components/agents/AgentChatInterface';
import { ActiveProjectBanner } from '@/components/academic/ActiveProjectBanner';
import { StoredProject } from '@/lib/server/storage';

interface MethodologyAdvice {
  researchDesign: string;
  justification: string;
  dataCollectionApproach: string;
  samplingStrategy: string;
  instruments: string[];
  dataAnalysisPlan: string[];
  limitations: string[];
  ethicalConsiderations: string[];
}

interface DatasetStats {
  rowCount: number;
  columnCount: number;
  columns: { name: string; type: string; missingCount: number }[];
  summary: {
    column: string;
    mean: number;
    min: number;
    max: number;
    stdDev: number;
  }[];
  suggestedTests?: Array<{
    name: string;
    nameAr: string;
    type: 'Parametric' | 'Non-Parametric';
    hypothesis: string;
    targetVars: string[];
    justification: string;
  }>;
}

export default function MethodologyAgentPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);

  // Methodology form state
  const [topic, setTopic] = useState('The Impact of AI Chatbots on University Students');
  const [researchType, setResearchType] = useState<'QUANTITATIVE' | 'QUALITATIVE' | 'MIXED'>('QUALITATIVE');
  const [researchObjectives, setResearchObjectives] = useState(
    '1. Investigate how students interact with AI study assistants.\n2. Evaluate perceptions of independent critical thinking and ethical compliance.'
  );

  const [isAdvising, setIsAdvising] = useState(false);
  const [methodologyAdvice, setMethodologyAdvice] = useState<MethodologyAdvice | null>(null);
  const [targetLanguage, setTargetLanguage] = useState<'ar' | 'en'>(isArabic ? 'ar' : 'en');
  const [viewMode, setViewMode] = useState<'FORM' | 'CHAT'>('FORM');

  const handleProjectSelect = (project: StoredProject) => {
    setActiveProject(project);
    if (project.title) {
      setTopic(project.title);
    }
    if (project.proposal?.objectives && project.proposal.objectives.length > 0) {
      setResearchObjectives(project.proposal.objectives.map((o, i) => `${i + 1}. ${o}`).join('\n'));
    }
    if (project.methodology && project.methodology.suggestedDesign) {
      const meth = project.methodology;
      setMethodologyAdvice({
        researchDesign: meth.suggestedDesign,
        justification: meth.justification,
        dataCollectionApproach: meth.dataCollection,
        samplingStrategy: meth.samplingStrategy,
        instruments: meth.instruments ? [meth.instruments] : [],
        dataAnalysisPlan: meth.analysisPlan ? meth.analysisPlan.split('\n') : [],
        limitations: meth.limitations ? [meth.limitations] : [],
        ethicalConsiderations: meth.ethicalConsiderations ? [meth.ethicalConsiderations] : [],
      });
      if (meth.researchType === 'Qualitative') setResearchType('QUALITATIVE');
      else if (meth.researchType === 'Quantitative') setResearchType('QUANTITATIVE');
      else setResearchType('MIXED');
    }
  };

  React.useEffect(() => {
    setTargetLanguage(isArabic ? 'ar' : 'en');
  }, [isArabic]);

  // Dataset upload & analysis state
  const [csvText, setCsvText] = useState(
    `timestamp,solar_generation_kw,battery_storage_kwh,grid_load_kw,ambient_temp_c\n2025-01-01 10:00,120.4,85.2,110.0,24.5\n2025-01-01 11:00,145.8,92.0,115.3,26.2\n2025-01-01 12:00,158.2,98.5,125.7,28.0\n2025-01-01 13:00,150.1,96.0,122.4,28.4\n2025-01-01 14:00,132.0,88.4,118.2,27.1\n2025-01-01 15:00,95.5,75.1,105.0,25.8`
  );
  const [isAnalyzingDataset, setIsAnalyzingDataset] = useState(false);
  const [datasetStats, setDatasetStats] = useState<DatasetStats | null>(null);
  const [fanarExplanation, setFanarExplanation] = useState<string | null>(null);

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
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAdvising(false);
    }
  };

  // Upload & Analyze Dataset
  const handleAnalyzeDataset = async () => {
    if (!csvText.trim()) return;

    setIsAnalyzingDataset(true);
    setDatasetStats(null);
    setFanarExplanation(null);

    try {
      const res = await fetch('/api/datasets/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: 'alwaha_solar_microgrid_sample.csv',
          content: csvText,
          csvContent: csvText,
          researchTopic: topic,
          language: targetLanguage,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setDatasetStats(data.stats);
        setFanarExplanation(data.fanarExplanation);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || (isArabic ? 'حدث خطأ أثناء تحليل البيانات' : 'Dataset analysis failed.'));
      }
    } catch (err) {
      console.error(err);
      alert(isArabic ? 'تعذر الاتصال بالخادم لتحليل البيانات' : 'Failed to connect to dataset analysis service.');
    } finally {
      setIsAnalyzingDataset(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setCsvText(event.target.result as string);
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-8" dir={direction}>
      {/* Active Project Banner */}
      <ActiveProjectBanner onProjectSelect={handleProjectSelect} />

      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 dark:bg-purple-950 px-3 py-1 text-xs font-bold text-purple-800 dark:text-purple-300">
          <LineChart className="h-3.5 w-3.5" />
          <span>Agent 3 • Fanar Methodology Advisor & Statistical Analyzer</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          {isArabic ? 'المنهجية العلمية وتحليل البيانات' : 'Research Methodology & Data Analysis Advisor'}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          {isArabic
            ? 'توجيه تصميم المنهجية البحثية (كمية، نوعية، مختلطة)، فحص عينات البيانات الإحصائية الحقيقية، وتفسيرها أكاديمياً بنموذج فنار.'
            : 'Formulate rigorous research designs, upload CSV datasets for real statistical summarization, and obtain Fanar interpretations.'}
        </p>
      </div>

      {/* Dual Mode Switcher: Form & Statistics vs Interactive Chatbot */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 w-fit">
        <button
          type="button"
          onClick={() => setViewMode('FORM')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            viewMode === 'FORM'
              ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-400 shadow-sm border border-slate-200/50 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>{isArabic ? 'نموذج التوليد المنظم ومحلل البيانات' : 'Structured Generator & Data Analyzer'}</span>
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

      {/* VIEW MODE 1: CHATBOT */}
      {viewMode === 'CHAT' ? (
        <AgentChatInterface
          agentType="methodology"
          agentNameAr="محلل المنهجية والإحصاء البحثي"
          agentNameEn="Methodology & Statistical Rigor Validator"
          agentRoleAr="تصميم المنهجيات التجريبية والكمية، فحص العينات، واختيار الاختبارات المعلمية واللامعلمية"
          agentRoleEn="Empirical & quantitative research design, sampling validation, parametric & non-parametric tests"
          initialGreetingAr="أهلاً بك! أنا محلل المنهجية والإحصاء البحثي في جامعة الواحة. كيف أساعدك اليوم في تصميم منهجية دراستك، اختيار الاختبارات الإحصائية المناسبة (ANOVA، الانحدار، كاي تربيع)، أو فحص جودة البيانات؟"
          initialGreetingEn="Welcome! I am your Methodology & Statistical Rigor Validator at Al-Waha University. How can I assist you with research design, statistical test selection (ANOVA, Regression, Chi-Square), or dataset validation?"
          suggestedPromptsAr={[
            'متى أستخدم اختبار ANOVA الأحادي بدلاً من اختبارات غير معلمية مثل Kruskal-Wallis؟',
            'كيف أبرر حجم عينة يتكون من 150 مشاركاً في دراسة مسحية؟',
            'ما هي خطوات فحص استقرار السلاسل الزمنية (Stationarity) للبيانات البيئية؟',
            'صغ لي خطة منهجية لتحليل الانحدار المتعدد لاختبار الفرضيات الأكاديمية.',
          ]}
          suggestedPromptsEn={[
            'When should I use One-Way ANOVA vs non-parametric tests like Kruskal-Wallis?',
            'How do I justify a sample size of 150 respondents in an empirical survey?',
            'What are the steps to test time-series stationarity for renewable generation data?',
            'Draft a methodology section explaining Multiple Linear Regression assumptions.',
          ]}
          currentContext={topic ? `Research Topic: ${topic}` : ''}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Section 1: Methodology Advisor */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <Layers className="h-4 w-4 text-purple-600" />
              <span>{isArabic ? '1. تصميم المنهجية وخطة التحليل' : '1. Methodology Design & Strategy'}</span>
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

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isArabic ? 'النمط المنهجي للدراسة' : 'Methodological Approach'}
                </label>
                <select
                  value={researchType}
                  onChange={(e) => setResearchType(e.target.value as any)}
                  className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-purple-600 focus:outline-none"
                >
                  <option value="QUANTITATIVE">Quantitative (كمي - تجريبي / بيانات إحصائية)</option>
                  <option value="QUALITATIVE">Qualitative (نوعي - مقابلات / تحليل مضمون)</option>
                  <option value="MIXED">Mixed Methods (مختلط - كمي ونوعي معاً)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isArabic ? 'الأهداف البحثية المراد تحقيقها' : 'Research Objectives'}
                </label>
                <textarea
                  rows={3}
                  value={researchObjectives}
                  onChange={(e) => setResearchObjectives(e.target.value)}
                  className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-purple-600 focus:outline-none"
                />
              </div>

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
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-purple-700 py-3 text-xs font-bold text-white shadow hover:bg-purple-800 disabled:opacity-50 transition"
              >
                {isAdvising ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>{isArabic ? 'جاري تخطيط المنهجية بنموذج فنار...' : 'Fanar Generating Advice...'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>{isArabic ? 'طلب استشارة المنهجية' : 'Generate Methodology Architecture'}</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Methodology Output */}
          {methodologyAdvice && (
            <div className="rounded-3xl border border-purple-200 dark:border-purple-900/40 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-800 dark:text-purple-300">
                  {isArabic ? 'التصميم المنهجي المقترح' : 'Suggested Research Design'}
                </span>
                <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                  {typeof (methodologyAdvice.researchDesign || (methodologyAdvice as any).suggestedDesign) === 'object'
                    ? Object.values((methodologyAdvice.researchDesign || (methodologyAdvice as any).suggestedDesign) as any).join(' - ')
                    : String(methodologyAdvice.researchDesign || (methodologyAdvice as any).suggestedDesign || '')}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {typeof methodologyAdvice.justification === 'object'
                    ? Object.values(methodologyAdvice.justification as any).join('. ')
                    : String(methodologyAdvice.justification || '')}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                  {isArabic ? 'خطة جمع البيانات وأسلوب العينات' : 'Data Collection & Sampling Strategy'}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {typeof (methodologyAdvice.samplingStrategy || (methodologyAdvice as any).dataCollectionApproach || (methodologyAdvice as any).dataCollection) === 'object'
                    ? Object.entries((methodologyAdvice.samplingStrategy || (methodologyAdvice as any).dataCollectionApproach || (methodologyAdvice as any).dataCollection) as any).map(([k, v]) => `${k}: ${v}`).join('. ')
                    : String(methodologyAdvice.samplingStrategy || (methodologyAdvice as any).dataCollectionApproach || (methodologyAdvice as any).dataCollection || '')}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                  {isArabic ? 'أدوات التحليل الإحصائي الموصى بها' : 'Recommended Analysis Steps'}
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {((Array.isArray(methodologyAdvice.dataAnalysisPlan)
                    ? methodologyAdvice.dataAnalysisPlan
                    : [methodologyAdvice.dataAnalysisPlan].filter(Boolean)
                  ) as string[]).map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Real Dataset Analyzer */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span>{isArabic ? '2. محلل مجموعات البيانات (CSV Analyzer)' : '2. Real CSV Dataset Analyzer'}</span>
            </h2>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isArabic ? 'بيانات CSV التجريبية أو رفع ملف' : 'CSV Data or Upload File'}
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer hover:underline">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{isArabic ? 'رفع ملف CSV' : 'Upload CSV'}</span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <textarea
                rows={7}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="block w-full font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-[11px] text-slate-800 dark:text-slate-200 focus:border-emerald-600 focus:outline-none"
              />

              <button
                type="button"
                onClick={handleAnalyzeDataset}
                disabled={isAnalyzingDataset}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-xs font-bold text-white shadow hover:bg-emerald-800 disabled:opacity-50 transition"
              >
                {isAnalyzingDataset ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>{isArabic ? 'جاري احتساب الإحصاءات وتفسير فنار...' : 'Computing Stats & Fanar Interpretation...'}</span>
                  </>
                ) : (
                  <>
                    <BarChart2 className="h-4 w-4" />
                    <span>{isArabic ? 'تحليل وصفي وتفسير إحصائي' : 'Compute Statistics & Fanar Interpretation'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Dataset Statistical Summary & ALW-203 Schema / Tests */}
          {datasetStats && (
            <div className="rounded-3xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Schema Detection & Statistics (ALW-203)
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isArabic ? 'المؤشرات الوصفية وتصنيف الأعمدة' : 'Calculated Descriptive Statistics'}
                  </h3>
                </div>
                <span className="text-[10px] rounded-full bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 font-bold text-emerald-800 dark:text-emerald-300">
                  {datasetStats.rowCount} Rows • {datasetStats.columnCount} Columns
                </span>
              </div>

              {/* Detected Schema Tags */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  {isArabic ? 'التعرف التلقائي على بنية الأعمدة (Schema):' : 'Automatic Schema Detection:'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {datasetStats.columns.map((col, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                        col.type === 'numerical'
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                          : col.type === 'time-series'
                          ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                      }`}
                    >
                      <span>{col.name}</span>
                      <span className="opacity-70 font-mono">({col.type})</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Statistics Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-start text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                      <th className="pb-2 text-start font-semibold">Column</th>
                      <th className="pb-2 text-end font-semibold">Mean</th>
                      <th className="pb-2 text-end font-semibold">Min</th>
                      <th className="pb-2 text-end font-semibold">Max</th>
                      <th className="pb-2 text-end font-semibold">StdDev</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {datasetStats.summary.map((s, i) => (
                      <tr key={i} className="text-slate-700 dark:text-slate-300">
                        <td className="py-1.5 font-medium">{s.column}</td>
                        <td className="py-1.5 text-end font-mono">{s.mean}</td>
                        <td className="py-1.5 text-end font-mono">{s.min}</td>
                        <td className="py-1.5 text-end font-mono">{s.max}</td>
                        <td className="py-1.5 text-end font-mono">{s.stdDev}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Statistical Test Recommendations (ALW-203) */}
              {datasetStats.suggestedTests && datasetStats.suggestedTests.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-purple-800 dark:text-purple-300">
                      <BarChart2 className="w-4 h-4 text-purple-600" />
                      <span>{isArabic ? 'الاختبارات الإحصائية الموصى بها (ANOVA / Regression / χ²)' : 'Recommended Statistical Validation Tests'}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">α = 0.05</span>
                  </div>

                  <div className="space-y-2">
                    {datasetStats.suggestedTests.map((test, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-2xl border border-purple-100 dark:border-purple-900/40 bg-purple-50/40 dark:bg-purple-950/20 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {isArabic ? test.nameAr : test.name}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            test.type === 'Parametric'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}>
                            {test.type}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          {test.justification}
                        </p>
                        <div className="text-[10px] text-purple-700 dark:text-purple-300 font-semibold pt-0.5">
                          {isArabic ? 'المتغيرات المستهدفة: ' : 'Variables: '}{test.targetVars.join(' ↔ ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Fanar Interpretation */}
              {fanarExplanation && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 mb-2">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{isArabic ? 'تفسير الذكاء الاصطناعي (Fanar AI Explanation)' : 'Fanar Academic Interpretation'}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {fanarExplanation}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
