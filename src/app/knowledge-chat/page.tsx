'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n/context';
import AgentChatInterface from '@/components/agents/AgentChatInterface';
import { MessageSquareText, ShieldCheck, Sparkles } from 'lucide-react';

export default function KnowledgeChatPage() {
  const { language } = useI18n();
  const isArabic = language === 'ar';

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-md shadow-emerald-700/20">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {isArabic ? 'دردشة المعرفة' : 'Knowledge Chat'}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                  <Sparkles className="h-3 w-3" />
                  {isArabic ? 'مساعد عام' : 'General AI'}
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                {isArabic
                  ? 'اسأل أي سؤال جامعي أو بحثي أو أكاديمي خارج الوكلاء المتخصصين — محمي بضوابط الجامعة.'
                  : 'Ask any general university, research, writing, or study question outside the specialized agents — protected by university guardrails.'}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 shrink-0">
            <ShieldCheck className="h-4 w-4" />
            <span>{isArabic ? 'محادثة محمية بضوابط الأمان' : 'Protected by Guardrails'}</span>
          </div>
        </div>
      </div>

      {/* Live AI Chat Interface */}
      <AgentChatInterface
        agentType="knowledge"
        agentNameAr="دردشة المعرفة الجامعية"
        agentNameEn="Knowledge Chat"
        agentRoleAr="مساعد معرفي وبحثي عام بجامعة الواحة"
        agentRoleEn="General University & Research AI Assistant"
        initialGreetingAr="مرحباً بك في دردشة المعرفة! اسألني أي سؤال جامعي أو بحثي أو تقني، وسأساعدك بإجابات واضحة وموثوقة محمية بضوابط الأمان الجامعية."
        initialGreetingEn="Welcome to Knowledge Chat! Ask me any university, research, writing, or technical question and I will provide clear, grounded answers protected by university guardrails."
        accentColor="emerald"
        suggestedPromptsAr={[
          'اشرح لي الفرق بين البحث الكمي والنوعي والمختلط بأمثلة عملية.',
          'كيف أختار مشكلة بحثية قوية وقابلة للنشر في رسالة الماجستير؟',
          'لخّص لي خطوات كتابة الورقة العلمية وفق تنسيق الجامعة.',
          'ما أفضل أدوات التحليل الإحصائي المناسبة لبيانات الاستبيانات؟',
        ]}
        suggestedPromptsEn={[
          'Explain the difference between quantitative, qualitative, and mixed-methods research.',
          'How do I choose a strong, publishable research topic for my thesis?',
          'Summarize the steps to format a university research paper for submission.',
          'What are the best statistical methods for analyzing survey results?',
        ]}
      />
    </div>
  );
}
