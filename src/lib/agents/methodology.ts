import { fanarAdapter, FanarChatMessage } from '@/lib/fanar/adapter';
import { StoredMethodology, StoredDatasetAnalysis } from '@/lib/server/storage';

const METHODOLOGY_SYSTEM_PROMPT = `
You are the "Academic Research Methodology & Data Analysis Advisor" at Al-Waha University, powered by Fanar AI (QCRI).
Your mission: Assist researchers in designing rigorous, tailored academic research architectures matching their specific topic and academic level.

Strict Rules:
1. Provide practical, high-caliber academic methodology guidance tailored to the topic and UAE / Al-Waha University context.
2. Return a valid JSON object only, adhering strictly to this schema:
{
  "suggestedDesign": "Specific design title and classification",
  "researchDesign": "Specific design title and classification",
  "justification": "Detailed academic justification for choosing this design for this specific topic",
  "dataCollection": "Comprehensive data collection approach",
  "dataCollectionApproach": "Comprehensive data collection approach",
  "samplingStrategy": "Target population, sampling technique, and recommended sample size",
  "instruments": ["Instrument 1", "Instrument 2"],
  "analysisPlan": ["Analysis step 1", "Analysis step 2", "Analysis step 3"],
  "dataAnalysisPlan": ["Analysis step 1", "Analysis step 2", "Analysis step 3"],
  "limitations": ["Methodological limitation 1", "Limitation 2"],
  "ethicalConsiderations": ["IRB ethical compliance", "Participant confidentiality"]
}
`;

