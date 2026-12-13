import { NextResponse } from 'next/server';
import { gatewayRouter } from '@/lib/ai/gateway';
import { getAdminState, appendAuditEvent } from '@/lib/admin/store';

export async function GET() {
  const state = getAdminState();
  const probe = await gatewayRouter.probeSovereignHealth();

  return NextResponse.json({
    success: true,
    gateway: 'Al-Waha AI Gateway',
    status: 'ONLINE',
    sovereignPrimary: probe,
    models: state.gatewayModels,
    activeModelCount: state.gatewayModels.filter((m) => m.status === 'Approved').length,
    routingRules: state.routingRules,
    budget: {
      currency: 'AED',
      monthlyCeiling: state.budgetCeilingAed,
      currentForecast: state.currentForecastAed,
      utilizationPct: Math.round((state.currentForecastAed / state.budgetCeilingAed) * 100),
    },
    routingPolicy: {
      defaultSovereignModel: 'Fanar-C-2-27B',
      fallbackHierarchy: ['University General (Fanar)', 'Research Reasoning', 'Al-Waha Offline Cache'],
      failoverThresholdMs: 5000,
      circuitBreakerStatus: 'CLOSED_HEALTHY',
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action = 'simulate_route' } = body;
    const state = getAdminState();

    // Create a new routing rule
    if (action === 'create_rule') {
      const { name, sourcePattern, targetModelId, guardrailProfile, dataClass = 'Internal', noExternalRetention = true } = body;
      if (!name || !targetModelId) {
        return NextResponse.json({ success: false, error: 'Rule name and target model are required.' }, { status: 400 });
      }

      const model = state.gatewayModels.find((m) => m.id === targetModelId) || state.gatewayModels[0];
      const tag =
        dataClass === 'Restricted' ? 'Private route' : targetModelId === 'arabic-language' ? 'Arabic route' : dataClass === 'Public' ? 'Efficient route' : 'Custom route';

      const newRule = {
        id: `rr-${Date.now()}`,
        name: String(name).trim(),
        nameAr: String(name).trim(),
        routeTag: tag as 'Private route' | 'Arabic route' | 'Efficient route' | 'Custom route',
        sourcePattern: String(sourcePattern || 'Any workspace').trim(),
        targetModelId: model.id,
        targetModelName: model.profileName,
        guardrailProfile: String(guardrailProfile || 'standard safety checks').trim(),
        dataClass,
        noExternalRetention: Boolean(noExternalRetention),
        enabled: true,
        createdAt: new Date().toISOString(),
      };

      state.routingRules.unshift(newRule);

      appendAuditEvent({
        userId: 'U-ADM-0001',
        userEmail: 'admin.research@alwaha.ac.ae',
        personDisplay: 'Gateway Admin',
        role: 'admin',
        agentId: 'ai-gateway',
        agentName: 'AI Gateway',
        model: model.modelId,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: 22,
        costEstimateUsd: 0,
        guardrailStatus: 'PASSED',
        classification: dataClass,
        department: 'engineering',
        departmentAr: 'فريق المنصة',
        actionLabel: 'Model route created',
        actionLabelAr: 'إنشاء مسار توجيه جديد',
        resultBadge: 'Applied',
        requestSummary: `${newRule.sourcePattern} → ${newRule.targetModelName} → ${newRule.guardrailProfile}`,
        dataUsed: 'AI Gateway Policy Matrix',
        decisionSummary: 'Routing rule activated live',
        ruleApplied: newRule.routeTag,
        nextStep: 'Monitor cost & latency',
      });

      return NextResponse.json({ success: true, rule: newRule, routingRules: state.routingRules });
    }

    // Test routing / model simulation
    const { dataClass = 'Internal', taskType = 'general', simulateFailure = false } = body;
    const matchedRule =
      state.routingRules.find((r) => r.enabled && r.dataClass === dataClass) ||
      state.routingRules.find((r) => r.enabled) ||
      null;

    const primaryModel =
      state.gatewayModels.find((m) => m.id === matchedRule?.targetModelId) || state.gatewayModels[0];

    const fallbackModel =
      state.gatewayModels.find((m) => m.id !== primaryModel.id && m.status === 'Approved') || state.gatewayModels[0];

    const decision = gatewayRouter.resolveRouting(taskType, Boolean(simulateFailure));
    const selectedProfile = simulateFailure ? fallbackModel : primaryModel;

    return NextResponse.json({
      success: true,
      selectedProfile,
      matchedRule,
      isFallback: Boolean(simulateFailure),
      latencyMs: selectedProfile.latencyMs + (simulateFailure ? 90 : 0),
      retentionGuarantee: selectedProfile.sovereigntyTier === 'TIER_1_SOVEREIGN' || dataClass === 'Restricted' ? 'No external retention' : 'Standard academic terms',
      reason: simulateFailure
        ? `Primary model degraded. Automatic failover routed request to ${fallbackModel.profileName} with zero disruption.`
        : `Matched rule "${matchedRule?.name || 'Default'}" → routed to ${selectedProfile.profileName} (${selectedProfile.provider}).`,
      decision,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const state = getAdminState();

    if (body.kind === 'rule' && body.id) {
      const rule = state.routingRules.find((r) => r.id === body.id);
      if (!rule) return NextResponse.json({ success: false, error: 'Rule not found' }, { status: 404 });
      rule.enabled = Boolean(body.enabled);
      return NextResponse.json({ success: true, routingRules: state.routingRules });
    }

    if (body.kind === 'model' && body.id) {
      const model = state.gatewayModels.find((m) => m.id === body.id);
      if (!model) return NextResponse.json({ success: false, error: 'Model not found' }, { status: 404 });
      if (['Approved', 'Limited', 'Disabled'].includes(body.status)) {
        model.status = body.status;
      }
      return NextResponse.json({ success: true, models: state.gatewayModels });
    }

    if (body.kind === 'budget' && typeof body.monthlyCeiling === 'number' && body.monthlyCeiling > 0) {
      state.budgetCeilingAed = body.monthlyCeiling;
      return NextResponse.json({
        success: true,
        budget: {
          currency: 'AED',
          monthlyCeiling: state.budgetCeilingAed,
          currentForecast: state.currentForecastAed,
          utilizationPct: Math.round((state.currentForecastAed / state.budgetCeilingAed) * 100),
        },
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid update payload' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
