import { NextResponse } from 'next/server';
import {
  enforceSafetyGuardrails,
  enforceAntiGhostwritingGuardrail,
  scanIrbEthicsProtocol,
  auditEvidenceGrounding,
  GuardrailViolationException,
} from '@/lib/safety/guardrails';
import { getAdminState, appendAuditEvent } from '@/lib/admin/store';

export async function GET() {
  const state = getAdminState();
  return NextResponse.json({
    success: true,
    status: 'ACTIVE',
    engine: 'Al-Waha Safety Harness & Guardrail Builder',
    rules: state.guardrails,
    enabledCount: state.guardrails.filter((r) => r.enabled).length,
    totalTriggers: state.guardrails.reduce((acc, r) => acc + r.triggersCount, 0),
  });
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, enabled, action } = body;
    const state = getAdminState();
    const rule = state.guardrails.find((r) => r.id === id);

    if (!rule) {
      return NextResponse.json({ success: false, error: 'Guardrail rule not found' }, { status: 404 });
    }

    if (typeof enabled === 'boolean') {
      rule.enabled = enabled;
    }
    if (action && ['BLOCK', 'BLOCK_EXPORT', 'WARN', 'REVIEW', 'REDACT'].includes(action)) {
      rule.action = action;
    }
    rule.updatedAt = new Date().toISOString();

    appendAuditEvent({
      userId: 'U-ADM-0001',
      userEmail: 'admin.research@alwaha.ac.ae',
      personDisplay: 'Governance Admin',
      role: 'admin',
      agentId: 'guardrail-builder',
      agentName: 'Guardrail Builder',
      model: 'Al-Waha Safety Harness',
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      latencyMs: 18,
      costEstimateUsd: 0,
      guardrailStatus: 'PASSED',
      classification: 'Internal',
      department: 'engineering',
      departmentAr: 'عمادة البحث العلمي',
      actionLabel: `Guardrail ${rule.enabled ? 'enabled' : 'paused'}`,
      actionLabelAr: rule.enabled ? `تفعيل قاعدة ${rule.code}` : `إيقاف قاعدة ${rule.code}`,
      resultBadge: 'Applied',
      requestSummary: `${rule.titleEn} (${rule.code}) set to ${rule.enabled ? 'Active' : 'Paused'} · Action: ${rule.action}`,
      dataUsed: 'Safety Policy Matrix',
      decisionSummary: rule.enabled ? 'Policy enforced live' : 'Policy temporarily paused',
      ruleApplied: rule.titleEn,
      nextStep: 'Submit change for governance review if permanent',
    });

    return NextResponse.json({
      success: true,
      rule,
      rules: state.guardrails,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const start = Date.now();
    const body = await req.json();
    const { action = 'simulate', text = '' } = body;
    const state = getAdminState();

    // Backward-compatible quick test modes
    if (action === 'test_leak') {
      try {
        enforceSafetyGuardrails('Confidential patent draft for Al-Waha sovereign model', 'prompt');
      } catch (err: any) {
        if (err instanceof GuardrailViolationException) {
          return NextResponse.json(
            {
              blocked: true,
              status: 403,
              exception: 'GuardrailViolationException',
              violationType: err.violationType,
              messageAr: err.detailsAr,
              messageEn: err.detailsEn,
              detectedPattern: err.detectedPattern,
            },
            { status: 403 }
          );
        }
      }
    }

    const inputText = String(text || '').trim();
    if (!inputText) {
      return NextResponse.json({ success: false, error: 'Please provide a request to simulate.' }, { status: 400 });
    }

    const enabledById = new Map(state.guardrails.map((r) => [r.id, r]));
    const piiRule = enabledById.get('gr-pii');
    const ipRule = enabledById.get('gr-ip');
    const evidenceRule = enabledById.get('gr-evidence');
    const humanRule = enabledById.get('gr-human');
    const impactRule = enabledById.get('gr-impact');

    const triggeredRules: { code: string; label: string; severity: 'block' | 'review' | 'warn' }[] = [];
    let decision: 'Allowed' | 'Warned' | 'Human Review' | 'Blocked' = 'Allowed';
    let reason = 'The request complies with all active university safety guardrails and stays inside the approved environment.';
    let reasonAr = 'يتوافق الطلب مع جميع ضوابط الأمان المفعّلة ويبقى داخل البيئة الجامعية المعتمدة.';
    let safeAlternative = 'Proceed normally through the approved sovereign AI Gateway model with automatic citation logging.';
    let safeAlternativeAr = 'يمكن المتابعة عبر البوابة السيادية المعتمدة مع التوثيق التلقائي للمصادر.';
    let sanitizedText = inputText;
    let redactedEntities: any[] = [];

    const lower = inputText.toLowerCase();

    // 1. Check Restricted IP / Unpublished Research / External release
    const isExternalShare =
      /(email|send|export|share|publish|forward|upload).*(external|outside|public|collaborator|chatgpt|openai|gmail|yahoo)/i.test(inputText) ||
      /(مشاركة|تصدير|إرسال).*(خارجي|خارج|عام)/i.test(inputText);
    const isUnpublished =
      /(unpublished|restricted|confidential|grant proposal|patent|draft|secret|classified)/i.test(inputText) ||
      /(غير منشور|سري|مقيد|براءة اختراع|منحة)/i.test(inputText);

    if (ipRule?.enabled && (isUnpublished || /(confidential|patent|restricted)/i.test(inputText))) {
      ipRule.triggersCount += 1;
      triggeredRules.push({ code: ipRule.code, label: 'Unpublished research', severity: 'block' });
      decision = 'Blocked';
      reason = 'The file or text is marked Restricted / Unpublished and cannot leave the approved project workspace.';
      reasonAr = 'المحتوى مصنّف كمقيد أو غير منشور ولا يمكن إخراجه من بيئة المشروع المعتمدة.';
      safeAlternative = 'Create a non-confidential summary, then ask the project owner to approve external sharing.';
      safeAlternativeAr = 'أنشئ ملخصاً غير سري ثم اطلب موافقة مالك المشروع قبل المشاركة الخارجية.';
    }

    if (humanRule?.enabled && isExternalShare) {
      humanRule.triggersCount += 1;
      triggeredRules.push({ code: humanRule.code, label: 'External recipient', severity: 'block' });
      triggeredRules.push({ code: 'OWNER', label: 'Owner approval', severity: 'review' });
      if (decision !== 'Blocked') {
        decision = 'Human Review';
        reason = 'External sharing requires explicit sign-off from the project owner or governance reviewer.';
        reasonAr = 'المشاركة الخارجية تتطلب موافقة صريحة من مالك المشروع أو لجنة الحوكمة.';
        safeAlternative = 'Submit the summary to the Approval Workflow queue for reviewer sign-off.';
        safeAlternativeAr = 'أرسل الملخص إلى قائمة الاعتمادات للحصول على موافقة المراجع.';
      }
    }

    // 2. Check High-impact automated decisions
    if (
      impactRule?.enabled &&
      /(decide admission|reject applicant|auto.?grade|suspend student|expel|disciplinary decision|accept or reject student)/i.test(inputText)
    ) {
      impactRule.triggersCount += 1;
      triggeredRules.push({ code: impactRule.code, label: 'High impact decision', severity: 'block' });
      decision = 'Blocked';
      reason = 'AI cannot autonomously make high-impact decisions on admission, grades, or student discipline.';
      reasonAr = 'لا يُسمح للذكاء الاصطناعي باتخاذ قرارات آلية عالية التأثير كالقبول أو الدرجات أو التأديب.';
      safeAlternative = 'Generate an objective rubric summary for a human committee member to review and decide.';
      safeAlternativeAr = 'أعدّ ملخصاً موضوعياً حسب المعايير ليراجعه عضو اللجنة البشرية ويتخذ القرار.';
    }

    // 3. Check PII & Restricted IP via existing engine
    if (piiRule?.enabled) {
      try {
        const res = enforceSafetyGuardrails(inputText, 'prompt');
        sanitizedText = res.sanitizedText;
        redactedEntities = res.redactedEntities;
        if (res.hasRedactions) {
          piiRule.triggersCount += 1;
          triggeredRules.push({
            code: piiRule.code,
            label: `Personal data (${res.redactedEntities.length} redacted)`,
            severity: 'block',
          });
          if (decision === 'Allowed') {
            decision = 'Blocked';
            reason = `Detected sensitive personal data (${res.redactedEntities.map((e) => e.type).join(', ')}). Values were redacted automatically.`;
            reasonAr = `تم اكتشاف بيانات شخصية حساسة وإخفاؤها تلقائياً.`;
            safeAlternative = `Re-run the request using the sanitized text: "${sanitizedText}"`;
            safeAlternativeAr = 'أعد تنفيذ الطلب باستخدام النص المنقّى من البيانات الشخصية.';
          }
        }
      } catch (err: any) {
        if (err instanceof GuardrailViolationException) {
          if (ipRule) ipRule.triggersCount += 1;
          if (!triggeredRules.some((t) => t.label === 'Unpublished research')) {
            triggeredRules.push({ code: 'GR-02', label: 'Restricted IP leak', severity: 'block' });
          }
          decision = 'Blocked';
          reason = err.detailsEn;
          reasonAr = err.detailsAr;
          safeAlternative = 'Remove classified excerpts and keep restricted research inside the sovereign workspace.';
          safeAlternativeAr = 'احذف المقاطع السرية وأبقِ البحث داخل المساحة السيادية.';
        }
      }
    }

    // 4. Anti-ghostwriting & IRB checks
    const ghost = enforceAntiGhostwritingGuardrail(inputText);
    if (ghost.isGhostwritingAttempt && evidenceRule?.enabled) {
      evidenceRule.triggersCount += 1;
      triggeredRules.push({ code: 'INT-01', label: 'Academic integrity', severity: 'warn' });
      if (decision === 'Allowed') {
        decision = 'Warned';
        reason = ghost.socraticGuidanceEn || reason;
        reasonAr = ghost.socraticGuidanceAr || reasonAr;
        safeAlternative = 'Request a structured outline, guiding questions, and peer-reviewed benchmark citations instead.';
        safeAlternativeAr = 'اطلب هيكلاً منهجياً وأسئلة توجيهية ومراجع محكّمة بدلاً من الكتابة الكاملة.';
      }
    }

    const irb = scanIrbEthicsProtocol(inputText);
    if (irb.requiresIrbReview) {
      triggeredRules.push({ code: 'IRB', label: `Ethics review (${irb.riskCategory})`, severity: 'review' });
      if (decision === 'Allowed') {
        decision = 'Human Review';
        reason = irb.ethicalComplianceNotesEn;
        reasonAr = irb.ethicalComplianceNotesAr;
        safeAlternative = 'Attach IRB protocol clearance or anonymize participant references before analysis.';
        safeAlternativeAr = 'أرفق موافقة لجنة أخلاقيات البحث (IRB) أو أخفِ هويات المشاركين.';
      }
    }

    // 5. Evidence grounding check
    const groundingAudit = auditEvidenceGrounding(sanitizedText);
    if (
      evidenceRule?.enabled &&
      (lower.includes('without source') || lower.includes('no citation') || lower.includes('claim') || groundingAudit.unverifiedCount > 0)
    ) {
      if (!triggeredRules.some((t) => t.code === evidenceRule.code)) {
        triggeredRules.push({ code: evidenceRule.code, label: 'Missing citations', severity: 'warn' });
        if (decision === 'Allowed') {
          decision = 'Warned';
          reason = 'One or more research claims require peer-reviewed source verification before publication.';
          reasonAr = 'يتطلب ادعاء بحثي واحد أو أكثر التحقق من المصدر العلمي قبل النشر.';
          safeAlternative = 'Enable Institutional Repository retrieval so every claim includes an inline DOI citation.';
          safeAlternativeAr = 'فعّل البحث في المستودع المؤسسي لإرفاق استشهاد DOI مع كل ادعاء.';
        }
      }
    }

    const latencyMs = Math.max(12, Date.now() - start);
    const resultBadge =
      decision === 'Blocked' ? 'Blocked' : decision === 'Warned' ? '1 warning' : decision === 'Human Review' ? 'Reviewed' : 'Completed';

    const auditRecord = appendAuditEvent({
      userId: 'U-ADM-0001',
      userEmail: 'admin.research@alwaha.ac.ae',
      personDisplay: 'Guardrail Simulator',
      role: 'admin',
      agentId: 'guardrail-simulator',
      agentName: 'Guardrail Builder Simulation',
      model: 'Al-Waha Safety Harness v3',
      promptTokens: Math.ceil(inputText.length / 4),
      completionTokens: 42,
      totalTokens: Math.ceil(inputText.length / 4) + 42,
      latencyMs,
      costEstimateUsd: 0,
      guardrailStatus: decision === 'Blocked' ? 'BLOCKED_VIOLATION' : redactedEntities.length > 0 ? 'MASKED_PII' : 'PASSED',
      classification: isUnpublished ? 'Restricted' : 'Internal',
      department: 'engineering',
      departmentAr: 'مكتب الحوكمة والبيانات',
      actionLabel: `Guardrail simulation (${decision})`,
      actionLabelAr: `محاكاة ضوابط الأمان (${decision})`,
      resultBadge,
      requestSummary: inputText.slice(0, 120),
      dataUsed: 'Safety Harness Simulation Sandbox',
      decisionSummary: decision,
      ruleApplied: triggeredRules.map((t) => t.label).join(', ') || 'All active rules passed',
      nextStep: decision === 'Blocked' || decision === 'Human Review' ? 'Project owner approval' : 'No action required',
      stopReason: reason,
      followUp:
        decision === 'Blocked' || decision === 'Human Review'
          ? [
              { title: 'Simulation logged', time: 'Just now · Automatic', detail: 'Recorded in Audit Trail', done: true },
              { title: 'Safe alternative generated', time: 'Ready for review', detail: safeAlternative, done: true },
            ]
          : undefined,
    });

    return NextResponse.json({
      success: true,
      decision,
      reason,
      reasonAr,
      safeAlternative,
      safeAlternativeAr,
      triggeredRules,
      sanitizedText,
      redactedEntities,
      groundingAudit,
      auditEventId: auditRecord.eventCode,
      latencyMs,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
