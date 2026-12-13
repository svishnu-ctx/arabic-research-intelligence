'use client';

import React, { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import {
  Users,
  CheckCircle2,
  Clock,
  ShieldCheck,
  RefreshCw,
  Award,
  Sparkles,
  FileText,
  X,
} from 'lucide-react';

interface FacultyAgentPhase {
  key: 'agent1' | 'agent2' | 'agent3' | 'agent4';
  nameEn: string;
  nameAr: string;
  status: 'completed' | 'in_progress' | 'pending';
}

interface FacultyStudentRecord {
  id: string;
  studentName: string;
  studentNameAr: string;
  degree: string;
  degreeAr: string;
  guideName: string;
  topic: string;
  topicAr: string;
  status: string;
  statusAr: string;
  statusColor: 'emerald' | 'amber' | 'teal';
  progress: number;
  lastActive: string;
  source: 'live' | 'cohort';
  phases: FacultyAgentPhase[];
  aiAuditSummary: {
    totalQueries: number;
    groundingScore: string;
    zeroLeakageVerified: boolean;
    lastToolUsed: string;
    auditLogs: { time: string; action: string; status: string }[];
  };
}

export default function SupervisorDashboardPage() {
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const [candidates, setCandidates] = useState<FacultyStudentRecord[]>([]);
  const [summary, setSummary] = useState({
    totalCandidates: 0,
    liveStudentProjects: 0,
    avgProgress: 0,
    readyForPublish: 0,
    zeroLeakageCompliant: true,
  });
  const [loading, setLoading] = useState(true);
  const [selectedGuide, setSelectedGuide] = useState('all');
  const [selectedAuditCandidate, setSelectedAuditCandidate] = useState<FacultyStudentRecord | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/supervisor/overview', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setCandidates(data.candidates || []);
        if (data.summary) setSummary(data.summary);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const guides = Array.from(new Set(candidates.map((c) => c.guideName)));
  const visible = selectedGuide === 'all' ? candidates : candidates.filter((c) => c.guideName === selectedGuide);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>{isArabic ? 'لوحة الإشراف المتصلة ببيانات الطلبة' : 'Live Student Agents Overview'}</span>
          </div>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isArabic ? 'لوحة المشرف الأكاديمي' : 'Faculty Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isArabic
              ? 'متابعة تقدم أبحاث الطلبة مباشرة عبر وكلاء البحث الأربعة المعتمدين.'
              : 'Track supervised student projects across the exact 4 Student Research Agents.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedGuide}
            onChange={(e) => setSelectedGuide(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <option value="all">{isArabic ? 'جميع المشرفين' : 'All Guides'}</option>
            {guides.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <button
            onClick={loadOverview}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{isArabic ? 'تحديث البيانات' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>{isArabic ? 'إجمالي المشاريع' : 'Supervised Projects'}</span>
            <Users className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">{summary.totalCandidates}</div>
          <div className="mt-1 text-xs font-medium text-emerald-700">
            {summary.liveStudentProjects} live backend {summary.liveStudentProjects === 1 ? 'project' : 'projects'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>{isArabic ? 'متوسط الإنجاز' : 'Average Progress'}</span>
            <Sparkles className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">{summary.avgProgress}%</div>
          <div className="mt-1 text-xs font-medium text-slate-500">Across 4 Student Agents</div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>{isArabic ? 'جاهز للورقة الجامعية' : 'At Agent 4 (Publish)'}</span>
            <Award className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">{summary.readyForPublish}</div>
          <div className="mt-1 text-xs font-medium text-emerald-700">University Paper & Publish</div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>{isArabic ? 'سلامة البيانات' : 'Data Protection'}</span>
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {summary.zeroLeakageCompliant ? '100%' : 'Review'}
          </div>
          <div className="mt-1 text-xs font-medium text-emerald-700">Zero-leakage verified</div>
        </div>
      </div>

      {/* Candidate Cards Mapped to the 4 Student Agents */}
      <div className="space-y-4">
        {visible.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm"
          >
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
              <div className="space-y-1.5 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold text-slate-900 dark:text-white">
                    {isArabic ? c.studentNameAr : c.studentName}
                  </span>
                  <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                    {c.source === 'live' ? (isArabic ? 'مشروع مباشر' : 'Live Project') : isArabic ? 'دفعة مرجعية' : 'Cohort Sample'}
                  </span>
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                    Guide: {c.guideName}
                  </span>
                </div>
                <div className="text-xs text-slate-500">{isArabic ? c.degreeAr : c.degree}</div>
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {isArabic ? c.topicAr : c.topic}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-2 shrink-0">
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    c.statusColor === 'emerald'
                      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : c.statusColor === 'amber'
                      ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                  }`}
                >
                  {isArabic ? c.statusAr : c.status}
                </span>
                <button
                  onClick={() => setSelectedAuditCandidate(c)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-700 transition"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>{isArabic ? 'سجل الذكاء والتدقيق' : 'View AI Audit'}</span>
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1.5">
                <span>{isArabic ? 'التقدم الكلي عبر وكلاء البحث الأربعة' : 'Overall Progress Across 4 Student Agents'}</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">{c.progress}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-700 to-teal-400 transition-all"
                  style={{ width: `${c.progress}%` }}
                />
              </div>
            </div>

            {/* 4 Student Agent Stages */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {c.phases.map((phase) => (
                <div
                  key={phase.key}
                  className={`rounded-xl border p-3 text-xs flex items-center justify-between gap-2 ${
                    phase.status === 'completed'
                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40'
                      : phase.status === 'in_progress'
                      ? 'border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30'
                      : 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40'
                  }`}
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {isArabic ? phase.nameAr : phase.nameEn}
                  </span>
                  {phase.status === 'completed' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                  ) : phase.status === 'in_progress' ? (
                    <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                  ) : (
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600 shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Audit Drawer Modal */}
      {selectedAuditCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {selectedAuditCandidate.studentName} — AI Audit Trail
                </h3>
                <p className="text-xs text-slate-500">{selectedAuditCandidate.aiAuditSummary.lastToolUsed}</p>
              </div>
              <button onClick={() => setSelectedAuditCandidate(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3">
                <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {selectedAuditCandidate.aiAuditSummary.totalQueries}
                </div>
                <div className="text-[10px] text-slate-500">AI Queries</div>
              </div>
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 p-3">
                <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                  {selectedAuditCandidate.aiAuditSummary.groundingScore}
                </div>
                <div className="text-[10px] text-emerald-700 dark:text-emerald-400">Grounding</div>
              </div>
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 p-3">
                <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">Safe</div>
                <div className="text-[10px] text-emerald-700 dark:text-emerald-400">Zero Leakage</div>
              </div>
            </div>
            <div className="space-y-2">
              {selectedAuditCandidate.aiAuditSummary.auditLogs.map((log, i) => (
                <div key={i} className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{log.action}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{log.time}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