export async function generateMethodologyPlan(params: {
  topic: string;
  researchType: 'Quantitative' | 'Qualitative' | 'Mixed-Methods';
  level: string;
  questions?: string[];
  objectives?: string[];
  language?: 'ar' | 'en';
}): Promise<StoredMethodology & {
  researchDesign: string;
  dataCollectionApproach: string;
  dataAnalysisPlan: string[];
}> {
  const isArabic = params.language === 'ar';

  const userPrompt = `
Topic: ${params.topic}
Research Type: ${params.researchType}
Academic Level: ${params.level}
Research Objectives: ${params.objectives?.join(' | ') || 'Evaluate technical performance and impact'}
${isArabic ? 'STRICT LANGUAGE DIRECTIVE: You MUST generate all methodology components, design, justification, sampling, and analysis steps strictly in formal Modern Standard Arabic (العربية الفصحى المعاصرة). Do NOT output English.' : 'STRICT LANGUAGE DIRECTIVE: You MUST generate all methodology components, design, justification, sampling, and analysis steps strictly in formal Academic English. Do NOT output Arabic.'}
Language: ${isArabic ? 'Modern Standard Arabic (العربية الفصحى الأكاديمية)' : 'Academic English'}

Formulate a rigorous, fully tailored methodology plan for this research project as valid JSON.
`;

  const messages: FanarChatMessage[] = [
    { role: 'system', content: METHODOLOGY_SYSTEM_PROMPT },
    { role: 'user', content: userPrompt }
  ];

  try {
    const result = await fanarAdapter.generateResponse({
      messages,
      temperature: 0.25,
      maxTokens: 1100,
      timeoutMs: 30000,
    });

    const jsonMatch = result.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);

      const rawDesign = parsed.researchDesign || parsed.suggestedDesign;
      const design = typeof rawDesign === 'string'
        ? rawDesign
        : typeof rawDesign === 'object' && rawDesign !== null
        ? Object.values(rawDesign).join(' - ')
        : (isArabic
          ? `تصميم بحثي ${params.researchType === 'Quantitative' ? 'تجريبي ووصفي كمي' : params.researchType === 'Qualitative' ? 'نوعي استكشافي' : 'مختلط متزامن'}`
          : `${params.researchType} Empirical & Analytical Research Design`);

      const rawJust = parsed.justification;
      const justification = typeof rawJust === 'string'
        ? rawJust
        : typeof rawJust === 'object' && rawJust !== null
        ? Object.values(rawJust).join('. ')
        : (isArabic
          ? `يتيح هذا التصميم اختبار الفرضيات الميدانية ونمذجة المتغيرات بدقة علمية وفق معايير جامعة الواحة.`
          : `This design provides the necessary empirical rigor to model dynamics and test performance hypotheses robustly.`);

      const rawDataColl = parsed.dataCollectionApproach || parsed.dataCollection;
      const dataColl = typeof rawDataColl === 'string'
        ? rawDataColl
        : typeof rawDataColl === 'object' && rawDataColl !== null
        ? Object.values(rawDataColl).join('. ')
        : (isArabic
          ? 'جمع البيانات الميدانية والمحاكاة التجريبية عبر قياسات رقمية واستبانات محكمة.'
          : 'High-frequency telemetry logging, empirical field data acquisition, and structured observation.');

      const rawSampling = parsed.samplingStrategy;
      const sampling = typeof rawSampling === 'string'
        ? rawSampling
        : typeof rawSampling === 'object' && rawSampling !== null
        ? Object.entries(rawSampling).map(([k, v]) => `${k.replace(/([A-Z])/g, ' $1')}: ${v}`).join('. ')
        : (isArabic
          ? 'عينة احتمالية أو قصدية تمثل مجتمع الدراسة بدقة مع تحديد مستوى ثقة 95%.'
          : 'Purposive or representative stratified sampling across target participant cohorts with a 95% confidence level.');

      const rawPlan = parsed.dataAnalysisPlan || parsed.analysisPlan || [];
      const analysisPlan = Array.isArray(rawPlan)
        ? rawPlan
        : typeof rawPlan === 'string'
        ? rawPlan.split('\n').filter(Boolean)
        : isArabic
        ? ['التحليل الإحصائي الوصفي وتوزيع المتغيرات', 'تطبيق خوارزميات التعلم الآلي والتحسين', 'اختبار الفروق والدلالات الإحصائية']
        : ['Descriptive statistical profiling', 'Machine learning algorithmic optimization', 'Statistical significance testing'];

      const rawLimits = parsed.limitations || [];
      const limitations = Array.isArray(rawLimits) ? rawLimits : [rawLimits].filter(Boolean);

      const rawEthics = parsed.ethicalConsiderations || [];
      const ethicalConsiderations = Array.isArray(rawEthics) ? rawEthics : [rawEthics].filter(Boolean);

      return {
        researchType: params.researchType,
        suggestedDesign: design,
        researchDesign: design,
        justification,
        dataCollection: dataColl,
        dataCollectionApproach: dataColl,
        samplingStrategy: sampling,
        instruments: Array.isArray(parsed.instruments) ? parsed.instruments.join(', ') : String(parsed.instruments || ''),
        analysisPlan: analysisPlan.join('\n'),
        dataAnalysisPlan: analysisPlan,
        limitations: limitations.join('\n'),
        ethicalConsiderations: ethicalConsiderations.join('\n'),
        updatedAt: new Date().toISOString()
      };
    }
  } catch (err) {
    console.warn('Fanar methodology generation fallback:', err);
  }

  // Resilient dynamic fallback strictly derived from params.topic and params.researchType
  const cleanTopic = params.topic.trim() || 'Academic Research Inquiry';
  const isQualitative = params.researchType === 'Qualitative';
  const isQuantitative = params.researchType === 'Quantitative';

  const fallbackDesign = isArabic
    ? `تصميم بحثي ${isQuantitative ? 'تجريبي ووصفي كمي' : isQualitative ? 'نوعي استكشافي وتحليل موضوعي' : 'مختلط متزامن'} لدراسة: ${cleanTopic}`
    : `${params.researchType} ${isQualitative ? 'Thematic & Phenomenological' : isQuantitative ? 'Empirical & Comparative' : 'Convergent Mixed-Methods'} Design for: ${cleanTopic}`;

  const defaultAnalysis = isArabic
    ? (isQualitative
      ? ['الترميز الموضوعي الاستقرائي لمقابلات المشاركين وفق بروتوكول براون وكلارك', 'تحليل المحتوى الدلالي وتحديد الأنماط المشتركة', 'التحقق من ثبات الترميز عبر مراجعين مستقلين']
      : ['التحليل الإحصائي الوصفي ومقاييس النزعة المركزية والتشتت', 'اختبار الفرضيات الإحصائية ونمذجة المتغيرات المؤثرة', 'تقييم موثوقية المقاييس وثباتها الداخلي'])
    : (isQualitative
      ? ['Inductive thematic coding of qualitative interview transcripts', 'Content analysis and cross-participant thematic triangulation', 'Inter-coder reliability validation across independent qualitative raters']
      : ['Descriptive statistical profiling of primary variables', 'Inferential hypothesis testing and multivariate regression modeling', 'Reliability and validity diagnostics across measured instruments']);

  const defaultDataCollection = isArabic
    ? (isQualitative
      ? `إجراء مقابلات نصف مهيكلة ومجموعات تركيز معمقة مع عينة من المختصين والطلبة حول "${cleanTopic}".`
      : `توزيع استبانات رقمية مقننة وجمع قياسات ميدانية مرتبطة بـ "${cleanTopic}".`)
    : (isQualitative
      ? `Semi-structured qualitative interviews, focus group transcripts, and observational notes focused on "${cleanTopic}".`
      : `Standardized digital survey instruments and empirical observational metrics assessing "${cleanTopic}".`);

  const defaultSampling = isArabic
    ? (isQualitative
      ? 'عينة قصدية معيارية تضم مشاركين ذوي صلة مباشرة بموضوع البحث، مع استمرار جمع البيانات حتى الوصول إلى نقطة التشبع النظري.'
      : 'عينة عشوائية طبقية تمثل مجتمع الدراسة بمستوى ثقة 95% وهامش خطأ لا يتجاوز 5%.')
    : (isQualitative
      ? 'Purposive criterion sampling of key stakeholders and participants directly engaged with the research domain until theoretical saturation is achieved.'
      : 'Stratified random sampling across target population strata ensuring a 95% confidence level and margin of error below 5%.');

  const defaultInstruments = isArabic
    ? (isQualitative ? 'دليل المقابلات نصف المهيكلة، واستمارة الترميز الموضوعي، ومفكرة الملاحظات الميدانية' : 'استبانة محكمة خماسية ليكرت، ونماذج تسجيل البيانات الرقمية')
    : (isQualitative ? 'Bilingual semi-structured interview protocol, qualitative coding scheme, and observational journal' : 'Validated 5-point Likert scale survey instrument and digital data capture forms');

  return {
    researchType: params.researchType,
    suggestedDesign: fallbackDesign,
    researchDesign: fallbackDesign,
    justification: isArabic
      ? `يوفر هذا التصميم المنهجي إطاراً رصيناً لدراسة "${cleanTopic}" والتحقق من التساؤلات البحثية بدقة وفق معايير جامعة الواحة.`
      : `Provides a rigorous methodological foundation to explore "${cleanTopic}" and evaluate research questions according to Al-Waha University academic standards.`,
    dataCollection: defaultDataCollection,
    dataCollectionApproach: defaultDataCollection,
    samplingStrategy: defaultSampling,
    instruments: defaultInstruments,
    analysisPlan: defaultAnalysis.join('\n'),
    dataAnalysisPlan: defaultAnalysis,
    limitations: isArabic
      ? `تقتصر حدود البحث على النطاق المؤسسي والجغرافي المحدد، مع مراعاة حجم العينة المتاحة.`
      : `Contextual boundaries limited to the specified institutional cohort and temporal scope.`,
    ethicalConsiderations: isArabic
      ? 'الالتزام التام بمعايير النزاهة الأكاديمية، والحصول على الموافقة المستنيرة وتشفير بيانات المشاركين وفق المرسوم بقانون اتحادي رقم 45 لسنة 2021.'
      : 'Full compliance with Al-Waha University IRB guidelines, signed informed consent, and participant anonymization under UAE Federal Decree-Law No. 45/2021.',
    updatedAt: new Date().toISOString()
  };
}

