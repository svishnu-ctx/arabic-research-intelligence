import { NextResponse } from 'next/server';
import { getAdminState, appendAuditEvent } from '@/lib/admin/store';

interface PlatformSettings {
  institutionName: string;
  defaultLanguage: 'en' | 'ar';
  sovereignMode: boolean;
  defaultRetentionYears: number;
  strictPiiRedaction: boolean;
  blockExternalExportsByDefault: boolean;
  requireHumanApprovalForHighRisk: boolean;
  budgetAlertThresholdPct: number;
  primaryModelProvider: string;
  updatedAt: string;
}

const g = globalThis as unknown as { __alwahaAdminSettings?: PlatformSettings };

function getSettings(): PlatformSettings {
  if (!g.__alwahaAdminSettings) {
    g.__alwahaAdminSettings = {
      institutionName: 'Al-Waha University',
      defaultLanguage: 'en',
      sovereignMode: true,
      defaultRetentionYears: 7,
      strictPiiRedaction: true,
      blockExternalExportsByDefault: true,
      requireHumanApprovalForHighRisk: true,
      budgetAlertThresholdPct: 80,
      primaryModelProvider: 'Fanar-C-2-27B (QCRI Sovereign)',
      updatedAt: new Date().toISOString(),
    };
  }
  return g.__alwahaAdminSettings;
}

export async function GET() {
  const state = getAdminState();
  return NextResponse.json({
    success: true,
    settings: {
      ...getSettings(),
      monthlyBudgetCeilingAed: state.budgetCeilingAed,
    },
  });
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const state = getAdminState();
    const settings = getSettings();

    if (typeof body.institutionName === 'string' && body.institutionName.trim()) {
      settings.institutionName = body.institutionName.trim();
    }
    if (body.defaultLanguage === 'en' || body.defaultLanguage === 'ar') {
      settings.defaultLanguage = body.defaultLanguage;
    }
    if (typeof body.sovereignMode === 'boolean') settings.sovereignMode = body.sovereignMode;
    if (typeof body.strictPiiRedaction === 'boolean') settings.strictPiiRedaction = body.strictPiiRedaction;
    if (typeof body.blockExternalExportsByDefault === 'boolean') {
      settings.blockExternalExportsByDefault = body.blockExternalExportsByDefault;
    }
    if (typeof body.requireHumanApprovalForHighRisk === 'boolean') {
      settings.requireHumanApprovalForHighRisk = body.requireHumanApprovalForHighRisk;
    }
    if (typeof body.defaultRetentionYears === 'number' && body.defaultRetentionYears >= 1) {
      settings.defaultRetentionYears = body.defaultRetentionYears;
    }
    if (typeof body.budgetAlertThresholdPct === 'number' && body.budgetAlertThresholdPct >= 10 && body.budgetAlertThresholdPct <= 100) {
      settings.budgetAlertThresholdPct = body.budgetAlertThresholdPct;
    }
    if (typeof body.primaryModelProvider === 'string' && body.primaryModelProvider.trim()) {
      settings.primaryModelProvider = body.primaryModelProvider.trim();
    }
    if (typeof body.monthlyBudgetCeilingAed === 'number' && body.monthlyBudgetCeilingAed > 0) {
      state.budgetCeilingAed = body.monthlyBudgetCeilingAed;
    }

    settings.updatedAt = new Date().toISOString();

    appendAuditEvent({
      userId: 'U-ADM-0001',
      userEmail: 'admin.research@alwaha.ac.ae',
      personDisplay: 'Governance Admin',
      role: 'admin',
      agentId: 'platform-settings',
      agentName: 'Admin Platform Settings',
      model: 'Governance Configuration',
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      latencyMs: 12,
      costEstimateUsd: 0,
      guardrailStatus: 'PASSED',
      classification: 'Internal',
      department: 'engineering',
      departmentAr: 'عمادة البحث العلمي',
      actionLabel: 'Platform settings updated',
      actionLabelAr: 'تحديث إعدادات المنصة',
      resultBadge: 'Applied',
      requestSummary: `Ceiling AED ${state.budgetCeilingAed.toLocaleString()} · Sovereign: ${settings.sovereignMode ? 'ON' : 'OFF'} · Retention: ${settings.defaultRetentionYears} yrs`,
      dataUsed: 'Platform Configuration',
      decisionSummary: 'Settings saved live',
      ruleApplied: 'Admin Governance Policy',
      nextStep: 'Applied immediately across Gateway & Guardrails',
    });

    return NextResponse.json({
      success: true,
      settings: {
        ...settings,
        monthlyBudgetCeilingAed: state.budgetCeilingAed,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
