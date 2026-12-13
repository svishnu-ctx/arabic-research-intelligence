'use client';

import React, { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { Download, CheckCircle2, AlertTriangle, Wallet, Activity } from 'lucide-react';

interface DepartmentQuota {
  departmentKey: string;
  departmentAr: string;
  departmentEn: string;
  monthlyTokenAllocation: number;
  tokensConsumed: number;
  utilizationPercentage: number;
  status: string;
  monthlyCostEstimateUsd: number;
  activeResearchers: number;
}

export default function AdminMonitoringPage() {
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const [quotas, setQuotas] = useState<DepartmentQuota[]>([]);
  const [summary, setSummary] = useState({ totalTokensConsumed: 0, totalTokensAllocated: 0, utilizationPercentage: 0, activeAlertsCount: 0 });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    const res = await fetch('/api/observability/audit', { cache: 'no-store' });
    const data = await res.json();
    if (data.success) {
      setQuotas(data.quotas || []);
      if (data.summary) setSummary(data.summary);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateQuota = async (departmentKey: string, newQuotaTokens: number) => {
    const res = await fetch('/api/observability/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_quota', departmentKey, newQuotaTokens }),
    });
    const data = await res.json();
    if (data.success) {
      setToast(`Updated monthly quota for ${departmentKey}.`);
      setTimeout(() => setToast(null), 2500);
      loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {isArabic ? 'لوحة الإدارة / المراقبة والتكاليف' : 'Admin Governance / Monitoring & Cost Control'}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isArabic ? 'المراقبة والتحكم بالتكاليف' : 'Monitoring and cost control'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isArabic
              ? 'إدارة حصص الرموز وميزانيات الكليات وتنبيهات الاستهلاك في مكان واحد.'
              : 'Manage token allocations, department utilization, and spending alerts across all faculties.'}
          </p>
        </div>

        <a
          href="/api/observability/audit?format=csv"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 transition"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isArabic ? 'تحميل التقرير' : 'Download report'}</span>
        </a>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-500">
            <span>Tokens Consumed</span>
            <Activity className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {(summary.totalTokensConsumed / 1_000_000).toFixed(1)}M
          </div>
          <div className="text-xs text-slate-500">
            of {(summary.totalTokensAllocated / 1_000_000).toFixed(1)}M allocated
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-500">
            <span>Overall Utilization</span>
            <Wallet className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
            {summary.utilizationPercentage}%
          </div>
          <div className="text-xs text-emerald-700">Healthy university spend</div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-500">
            <span>Threshold Alerts</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {summary.activeAlertsCount}
          </div>
          <div className="text-xs text-slate-500">Departments above 80%</div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
          <div className="text-[11px] font-bold uppercase text-slate-500">Helpful Answers</div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">91%</div>
          <div className="text-xs text-emerald-700">Verified user feedback</div>
        </div>
      </div>

      {/* Department Quotas with Interactive Sliders */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {isArabic ? 'حصص الكليات الشهرية' : 'Department monthly token quotas'}
          </h2>
          <p className="text-xs text-slate-500">
            {isArabic ? 'عدّل الحد الشهري لكل كلية مباشرة لتحديث التنبيهات.' : 'Adjust monthly allocations live to rebalance budgets across faculties.'}
          </p>
        </div>

        <div className="space-y-4">
          {quotas.map((q) => {
            const barColor =
              q.utilizationPercentage >= 95
                ? 'from-rose-600 to-rose-400'
                : q.utilizationPercentage >= 80
                ? 'from-amber-600 to-amber-400'
                : 'from-emerald-700 to-teal-400';

            return (
              <div
                key={q.departmentKey}
                className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {isArabic ? q.departmentAr : q.departmentEn}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {q.activeResearchers} active researchers · {(q.tokensConsumed / 1_000_000).toFixed(2)}M / {(q.monthlyTokenAllocation / 1_000_000).toFixed(2)}M tokens
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        q.status === 'CRITICAL_95'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : q.status === 'WARNING_80'
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {q.utilizationPercentage}% used
                    </span>
                  </div>
                </div>

                <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all`}
                    style={{ width: `${Math.min(100, q.utilizationPercentage)}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                  <span>Adjust quota:</span>
                  <input
                    type="range"
                    min={4000000}
                    max={25000000}
                    step={1000000}
                    value={q.monthlyTokenAllocation}
                    onChange={(e) => updateQuota(q.departmentKey, Number(e.target.value))}
                    className="flex-1 max-w-xs accent-emerald-700"
                  />
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {(q.monthlyTokenAllocation / 1_000_000).toFixed(0)}M tokens
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
