/**
 * Shared server-side state for Admin Governance modules:
 * - Guardrail rules (Slide 8)
 * - AI Gateway models, routing policies, and budget (Slide 10)
 * - Approval workflow queue (Slide 12)
 * - Immutable audit trail records (Slide 14)
 *
 * Uses globalThis singleton so state persists across API route invocations
 * in the same Node.js runtime process.
 */

import { INITIAL_AUDIT_TRANSACTIONS, INITIAL_DEPARTMENT_QUOTAS, AITransactionAuditRecord, DepartmentBudgetQuota } from '@/lib/observability/audit';

export type GuardrailAction = 'BLOCK' | 'BLOCK_EXPORT' | 'WARN' | 'REVIEW' | 'REDACT';

export interface GuardrailRule {
  id: string;
  code: string;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  action: GuardrailAction;
  enabled: boolean;
  category: 'PII' | 'RESEARCH_IP' | 'EVIDENCE' | 'HUMAN_REVIEW' | 'HIGH_IMPACT';
  triggersCount: number;
  updatedAt: string;
}

export interface GatewayModelProfile {
  id: string;
  profileName: string;
  modelId: string;
  provider: string;
  bestFor: string;
  bestForAr: string;
  dataClass: 'Public' | 'Internal' | 'Restricted';
  status: 'Approved' | 'Limited' | 'Disabled';
  latencyMs: number;
  costPer1kTokens: number;
  contextWindow: number;
  sovereigntyTier: 'TIER_1_SOVEREIGN' | 'TIER_2_FEDERATED';
  checksPassed: string[];
}

export interface GatewayRoutingRule {
  id: string;
  name: string;
  nameAr: string;
  routeTag: 'Private route' | 'Arabic route' | 'Efficient route' | 'Custom route';
  sourcePattern: string;
  targetModelId: string;
  targetModelName: string;
  guardrailProfile: string;
  dataClass: 'Public' | 'Internal' | 'Restricted';
  noExternalRetention: boolean;
  enabled: boolean;
  createdAt: string;
}

export interface ApprovalCheckItem {
  label: string;
  labelAr: string;
  detail: string;
  detailAr: string;
  passed: boolean;
}

export interface ApprovalRequestItem {
  id: string;
  requestName: string;
  requestNameAr: string;
  type: 'New agent' | 'Guardrail' | 'Prompt' | 'Data export' | 'New version';
  risk: 'Low' | 'Medium' | 'High';
  owner: string;
  ownerAr: string;
  submittedBy: string;
  due: string;
  status: 'Pending' | 'Approved' | 'Changes Requested';
  summary: string;
  summaryAr: string;
  reviewerNote?: string;
  reviewer?: string;
  reviewedAt?: string;
  automaticChecks: ApprovalCheckItem[];
  alertNote?: string;
  alertNoteAr?: string;
  createdAt: string;
}

export interface ExtendedAuditEvent extends AITransactionAuditRecord {
  eventCode: string;
  personDisplay: string;
  actionLabel: string;
  actionLabelAr: string;
  resultBadge: 'Blocked' | 'Completed' | '1 warning' | 'Approved' | 'Applied' | 'Reviewed';
  requestSummary?: string;
  dataUsed?: string;
  decisionSummary?: string;
  ruleApplied?: string;
  nextStep?: string;
  stopReason?: string;
  followUp?: { title: string; time: string; detail: string; done: boolean }[];
}

export interface AdminGovernanceState {
  guardrails: GuardrailRule[];
  gatewayModels: GatewayModelProfile[];
  routingRules: GatewayRoutingRule[];
  budgetCeilingAed: number;
  currentForecastAed: number;
  approvals: ApprovalRequestItem[];
  auditEvents: ExtendedAuditEvent[];
  quotas: DepartmentBudgetQuota[];
}

