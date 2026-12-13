'use client';

import React from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';

interface AgentLoaderProps {
  title: string;
  subtitle?: string;
  accent?: 'emerald' | 'blue' | 'purple' | 'amber';
}

export function AgentLoader({ title, subtitle, accent = 'emerald' }: AgentLoaderProps) {
  const palette = {
    emerald: 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300',
    blue: 'border-teal-200 dark:border-teal-900/50 bg-teal-50/50 dark:bg-teal-950/20 text-teal-800 dark:text-teal-300',
    purple: 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300',
    amber: 'border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300',
  }[accent];

  return (
    <div className={`rounded-2xl border p-6 flex flex-col items-center justify-center text-center gap-3 ${palette}`}>
      <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-white dark:bg-slate-900 shadow-sm">
        <RefreshCw className="h-5 w-5 animate-spin" />
        <Sparkles className="h-3 w-3 absolute -top-1 -end-1 text-amber-500 animate-pulse" />
      </div>
      <div className="space-y-1">
        <div className="text-sm font-bold">{title}</div>
        {subtitle && <div className="text-xs opacity-80">{subtitle}</div>}
      </div>
    </div>
  );
}
