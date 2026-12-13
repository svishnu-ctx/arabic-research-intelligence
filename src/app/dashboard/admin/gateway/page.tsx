'use client';

import React, { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { Cpu, Plus, Play, CheckCircle2, X, ShieldCheck, Activity } from 'lucide-react';

interface ModelProfile {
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
  checksPassed: string[];
}

interface RoutingRule {
  id: string;
  name: string;
  routeTag: string;
  sourcePattern: string;
  targetModelId: string;
  targetModelName: string;
  guardrailProfile: string;
  dataClass: 'Public' | 'Internal' | 'Restricted';
  enabled: boolean;
}

export default function AdminGatewayPage() {
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const [models, setModels] = useState<ModelProfile[]>([]);
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [budget, setBudget] = useState({ monthlyCeiling: 80000, currentForecast: 52000, utilizationPct: 65 });
  const [probeStatus, setProbeStatus] = useState<{ status: string; latencyMs: number; model: string } | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleSource, setNewRuleSource] = useState('Research workspace');
  const [newRuleModel, setNewRuleModel] = useState('university-general');
  const [newRuleDataClass, setNewRuleDataClass] = useState<'Public' | 'Internal' | 'Restricted'>('Internal');
  const [newRuleGuardrail, setNewRuleGuardrail] = useState('standard safety checks');

  const [testResult, setTestResult] = useState<any>(null);
  const [testing, setTesting] = useState(false);
  const [testDataClass, setTestDataClass] = useState<'Public' | 'Internal' | 'Restricted'>('Restricted');
  const [simulateFailover, setSimulateFailover] = useState(false);

  const loadGateway = async () => {
    const res = await fetch('/api/ai/gateway', { cache: 'no-store' });
    const data = await res.json();
    if (data.success) {
      setModels(data.models || []);
      setRules(data.routingRules || []);
      if (data.budget) setBudget(data.budget);
      if (data.sovereignPrimary) setProbeStatus(data.sovereignPrimary);
    }
  };

  useEffect(() => {
    loadGateway();
  }, []);

  const runModelTest = async () => {
    setTesting(true);
    try {
      const res = await fetch('/api/ai/gateway', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'simulate_route',
          dataClass: testDataClass,
          simulateFailure: simulateFailover,
        }),
      });
      const data = await res.json();
      if (data.success) setTestResult(data);
    } finally {
      setTesting(false);
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim()) return;
    const res = await fetch('/api/ai/gateway', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_rule',
        name: newRuleName,
        sourcePattern: newRuleSource,
        targetModelId: newRuleModel,
        dataClass: newRuleDataClass,
        guardrailProfile: newRuleGuardrail,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setRules(data.routingRules);
      setNewRuleName('');
      setShowCreateModal(false);
    }
  };

  const toggleRule = async (rule: RoutingRule) => {
    const res = await fetch('/api/ai/gateway', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'rule', id: rule.id, enabled: !rule.enabled }),
    });
    const data = await res.json();
    if (data.success) setRules(data.routingRules);
  };

  const toggleModelStatus = async (model: ModelProfile) => {
    const nextStatus = model.status === 'Approved' ? 'Limited' : model.status === 'Limited' ? 'Disabled' : 'Approved';
    const res = await fetch('/api/ai/gateway', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'model', id: model.id, status: nextStatus }),
    });
    const data = await res.json();
    if (data.success) setModels(data.models);
  };

  const modelChecks = ['Security review', 'Arabic quality', 'Cost limit', 'Data terms', 'Safety test'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {isArabic ? 'لوحة الإدارة / بوابة الذكاء' : 'Admin Governance / AI Gateway'}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isArabic ? 'بوابة الذكاء الاصطناعي' : 'AI Gateway'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isArabic
              ? 'نقطة تحكم واحدة تختار النموذج المعتمد لكل مهمة وتطبّق سياسات الجامعة قبل الاستخدام.'
              : 'A single control point chooses an approved model for each task and applies university rules before use.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={runModelTest}
            disabled={testing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{testing ? (isArabic ? 'جاري الفحص...' : 'Running test...') : isArabic ? 'اختبار النماذج' : 'View model tests'}</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 transition"
          >
            <Plus className="h-4 w-4" />
            <span>{isArabic ? 'إنشاء قاعدة توجيه' : 'Create routing rule'}</span>
          </button>
        </div>
      </div>

      {/* Main 2-column PPT Slide 10 Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Approved Model Catalogue */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {isArabic ? 'كتالوج النماذج المعتمدة' : 'Approved model catalogue'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isArabic
                    ? 'لا تحتاج الفرق إلى عقود منفصلة أو مفاتيح API غير مدارة.'
                    : 'Teams do not need separate contracts or unmanaged API keys.'}
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                {models.filter((m) => m.status !== 'Disabled').length} active
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 text-start">{isArabic ? 'النموذج' : 'Model profile'}</th>
                    <th className="py-2.5 text-start">{isArabic ? 'الأنسب لـ' : 'Best for'}</th>
                    <th className="py-2.5 text-start">{isArabic ? 'تصنيف البيانات' : 'Data class'}</th>
                    <th className="py-2.5 text-end">{isArabic ? 'الحالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {models.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition">
                      <td className="py-3.5 pe-3">
                        <div className="font-bold text-slate-900 dark:text-white">{m.profileName}</div>
                        <div className="text-[10px] text-slate-400">{m.provider} · {m.latencyMs}ms</div>
                      </td>
                      <td className="py-3.5 pe-3 text-slate-600 dark:text-slate-300">
                        {isArabic ? m.bestForAr : m.bestFor}
                      </td>
                      <td className="py-3.5 pe-3 font-medium text-slate-700 dark:text-slate-300">{m.dataClass}</td>
                      <td className="py-3.5 text-end">
                        <button
                          onClick={() => toggleModelStatus(m)}
                          title="Click to cycle status"
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                            m.status === 'Approved'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : m.status === 'Limited'
                              ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {m.status}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {isArabic ? 'فحوصات النموذج قبل الاعتماد' : 'Model checks before approval'}
            </div>
            <div className="flex flex-wrap gap-2">
              {modelChecks.map((check) => (
                <span
                  key={check}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800 px-2.5 py-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {check}
                </span>
              ))}
            </div>
            <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
              {isArabic
                ? 'يبقى أي نموذج غير متاح حتى تستكمل الجامعة مراجعته الأمنية.'
                : 'A model remains unavailable until the university completes its review.'}
            </div>
          </div>
        </div>

        {/* Right: Routing Policy + Budget Ceiling */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {isArabic ? 'سياسة التوجيه' : 'Routing policy'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isArabic ? 'تختار البوابة النموذج حسب المهمة والبيانات.' : 'The gateway selects a model based on the task and data.'}
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                Live
              </span>
            </div>

            <div className="space-y-3">
              {rules.map((r) => (
                <div
                  key={r.id}
                  className={`rounded-xl border p-3.5 transition ${
                    r.enabled
                      ? 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40'
                      : 'border-dashed border-slate-200 dark:border-slate-800 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{r.name}</span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          r.dataClass === 'Restricted'
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        {r.routeTag}
                      </span>
                      <button
                        onClick={() => toggleRule(r)}
                        className={`h-4 w-7 rounded-full transition relative ${r.enabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                      >
                        <span
                          className={`block h-3 w-3 rounded-full bg-white transition absolute top-0.5 ${
                            r.enabled ? 'left-3.5' : 'left-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                  <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {r.sourcePattern} → <strong className="text-slate-700 dark:text-slate-200">{r.targetModelName}</strong> → {r.guardrailProfile}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Budget Forecast Bar */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-end justify-between mb-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isArabic ? 'السقف الشهري' : 'Monthly ceiling'}
                </div>
                <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                  AED {Math.round(budget.monthlyCeiling / 1000)}k
                </div>
              </div>
              <div className="text-end">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isArabic ? 'التوقع الحالي' : 'Current forecast'}
                </div>
                <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                  AED {Math.round(budget.currentForecast / 1000)}k
                </div>
              </div>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-700 to-teal-400 transition-all"
                style={{ width: `${Math.min(100, budget.utilizationPct)}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Activity className="h-3.5 w-3.5 text-emerald-600" />
                {probeStatus ? `Primary: ${probeStatus.status} (${probeStatus.latencyMs}ms)` : 'Primary: Checking...'}
              </span>
              <span className="font-semibold text-emerald-700">{budget.utilizationPct}% utilized</span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Routing Simulator */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isArabic ? 'محاكي التوجيه التلقائي والاحتياطي' : 'Live Routing & Failover Simulator'}
              </h3>
              <p className="text-xs text-slate-500">
                {isArabic ? 'جرّب كيف تختار البوابة النموذج المناسب حسب حساسية البيانات.' : 'Test how the gateway routes requests by data class and handles failover.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={testDataClass}
              onChange={(e) => setTestDataClass(e.target.value as any)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value="Restricted">Restricted data</option>
              <option value="Internal">Internal data</option>
              <option value="Public">Public data</option>
            </select>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={simulateFailover}
                onChange={(e) => setSimulateFailover(e.target.checked)}
                className="accent-emerald-700 rounded"
              />
              Simulate primary outage
            </label>
            <button
              onClick={runModelTest}
              disabled={testing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{testing ? 'Testing...' : 'Run Route Test'}</span>
            </button>
          </div>
        </div>

        {testResult && (
          <div className="mt-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                <span>
                  Selected: {testResult.selectedProfile?.profileName} ({testResult.latencyMs}ms)
                </span>
                <span className="rounded-full bg-white dark:bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  {testResult.isFallback ? 'Failover Route' : 'Primary Route'}
                </span>
              </div>
              <p className="text-xs text-emerald-800/90 dark:text-emerald-300">{testResult.reason}</p>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-700 px-3 py-1 text-[10px] font-bold text-white">
              {testResult.retentionGuarantee}
            </span>
          </div>
        )}
      </div>

      {/* Create Routing Rule Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isArabic ? 'إنشاء قاعدة توجيه جديدة' : 'Create routing rule'}
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateRule} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Rule Name</label>
                <input
                  required
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  placeholder="e.g. Medical IRB Synthesis"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Source Workspace / Agent</label>
                <input
                  value={newRuleSource}
                  onChange={(e) => setNewRuleSource(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Model</label>
                  <select
                    value={newRuleModel}
                    onChange={(e) => setNewRuleModel(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                  >
                    {models.map((m) => (
                      <option key={m.id} value={m.id}>{m.profileName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Data Class</label>
                  <select
                    value={newRuleDataClass}
                    onChange={(e) => setNewRuleDataClass(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                  >
                    <option value="Restricted">Restricted</option>
                    <option value="Internal">Internal</option>
                    <option value="Public">Public</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Guardrail Profile</label>
                <input
                  value={newRuleGuardrail}
                  onChange={(e) => setNewRuleGuardrail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  Activate rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
