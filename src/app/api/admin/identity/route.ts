import { NextResponse } from 'next/server';
import { appendAuditEvent } from '@/lib/admin/store';

export interface RoleCapabilityRow {
  id: string;
  capability: string;
  capabilityAr: string;
  student: string;
  faculty: string;
  researcher: string;
  admin: string;
}

export interface DirectoryUser {
  id: string;
  name: string;
  initials: string;
  roleTitle: string;
  email: string;
  identitySource: string;
  groups: string[];
  dataAccess: string;
  agentAccess: string;
  lastReview: string;
  ssoActive: boolean;
}

interface IdentityState {
  matrix: RoleCapabilityRow[];
  users: DirectoryUser[];
}

const g = globalThis as unknown as { __alwahaIdentityState?: IdentityState };

function getIdentityState(): IdentityState {
  if (!g.__alwahaIdentityState) {
    g.__alwahaIdentityState = {
      matrix: [
        { id: 'c1', capability: 'Approved agents', capabilityAr: 'الوكلاء المعتمدون', student: 'Use', faculty: 'Use', researcher: 'Use', admin: 'Manage' },
        { id: 'c2', capability: 'Course materials', capabilityAr: 'المواد الدراسية', student: 'Enrolled', faculty: 'Owned', researcher: '—', admin: 'Policy' },
        { id: 'c3', capability: 'Restricted research', capabilityAr: 'الأبحاث المقيدة', student: '—', faculty: 'If invited', researcher: 'If invited', admin: '—' },
        { id: 'c4', capability: 'Build an agent', capabilityAr: 'بناء وكيل ذكي', student: 'Sandbox', faculty: 'Draft', researcher: 'Draft', admin: 'Publish' },
        { id: 'c5', capability: 'Change guardrails', capabilityAr: 'تعديل الضوابط', student: '—', faculty: '—', researcher: '—', admin: 'Govern' },
        { id: 'c6', capability: 'View audit records', capabilityAr: 'عرض سجل التدقيق', student: '—', faculty: '—', researcher: 'Own work', admin: 'Full' },
      ],
      users: [
        {
          id: 'u1',
          name: 'Dr. Fatima Al-Zahra',
          initials: 'FZ',
          roleTitle: 'Faculty researcher',
          email: 'falzahra@alwaha.ac.ae',
          identitySource: 'University directory',
          groups: ['Faculty', 'Research Project 27'],
          dataAccess: 'Approved collections only',
          agentAccess: '12 approved, 3 project',
          lastReview: '12 Nov 2026',
          ssoActive: true,
        },
        {
          id: 'u2',
          name: 'Prof. Dr. Tariq Al-Nuaimi',
          initials: 'TN',
          roleTitle: 'Governance administrator',
          email: 'admin.research@alwaha.ac.ae',
          identitySource: 'University directory',
          groups: ['Deanship of Research', 'AI Governance Board'],
          dataAccess: 'Policy & metadata only',
          agentAccess: 'Full catalogue governance',
          lastReview: '18 Nov 2026',
          ssoActive: true,
        },
        {
          id: 'u3',
          name: 'Maryam Al-Mazrouei',
          initials: 'MM',
          roleTitle: 'Graduate student',
          email: 'student@alwaha.ac.ae',
          identitySource: 'University SSO',
          groups: ['M.Sc. Computer Science', 'Sandbox Cohort'],
          dataAccess: 'Enrolled courses + own project',
          agentAccess: '4 research agents + Sandbox',
          lastReview: '20 Nov 2026',
          ssoActive: true,
        },
      ],
    };
  }
  return g.__alwahaIdentityState;
}

export async function GET() {
  const state = getIdentityState();
  return NextResponse.json({
    success: true,
    ssoStatus: 'Single sign-on connected',
    matrix: state.matrix,
    users: state.users,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, userId } = body;
    const state = getIdentityState();

    if (action === 'review_access') {
      const user = state.users.find((u) => u.id === userId) || state.users[0];
      user.lastReview = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      appendAuditEvent({
        userId: 'U-ADM-0001',
        userEmail: 'admin.research@alwaha.ac.ae',
        personDisplay: 'Governance Admin',
        role: 'admin',
        agentId: 'identity-access',
        agentName: 'Identity & Access Control',
        model: 'SSO Directory Sync',
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: 15,
        costEstimateUsd: 0,
        guardrailStatus: 'PASSED',
        classification: 'Internal',
        department: 'engineering',
        departmentAr: 'إدارة الهوية والصلاحيات',
        actionLabel: `Access reviewed: ${user.name}`,
        actionLabelAr: `مراجعة صلاحيات: ${user.name}`,
        resultBadge: 'Reviewed',
        requestSummary: `Confirmed SSO groups (${user.groups.join(', ')}) and role boundaries.`,
        dataUsed: 'University Identity Directory',
        decisionSummary: 'Access confirmed',
        ruleApplied: 'RBAC 90-Day Review',
        nextStep: 'Auto-review in 90 days',
      });
      return NextResponse.json({ success: true, user, users: state.users });
    }

    if (action === 'sync_roles') {
      appendAuditEvent({
        userId: 'U-ADM-0001',
        userEmail: 'admin.research@alwaha.ac.ae',
        personDisplay: 'SSO Directory',
        role: 'admin',
        agentId: 'identity-access',
        agentName: 'Identity & Access Control',
        model: 'University SSO Sync',
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: 42,
        costEstimateUsd: 0,
        guardrailStatus: 'PASSED',
        classification: 'Internal',
        department: 'engineering',
        departmentAr: 'إدارة الهوية والصلاحيات',
        actionLabel: 'Directory roles synchronized',
        actionLabelAr: 'مزامنة أدوار الدليل الجامعي',
        resultBadge: 'Completed',
        requestSummary: 'Synced active groups and removed stale project memberships.',
        dataUsed: 'University SSO',
        decisionSummary: 'Sync healthy',
        ruleApplied: 'Automated Group Access Policy',
        nextStep: 'None required',
      });
      return NextResponse.json({ success: true, message: 'Roles synchronized with University SSO.' });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
