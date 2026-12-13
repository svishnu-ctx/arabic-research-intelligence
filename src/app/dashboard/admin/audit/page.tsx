'use client';

import React, { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { Download, Search, CheckCircle2, Clock } from 'lucide-react';

interface AuditEvent {
  eventCode: string;
  timestamp: string;
  personDisplay: string;
  userEmail: string;
  role: string;
  agentName: string;
  model: string;
  actionLabel: string;
  actionLabelAr: string;
  resultBadge: string;
  requestSummary?: string;
  department?: string;
  dataUsed?: string;
  decisionSummary?: string;
  ruleApplied?: string;
  nextStep?: string;
  stopReason?: string;
  followUp?: { title: string; time: string; detail: string; done: boolean }[];
}

export default function AdminAuditTrailPage() {
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadAudit = async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (search.trim()) params.set('q', search.trim());
    const res = await fetch(`/api/observability/audit?${params.toString()}`, { cache: 'no-store' });
    const data = await res.json();
    if (data.success) {
      setEvents(data.transactions || []);
      if (!selectedCode && data.transactions?.length > 0) {
        setSelectedCode(data.transactions[0].eventCode);
      }
    }
  };

  useEffect(() => {
    loadAudit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const selected = events.find((e) => e.eventCode === selectedCode) || events[0] || null;

  const badgeStyle = (badge: string) => {
    if (badge === 'Blocked') return 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
    if (badge === '1 warning') return 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
    if (badge === 'Applied' || badge === 'Reviewed') return 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300';
    return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {isArabic ? 'لوحة الإدارة / سجل التدقيق' : 'Admin Governance / Audit Trail'}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isArabic ? 'سجل التدقيق والمساءلة' : 'Audit trail'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isArabic
              ? 'شاهد من استخدم المساعد، وما البيانات التي تم الوصول إليها، وأي قاعدة طُبّقت، وماذا حدث بعد ذلك.'
              : 'See who used an assistant, which data it accessed, what rule applied, and what happened next.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href="/api/observability/audit?format=csv"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isArabic ? 'تصدير CSV' : 'Export report'}</span>
          </a>
          <a
            href="/api/observability/audit?format=json_download"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 transition"
          >
            <span>{isArabic ? 'تصدير JSON' : 'Download JSON'}</span>
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5 rtl:left-auto rtl:right-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadAudit()}
            placeholder={isArabic ? 'ابحث برقم الحدث أو الشخص أو القاعدة...' : 'Search by event ID, person, action, or rule...'}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 py-2 pl-9 pr-3 rtl:pr-9 rtl:pl-3 text-xs focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['all', 'Blocked', 'Completed', '1 warning', 'Approved', 'Applied'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === s
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {s === 'all' ? (isArabic ? 'الكل' : 'All results') : s}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-column PPT Slide 14 Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Activity Table */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {isArabic ? 'النشاط الأخير' : 'Recent activity'}
              </h2>
              <p className="text-xs text-slate-500">
                {isArabic ? `عرض ${events.length} أحداث موثقة` : `Showing ${events.length} protected governance events`}
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
              7-Year Retention
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 px-2 text-start">{isArabic ? 'الوقت' : 'Time'}</th>
                  <th className="py-2.5 px-2 text-start">{isArabic ? 'الشخص' : 'Person'}</th>
                  <th className="py-2.5 px-2 text-start">{isArabic ? 'الإجراء' : 'Action'}</th>
                  <th className="py-2.5 px-2 text-end">{isArabic ? 'النتيجة' : 'Result'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {events.map((ev) => {
                  const isSel = selected?.eventCode === ev.eventCode;
                  return (
                    <tr
                      key={ev.eventCode}
                      onClick={() => setSelectedCode(ev.eventCode)}
                      className={`cursor-pointer transition ${
                        isSel ? 'bg-emerald-50/80 dark:bg-emerald-950/40' : 'hover:bg-slate-50 dark:hover:bg-slate-900/40'
                      }`}
                    >
                      <td className="py-3 px-2 font-mono text-[11px] text-slate-500">{formatTime(ev.timestamp)}</td>
                      <td className="py-3 px-2 font-bold text-slate-900 dark:text-white">{ev.personDisplay}</td>
                      <td className="py-3 px-2 text-slate-600 dark:text-slate-300">
                        {isArabic ? ev.actionLabelAr : ev.actionLabel}
                      </td>
                      <td className="py-3 px-2 text-end">
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeStyle(ev.resultBadge)}`}>
                          {ev.resultBadge}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Event Detail Inspector */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
          {selected ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Event {selected.eventCode}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {new Date(selected.timestamp).toLocaleString()}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeStyle(selected.resultBadge)}`}>
                  {selected.resultBadge}
                </span>
              </div>

              <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-2.5 text-xs">
                {[
                  ['Person', selected.personDisplay],
                  ['Assistant', selected.agentName],
                  ['Request', selected.requestSummary || selected.actionLabel],
                  ['Data used', selected.dataUsed || selected.department],
                  ['Decision', selected.decisionSummary || selected.resultBadge],
                  ['Rule', selected.ruleApplied || 'Standard Policy'],
                  ['Next step', selected.nextStep || 'None required'],
                ].map(([label, val]) => (
                  <div key={label} className="flex items-start justify-between gap-4">
                    <span className="text-slate-400 font-medium shrink-0">{label}</span>
                    <span className="text-end font-semibold text-slate-900 dark:text-white">{val}</span>
                  </div>
                ))}
              </div>

              {selected.stopReason && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    {selected.resultBadge === 'Blocked' ? 'Why the platform stopped it' : 'Decision explanation'}
                  </div>
                  <div
                    className={`rounded-xl border p-3.5 text-xs leading-relaxed ${
                      selected.resultBadge === 'Blocked'
                        ? 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                        : 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                    }`}
                  >
                    {selected.stopReason}
                  </div>
                </div>
              )}

              {selected.followUp && selected.followUp.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Follow-up
                  </div>
                  <div className="space-y-2.5">
                    {selected.followUp.map((step, i) => (
                      <div key={i} className="flex items-start gap-2.5">
                        {step.done ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">{step.title}</div>
                          <div className="text-[11px] text-slate-500">{step.time}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-slate-500 py-10 text-center">Select an event to inspect details.</div>
          )}
        </div>
      </div>
    </div>
  );
}