export function analyzeDatasetText(csvText: string, filename: string): StoredDatasetAnalysis {
  const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) {
    throw new Error('الملف فارغ أو غير صالح.');
  }

  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const rows = lines.slice(1).map((line) => line.split(',').map((v) => v.trim().replace(/^"|"$/g, '')));

  const missingValuesSummary: Record<string, number> = {};
  const numericalStats: Record<string, { mean: number; min: number; max: number; std: number }> = {};
  const categoricalDistributions: Record<string, Record<string, number>> = {};

  headers.forEach((col, colIdx) => {
    missingValuesSummary[col] = 0;
    const values = rows.map((r) => r[colIdx]).filter((v) => v !== undefined && v !== '');

    missingValuesSummary[col] = rows.length - values.length;

    const numValues = values.map((v) => Number(v)).filter((v) => !isNaN(v));

    if (numValues.length > rows.length * 0.7 && numValues.length > 0) {
      const min = Math.min(...numValues);
      const max = Math.max(...numValues);
      const mean = Number((numValues.reduce((a, b) => a + b, 0) / numValues.length).toFixed(2));
      const variance = numValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / numValues.length;
      const std = Number(Math.sqrt(variance).toFixed(2));
      numericalStats[col] = { mean, min, max, std };
    } else {
      const dist: Record<string, number> = {};
      values.slice(0, 50).forEach((v) => {
        dist[v] = (dist[v] || 0) + 1;
      });
      categoricalDistributions[col] = dist;
    }
  });

  return {
    id: `ds_${Date.now()}`,
    filename,
    uploadedAt: new Date().toISOString(),
    rowCount: rows.length,
    columnCount: headers.length,
    columns: headers,
    missingValuesSummary,
    numericalStats,
    categoricalDistributions,
  };
}

export async function explainDatasetWithFanar(analysis: StoredDatasetAnalysis): Promise<string> {
  const prompt = `
Research Dataset Name: ${analysis.filename}
Descriptive Statistics Summary:
- Total Sample Rows: ${analysis.rowCount}
- Feature Columns: ${analysis.columns.join(', ')}
- Numerical Parameters (Mean, Min, Max, StdDev): ${JSON.stringify(analysis.numericalStats)}
- Missing Values: ${JSON.stringify(analysis.missingValuesSummary)}

Instructions:
1. Provide a concise, professional academic interpretation of these computed statistics.
2. Highlight variance, central tendency, and implications for research hypotheses.
3. Suggest appropriate statistical validation tests (e.g., ANOVA, regression, correlation analysis).
Do not fabricate any numbers beyond those provided.
`;

  const messages: FanarChatMessage[] = [
    { role: 'system', content: METHODOLOGY_SYSTEM_PROMPT },
    { role: 'user', content: prompt }
  ];

  const result = await fanarAdapter.generateResponse({
    messages,
    temperature: 0.25,
    maxTokens: 750,
    timeoutMs: 20000,
  });

  return result.content;
}
