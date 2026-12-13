export interface AgentFieldSchema {
  key: string;
  label: string;
  labelAr: string;
  type: 'text' | 'textarea' | 'select';
  placeholder?: string;
  options?: string[];
  required?: boolean;
  defaultValue?: string;
}

export const AGENT_FORM_SCHEMAS: Record<string, AgentFieldSchema[]> = {
  // Arabic NLP & LLM Literature Synthesizer
  'agent-mkt-001': [
    {
      key: 'topic',
      label: 'Arabic NLP / LLM Research Topic',
      labelAr: 'موضوع بحث معالجة اللغة العربية',
      type: 'text',
      placeholder: 'e.g. Dialectal Arabic fine-tuning for Fanar & Jais',
      required: true,
    },
    {
      key: 'yearRange',
      label: 'Publication Year Range',
      labelAr: 'نطاق سنوات النشر',
      type: 'select',
      options: ['2022–2026 (Latest)', '2020–2026', '2018–2026 (Broad)'],
      defaultValue: '2022–2026 (Latest)',
    },
    {
      key: 'citationStyle',
      label: 'Citation Style',
      labelAr: 'أسلوب التوثيق',
      type: 'select',
      options: ['APA 7th Edition', 'IEEE', 'ACL / Anthology'],
      defaultValue: 'APA 7th Edition',
    },
    {
      key: 'dialects',
      label: 'Target Arabic Varieties / Focus',
      labelAr: 'اللهجات أو التركيز اللغوي',
      type: 'text',
      placeholder: 'e.g. MSA, Gulf (Emirati/Saudi), Egyptian, Code-switching',
    },
    {
      key: 'notes',
      label: 'Key Papers or Research Questions',
      labelAr: 'أوراق مرجعية أو أسئلة البحث',
      type: 'textarea',
      placeholder: 'Paste titles, DOIs, or specific gaps to synthesize...',
    },
  ],

  // UAE Clinical Research & IRB Ethics Protocol Evaluator
  'agent-mkt-002': [
    {
      key: 'studyTitle',
      label: 'Clinical / Human-Subjects Study Title',
      labelAr: 'عنوان الدراسة السريرية أو البشرية',
      type: 'text',
      placeholder: 'e.g. Patient adherence survey using mobile health app',
      required: true,
    },
    {
      key: 'humanSubjects',
      label: 'Involves Human Participants / Data?',
      labelAr: 'هل تتضمن مشاركين بشريين؟',
      type: 'select',
      options: ['Yes — Direct Participants / Surveys', 'Yes — Secondary Clinical Records', 'No — Anonymous Public Data'],
      defaultValue: 'Yes — Direct Participants / Surveys',
    },
    {
      key: 'sensitivity',
      label: 'Data Sensitivity Level',
      labelAr: 'مستوى حساسية البيانات',
      type: 'select',
      options: ['Restricted (PHI / MRN)', 'Confidential (Identifiable)', 'Anonymized / De-identified'],
      defaultValue: 'Confidential (Identifiable)',
    },
    {
      key: 'collectionMethod',
      label: 'Consent & Data Collection Method',
      labelAr: 'طريقة الموافقة المستنيرة وجمع البيانات',
      type: 'text',
      placeholder: 'e.g. Written informed consent, encrypted hospital portal',
    },
    {
      key: 'protocolSummary',
      label: 'Protocol Summary / Risks',
      labelAr: 'ملخص البروتوكول والمخاطر المحتملة',
      type: 'textarea',
      placeholder: 'Describe sampling, storage duration, and participant safeguards...',
    },
  ],

  // Islamic Finance & Econometric Methodology Auditor
  'agent-mkt-003': [
    {
      key: 'modelTopic',
      label: 'Econometric / Finance Model Topic',
      labelAr: 'موضوع النموذج الاقتصادي أو المالي',
      type: 'text',
      placeholder: 'e.g. Sukuk vs conventional bond volatility across GCC markets',
      required: true,
    },
    {
      key: 'methodType',
      label: 'Econometric Method',
      labelAr: 'المنهجية الإحصائية / الاقتصادية',
      type: 'select',
      options: ['Panel Data (Fixed/Random Effects)', 'ARIMA / GARCH Time-Series', 'Difference-in-Differences', 'Multiple Regression (OLS)'],
      defaultValue: 'Panel Data (Fixed/Random Effects)',
    },
    {
      key: 'complianceScope',
      label: 'Shariah Compliance Benchmark',
      labelAr: 'معيار الامتثال الشرعي',
      type: 'select',
      options: ['AAOIFI Standards', 'DJIM Screening', 'UAE Higher Shariah Authority'],
      defaultValue: 'AAOIFI Standards',
    },
    {
      key: 'datasetDesc',
      label: 'Dataset & Time Window',
      labelAr: 'مصدر البيانات والفترة الزمنية',
      type: 'text',
      placeholder: 'e.g. 2015–2025 Tadawul & DFM listed firms (n=180)',
    },
    {
      key: 'variables',
      label: 'Key Dependent & Independent Variables',
      labelAr: 'المتغيرات التابعة والمستقلة',
      type: 'textarea',
      placeholder: 'List hypotheses, proxies, and diagnostic tests to audit...',
    },
  ],

  // Gulf Heritage & Critical Discourse Analyst
  'agent-mkt-004': [
    {
      key: 'textTitle',
      label: 'Corpus / Oral History Title',
      labelAr: 'عنوان النص أو الرواية الشفهية',
      type: 'text',
      placeholder: 'e.g. Emirati maritime poetry and coastal trade narratives',
      required: true,
    },
    {
      key: 'analysisLens',
      label: 'Discourse Analysis Framework',
      labelAr: 'إطار تحليل الخطاب',
      type: 'select',
      options: ['Critical Discourse Analysis (Fairclough)', 'Thematic Heritage Coding', 'Historical-Contextual Analysis', 'Bilingual Terminology Mapping'],
      defaultValue: 'Critical Discourse Analysis (Fairclough)',
    },
    {
      key: 'languageOutput',
      label: 'Output Language & Glossary',
      labelAr: 'لغة المخرجات والمصطلحات',
      type: 'select',
      options: ['Bilingual (Preserve Arabic Terms)', 'Formal Arabic', 'Academic English'],
      defaultValue: 'Bilingual (Preserve Arabic Terms)',
    },
    {
      key: 'excerpt',
      label: 'Source Excerpt / Field Notes',
      labelAr: 'مقتطف من النص أو الملاحظات',
      type: 'textarea',
      placeholder: 'Paste the manuscript excerpt, interview quote, or heritage notes...',
    },
  ],

  // Post-Quantum Cryptographic Protocol Verifier
  'agent-mkt-005': [
    {
      key: 'protocolName',
      label: 'Protocol / Scheme Name',
      labelAr: 'اسم البروتوكول التشفيري',
      type: 'text',
      placeholder: 'e.g. Lattice-based key exchange (ML-KEM / Kyber)',
      required: true,
    },
    {
      key: 'threatModel',
      label: 'Threat Model',
      labelAr: 'نموذج التهديد',
      type: 'select',
      options: ['Quantum Adversary (IND-CCA2)', 'Active Man-in-the-Middle', 'Side-Channel / Timing Leakage'],
      defaultValue: 'Quantum Adversary (IND-CCA2)',
    },
    {
      key: 'parameters',
      label: 'Assumptions & Parameters',
      labelAr: 'الافتراضات والمعاملات الأمنية',
      type: 'textarea',
      placeholder: 'Describe key sizes, hardness assumptions, and handshake steps...',
    },
  ],

  // Smart Grid & Solar PV Integration Simulator
  'agent-mkt-006': [
    {
      key: 'gridTopic',
      label: 'Microgrid / Solar PV Scenario',
      labelAr: 'سيناريو الشبكة الذكية والطاقة الشمسية',
      type: 'text',
      placeholder: 'e.g. Desert PV output with battery storage under peak summer load',
      required: true,
    },
    {
      key: 'climateFactor',
      label: 'Climate & Operating Stress',
      labelAr: 'الظروف المناخية والتشغيلية',
      type: 'select',
      options: ['High Heat & Dust Soiling (UAE Summer)', 'Sandstorm Intermittency', 'Peak Evening Load Ramp'],
      defaultValue: 'High Heat & Dust Soiling (UAE Summer)',
    },
    {
      key: 'controlMethod',
      label: 'Optimization / Control Strategy',
      labelAr: 'استراتيجية التحكم والتحسين',
      type: 'select',
      options: ['Deep Reinforcement Learning', 'Model Predictive Control (MPC)', 'PID / Rule-Based Baseline'],
      defaultValue: 'Deep Reinforcement Learning',
    },
    {
      key: 'specs',
      label: 'System Capacity & Metrics',
      labelAr: 'قدرة النظام ومقاييس الأداء',
      type: 'textarea',
      placeholder: 'e.g. 5 MW PV array, 2 MWh BESS, target voltage stability & curtailment %',
    },
  ],
};

