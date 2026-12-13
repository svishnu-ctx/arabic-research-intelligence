'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import {
  ShieldCheck,
  Cpu,
  ClipboardCheck,
  ScrollText,
  ArrowRight,
  Users,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  RefreshCw,
} from 'lucide-react';

interface OverviewData {
  kpis: {
    activeUsers: number;
    activeFaculties: number;
    helpfulAnswersPct: number;
    safetyChecksPct: number;
    activeGuardrailsCount: number;
    totalGuardrailsCount: number;
    safetyEventsCount: number;
    pendingApprovalsCount: number;
    approvedModelsCount: number;
    monthlyForecastAed: number;
    monthlyCeilingAed: number;
    belowCeilingPct: number;
  };
  weeklyUsage: { day: string; research: number; admin: number }[];
  spendByUseCase: { label: string; labelAr: string; amountAed: number; pct: number }[];
  recentAuditEvents: any[];
  pendingApprovals: any[];
  routingRulesCount: number;
}

export default function AdminDashboardPage() {
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      const json = await res.json();
      if (json.success) setData(json);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const kpis = data?.kpis;
  const weekly = data?.weeklyUsage || [];
  const spend = data?.spendByUseCase || [];

  const maxUsage = Math.max(1, ...weekly.map((d) => Math.max(d.research, d.admin)));
  const chartW = 560;
  const chartH = 150;
  const stepX = weekly.length > 1 ? chartW / (weekly.length - 1) : chartW;

  const researchPoints = weekly
    .map((d, i) => `${Math.round(i * stepX)},${Math.round(chartH - (d.research / maxUsage) * (chartH - 18) - 6)}`)
    .join(' ');
  const adminPoints = weekly
    .map((d, i) => `${Math.round(i * stepX)},${Math.round(chartH - (d.admin / maxUsage) * (chartH - 18) - 6)}`)
    .join(' ');

  const moduleCards = [
    {
      href: '/dashboard/admin/guardrails',
      title: isArabic ? 'منشئ الضوابط والأمان' : 'Guardrail Builder',
      subtitle: isArabic
        ? `${kpis?.activeGuardrailsCount ?? 5}/${kpis?.totalGuardrailsCount ?? 5} قواعد نشطة`
        : `${kpis?.activeGuardrailsCount ?? 5}/${kpis?.totalGuardrailsCount ?? 5} rules active`,
      desc: isArabic
        ? 'تحكم في قواعد البيانات الشخصية والأبحاث ومحاكاة القرارات مباشرة.'
        : 'Configure safety rules and simulate real requests live.',
      icon: ShieldCheck,
    },
    {
      href: '/dashboard/admin/gateway',
      title: isArabic ? 'بوابة النماذج والذكاء' : 'AI Gateway',
      subtitle: isArabic
        ? `${kpis?.approvedModelsCount ?? 3} نماذج معتمدة · ${data?.routingRulesCount ?? 3} مسارات`
        : `${kpis?.approvedModelsCount ?? 3} approved · ${data?.routingRulesCount ?? 3} routes`,
      desc: isArabic
        ? 'إدارة النماذج المعتمدة وسياسات التوجيه وسقف الميزانية.'
        : 'Manage approved models, routing policies, and budgets.',
      icon: Cpu,
    },
    {
      href: '/dashboard/admin/approvals',
      title: isArabic ? 'سير عمل الاعتمادات' : 'Approval Workflow',
      subtitle: isArabic
        ? `${kpis?.pendingApprovalsCount ?? 5} طلبات بانتظار المراجعة`
        : `${kpis?.pendingApprovalsCount ?? 5} awaiting review`,
      desc: isArabic
        ? 'مراجعة واعتماد الوكلاء والقواعد والتصدير الخارجي.'
        : 'Review agents, guardrails, prompts, and data exports.',
      icon: ClipboardCheck,
    },
    {
      href: '/dashboard/admin/audit',
      title: isArabic ? 'سجل التدقيق والمساءلة' : 'Audit Trail',
      subtitle: isArabic ? 'حفظ تنظيمي لمدة 7 سنوات' : '7-year immutable record',
      desc: isArabic
        ? 'تتبع كل طلب وقرار وقاعدة طُبّقت مع إمكانية التصدير.'
        : 'Inspect every event, rule decision, and follow-up.',
      icon: ScrollText,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>{isArabic ? 'بيئة الجامعة المحمية' : 'Protected Admin Governance'}</span>
          </div>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isArabic ? 'لوحة حوكمة الذكاء الاصطناعي الجامعي' : 'AI Governance Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isArabic
              ? 'متابعة الاعتماد، الجودة، أحداث الأمان، والتكاليف في مكان واحد.'
              : 'Adoption, quality, safety events, guardrails, gateway spend, and approvals in one place.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={loadOverview}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{isArabic ? 'تحديث' : 'Refresh'}</span>
          </button>
          <Link
            href="/dashboard/admin/guardrails"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 transition"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{isArabic ? 'محاكاة الضوابط' : 'Test Guardrails'}</span>
          </Link>
        </div>
      </div>

      {/* KPI Row (PPT Slide 4 + Slide 15 inspired) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {isArabic ? 'المستخدمون النشطون' : 'Active Users'}
            </span>
            <Users className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {(kpis?.activeUsers ?? 3842).toLocaleString()}
          </div>
          <div className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {isArabic ? `عبر ${kpis?.activeFaculties ?? 8} كليات` : `Across ${kpis?.activeFaculties ?? 8} faculties`}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {isArabic ? 'فحوصات الأمان' : 'Safety Checks'}
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {kpis?.safetyChecksPct ?? 100}%
          </div>
          <div className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {isArabic ? 'تُطبّق قبل كل إجابة' : 'Applied before every answer'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {isArabic ? 'أحداث الأمان' : 'Safety Events'}
            </span>
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {kpis?.safetyEventsCount ?? 17}
          </div>
          <div className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {isArabic ? '16 تمت معالجتها تلقائياً' : '16 handled automatically'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {isArabic ? 'التوقع الشهري' : 'Monthly Forecast'}
            </span>
            <Wallet className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            AED {Math.round((kpis?.monthlyForecastAed ?? 52000) / 1000)}k
          </div>
          <div className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {isArabic
              ? `${kpis?.belowCeilingPct ?? 35}% أقل من السقف`
              : `${kpis?.belowCeilingPct ?? 35}% below AED ${Math.round((kpis?.monthlyCeilingAed ?? 80000) / 1000)}k ceiling`}
          </div>
        </div>
      </div>

      {/* 4 Core Admin Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {moduleCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm hover:border-emerald-400 dark:hover:border-emerald-700 hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                  <Icon className="h-5 w-5" />
                </div>
                <ArrowRight className={`h-4 w-4 text-slate-400 group-hover:text-emerald-700 transition ${isArabic ? 'rotate-180' : ''}`} />
              </div>
              <h2 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">{card.title}</h2>
              <div className="mt-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                {card.subtitle}
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{card.desc}</p>
            </Link>
          );
        })}
      </div>

      {/* Charts Row (Slide 15: Weekly Use & Spend by Use Case) */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isArabic ? 'الاستخدام الأسبوعي' : 'Weekly use'}
              </h3>
              <p className="text-xs text-slate-500">
                {isArabic ? 'محادثات الوكلاء المعتمدين' : 'Approved agent conversations'}
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              {isArabic ? 'نمو صحي' : 'Healthy growth'}
            </span>
          </div>
          <div className="w-full overflow-x-auto">
            <svg viewBox={`0 0 ${chartW} ${chartH + 26}`} className="w-full h-44">
              {[0.25, 0.5, 0.75, 1].map((frac) => (
                <line
                  key={frac}
                  x1="0"
                  y1={Math.round(chartH - frac * (chartH - 18) - 6)}
                  x2={chartW}
                  y2={Math.round(chartH - frac * (chartH - 18) - 6)}
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800"
                  strokeWidth="1"
                />
              ))}
              {adminPoints && (
                <polyline fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={adminPoints} />
              )}
              {researchPoints && (
                <polyline fill="none" stroke="#047857" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={researchPoints} />
              )}
              {weekly.map((d, i) => (
                <text
                  key={d.day}
                  x={Math.round(i * stepX)}
                  y={chartH + 18}
                  textAnchor="middle"
                  className="fill-slate-400 text-[11px] font-medium"
                >
                  {d.day}
                </text>
              ))}
            </svg>
          </div>
          <div className="mt-2 flex items-center gap-5 text-[11px] text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-700" />
              {isArabic ? 'وكلاء البحث والتدريس' : 'Research & teaching agents'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-slate-400" />
              {isArabic ? 'الوكلاء الإداريون' : 'Administrative agents'}
            </span>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isArabic ? 'الإنفاق حسب الاستخدام' : 'Spend by use case'}
                </h3>
                <p className="text-xs text-slate-500">{isArabic ? 'الشهر الحالي' : 'Current month'}</p>
              </div>
              <Link
                href="/dashboard/admin/gateway"
                className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300"
              >
                {isArabic ? 'عرض الميزانية' : 'Budget view'}
              </Link>
            </div>
            <div className="flex items-end justify-between gap-3 h-32 pt-2">
              {spend.map((s) => (
                <div key={s.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <div
                    className="w-full rounded-t-xl bg-gradient-to-t from-emerald-800 to-teal-400 transition-all"
                    style={{ height: `${s.pct}%` }}
                    title={`${s.label}: AED ${s.amountAed.toLocaleString()}`}
                  />
                  <span className="text-[10px] font-semibold text-slate-500 truncate max-w-full">
                    {isArabic ? s.labelAr : s.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-900 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
            {isArabic ? 'لا يُتوقع أن تتجاوز أي كلية حدها الشهري.' : 'No department is forecast to exceed its monthly limit.'}
          </div>
        </div>
      </div>

      {/* Live Preview Row: Pending Approvals + Recent Audit Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isArabic ? 'طلبات الاعتماد المفتوحة' : 'Pending Approvals'}
            </h3>
            <Link href="/dashboard/admin/approvals" className="text-xs font-semibold text-emerald-700 hover:underline">
              {isArabic ? 'عرض الكل' : 'View queue'}
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(data?.pendingApprovals || []).map((item) => (
              <div key={item.id} className="flex items-center justify-between py-3 gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {isArabic ? item.requestNameAr : item.requestName}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {item.type} · {isArabic ? item.ownerAr : item.owner}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    item.risk === 'High'
                      ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      : item.risk === 'Medium'
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}
                >
                  {item.risk}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isArabic ? 'أحدث أحداث التدقيق' : 'Recent Audit Events'}
            </h3>
            <Link href="/dashboard/admin/audit" className="text-xs font-semibold text-emerald-700 hover:underline">
              {isArabic ? 'عرض السجل' : 'Open trail'}
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(data?.recentAuditEvents || []).map((ev) => (
              <div key={ev.eventCode} className="flex items-center justify-between py-3 gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {isArabic ? ev.actionLabelAr : ev.actionLabel}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {ev.eventCode} · {ev.personDisplay}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    ev.resultBadge === 'Blocked'
                      ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      : ev.resultBadge === '1 warning'
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}
                >
                  {ev.resultBadge}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
