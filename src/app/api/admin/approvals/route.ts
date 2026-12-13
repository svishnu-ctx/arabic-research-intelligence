import { NextResponse } from 'next/server';
import { getAdminState, appendAuditEvent } from '@/lib/admin/store';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type');
  const status = searchParams.get('status');

  const state = getAdminState();
  let items = [...state.approvals];

  if (type && type !== 'all') {
    items = items.filter((a) => a.type.toLowerCase() === type.toLowerCase());
  }
  if (status && status !== 'all') {
    items = items.filter((a) => a.status.toLowerCase() === status.toLowerCase());
  }

  return NextResponse.json({
    success: true,
    openCount: state.approvals.filter((a) => a.status === 'Pending').length,
    highRiskCount: state.approvals.filter((a) => a.status === 'Pending' && a.risk === 'High').length,
    items,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { id, decision, reviewerNote = '', reviewer = 'Prof. Dr. Tariq Al-Nuaimi' } = body;

    if (!id || !['approve', 'request_changes'].includes(decision)) {
      return NextResponse.json({ success: false, error: 'Invalid approval decision payload' }, { status: 400 });
    }

    const state = getAdminState();
    const item = state.approvals.find((a) => a.id === id);
    if (!item) {
      return NextResponse.json({ success: false, error: 'Approval request not found' }, { status: 404 });
    }

    item.status = decision === 'approve' ? 'Approved' : 'Changes Requested';
    item.reviewer = reviewer;
    item.reviewerNote = reviewerNote;
    item.reviewedAt = new Date().toISOString();

    appendAuditEvent({
      userId: 'U-ADM-0001',
      userEmail: 'admin.research@alwaha.ac.ae',
      personDisplay: reviewer,
      role: 'admin',
      agentId: 'approval-workflow',
      agentName: 'Approval Queue',
      model: 'Governance Workflow Engine',
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      latencyMs: 14,
      costEstimateUsd: 0,
      guardrailStatus: 'PASSED',
      classification: item.risk === 'High' ? 'Restricted' : 'Internal',
      department: 'engineering',
      departmentAr: item.ownerAr,
      actionLabel: decision === 'approve' ? `Approved: ${item.requestName}` : `Changes requested: ${item.requestName}`,
      actionLabelAr: decision === 'approve' ? `اعتماد: ${item.requestNameAr}` : `طلب تعديلات: ${item.requestNameAr}`,
      resultBadge: decision === 'approve' ? 'Approved' : '1 warning',
      requestSummary: `${item.type} · ${item.requestName} (${item.risk} risk)`,
      dataUsed: item.owner,
      decisionSummary: item.status,
      ruleApplied: 'Human Governance Sign-Off',
      nextStep: decision === 'approve' ? 'Ready for publication' : 'Returned to owner with feedback',
      stopReason: reviewerNote || (decision === 'approve' ? 'All automatic checks reviewed and approved.' : 'Reviewer requested revisions prior to release.'),
    });

    return NextResponse.json({
      success: true,
      item,
      items: state.approvals,
      openCount: state.approvals.filter((a) => a.status === 'Pending').length,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