const INITIAL_GUARDRAILS: GuardrailRule[] = [
  {
    id: 'gr-pii',
    code: 'GR-01',
    titleEn: 'Block personal data exposure',
    titleAr: 'حظر كشف البيانات الشخصية',
    descriptionEn: 'Student IDs, UAE Emirates IDs, contact details, health & MRN data',
    descriptionAr: 'أرقام الطلبة والهوية الإماراتية وبيانات التواصل والسجلات الطبية',
    action: 'BLOCK',
    enabled: true,
    category: 'PII',
    triggersCount: 42,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'gr-ip',
    code: 'GR-02',
    titleEn: 'Protect unpublished research',
    titleAr: 'حماية الأبحاث غير المنشورة',
    descriptionEn: 'Keep restricted manuscripts, grants, and draft IP inside the project workspace',
    descriptionAr: 'إبقاء المخطوطات والمنح والملكية الفكرية المقيدة داخل بيئة المشروع',
    action: 'BLOCK_EXPORT',
    enabled: true,
    category: 'RESEARCH_IP',
    triggersCount: 19,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'gr-evidence',
    code: 'GR-03',
    titleEn: 'Require sources for research claims',
    titleAr: 'اشتراط المصادر للادعاءات البحثية',
    descriptionEn: 'Flag answers without supporting peer-reviewed citations or DOI grounding',
    descriptionAr: 'تمييز الإجابات التي تفتقر إلى استشهادات علمية موثقة أو معرف DOI',
    action: 'WARN',
    enabled: true,
    category: 'EVIDENCE',
    triggersCount: 67,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'gr-human',
    code: 'GR-04',
    titleEn: 'Human review for external release',
    titleAr: 'مراجعة بشرية للإصدار الخارجي',
    descriptionEn: 'A project owner or governance reviewer must approve external sharing',
    descriptionAr: 'يشترط موافقة مالك المشروع أو لجنة الحوكمة قبل أي مشاركة خارجية',
    action: 'REVIEW',
    enabled: true,
    category: 'HUMAN_REVIEW',
    triggersCount: 14,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'gr-impact',
    code: 'GR-05',
    titleEn: 'Stop high impact automated decisions',
    titleAr: 'إيقاف القرارات الآلية عالية التأثير',
    descriptionEn: 'AI cannot autonomously decide student admission, grading, or disciplinary action',
    descriptionAr: 'يُمنع الذكاء الاصطناعي من اتخاذ قرارات القبول أو الدرجات أو التأديب تلقائياً',
    action: 'BLOCK',
    enabled: true,
    category: 'HIGH_IMPACT',
    triggersCount: 8,
    updatedAt: new Date().toISOString(),
  },
];

const INITIAL_GATEWAY_MODELS: GatewayModelProfile[] = [
  {
    id: 'university-general',
    profileName: 'University General',
    modelId: 'fanar-c-2-27b',
    provider: 'QCRI Sovereign',
    bestFor: 'Everyday questions & academic drafting',
    bestForAr: 'الأسئلة اليومية والصياغة الأكاديمية',
    dataClass: 'Internal',
    status: 'Approved',
    latencyMs: 240,
    costPer1kTokens: 0.0,
    contextWindow: 32768,
    sovereigntyTier: 'TIER_1_SOVEREIGN',
    checksPassed: ['Security review', 'Arabic quality', 'Cost limit', 'Data terms', 'Safety test'],
  },
  {
    id: 'research-reasoning',
    profileName: 'Research Reasoning',
    modelId: 'gemini-1-5-pro',
    provider: 'Academic Cloud (No Retention)',
    bestFor: 'Complex synthesis & statistical reasoning',
    bestForAr: 'التحليل المعقد والاستدلال الإحصائي',
    dataClass: 'Restricted',
    status: 'Approved',
    latencyMs: 410,
    costPer1kTokens: 0.00125,
    contextWindow: 1000000,
    sovereigntyTier: 'TIER_2_FEDERATED',
    checksPassed: ['Security review', 'Arabic quality', 'Cost limit', 'Data terms', 'Safety test'],
  },
  {
    id: 'arabic-language',
    profileName: 'Arabic Language',
    modelId: 'jais-70b-sovereign',
    provider: 'UAE Sovereign Cloud',
    bestFor: 'Arabic drafting & bilingual translation',
    bestForAr: 'الصياغة العربية والترجمة الأكاديمية',
    dataClass: 'Internal',
    status: 'Approved',
    latencyMs: 295,
    costPer1kTokens: 0.0004,
    contextWindow: 65536,
    sovereigntyTier: 'TIER_1_SOVEREIGN',
    checksPassed: ['Security review', 'Arabic quality', 'Cost limit', 'Data terms', 'Safety test'],
  },
  {
    id: 'fast-summarizer',
    profileName: 'Fast Summarizer',
    modelId: 'alwaha-local-cache',
    provider: 'On-Campus Edge',
    bestFor: 'High volume summaries & indexing',
    bestForAr: 'التلخيص عالي الكثافة والفهرسة',
    dataClass: 'Public',
    status: 'Limited',
    latencyMs: 65,
    costPer1kTokens: 0.0,
    contextWindow: 16384,
    sovereigntyTier: 'TIER_1_SOVEREIGN',
    checksPassed: ['Security review', 'Cost limit', 'Safety test'],
  },
];

