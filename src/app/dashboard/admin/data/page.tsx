'use client';

import React, { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { CheckCircle2, Plus, RefreshCw, X } from 'lucide-react';

interface DataConnection {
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

export default function AdminDataConnectionsPage() {
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const [connections, setConnections] = useState<DataConnection[]>([]);
  const [selectedId, setSelectedId] = useState('dc-private');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newClass, setNewClass] = useState<DataConnection['classification']>('Internal');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/data-connections', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setConnections(d.connections || []);
          if (!d.connections?.some((c: DataConnection) => c.id === selectedId) && d.connections?.length > 0) {
            setSelectedId(d.connections[0].id);
          }
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = connections.find((c) => c.id === selectedId) || connections[0] || null;

  const badgeStyle = (cls: DataConnection['classification']) => {
    if (cls === 'Restricted') return 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
    if (cls === 'Course' || cls === 'Internal') return 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300';
    return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
  };

  const syncSelected = async () => {
    if (!selected) return;
    const res = await fetch('/api/admin/data-connections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sync_source', id: selected.id }),
    });
    const data = await res.json();
    if (data.success) {
      setConnections(data.connections);
      setToast(`${selected.name} verified & permissions synchronized.`);
      setTimeout(() => setToast(null), 2500);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const res = await fetch('/api/admin/data-connections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'connect_source', name: newName, description: newDesc, classification: newClass }),
    });
    const data = await res.json();
    if (data.success) {
      setConnections(data.connections);
      setSelectedId(data.connection.id);
      setNewName('');
      setNewDesc('');
      setShowAdd(false);
      setToast(`Connected "${data.connection.name}" & logged to Audit Trail.`);
      setTimeout(() => setToast(null), 3000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {isArabic ? 'لوحة الإدارة / اتصالات البيانات' : 'Admin Governance / University Data'}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isArabic ? 'اتصالات البيانات الجامعية' : 'University data connections'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isArabic
              ? 'ربط المصادر الموثوقة مع الحفاظ على صلاحيات الوصول الأصلية.'
              : 'Connect trusted sources once, then control which people and assistants may use each collection.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={syncSelected}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isArabic ? 'فحص المزامنة' : 'Verify sync'}</span>
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 transition"
          >
            <Plus className="h-4 w-4" />
            <span>{isArabic ? 'ربط مصدر جديد' : 'Connect a source'}</span>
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
        {/* Left: Connected Sources Grid */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {isArabic ? 'المصادر المرتبطة' : 'Connected sources'}
              </h2>
              <p className="text-xs text-slate-500">
                {isArabic ? 'تبقى قواعد الوصول مرتبطة بالمصدر الأصلي' : 'Access rules stay attached to the original source'}
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              {connections.filter((c) => c.healthy).length} healthy
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {connections.map((c) => {
              const isSel = selected?.id === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`text-start rounded-xl border p-4 transition flex items-start gap-3 ${
                    isSel
                      ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40'
                      : 'border-slate-200 dark:border-slate-800 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                    {c.code}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {isArabic ? c.nameAr : c.name}
                      </span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${badgeStyle(c.classification)}`}>
                        {c.classification}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">
                      {isArabic ? c.descriptionAr : c.description}
                    </p>
                  </div>
                </button>
              );
            })}

            <button
              onClick={() => setShowAdd(true)}
              className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 flex items-center gap-3 text-start hover:border-emerald-500 hover:bg-emerald-50/30 transition"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500">
                <Plus className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Add another source</div>
                <div className="text-[11px] text-slate-500">Review security before connection</div>
              </div>
            </button>
          </div>
        </div>

        {/* Right: Connection Policy Detail */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4">
          {selected && (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {isArabic ? selected.nameAr : selected.name}
                  </h3>
                  <p className="text-xs text-slate-500">Connection policy</p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeStyle(selected.classification)}`}>
                  {selected.classification}
                </span>
              </div>

              <div className="space-y-2.5 text-xs border-t border-slate-100 dark:border-slate-800 pt-4">
                {[
                  ['Location', selected.location],
                  ['Allowed users', selected.allowedUsers],
                  ['Allowed agents', selected.allowedAgents],
                  ['External export', selected.externalExport],
                  ['Retention', selected.retention],
                  ['Audit level', selected.auditLevel],
                ].map(([label, val]) => (
                  <div key={label} className="flex items-start justify-between gap-4">
                    <span className="text-slate-400 shrink-0">{label}</span>
                    <span className="text-end font-semibold text-slate-900 dark:text-white">{val}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Current checks</div>
                <div className="flex items-start gap-2.5 text-xs">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">Source available</div>
                    <div className="text-[11px] text-slate-500">Last checked {selected.lastChecked}</div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 text-xs">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">Permissions synchronized</div>
                    <div className="text-[11px] text-slate-500">{selected.permissionsSummary}</div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                Restricted content remains inside university managed storage.
              </div>
            </>
          )}
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Connect a data source</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Source Name</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Faculty Grants Archive"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <input
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Brief description of documents in this source"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Data Classification</label>
                <select
                  value={newClass}
                  onChange={(e) => setNewClass(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  <option value="Public">Public</option>
                  <option value="Course">Course</option>
                  <option value="Internal">Internal</option>
                  <option value="Approved">Approved</option>
                  <option value="Restricted">Restricted</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                  Cancel
                </button>
                <button type="submit" className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800">
                  Connect source
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
