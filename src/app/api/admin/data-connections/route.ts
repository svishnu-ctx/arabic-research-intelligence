import { NextResponse } from 'next/server';
import { appendAuditEvent } from '@/lib/admin/store';

export interface DataConnection {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  classification: 'Public' | 'Course' | 'Internal' | 'Approved' | 'Restricted';
  location: string;
  allowedUsers: string;
  allowedAgents: string;
  externalExport: string;
  retention: string;
  auditLevel: string;
  healthy: boolean;
  lastChecked: string;
  permissionsSummary: string;
}

const g = globalThis as unknown as { __alwahaDataConnections?: DataConnection[] };

function getConnections(): DataConnection[] {
  if (!g.__alwahaDataConnections) {
    g.__alwahaDataConnections = [
      {
        id: 'dc-repo',
        code: 'IR',
        name: 'Institutional Repository',
        nameAr: 'المستودع المؤسسي للأبحاث',
        description: 'Published research papers and graduate theses',
        descriptionAr: 'الأبحاث المنشورة والرسائل الجامعية المعتمدة',
        classification: 'Public',
        location: 'University managed storage',
        allowedUsers: 'All authenticated users',
        allowedAgents: 'All research & learning agents',
        externalExport: 'Citation allowed',
        retention: 'Permanent archive',
        auditLevel: 'Standard query log',
        healthy: true,
        lastChecked: '2 minutes ago',
        permissionsSummary: '18,240 users synced',
      },
      {
        id: 'dc-lms',
        code: 'LP',
        name: 'Learning Platform',
        nameAr: 'منصة التعلم الإلكتروني',
        description: 'Course files, syllabi, and student handbooks',
        descriptionAr: 'ملفات المساقات والخطط الدراسية وأدلة الطلبة',
        classification: 'Course',
        location: 'University managed storage',
        allowedUsers: 'Enrolled students & faculty',
        allowedAgents: 'Teaching & course assistants',
        externalExport: 'Blocked by default',
        retention: '5 academic years',
        auditLevel: 'Course-scoped log',
        healthy: true,
        lastChecked: '4 minutes ago',
        permissionsSummary: '420 course groups synced',
      },
      {
        id: 'dc-arabic',
        code: 'RA',
        name: 'Arabic Knowledge Archive',
        nameAr: 'أرشيف المعرفة العربية',
        description: 'Arabic scholarly papers and policy documents',
        descriptionAr: 'الأوراق العلمية والوثائق التنظيمية العربية',
        classification: 'Internal',
        location: 'Regional sovereign storage',
        allowedUsers: 'Faculty, researchers & students',
        allowedAgents: 'Arabic & bilingual agents',
        externalExport: 'Summary with attribution',
        retention: '7 years regulatory',
        auditLevel: 'Full retrieval log',
        healthy: true,
        lastChecked: '3 minutes ago',
        permissionsSummary: '8,240 Arabic docs indexed',
      },
      {
        id: 'dc-private',
        code: 'PR',
        name: 'Private Research Projects',
        nameAr: 'مشاريع البحث الخاصة والمقيدة',
        description: 'Unpublished manuscripts, grants, and project datasets',
        descriptionAr: 'المخطوطات غير المنشورة والمنح ومجموعات البيانات الخاصة',
        classification: 'Restricted',
        location: 'University managed storage',
        allowedUsers: 'Named project members only',
        allowedAgents: 'Research Copilot only',
        externalExport: 'Owner approval required',
        retention: 'Follows project policy',
        auditLevel: 'Full event record',
        healthy: true,
        lastChecked: '3 minutes ago',
        permissionsSummary: '38 members, 4 project groups',
      },
      {
        id: 'dc-policy',
        code: 'PL',
        name: 'University Policy Library',
        nameAr: 'مكتبة السياسات واللوائح الجامعية',
        description: 'Current approved academic and governance policies',
        descriptionAr: 'اللوائح الأكاديمية وسياسات الحوكمة المعتمدة',
        classification: 'Approved',
        location: 'University managed storage',
        allowedUsers: 'All university members',
        allowedAgents: 'Policy, Student Success & Admin agents',
        externalExport: 'Public excerpts allowed',
        retention: 'Versioned history',
        auditLevel: 'Standard query log',
        healthy: true,
        lastChecked: '1 minute ago',
        permissionsSummary: '142 policy documents verified',
      },
    ];
  }
  return g.__alwahaDataConnections;
}

export async function GET() {
  const connections = getConnections();
  return NextResponse.json({
    success: true,
    healthyCount: connections.filter((c) => c.healthy).length,
    connections,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const connections = getConnections();

    if (body.action === 'sync_source' && body.id) {
      const target = connections.find((c) => c.id === body.id);
      if (!target) return NextResponse.json({ success: false, error: 'Source not found' }, { status: 404 });
      target.lastChecked = 'Just now';
      target.healthy = true;
      return NextResponse.json({ success: true, connection: target, connections });
    }

    if (body.action === 'connect_source') {
      const { name, description, classification = 'Internal', allowedUsers = 'Named project members' } = body;
      if (!name) return NextResponse.json({ success: false, error: 'Source name is required' }, { status: 400 });
      const code = String(name).trim().slice(0, 2).toUpperCase();
      const created: DataConnection = {
        id: `dc-${Date.now()}`,
        code,
        name: String(name).trim(),
        nameAr: String(name).trim(),
        description: String(description || 'Connected institutional knowledge source').trim(),
        descriptionAr: String(description || 'مصدر معرفي مؤسسي مرتبط').trim(),
        classification,
        location: 'University managed storage',
        allowedUsers,
        allowedAgents: 'Approved agents only',
        externalExport: classification === 'Restricted' ? 'Owner approval required' : 'Standard policy',
        retention: 'Follows university policy',
        auditLevel: 'Full event record',
        healthy: true,
        lastChecked: 'Just now',
        permissionsSummary: 'Permission sync verified',
      };
      connections.push(created);

      appendAuditEvent({
        userId: 'U-ADM-0001',
        userEmail: 'admin.research@alwaha.ac.ae',
        personDisplay: 'Governance Admin',
        role: 'admin',
        agentId: 'data-connections',
        agentName: 'University Data Connections',
        model: 'Connector Security Check',
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: 31,
        costEstimateUsd: 0,
        guardrailStatus: 'PASSED',
        classification: classification === 'Restricted' ? 'Restricted' : 'Internal',
        department: 'engineering',
        departmentAr: 'مكتب البيانات والحوكمة',
        actionLabel: `Data source connected: ${created.name}`,
        actionLabelAr: `ربط مصدر بيانات: ${created.name}`,
        resultBadge: 'Applied',
        requestSummary: `${created.name} (${created.classification}) connected with inherited source permissions.`,
        dataUsed: created.location,
        decisionSummary: 'Connector healthy',
        ruleApplied: 'Data Classification Policy',
        nextStep: 'Monitor permission sync',
      });

      return NextResponse.json({ success: true, connection: created, connections });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
