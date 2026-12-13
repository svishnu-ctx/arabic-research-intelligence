import { NextResponse } from 'next/server';
import { getAdminState } from '@/lib/admin/store';

export async function GET() {
  const state = getAdminState();

  const pendingApprovals = state.approvals.filter((a) => a.status === 'Pending');
  const blockedEvents = state.auditEvents.filter((e) => e.resultBadge === 'Blocked');
  const activeGuardrails = state.guardrails.filter((g) => g.enabled);
  const activeModels = state.gatewayModels.filter((m) => m.status === 'Approved');

  return NextResponse.json({
    success: true,
    kpis: {
      activeUsers: 3842,
      activeFaculties: 8,
      helpfulAnswersPct: 91,
      safetyChecksPct: Math.round((activeGuardrails.length / Math.max(1, state.guardrails.length)) * 100),
      activeGuardrailsCount: activeGuardrails.length,
      totalGuardrailsCount: state.guardrails.length,
      safetyEventsCount: blockedEvents.length + 16,
      pendingApprovalsCount: pendingApprovals.length,
      approvedModelsCount: activeModels.length,
      monthlyForecastAed: state.currentForecastAed,
      monthlyCeilingAed: state.budgetCeilingAed,
      belowCeilingPct: Math.max(
        0,
        Math.round(((state.budgetCeilingAed - state.currentForecastAed) / Math.max(1, state.budgetCeilingAed)) * 100)
      ),
    },
    weeklyUsage: [
      { day: 'Mon', research: 1120, admin: 640 },
      { day: 'Tue', research: 1380, admin: 720 },
      { day: 'Wed', research: 1290, admin: 790 },
      { day: 'Thu', research: 1920, admin: 980 },
      { day: 'Fri', research: 2140, admin: 1090 },
      { day: 'Sat', research: 2680, admin: 1210 },
      { day: 'Sun', research: 2940, admin: 1390 },
    ],
    spendByUseCase: [
      { label: 'Research', labelAr: 'الأبحاث', amountAed: 21400, pct: 86 },
      { label: 'Teaching', labelAr: 'التدريس', amountAed: 13600, pct: 62 },
      { label: 'Student', labelAr: 'الطلبة', amountAed: 8900, pct: 46 },
      { label: 'Admin', labelAr: 'الإدارة', amountAed: 5200, pct: 32 },
      { label: 'Other', labelAr: 'أخرى', amountAed: 2900, pct: 20 },
    ],
    recentAuditEvents: state.auditEvents.slice(0, 5),
    pendingApprovals: pendingApprovals.slice(0, 4),
    guardrailsSummary: state.guardrails,
    routingRulesCount: state.routingRules.filter((r) => r.enabled).length,
    updatedAt: new Date().toISOString(),
  });
}
