import { NextResponse } from 'next/server';
import { getAdminState } from '@/lib/admin/store';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const format = searchParams.get('format');
  const department = searchParams.get('department');
  const role = searchParams.get('role');
  const status = searchParams.get('status');
  const query = (searchParams.get('q') || '').trim().toLowerCase();

  const state = getAdminState();
  let filtered = [...state.auditEvents];

  if (department && department !== 'all') {
    filtered = filtered.filter((a) => a.department === department);
  }
  if (role && role !== 'all') {
    filtered = filtered.filter((a) => a.role === role);
  }
  if (status && status !== 'all') {
    filtered = filtered.filter((a) => a.resultBadge.toLowerCase() === status.toLowerCase() || a.guardrailStatus.toLowerCase() === status.toLowerCase());
  }
  if (query) {
    filtered = filtered.filter(
      (a) =>
        a.eventCode.toLowerCase().includes(query) ||
        a.personDisplay.toLowerCase().includes(query) ||
        a.actionLabel.toLowerCase().includes(query) ||
        (a.requestSummary || '').toLowerCase().includes(query) ||
        (a.ruleApplied || '').toLowerCase().includes(query)
    );
  }

  if (format === 'csv') {
    const headers = [
      'EventID',
      'Timestamp',
      'Person',
      'Role',
      'Action',
      'Result',
      'Model',
      'Classification',
      'RuleApplied',
      'Decision',
      'RetentionUntil',
    ];
    const rows = filtered.map((t) => [
      t.eventCode,
      t.timestamp,
      `"${t.personDisplay}"`,
      t.role,
      `"${t.actionLabel}"`,
      t.resultBadge,
      `"${t.model}"`,
      t.classification,
      `"${t.ruleApplied || ''}"`,
      `"${t.decisionSummary || ''}"`,
      t.retentionUntil,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    return new Response(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="alwaha_audit_trail_${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  if (format === 'json_download') {
    return new Response(JSON.stringify(filtered, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="alwaha_audit_trail_${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  }

  const totalTokensConsumed = state.quotas.reduce((acc, q) => acc + q.tokensConsumed, 0);
  const totalTokensAllocated = state.quotas.reduce((acc, q) => acc + q.monthlyTokenAllocation, 0);
  const totalCostEstimateUsd = state.quotas.reduce((acc, q) => acc + q.monthlyCostEstimateUsd, 0);

  return NextResponse.json({
    success: true,
    retentionPolicy: '7-Year UAE Higher Education Regulatory Archival',
    auditCount: filtered.length,
    quotas: state.quotas,
    summary: {
      totalTokensConsumed,
      totalTokensAllocated,
      utilizationPercentage: Number(((totalTokensConsumed / totalTokensAllocated) * 100).toFixed(1)),
      totalCostEstimateUsd: Number(totalCostEstimateUsd.toFixed(2)),
      activeAlertsCount: state.quotas.filter((q) => q.status !== 'NORMAL').length,
      blockedCount: state.auditEvents.filter((e) => e.resultBadge === 'Blocked').length,
      warningCount: state.auditEvents.filter((e) => e.resultBadge === '1 warning').length,
    },
    transactions: filtered,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, departmentKey, newQuotaTokens } = body;
    const state = getAdminState();

    if (action === 'update_quota' && departmentKey && newQuotaTokens) {
      const qIndex = state.quotas.findIndex((q) => q.departmentKey === departmentKey);
      if (qIndex === -1) {
        return NextResponse.json({ success: false, error: 'Department not found' }, { status: 404 });
      }
      state.quotas[qIndex].monthlyTokenAllocation = Number(newQuotaTokens);
      const util = (state.quotas[qIndex].tokensConsumed / Number(newQuotaTokens)) * 100;
      state.quotas[qIndex].utilizationPercentage = Number(util.toFixed(1));
      state.quotas[qIndex].status =
        util >= 100 ? 'EXHAUSTED_LOCKED' : util >= 95 ? 'CRITICAL_95' : util >= 80 ? 'WARNING_80' : 'NORMAL';
      state.quotas[qIndex].lastUpdated = new Date().toISOString();

      return NextResponse.json({
        success: true,
        message: 'Department token budget successfully updated',
        quota: state.quotas[qIndex],
      });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}
