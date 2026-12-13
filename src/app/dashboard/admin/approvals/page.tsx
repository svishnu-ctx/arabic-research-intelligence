'use client';

import React, { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { CheckCircle2, AlertCircle, ClipboardCheck, ShieldCheck } from 'lucide-react';

interface ApprovalCheckItem {
  label: string;
  labelAr: string;
  detail: string;
  detailAr: string;
  passed: boolean;
}

interface ApprovalRequestItem {
  id: string;
  requestName: string;
  requestNameAr: string;
  type: string;
  risk: 'Low' | 'Medium' | 'High';
  owner: string;
  ownerAr: string;
  submittedBy: string;
  due: string;
  status: 'Pending' | 'Approved' | 'Changes Requested';
  summary: string;
  summaryAr: string;
  alertNote?: string;
  alertNoteAr?: string;
  reviewerNote?: string;
  automaticChecks: ApprovalCheckItem[];
}

export default function AdminApprovalsPage() {
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const [items, setItems] = useState<ApprovalRequestItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('all');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadApprovals = async () => {
    const res = await fetch(`/api/admin/approvals?type=${encodeURIComponent(filterType)}`, { cache: 'no-store' });
    const data = await res.json();
    if (data.success) {
      setItems(data.items || []);
      if (!selectedId && data.items?.length > 0) {
        setSelectedId(data.items[0].id);
      }
    }
  };

  useEffect(() => {
    loadApprovals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterType]);

  const selected = items.find((i) => i.id === selectedId) || items[0] || null;
  const openCount = items.filter((i) => i.status === 'Pending').length;

  const submitDecision = async (decision: 'approve' | 'request_changes') => {
    if (!selected) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selected.id,
          decision,
          reviewerNote: note,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setItems(data.items);
        setNote('');
        setToast(
          decision === 'approve'
            ? isArabic
              ? `تم اعتماد "${selected.requestNameAr}" وتسجيله في سجل التدقيق.`
              : `Approved "${selected.requestName}" and logged to Audit Trail.`
            : isArabic
            ? `تم طلب تعديلات على "${selected.requestNameAr}".`
            : `Requested changes for "${selected.requestName}".`
        );
        setTimeout(() => setToast(null), 3000);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const riskBadge = (risk: string) => {
    if (risk === 'High') return 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
    if (risk === 'Medium') return 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
    return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {isArabic ? 'لوحة الإدارة / الاعتمادات' : 'Admin Governance / Approvals'}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isArabic ? 'قائمة الاعتمادات والمراجعة' : 'Approval queue'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isArabic
              ? 'الوكلاء عالي التأثير وتغييرات القواعد والمشاركة الخارجية تحصل على مراجعة بشرية موثقة.'
              : 'High impact agents, prompt changes, and external sharing receive a named human review.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {['all', 'New agent', 'Guardrail', 'Prompt', 'Data export'].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                filterType === t
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
              }`}
            >
              {t === 'all' ? (isArabic ? 'الكل' : 'All types') : t}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast}</span>
        </div>
      )}

      {/* Main 2-column PPT Slide 12 Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Queue Table */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {isArabic ? 'عناصر بانتظار المراجعة' : 'Items waiting for review'}
              </h2>
              <p className="text-xs text-slate-500">
                {openCount} {isArabic ? 'طلب مفتوح' : 'open'} · {items.filter((i) => i.risk === 'High' && i.status === 'Pending').length}{' '}
                {isArabic ? 'عالي الخطورة' : 'high risk'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
              <ClipboardCheck className="h-3 w-3" />
              Live Queue
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 px-2 text-start">{isArabic ? 'الطلب' : 'Request'}</th>
                  <th className="py-2.5 px-2 text-start">{isArabic ? 'النوع' : 'Type'}</th>
                  <th className="py-2.5 px-2 text-start">{isArabic ? 'الخطورة' : 'Risk'}</th>
                  <th className="py-2.5 px-2 text-start">{isArabic ? 'المالك' : 'Owner'}</th>
                  <th className="py-2.5 px-2 text-end">{isArabic ? 'الحالة' : 'Status / Due'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item) => {
                  const isSel = selected?.id === item.id;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`cursor-pointer transition ${
                        isSel
                          ? 'bg-emerald-50/80 dark:bg-emerald-950/40'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900/40'
                      }`}
                    >
                      <td className="py-3.5 px-2 font-bold text-slate-900 dark:text-white">
                        {isArabic ? item.requestNameAr : item.requestName}
                      </td>
                      <td className="py-3.5 px-2 text-slate-600 dark:text-slate-300">{item.type}</td>
                      <td className="py-3.5 px-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${riskBadge(item.risk)}`}>
                          {item.risk}
                        </span>
                      </td>
                      <td className="py-3.5 px-2 text-slate-600 dark:text-slate-300">
                        {isArabic ? item.ownerAr : item.owner}
                      </td>
                      <td className="py-3.5 px-2 text-end font-semibold text-slate-600 dark:text-slate-300">
                        {item.status === 'Pending' ? (
                          <span>{item.due}</span>
                        ) : (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              item.status === 'Approved'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                            }`}
                          >
                            {item.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Review Detail Drawer */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm flex flex-col justify-between gap-4">
          {selected ? (
            <>
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {isArabic ? selected.requestNameAr : selected.requestName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {isArabic ? `مقدّم من ${selected.ownerAr}` : `Submitted by ${selected.submittedBy}`}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${riskBadge(selected.risk)}`}>
                    {selected.risk} risk
                  </span>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    {isArabic ? 'ما الذي سيتغير' : 'What changes'}
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {isArabic ? selected.summaryAr : selected.summary}
                  </p>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    {isArabic ? 'الفحوصات التلقائية' : 'Automatic checks'}
                  </div>
                  <div className="space-y-2.5">
                    {selected.automaticChecks.map((check, i) => (
                      <div key={i} className="flex items-start gap-2.5">
                        {check.passed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {isArabic ? check.labelAr : check.label}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {isArabic ? check.detailAr : check.detail}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {selected.alertNote && (
                  <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                    {isArabic ? selected.alertNoteAr : selected.alertNote}
                  </div>
                )}

                {selected.status === 'Pending' && (
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      {isArabic ? 'ملاحظة المراجع (اختياري)' : 'Reviewer note (optional)'}
                    </label>
                    <input
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={isArabic ? 'أضف ملاحظة القرار...' : 'Add decision note for audit trail...'}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                    />
                  </div>
                )}
              </div>

              {selected.status === 'Pending' ? (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    disabled={submitting}
                    onClick={() => submitDecision('approve')}
                    className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 transition"
                  >
                    {isArabic ? 'اعتماد' : 'Approve'}
                  </button>
                  <button
                    disabled={submitting}
                    onClick={() => submitDecision('request_changes')}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition"
                  >
                    {isArabic ? 'طلب تعديلات' : 'Request changes'}
                  </button>
                </div>
              ) : (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    {selected.status} {selected.reviewerNote ? `— "${selected.reviewerNote}"` : ''}
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className="text-xs text-slate-500 py-10 text-center">No approval requests match this filter.</div>
          )}
        </div>
      </div>
    </div>
  );
}
