'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { ActiveProjectBanner } from '@/components/academic/ActiveProjectBanner';
import { StoredExperimentLog, StoredProject } from '@/lib/server/storage';
import { patchCachedProject } from '@/lib/client/project-cache';
import {
  FlaskConical,
  Play,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Clock,
} from 'lucide-react';

export default function Agent4LabPage() {
  const { language, direction } = useI18n();
  const isArabic = language === 'ar';

  const [activeProject, setActiveProject] = useState<StoredProject | null>(null);
  const [track, setTrack] = useState<'software' | 'hardware'>('software');
  const [targetLanguage, setTargetLanguage] = useState<'ar' | 'en'>(isArabic ? 'ar' : 'en');
  const [trialName, setTrialName] = useState('Trial #1 — Baseline vs Proposed');
  const [parameters, setParameters] = useState('');
  const [observations, setObservations] = useState('');

  const [logs, setLogs] = useState<StoredExperimentLog[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setTargetLanguage(isArabic ? 'ar' : 'en');
  }, [isArabic]);

  const handleProjectSelect = (project: StoredProject) => {
    setActiveProject(project);
    if (project.preferredLanguage) setTargetLanguage(project.preferredLanguage);
    if (project.experimentDesign?.track) setTrack(project.experimentDesign.track);
    if (project.experimentDesign?.variablesOrMetrics?.length) {
      setParameters(project.experimentDesign.variablesOrMetrics.join(', '));
    }
    if (Array.isArray(project.experimentLogs)) {
      setLogs(project.experimentLogs);
    }
  };

  const handleRunOrLogTrial = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRunning(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/agents/lab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject?.id,
          trialName,
          track,
          parametersOrConditions: parameters,
          observations,
          language: targetLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Could not record experiment trial.');
        return;
      }

      const nextLogs = [data.log, ...logs];
      setLogs(nextLogs);
      if (activeProject?.id) {
        patchCachedProject(activeProject.id, { experimentLogs: nextLogs });
      }
      setTrialName(`Trial #${nextLogs.length + 1}`);
      setObservations('');
    } catch {
      setErrorMsg(isArabic ? 'خطأ في الاتصال بالخادم.' : 'Network error while logging trial.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-6 pb-12" dir={direction}>
      <ActiveProjectBanner activeProjectId={activeProject?.id} onProjectSelect={handleProjectSelect} />

      {/* Header */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm flex items-start gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 shrink-0">
          <FlaskConical className="h-6 w-6" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-100 dark:bg-amber-900/60 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 dark:text-amber-200">
              Agent 4 of 6
            </span>
            <span className="text-xs text-slate-400">
              {isArabic ? 'الخطوة الرابعة' : 'Step 4 · Lab & Experiment Execution'}
            </span>
          </div>
          <h1 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
            {isArabic ? 'المختبر وتنفيذ التجربة وتسجيل الملاحظات' : 'Lab & Conduct Experiment'}
          </h1>
          <p className="mt-1 text-xs text-slate-500 max-w-2xl">
            {isArabic
              ? 'نفّذ تجاربك البرمجية أو سجل قراءات المختبر والأجهزة مع توثيق كل محاولة للتحليل في الوكيل 5.'
              : 'Run software simulation trials or log your lab/hardware experiment observations and measurements for Agent 5.'}
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Log / Run Trial Form */}
        <form
          onSubmit={handleRunOrLogTrial}
          className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4 h-fit"
        >
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {isArabic ? 'تسجيل / تشغيل تجربة جديدة' : 'Run or Log Experiment Trial'}
          </h2>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              {isArabic ? 'اسم التجربة / المحاولة' : 'Trial Name'} *
            </label>
            <input
              type="text"
              required
              value={trialName}
              onChange={(e) => setTrialName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs focus:border-amber-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              {isArabic ? 'المعاملات / الظروف التجريبية' : 'Parameters / Lab Conditions'}
            </label>
            <input
              type="text"
              value={parameters}
              onChange={(e) => setParameters(e.target.value)}
              placeholder={isArabic ? 'مثال: حجم العينة، درجة الحرارة، عدد الدورات...' : 'e.g., Learning rate 0.001, 50 epochs, or 25°C ambient...'}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs focus:border-amber-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              {isArabic ? 'الملاحظات والنتائج الأولية' : 'Observations & Raw Measurements'}
            </label>
            <textarea
              rows={4}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder={
                isArabic
                  ? 'اكتب ما لاحظته أثناء التنفيذ أو القراءات المسجلة...'
                  : 'Enter observed outputs, accuracy/latency readings, or lab measurements...'
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 text-xs focus:border-amber-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isRunning}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-600 px-4 py-3 text-xs font-bold text-white hover:bg-amber-700 transition shadow-md disabled:opacity-50"
          >
            {isRunning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            <span>
              {isRunning
                ? (isArabic ? 'جاري التسجيل والتحقق...' : 'Executing & Logging...')
                : (isArabic ? 'تنفيذ وتوثيق التجربة' : 'Execute & Log Trial')}
            </span>
          </button>
        </form>

        {/* Right: Experiment Execution Logs */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {isArabic ? `سجل التجارب المنفذة (${logs.length})` : `Experiment Execution Logs (${logs.length})`}
            </h2>
            {logs.length > 0 && (
              <Link
                href="/agents/results"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
              >
                <span>{isArabic ? 'الانتقال للوكيل 5: تحليل النتائج' : 'Continue to Agent 5: Analyze Results'}</span>
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            )}
          </div>

          {logs.length === 0 ? (
            <div className="py-14 text-center space-y-2 text-slate-400">
              <FlaskConical className="h-10 w-10 mx-auto text-amber-500/40" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {isArabic ? 'لا توجد تجارب مسجلة بعد' : 'No experiment trials logged yet'}
              </p>
              <p className="text-xs">
                {isArabic ? 'سجل أول تجربة لك من النموذج على اليسار.' : 'Run or log your first trial on the left to build your evidence base.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {logs.map((log) => (
                <div key={log.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-slate-900 dark:text-white">{log.trialName}</div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      {log.status === 'Completed' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                      <span>{log.status}</span>
                    </span>
                  </div>
                  <div className="text-slate-500">
                    <strong>{isArabic ? 'المعاملات:' : 'Parameters:'}</strong> {log.parametersOrConditions}
                  </div>
                  <p className="text-slate-700 dark:text-slate-200">{log.observations}</p>
                  <div className="rounded-xl bg-amber-50/60 dark:bg-amber-950/30 p-2.5 text-amber-900 dark:text-amber-200 font-medium">
                    <strong>{isArabic ? 'ملخص القياسات:' : 'Metrics Summary:'}</strong> {log.metricsSummary}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