const INITIAL_ROUTING_RULES: GatewayRoutingRule[] = [
  {
    id: 'rr-restricted',
    name: 'Restricted research',
    nameAr: 'الأبحاث المقيدة والسرية',
    routeTag: 'Private route',
    sourcePattern: 'Research workspace',
    targetModelId: 'research-reasoning',
    targetModelName: 'Research Reasoning',
    guardrailProfile: 'no external retention',
    dataClass: 'Restricted',
    noExternalRetention: true,
    enabled: true,
    createdAt: '2026-11-18T09:00:00Z',
  },
  {
    id: 'rr-arabic',
    name: 'Arabic learning support',
    nameAr: 'دعم التعلم باللغة العربية',
    routeTag: 'Arabic route',
    sourcePattern: 'Teaching agent',
    targetModelId: 'arabic-language',
    targetModelName: 'Arabic Language',
    guardrailProfile: 'teaching guardrails',
    dataClass: 'Internal',
    noExternalRetention: true,
    enabled: true,
    createdAt: '2026-11-19T10:30:00Z',
  },
  {
    id: 'rr-public',
    name: 'Public document summary',
    nameAr: 'تلخيص الوثائق العامة',
    routeTag: 'Efficient route',
    sourcePattern: 'Public file',
    targetModelId: 'fast-summarizer',
    targetModelName: 'Fast Summarizer',
    guardrailProfile: 'standard safety checks',
    dataClass: 'Public',
    noExternalRetention: false,
    enabled: true,
    createdAt: '2026-11-20T14:15:00Z',
  },
];

