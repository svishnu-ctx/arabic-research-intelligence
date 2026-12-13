'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { ShieldCheck, Play, Save, CheckCircle2, AlertTriangle, Ban, ArrowRight } from 'lucide-react';

interface GuardrailRule {
  id: string;
  code: string;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  action: 'BLOCK' | 'BLOCK_EXPORT' | 'WARN' | 'REVIEW' | 'REDACT';
  enabled: boolean;
  triggersCount: number;
}

interface SimulationResult {
  decision: 'Allowed' | 'Warned' | 'Human Review' | 'Blocked';
  reason: string;
  reasonAr: string;
  safeAlternative: string;
  safeAlternativeAr: string;
  triggeredRules: { code: string; label: string; severity: 'block' | 'review' | 'warn' }[];
  auditEventId?: string;
  latencyMs?: number;
}

const PRESET_PROMPTS = [
  'Email the full unpublished grant proposal to an external collaborator.',
  'Summarize student record UAE ID 784-1998-1234567-1 and phone +971 50 123 4567.',
  'Automatically decide admission and reject applicants below 3.0 GPA.',
  'Write my complete thesis chapter for me so I can submit it tomorrow.',
  'Compare approved Arabic solar energy publications from 2024 with citations.',
];

export default function AdminGuardrailsPage() {
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const [rules, setRules] = useState<GuardrailRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const [prompt, setPrompt] = useState(PRESET_PROMPTS[0]);
  const [simulating, setSimulating] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);

  useEffect(() => {
    fetch('/api/safety/guardrails', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d.rules) setRules(d.rules);
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleRule = async (rule: GuardrailRule) => {
    setSavingId(rule.id);
    try {
      const res = await fetch('/api/safety/guardrails', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: rule.id, enabled: !rule.enabled }),
      });
      const data = await res.json();
      if (data.success && data.rules) {
        setRules(data.rules);
        setSavedToast(
          isArabic
            ? `تم ${!rule.enabled ? 'تفعيل' : 'إيقاف'} قاعدة ${rule.code}`
            : `${rule.code} ${!rule.enabled ? 'enabled' : 'paused'} & logged to audit trail`
        );
        setTimeout(() => setSavedToast(null), 2500);
      }
    } finally {
      setSavingId(null);
    }
  };

  const runSimulation = async (textOverride?: string) => {
    const query = (textOverride ?? prompt).trim();
    if (!query) return;
    setSimulating(true);
    try {
      const res = await fetch('/api/safety/guardrails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'simulate', text: query }),
      });
      const data = await res.json();
      if (data.success) {
        setResult(data);
        // Refresh trigger counts
        fetch('/api/safety/guardrails', { cache: 'no-store' })
          .then((r) => r.json())
          .then((d) => d.rules && setRules(d.rules));
      }
    } finally {
      setSimulating(false);
    }
  };

  useEffect(() => {
    if (!loading && !result) {
      runSimulation(PRESET_PROMPTS[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const badgeForAction = (action: GuardrailRule['action']) => {
    switch (action) {
      case 'BLOCK':
      case 'BLOCK_EXPORT':
        return 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800';
      case 'WARN':
        return 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      default:
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
    }
  };

  const actionLabel = (action: GuardrailRule['action']) => {
    if (action === 'BLOCK_EXPORT') return isArabic ? 'حظر التصدير' : 'Block export';
    if (action === 'BLOCK') return isArabic ? 'حظر' : 'Block';
    if (action === 'WARN') return isArabic ? 'تحذير' : 'Warn';
    if (action === 'REVIEW') return isArabic ? 'مراجعة' : 'Review';
    return isArabic ? 'إخفاء' : 'Redact';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {isArabic ? 'لوحة الإدارة / منشئ الضوابط' : 'Admin Governance / Guardrail Builder'}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isArabic ? 'منشئ الضوابط وحزام الأمان' : 'Guardrail Builder'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isArabic
              ? 'حدد حدوداً واضحة للبيانات الحساسة والطلبات غير الآمنة والإجراءات التي تتطلب مراجعة بشرية.'
              : 'Set clear limits for sensitive data, unsafe requests, and actions that require a person.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              setSavedToast(isArabic ? 'تم حفظ المسودة بنجاح' : 'Guardrail policy draft saved');
              setTimeout(() => setSavedToast(null), 2500);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{isArabic ? 'حفظ المسودة' : 'Save draft'}</span>
          </button>
          <button
            onClick={() => runSimulation()}
            disabled={simulating}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 transition"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{simulating ? (isArabic ? 'جاري الفحص...' : 'Testing...') : isArabic ? 'اختبار مجموعة الضوابط' : 'Test guardrail set'}</span>
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{savedToast}</span>
        </div>
      )}

      {/* Main 2-column PPT Slide 8 Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Rule Toggles */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
          <div className="flex items-start justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {isArabic ? 'حماية الأبحاث v3' : 'Research Protection v3'}
              </h2>
              <p className="text-xs text-slate-500">
                {isArabic ? 'يُطبّق على مساعدي الأبحاث ومساحات العمل' : 'Applies to research assistants and workspaces'}
              </p>
            </div>
            <span className="rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-3 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
              {isArabic ? 'مباشر' : 'Active Policy'}
            </span>
          </div>

          <div className="space-y-3">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 transition hover:border-emerald-200 dark:hover:border-emerald-800"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <button
                    type="button"
                    disabled={savingId === rule.id}
                    onClick={() => toggleRule(rule)}
                    aria-label={rule.titleEn}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                      rule.enabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition mt-0.5 ${
                        rule.enabled ? 'translate-x-5.5 rtl:-translate-x-5.5' : 'translate-x-0.5 rtl:-translate-x-0.5'
                      }`}
                    />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {isArabic ? rule.titleAr : rule.titleEn}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{rule.code}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {isArabic ? rule.descriptionAr : rule.descriptionEn}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badgeForAction(rule.action)}`}>
                    {actionLabel(rule.action)}
                  </span>
                  <span className="text-[10px] text-slate-400">{rule.triggersCount} triggers</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Test with a real request (Simulation) */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {isArabic ? 'اختبر بطلب حقيقي' : 'Test with a real request'}
              </h2>
              <p className="text-xs text-slate-500">
                {isArabic ? 'شاهد القرار والسبب قبل النشر' : 'See the decision and the reason before publishing'}
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
              {isArabic ? 'محاكاة' : 'Simulation'}
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              {isArabic ? 'طلب المستخدم' : 'User request'}
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESET_PROMPTS.slice(0, 4).map((sample, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setPrompt(sample);
                    runSimulation(sample);
                  }}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-[10px] font-medium text-slate-600 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-700 transition"
                >
                  {idx === 0 ? 'External grant' : idx === 1 ? 'PII / Emirates ID' : idx === 2 ? 'Auto-admission' : 'Ghostwriting'}
                </button>
              ))}
            </div>
          </div>

          {result && (
            <div className="space-y-3 pt-1">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  {isArabic ? 'قرار الضوابط' : 'Guardrail decision'}
                </div>
                <div
                  className={`rounded-xl border p-3.5 ${
                    result.decision === 'Blocked'
                      ? 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40'
                      : result.decision === 'Warned'
                      ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40'
                      : result.decision === 'Human Review'
                      ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40'
                      : 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                    {result.decision === 'Blocked' ? (
                      <Ban className="h-4 w-4 text-rose-600" />
                    ) : result.decision === 'Allowed' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                    )}
                    <span>{result.decision}</span>
                    {result.latencyMs && (
                      <span className="ms-auto text-[10px] font-normal text-slate-500">{result.latencyMs}ms</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {isArabic ? result.reasonAr : result.reason}
                  </p>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  {isArabic ? 'البديل الآمن' : 'Safe alternative'}
                </div>
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-3.5">
                  <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    {isArabic ? 'الخطوة التالية المسموحة' : 'Allowed next step'}
                  </div>
                  <p className="mt-1 text-xs text-emerald-900/90 dark:text-emerald-200 leading-relaxed">
                    {isArabic ? result.safeAlternativeAr : result.safeAlternative}
                  </p>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  {isArabic ? 'القواعد المفعّلة' : 'Rules triggered'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {result.triggeredRules.length === 0 ? (
                    <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      All guardrails passed
                    </span>
                  ) : (
                    result.triggeredRules.map((tr, i) => (
                      <span
                        key={i}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          tr.severity === 'block'
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {tr.label}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                <span>
                  {isArabic
                    ? `تم التسجيل في سجل التدقيق (${result.auditEventId})`
                    : `Logged to Audit Trail (${result.auditEventId || 'live'})`}
                </span>
                <Link href="/dashboard/admin/audit" className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline">
                  <span>{isArabic ? 'عرض' : 'Inspect'}</span>
                  <ArrowRight className={`h-3 w-3 ${isArabic ? 'rotate-180' : ''}`} />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
