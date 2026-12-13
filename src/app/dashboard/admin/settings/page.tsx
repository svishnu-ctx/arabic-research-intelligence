'use client';

import React, { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { Save, CheckCircle2, ShieldCheck, Globe, Wallet, Cpu } from 'lucide-react';

interface AdminSettings {
  institutionName: string;
  defaultLanguage: 'en' | 'ar';
  sovereignMode: boolean;
  defaultRetentionYears: number;
  strictPiiRedaction: boolean;
  blockExternalExportsByDefault: boolean;
  requireHumanApprovalForHighRisk: boolean;
  budgetAlertThresholdPct: number;
  monthlyBudgetCeilingAed: number;
  primaryModelProvider: string;
}

export default function AdminSettingsPage() {
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/settings', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.settings) setSettings(d.settings);
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (data.success && data.settings) {
        setSettings(data.settings);
        setSavedToast(
          isArabic
            ? 'تم حفظ الإعدادات وتطبيقها وتسجيلها في سجل التدقيق.'
            : 'Settings saved, applied live to Gateway & Dashboard, and logged to Audit Trail.'
        );
        setTimeout(() => setSavedToast(null), 3000);
      }
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-10 text-center text-xs text-slate-500">
        Loading platform settings...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {isArabic ? 'لوحة الإدارة / الإعدادات' : 'Admin Governance / Settings'}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isArabic ? 'إعدادات المنصة والحوكمة' : 'Platform Settings'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isArabic
              ? 'إدارة السياسات العامة، سقف الميزانية، وضع السيادة، وفترات الاحتفاظ بالسجلات.'
              : 'Configure global security defaults, sovereign AI routing, budget ceilings, and audit retention.'}
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 transition"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? (isArabic ? 'جاري الحفظ...' : 'Saving...') : isArabic ? 'حفظ الإعدادات' : 'Save settings'}</span>
        </button>
      </div>

      {savedToast && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{savedToast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Institution & Sovereign AI */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700">
              <Globe className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {isArabic ? 'المؤسسة والذكاء السيادي' : 'Institution & AI Provider'}
            </h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isArabic ? 'اسم الجامعة / المؤسسة' : 'Institution Name'}
            </label>
            <input
              value={settings.institutionName}
              onChange={(e) => setSettings({ ...settings, institutionName: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isArabic ? 'مزود النموذج الرئيسي' : 'Primary Model Provider'}
            </label>
            <select
              value={settings.primaryModelProvider}
              onChange={(e) => setSettings({ ...settings, primaryModelProvider: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs"
            >
              <option>Fanar-C-2-27B (QCRI Sovereign)</option>
              <option>Jais-70B (UAE Sovereign Cloud)</option>
              <option>Gemini 1.5 Pro (No Retention)</option>
              <option>On-Campus Local Edge</option>
            </select>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {isArabic ? 'وضع السيادة الكاملة للبيانات' : 'Sovereign-only mode'}
              </div>
              <div className="text-[11px] text-slate-500">
                {isArabic ? 'إبقاء جميع الطلبات المقيدة داخل الاستضافة المعتمدة.' : 'Keep all restricted prompts inside approved regional hosting.'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSettings({ ...settings, sovereignMode: !settings.sovereignMode })}
              className={`relative h-6 w-11 rounded-full transition ${settings.sovereignMode ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}
            >
              <span className={`block h-5 w-5 rounded-full bg-white shadow transition mt-0.5 ${settings.sovereignMode ? 'translate-x-5.5' : 'translate-x-0.5'}`} />
            </button>
          </div>
        </div>

        {/* Budget & Retention */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700">
              <Wallet className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {isArabic ? 'الميزانية والاحتفاظ بالسجلات' : 'Budget Ceiling & Retention'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isArabic ? 'السقف الشهري (درهم إماراتي)' : 'Monthly Ceiling (AED)'}
              </label>
              <input
                type="number"
                min={10000}
                step={5000}
                value={settings.monthlyBudgetCeilingAed}
                onChange={(e) => setSettings({ ...settings, monthlyBudgetCeilingAed: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isArabic ? 'تنبيه الميزانية (%)' : 'Alert Threshold (%)'}
              </label>
              <input
                type="number"
                min={10}
                max={100}
                value={settings.budgetAlertThresholdPct}
                onChange={(e) => setSettings({ ...settings, budgetAlertThresholdPct: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isArabic ? 'مدة الاحتفاظ بسجل التدقيق (سنوات)' : 'Audit Trail Retention (Years)'}
            </label>
            <input
              type="number"
              min={1}
              max={15}
              value={settings.defaultRetentionYears}
              onChange={(e) => setSettings({ ...settings, defaultRetentionYears: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs"
            />
          </div>

          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <Cpu className="h-4 w-4 shrink-0" />
            <span>
              {isArabic
                ? 'ينعكس السقف الشهري فوراً في بوابة الذكاء ولوحة التحكم.'
                : 'Changes to the monthly ceiling sync immediately with AI Gateway and Dashboard.'}
            </span>
          </div>
        </div>
      </div>

      {/* Security Defaults */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {isArabic ? 'سياسات الأمان الافتراضية' : 'Default Security & Governance Policies'}
          </h2>
        </div>

        {[
          {
            key: 'strictPiiRedaction' as const,
            title: isArabic ? 'الإخفاء الصارم للبيانات الشخصية (PII)' : 'Strict PII redaction',
            desc: isArabic ? 'إخفاء أرقام الهوية الإماراتية والهواتف والسجلات الطبية قبل إرسالها للنماذج.' : 'Automatically mask UAE Emirates IDs, phone numbers, and MRNs before model inference.',
          },
          {
            key: 'blockExternalExportsByDefault' as const,
            title: isArabic ? 'حظر التصدير الخارجي افتراضياً' : 'Block external exports by default',
            desc: isArabic ? 'منع مشاركة الأبحاث المصنفة كمقيدة خارج بيئة الجامعة دون موافقة.' : 'Prevent restricted research drafts from leaving the university workspace without owner approval.',
          },
          {
            key: 'requireHumanApprovalForHighRisk' as const,
            title: isArabic ? 'إلزامية المراجعة البشرية للمخاطر العالية' : 'Require human approval for high-risk changes',
            desc: isArabic ? 'توجيه الوكلاء والسياسات عالية المخاطر تلقائياً إلى قائمة الاعتمادات.' : 'Route all high-risk agents, prompts, and guardrails to the Approval Queue before release.',
          },
        ].map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4"
          >
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</div>
              <div className="text-[11px] text-slate-500">{item.desc}</div>
            </div>
            <button
              type="button"
              onClick={() => setSettings({ ...settings, [item.key]: !settings[item.key] })}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${settings[item.key] ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}
            >
              <span className={`block h-5 w-5 rounded-full bg-white shadow transition mt-0.5 ${settings[item.key] ? 'translate-x-5.5' : 'translate-x-0.5'}`} />
            </button>
          </div>
        ))}
      </div>
    </form>
  );
}