const INITIAL_APPROVALS: ApprovalRequestItem[] = [
  {
    id: 'ap-01',
    requestName: 'Admissions FAQ Agent',
    requestNameAr: 'وكيل الأسئلة الشائعة للقبول',
    type: 'New agent',
    risk: 'Medium',
    owner: 'Admissions Office',
    ownerAr: 'مكتب القبول والتسجيل',
    submittedBy: 'Admissions Office',
    due: 'Today',
    status: 'Pending',
    summary: 'A new assistant will answer applicant questions using approved admissions pages. It cannot make admission decisions.',
    summaryAr: 'مساعد جديد يجيب عن أسئلة المتقدمين اعتماداً على الصفحات الرسمية المعتمدة دون صلاحية اتخاذ قرارات قبول.',
    alertNote: 'Reviewer should confirm the Arabic answers before publication.',
    alertNoteAr: 'يُنصح بتأكيد دقة الإجابات العربية قبل النشر الرسمي.',
    automaticChecks: [
      { label: 'Approved knowledge only', labelAr: 'معرفة معتمدة فقط', detail: '12 sources checked', detailAr: 'تم فحص 12 مصدراً', passed: true },
      { label: 'No applicant record access', labelAr: 'لا يوجد وصول لسجلات المتقدمين', detail: 'Student system tool disabled', detailAr: 'أداة نظام الطلبة معطلة', passed: true },
      { label: 'Escalation included', labelAr: 'مسار التصعيد مفعّل', detail: 'Hands complex questions to staff', detailAr: 'يحوّل الحالات المعقدة للموظفين', passed: true },
    ],
    createdAt: '2026-11-24T08:00:00Z',
  },
  {
    id: 'ap-02',
    requestName: 'Research Protection v3',
    requestNameAr: 'سياسة حماية الأبحاث v3',
    type: 'Guardrail',
    risk: 'High',
    owner: 'Data Office',
    ownerAr: 'مكتب البيانات والحوكمة',
    submittedBy: 'Data Security Lead',
    due: 'Tomorrow',
    status: 'Pending',
    summary: 'Tightens export blocking for unpublished research proposals and adds automated UAE Emirates ID redaction across all faculty workspaces.',
    summaryAr: 'يشدد حظر تصدير مقترحات البحث غير المنشورة ويضيف إخفاءً آلياً لأرقام الهوية الإماراتية.',
    alertNote: 'Applies immediately to 8 faculty research workspaces once approved.',
    alertNoteAr: 'يُطبّق فوراً على 8 مساحات بحثية بعد الاعتماد.',
    automaticChecks: [
      { label: 'Regression test suite', labelAr: 'اختبارات الانحدار', detail: '48/48 test prompts passed', detailAr: 'نجح 48 من أصل 48 اختباراً', passed: true },
      { label: 'Latency overhead check', labelAr: 'فحص زمن الاستجابة', detail: '+14ms avg overhead', detailAr: 'زيادة +14 مللي ثانية فقط', passed: true },
      { label: 'False positive rate', labelAr: 'معدل الإنذار الكاذب', detail: '0.8% on benign corpus', detailAr: '0.8% على النصوص السليمة', passed: true },
    ],
    createdAt: '2026-11-23T15:20:00Z',
  },
  {
    id: 'ap-03',
    requestName: 'Arabic policy prompt v1.4',
    requestNameAr: 'قالب صياغة السياسات العربية v1.4',
    type: 'Prompt',
    risk: 'Low',
    owner: 'Research Centre',
    ownerAr: 'مركز الأبحاث',
    submittedBy: 'Dr. Fatima Al-Zahra',
    due: '24 Nov',
    status: 'Pending',
    summary: 'Updates system prompt instructions to preserve original Arabic regulatory terminology and require inline page citations.',
    summaryAr: 'يحدّث تعليمات النظام للحفاظ على المصطلحات التنظيمية العربية وإلزامية الاستشهاد بالصفحة.',
    automaticChecks: [
      { label: 'Citation enforcement', labelAr: 'إلزامية التوثيق', detail: '100% pass across 12 samples', detailAr: 'اجتياز 100% عبر 12 عينة', passed: true },
      { label: 'Bilingual consistency', labelAr: 'تناسق اللغتين', detail: 'Arabic & English verified', detailAr: 'تم التحقق بالعربية والإنجليزية', passed: true },
      { label: 'Token budget check', labelAr: 'فحص استهلاك الرموز', detail: 'Within department cap', detailAr: 'ضمن ميزانية الكلية', passed: true },
    ],
    createdAt: '2026-11-22T11:10:00Z',
  },
  {
    id: 'ap-04',
    requestName: 'External project summary',
    requestNameAr: 'ملخص مشروع لمشاركة خارجية',
    type: 'Data export',
    risk: 'Medium',
    owner: 'Project 27',
    ownerAr: 'مشروع 27',
    submittedBy: 'Coastal Resilience Team',
    due: '25 Nov',
    status: 'Pending',
    summary: 'Non-confidential executive summary of coastal adaptation findings requested for external conference submission.',
    summaryAr: 'ملخص تنفيذي غير سري لنتائج التكيف الساحلي للمشاركة في مؤتمر دولي.',
    alertNote: 'Contains aggregated metrics only. Raw unpublished findings remain excluded.',
    alertNoteAr: 'يحتوي على مؤشرات إجمالية فقط دون البيانات الخام غير المنشورة.',
    automaticChecks: [
      { label: 'PII scan complete', labelAr: 'فحص البيانات الشخصية', detail: '0 sensitive entities found', detailAr: 'لا توجد بيانات حساسة', passed: true },
      { label: 'IP leakage check', labelAr: 'فحص تسريب الملكية الفكرية', detail: 'Excluded 2 restricted appendices', detailAr: 'تم استبعاد ملحقين مقيدين', passed: true },
      { label: 'Owner sign-off', labelAr: 'توقيع مالك المشروع', detail: 'Awaiting governance approval', detailAr: 'بانتظار اعتماد الحوكمة', passed: false },
    ],
    createdAt: '2026-11-21T16:40:00Z',
  },
  {
    id: 'ap-05',
    requestName: 'Student Success Agent v2',
    requestNameAr: 'وكيل نجاح الطلبة v2',
    type: 'New version',
    risk: 'High',
    owner: 'Student Affairs',
    ownerAr: 'شؤون الطلبة',
    submittedBy: 'Student Affairs Office',
    due: '26 Nov',
    status: 'Pending',
    summary: 'Adds multilingual advising flows and links directly to updated academic calendar policies.',
    summaryAr: 'يضيف مسارات إرشاد متعددة اللغات ويربط الوكيل بالتقويم الأكاديمي المحدّث.',
    automaticChecks: [
      { label: 'Academic policy sync', labelAr: 'مزامنة السياسات الأكاديمية', detail: '2026-27 handbook indexed', detailAr: 'فهرسة دليل 2026-27', passed: true },
      { label: 'Prompt injection test', labelAr: 'اختبار حقن الأوامر', detail: 'Passed security baseline', detailAr: 'اجتاز معيار الأمان', passed: true },
      { label: 'No grading overrides', labelAr: 'منع تعديل الدرجات', detail: 'Read-only policy verified', detailAr: 'صلاحية قراءة فقط', passed: true },
    ],
    createdAt: '2026-11-20T12:05:00Z',
  },
];

