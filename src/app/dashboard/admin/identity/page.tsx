'use client';

import React, { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { CheckCircle2, RefreshCw, ShieldCheck, Users } from 'lucide-react';

interface RoleCapabilityRow {
  id: string;
  capability: string;
  capabilityAr: string;
  student: string;
  faculty: string;
  researcher: string;
  admin: string;
}

interface DirectoryUser {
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

export default function AdminIdentityPage() {
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const [matrix, setMatrix] = useState<RoleCapabilityRow[]>([]);
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/admin/identity', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setMatrix(d.matrix || []);
          setUsers(d.users || []);
          if (d.users?.length > 0) setSelectedId(d.users[0].id);
        }
      });
  }, []);

  const selected = users.find((u) => u.id === selectedId) || users[0] || null;

  const runAction = async (action: 'sync_roles' | 'review_access') => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/identity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, userId: selected?.id }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.users) setUsers(data.users);
        setToast(
          action === 'sync_roles'
            ? isArabic ? 'تمت مزامنة الأدوار مع دليل الجامعة بنجاح.' : 'Roles synchronized with University SSO & logged to Audit Trail.'
            : isArabic ? 'تمت مراجعة واعتماد صلاحيات المستخدم.' : `Access reviewed for ${selected?.name} & logged to Audit Trail.`
        );
        setTimeout(() => setToast(null), 3000);
      }
    } finally {
      setBusy(false);
    }
  };

  const renderCell = (val: string) =>
    val === '—' ? (
      <span className="text-slate-300 dark:text-slate-600">—</span>
    ) : (
      <span className="font-semibold text-emerald-700 dark:text-emerald-400">✓ {val}</span>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {isArabic ? 'لوحة الإدارة / الهوية والصلاحيات' : 'Admin Governance / Identity & Access'}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isArabic ? 'الهوية والتحكم بالصلاحيات' : 'Identity and access control'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isArabic
              ? 'تحدد أدوار الجامعة وعضوية المشاريع ما يمكن لكل مستخدم رؤيته واستخدامه.'
              : 'University roles and project membership determine what each person may see and use.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            disabled={busy}
            onClick={() => runAction('sync_roles')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
            <span>{isArabic ? 'مزامنة الأدوار' : 'Import roles'}</span>
          </button>
          <button
            disabled={busy}
            onClick={() => runAction('review_access')}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 transition"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{isArabic ? 'مراجعة الصلاحيات' : 'Review access'}</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Role Access Matrix */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {isArabic ? 'مصفوفة صلاحيات الأدوار' : 'Role access matrix'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isArabic ? 'تتبع الصلاحيات مجموعات الهوية الجامعية' : 'Access follows university identity groups'}
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                Single sign-on connected
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pe-3 text-start">{isArabic ? 'الصلاحية' : 'Capability'}</th>
                    <th className="py-2.5 px-2 text-start">Student</th>
                    <th className="py-2.5 px-2 text-start">Faculty</th>
                    <th className="py-2.5 px-2 text-start">Researcher</th>
                    <th className="py-2.5 px-2 text-start">Administrator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {matrix.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                      <td className="py-3.5 pe-3 font-bold text-slate-900 dark:text-white">
                        {isArabic ? row.capabilityAr : row.capability}
                      </td>
                      <td className="py-3.5 px-2">{renderCell(row.student)}</td>
                      <td className="py-3.5 px-2">{renderCell(row.faculty)}</td>
                      <td className="py-3.5 px-2">{renderCell(row.researcher)}</td>
                      <td className="py-3.5 px-2">{renderCell(row.admin)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs font-medium text-amber-900 dark:text-amber-200">
            {isArabic
              ? 'ينتهي الوصول للمشروع تلقائياً عندما تزيل الجامعة الشخص من مجموعة المشروع.'
              : 'Project access ends automatically when the university removes a person from the project group.'}
          </div>
        </div>

        {/* Right: Selected User Profile */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {isArabic ? 'المستخدم المحدد' : 'Selected user'}
            </h2>
            <Users className="h-4 w-4 text-emerald-700" />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {users.map((u) => (
              <button
                key={u.id}
                onClick={() => setSelectedId(u.id)}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                  selected?.id === u.id
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {u.initials}
              </button>
            ))}
          </div>

          {selected && (
            <>
              <div className="text-center py-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 font-extrabold text-base">
                  {selected.initials}
                </div>
                <div className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">{selected.name}</div>
                <div className="text-xs text-slate-500">{selected.roleTitle}</div>
              </div>

              <div className="space-y-2.5 text-xs border-t border-slate-100 dark:border-slate-800 pt-4">
                {[
                  ['Identity source', selected.identitySource],
                  ['Groups', selected.groups.join(', ')],
                  ['Data access', selected.dataAccess],
                  ['Agent access', selected.agentAccess],
                  ['Last review', selected.lastReview],
                ].map(([label, val]) => (
                  <div key={label} className="flex items-start justify-between gap-3">
                    <span className="text-slate-400 shrink-0">{label}</span>
                    <span className="text-end font-semibold text-slate-900 dark:text-white">{val}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                No separate AI account or password is required.
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