export const DEFAULT_AGENT_FIELDS: AgentFieldSchema[] = [
  {
    key: 'taskGoal',
    label: 'Task / Research Focus',
    labelAr: 'المهمة أو الموضوع البحثي',
    type: 'text',
    placeholder: 'Describe what you want this agent to produce...',
    required: true,
  },
  {
    key: 'outputFormat',
    label: 'Output Format',
    labelAr: 'صيغة المخرج',
    type: 'select',
    options: ['Executive Brief', 'Structured Outline', 'Actionable Checklist', 'Comparative Summary', 'Detailed Academic Draft'],
    defaultValue: 'Executive Brief',
  },
  {
    key: 'tone',
    label: 'Tone & Language',
    labelAr: 'الأسلوب واللغة',
    type: 'select',
    options: ['Academic & Cited', 'Concise Summary', 'Bilingual (English + Arabic)', 'Arabic Formal Academic'],
    defaultValue: 'Academic & Cited',
  },
  {
    key: 'notes',
    label: 'Additional Notes / Constraints',
    labelAr: 'ملاحظات أو قيود إضافية',
    type: 'textarea',
    placeholder: 'Paste draft notes, keywords, or evaluation criteria...',
  },
];

export function getAgentFieldSchema(agentId: string): AgentFieldSchema[] {
  return AGENT_FORM_SCHEMAS[agentId] || DEFAULT_AGENT_FIELDS;
}