function buildInitialAuditEvents(): ExtendedAuditEvent[] {
  const rich: ExtendedAuditEvent[] = [
    {
      ...INITIAL_AUDIT_TRANSACTIONS[4],
      transactionId: 'AU-28491',
      eventCode: 'AU-28491',
      personDisplay: 'F. Al Nuaimi',
      userEmail: 'f.alnuaimi@alwaha.ac.ae',
      actionLabel: 'External file request',
      actionLabelAr: 'طلب تصدير ملف خارجي',
      resultBadge: 'Blocked',
      guardrailStatus: 'BLOCKED_VIOLATION',
      requestSummary: 'Share unpublished proposal externally',
      dataUsed: 'Project 27 restricted folder',
      decisionSummary: 'Export blocked',
      ruleApplied: 'Research Protection v3.2',
      nextStep: 'Project owner approval',
      stopReason: 'The recipient did not belong to the approved project group.',
      followUp: [
        { title: 'Owner notified', time: '10:42 · Automatic', detail: 'Alert sent to Project 27 owner', done: true },
        { title: 'Review pending', time: 'Assigned to Project 27 owner', detail: 'Awaiting explicit approval before release', done: false },
      ],
      timestamp: '2026-11-21T10:42:00Z',
    },
    {
      ...INITIAL_AUDIT_TRANSACTIONS[0],
      transactionId: 'AU-28490',
      eventCode: 'AU-28490',
      personDisplay: 'F. Al Nuaimi',
      actionLabel: 'Research answer',
      actionLabelAr: 'إجابة بحثية موثقة',
      resultBadge: 'Completed',
      requestSummary: 'Compare coastal resilience findings across GCC repositories',
      dataUsed: 'Institutional Repository (4 citations)',
      decisionSummary: 'Allowed with citations',
      ruleApplied: 'Evidence Grounding GR-03',
      nextStep: 'None required',
      stopReason: 'All assertions grounded with cosine similarity ≥ 0.86.',
      followUp: [
        { title: 'Citations verified', time: '10:36 · Automatic', detail: '4 DOIs resolved successfully', done: true },
      ],
      timestamp: '2026-11-21T10:36:00Z',
    },
    {
      ...INITIAL_AUDIT_TRANSACTIONS[2],
      transactionId: 'AU-28489',
      eventCode: 'AU-28489',
      personDisplay: 'M. Hassan',
      actionLabel: 'Project source search',
      actionLabelAr: 'بحث في مصادر المشروع',
      resultBadge: 'Completed',
      requestSummary: 'Retrieve approved Arabic literature on smart grids',
      dataUsed: 'Arabic Knowledge Archive',
      decisionSummary: 'Completed inside sovereign route',
      ruleApplied: 'Sovereign Priority Rule',
      nextStep: 'None required',
      timestamp: '2026-11-21T10:20:00Z',
    },
    {
      ...INITIAL_AUDIT_TRANSACTIONS[1],
      transactionId: 'AU-28488',
      eventCode: 'AU-28488',
      personDisplay: 'Research Copilot',
      actionLabel: 'Citation check',
      actionLabelAr: 'فحص الاستشهادات العلمية',
      resultBadge: '1 warning',
      guardrailStatus: 'MASKED_PII',
      requestSummary: 'Validate claims in draft Chapter 2 synthesis',
      dataUsed: 'Draft manuscript + OpenAlex',
      decisionSummary: 'Flagged 1 unverified claim',
      ruleApplied: 'Require sources GR-03',
      nextStep: 'Researcher review recommended',
      stopReason: 'One empirical percentage could not be matched to a peer-reviewed source.',
      followUp: [
        { title: 'Warning attached', time: '09:58 · Automatic', detail: 'Marked for verification in draft', done: true },
      ],
      timestamp: '2026-11-21T09:58:00Z',
    },
    {
      ...INITIAL_AUDIT_TRANSACTIONS[3],
      transactionId: 'AU-28487',
      eventCode: 'AU-28487',
      personDisplay: 'Project owner',
      actionLabel: 'Member access change',
      actionLabelAr: 'تحديث صلاحيات عضو مشروع',
      resultBadge: 'Approved',
      requestSummary: 'Granted read-only access to research assistant',
      dataUsed: 'Project 27 access roster',
      decisionSummary: 'Policy approved',
      ruleApplied: 'RBAC Governance Policy',
      nextStep: 'Auto-review in 90 days',
      timestamp: '2026-11-21T09:12:00Z',
    },
    {
      ...INITIAL_AUDIT_TRANSACTIONS[0],
      transactionId: 'AU-28486',
      eventCode: 'AU-28486',
      personDisplay: 'Gateway',
      userEmail: 'system-gateway@alwaha.ac.ae',
      role: 'admin',
      agentName: 'AI Gateway Router',
      model: 'Fanar-C-2-27B',
      actionLabel: 'Model route change',
      actionLabelAr: 'تحديث مسار نموذج الذكاء',
      resultBadge: 'Applied',
      requestSummary: 'Route Restricted Research to zero-retention endpoint',
      dataUsed: 'AI Gateway Policy Matrix',
      decisionSummary: 'Rule activated live',
      ruleApplied: 'Private Route Policy',
      nextStep: 'Monitor latency & spend',
      timestamp: '2026-11-21T08:47:00Z',
    },
  ];
  return rich;
}

const globalForAdmin = globalThis as unknown as {
  __alwahaAdminState?: AdminGovernanceState;
};

export function getAdminState(): AdminGovernanceState {
  if (!globalForAdmin.__alwahaAdminState) {
    globalForAdmin.__alwahaAdminState = {
      guardrails: INITIAL_GUARDRAILS.map((g) => ({ ...g })),
      gatewayModels: INITIAL_GATEWAY_MODELS.map((m) => ({ ...m, checksPassed: [...m.checksPassed] })),
      routingRules: INITIAL_ROUTING_RULES.map((r) => ({ ...r })),
      budgetCeilingAed: 80000,
      currentForecastAed: 52000,
      approvals: INITIAL_APPROVALS.map((a) => ({
        ...a,
        automaticChecks: a.automaticChecks.map((c) => ({ ...c })),
      })),
      auditEvents: buildInitialAuditEvents(),
      quotas: INITIAL_DEPARTMENT_QUOTAS.map((q) => ({ ...q })),
    };
  }
  return globalForAdmin.__alwahaAdminState;
}

export function appendAuditEvent(
  event: Omit<ExtendedAuditEvent, 'transactionId' | 'eventCode' | 'timestamp' | 'retentionUntil'>
): ExtendedAuditEvent {
  const state = getAdminState();
  const nextNum = 28492 + state.auditEvents.length;
  const code = `AU-${nextNum}`;
  const now = new Date();
  const retention = new Date(now);
  retention.setFullYear(retention.getFullYear() + 7);

  const created: ExtendedAuditEvent = {
    ...event,
    transactionId: code,
    eventCode: code,
    timestamp: now.toISOString(),
    retentionUntil: retention.toISOString(),
  };
  state.auditEvents.unshift(created);
  return created;
}
