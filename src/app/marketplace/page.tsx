'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { useAuth } from '@/lib/auth/context';
import { 
  MarketplaceAgent, 
  AgentLifecycleStage, 
  DepartmentKey, 
  LanguageSupport, 
  INITIAL_MARKETPLACE_AGENTS 
} from '@/lib/marketplace/data';
import AgentChatInterface from '@/components/agents/AgentChatInterface';
import {
  Search,
  Filter,
  Layers,
  Sparkles,
  ShieldCheck,
  Star,
  Clock,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Play,
  ArrowRight,
  BookOpen,
  Building2,
  Globe,
  SlidersHorizontal,
  ChevronRight,
  X,
  History,
  Info,
  Check
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function MarketplacePage() {
  const { language } = useI18n();
  const { user } = useAuth();
  const isArabic = language === 'ar';

  const router = useRouter();
  const [agents, setAgents] = useState<MarketplaceAgent[]>(INITIAL_MARKETPLACE_AGENTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [selectedLang, setSelectedLang] = useState<string>('all');
  const [selectedStage, setSelectedStage] = useState<string>('all');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [quickTab, setQuickTab] = useState<'all' | 'favorites' | 'most_used' | 'arabic' | 'bilingual' | 'approved'>('all');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [pinConfirmAgent, setPinConfirmAgent] = useState<MarketplaceAgent | null>(null);
  const [pinnedAgentCount, setPinnedAgentCount] = useState(0);

  useEffect(() => {
    const syncCount = () => {
      try {
        const list = JSON.parse(localStorage.getItem('alwaha_sidebar_agents') || '[]');
        setPinnedAgentCount(Array.isArray(list) ? list.length : 0);
      } catch {
        setPinnedAgentCount(0);
      }
    };
    syncCount();
    window.addEventListener('alwaha-sidebar-agents-changed', syncCount);
    return () => window.removeEventListener('alwaha-sidebar-agents-changed', syncCount);
  }, []);
  const [activeProjectTitle, setActiveProjectTitle] = useState<string>('Active Research Project');
  const [activeProjectContext, setActiveProjectContext] = useState<string>('');
  const [projectAttachedMode, setProjectAttachedMode] = useState(false);

  useEffect(() => {
    fetch('/api/research-projects', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d.projects?.length > 0) {
          const savedId = typeof window !== 'undefined' ? localStorage.getItem('alwaha_active_project_id') : null;
          const proj = d.projects.find((p: any) => p.id === savedId) || d.projects[0];
          setActiveProjectTitle(proj.title);
          const ctxParts = [
            `Active Research Project: ${proj.title}`,
            proj.researchField ? `Field: ${proj.researchField}` : '',
            proj.academicLevel ? `Level: ${proj.academicLevel}` : '',
            proj.guideName ? `Guide: ${proj.guideName}` : '',
            proj.description ? `Notes/Idea: ${proj.description}` : '',
            proj.proposal?.problemStatement ? `Problem Statement: ${proj.proposal.problemStatement}` : '',
          ].filter(Boolean);
          setActiveProjectContext(ctxParts.join('\n'));
        }
      })
      .catch(() => {});
  }, []);

  const toggleCompare = (agentId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(agentId)) return prev.filter((id) => id !== agentId);
      if (prev.length >= 2) return [prev[1], agentId];
      return [...prev, agentId];
    });
  };

  const handleAddToActiveProject = (agent: MarketplaceAgent) => {
    try {
      const key = 'alwaha_project_agents';
      const existing = JSON.parse(localStorage.getItem(key) || '[]');
      if (!existing.includes(agent.id)) {
        localStorage.setItem(key, JSON.stringify([...existing, agent.id]));
      }
      const pinned = JSON.parse(localStorage.getItem('alwaha_sidebar_agents') || '[]');
      if (Array.isArray(pinned) && pinned.some((p: any) => p.id === agent.id)) {
        router.push(`/agents/marketplace/${agent.id}`);
        return;
      }
    } catch {}
    setPinConfirmAgent(agent);
  };

  const confirmOpenAgent = (addToSidebar: boolean) => {
    if (!pinConfirmAgent) return;
    if (addToSidebar) {
      try {
        const pinned = JSON.parse(localStorage.getItem('alwaha_sidebar_agents') || '[]');
        if (!pinned.some((p: any) => p.id === pinConfirmAgent.id)) {
          const next = [
            ...pinned,
            {
              id: pinConfirmAgent.id,
              label: pinConfirmAgent.titleEn,
              labelAr: pinConfirmAgent.titleAr,
              badge: `Agent ${5 + pinned.length}`,
            },
          ];
          localStorage.setItem('alwaha_sidebar_agents', JSON.stringify(next));
          window.dispatchEvent(new Event('alwaha-sidebar-agents-changed'));
        }
      } catch {}
    }
    const targetId = pinConfirmAgent.id;
    setPinConfirmAgent(null);
    router.push(`/agents/marketplace/${targetId}`);
  };

  // Load saved favorites from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('alwaha_marketplace_favorites');
      if (saved) setFavoriteIds(JSON.parse(saved));
    } catch {}
  }, []);

  const toggleFavorite = (agentId: string, title: string) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(agentId);
      const next = exists ? prev.filter((id) => id !== agentId) : [...prev, agentId];
      try {
        localStorage.setItem('alwaha_marketplace_favorites', JSON.stringify(next));
      } catch {}
      setActionSuccessMsg(
        exists
          ? isArabic ? `تمت إزالة "${title}" من المفضلة` : `Removed "${title}" from Favorites`
          : isArabic ? `تم حفظ "${title}" في المفضلة` : `Saved "${title}" to Favorites`
      );
      setTimeout(() => setActionSuccessMsg(null), 2200);
      return next;
    });
  };
  
  // Modals & Action States
  const [selectedAgent, setSelectedAgent] = useState<MarketplaceAgent | null>(null);
  const [showVersionHistoryModal, setShowVersionHistoryModal] = useState<MarketplaceAgent | null>(null);
  const [liveTestAgent, setLiveTestAgent] = useState<MarketplaceAgent | null>(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Departments list for filter
  const departments = [
    { key: 'all', labelAr: 'كافة الكليات والأقسام', labelEn: 'All Departments' },
    { key: 'engineering', labelAr: 'كلية الحوسبة والهندسة', labelEn: 'Computing & Engineering' },
    { key: 'medicine', labelAr: 'كلية الطب والعلوم الصحية', labelEn: 'Medicine & Health Sciences' },
    { key: 'business', labelAr: 'كلية إدارة الأعمال', labelEn: 'Business Administration' },
    { key: 'humanities', labelAr: 'كلية العلوم الإنسانية', labelEn: 'Humanities & Social Sciences' },
  ];

  const languages = [
    { key: 'all', labelAr: 'جميع اللغات', labelEn: 'All Languages' },
    { key: 'arabic', labelAr: 'عربي فقط', labelEn: 'Arabic Only' },
    { key: 'bilingual', labelAr: 'ثنائي اللغة (عربي/إنجليزي)', labelEn: 'Bilingual (AR/EN)' },
    { key: 'english', labelAr: 'إنجليزي فقط', labelEn: 'English Only' },
  ];

  const stages: { key: string; labelAr: string; labelEn: string; color: string }[] = [
    { key: 'all', labelAr: 'جميع حالات الحوكمة', labelEn: 'All Lifecycle States', color: 'bg-slate-100 text-slate-700' },
    { key: 'Active Production', labelAr: 'معتمد للإنتاج الأكاديمي', labelEn: 'Active Production', color: 'bg-emerald-100 text-emerald-800' },
    { key: 'Under Review', labelAr: 'قيد المراجعة والاعتماد', labelEn: 'Under Review', color: 'bg-amber-100 text-amber-800' },
    { key: 'Draft', labelAr: 'مسودة قيد التطوير', labelEn: 'Draft Lab', color: 'bg-teal-100 text-teal-800' },
    { key: 'Deprecated', labelAr: 'إصدار قديم (مجدول للتقاعد)', labelEn: 'Deprecated (30-day notice)', color: 'bg-rose-100 text-rose-800' },
  ];

  // Fetch updated agents
  const refreshAgents = async () => {
    try {
      const res = await fetch('/api/marketplace');
      const data = await res.json();
      if (data.success && data.agents) {
        setAgents(data.agents);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    refreshAgents();
  }, []);

  // Filtered agents
  const filteredAgents = useMemo(() => {
    const list = agents.filter((agent) => {
      if ((onlyFavorites || quickTab === 'favorites') && !favoriteIds.includes(agent.id)) return false;
      if (quickTab === 'arabic' && agent.language !== 'arabic') return false;
      if (quickTab === 'bilingual' && agent.language !== 'bilingual') return false;
      if (quickTab === 'approved' && agent.stage !== 'Active Production') return false;
      if (selectedDept !== 'all' && agent.department !== selectedDept) return false;
      if (selectedLang !== 'all' && agent.language !== selectedLang) return false;
      if (selectedStage !== 'all' && agent.stage !== selectedStage) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = agent.titleAr.toLowerCase().includes(q) || agent.titleEn.toLowerCase().includes(q);
        const matchDesc = agent.descriptionAr.toLowerCase().includes(q) || agent.descriptionEn.toLowerCase().includes(q);
        const matchTags = agent.tags.some(t => t.toLowerCase().includes(q));
        const matchOwner = agent.ownerNameAr.toLowerCase().includes(q) || agent.ownerNameEn.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchTags && !matchOwner) return false;
      }
      return true;
    });
    if (quickTab === 'most_used') {
      return [...list].sort((a, b) => b.totalExecutions - a.totalExecutions);
    }
    return list;
  }, [agents, onlyFavorites, quickTab, favoriteIds, selectedDept, selectedLang, selectedStage, searchQuery]);

  // Rollback version handler (ALW-502)
  const handleRollback = async (agentId: string, targetVersion: string) => {
    setIsProcessing(true);
    try {
      const res = await fetch('/api/marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'rollback',
          agentId,
          targetVersion,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setActionSuccessMsg(
          isArabic 
            ? `تم بنجاح التراجع عن التحديث واستعادة الإصدار ${targetVersion} للوكيل!`
            : `Successfully rolled back to version ${targetVersion}!`
        );
        await refreshAgents();
        setShowVersionHistoryModal(null);
        if (selectedAgent && selectedAgent.id === agentId) {
          setSelectedAgent(data.agent);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
      setTimeout(() => setActionSuccessMsg(null), 5000);
    }
  };

  // Fork Agent to Sandbox handler
  const handleForkAgent = async (agent: MarketplaceAgent) => {
    setIsProcessing(true);
    try {
      const res = await fetch('/api/marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'fork',
          agentId: agent.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setActionSuccessMsg(
          isArabic
            ? `تم استنساخ مخطط الوكيل '${agent.titleAr}' إلى مختبرك الشخصي بنجاح!`
            : `Successfully cloned '${agent.titleEn}' blueprint into your personal sandbox!`
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
      setTimeout(() => setActionSuccessMsg(null), 5000);
    }
  };

  const getStageBadge = (stage: AgentLifecycleStage) => {
    switch (stage) {
      case 'Active Production':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isArabic ? 'إنتاج أكاديمي معتمد' : 'Active Production'}
          </span>
        );
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3.5 h-3.5" />
            {isArabic ? 'قيد المراجعة والاعتماد' : 'Under Review'}
          </span>
        );
      case 'Draft':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-400 border border-teal-200 dark:border-teal-800">
            <GitBranch className="w-3.5 h-3.5" />
            {isArabic ? 'مسودة مختبر' : 'Draft Lab'}
          </span>
        );
      case 'Deprecated':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
            <AlertTriangle className="w-3.5 h-3.5" />
            {isArabic ? 'إصدار قديم (إشعار 30 يوم)' : 'Deprecated (30d Notice)'}
          </span>
        );
      case 'Retired':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
            {isArabic ? 'متقاعد' : 'Retired'}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Hero Banner with University Identity */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 text-white border-b border-emerald-900/50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                <span>{isArabic ? 'مستودع الوكلاء الأكاديمي المعتمد - جامعة الواحة' : 'Al-Waha Institutional Agent Repository'}</span>
                <span className="bg-emerald-400/30 px-1.5 py-0.5 rounded text-[10px]">Epic 5</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                {isArabic ? 'سوق الوكلاء الذكية ومنظومة الحوكمة' : 'Enterprise Agent Marketplace & Governance'}
              </h1>
              <p className="text-emerald-100/90 text-sm sm:text-base max-w-2xl leading-relaxed">
                {isArabic
                  ? 'اكتشف، واختبر، واستنسخ الوكلاء الأكاديميين المعتمدين والمفحوصين أمنياً على مستوى الكليات. دورة حياة كاملة مع تحكم في الإصدارات وإمكانية التراجع الفوري.'
                  : 'Discover, test, and fork vetted institutional AI agents across departments. Strict version control, security audit badges, and 1-click rollback.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/student/sandbox"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm bg-white text-emerald-900 hover:bg-emerald-50 transition shadow-sm"
              >
                <GitBranch className="w-4 h-4 text-emerald-700" />
                <span>{isArabic ? 'بناء وكيل جديد في المختبر' : 'Build Agent in Sandbox'}</span>
              </Link>
              {compareIds.length === 2 && (
                <button
                  onClick={() => setShowCompareModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm bg-emerald-600 text-white hover:bg-emerald-500 transition shadow-sm"
                >
                  <GitBranch className="w-4 h-4" />
                  <span>{isArabic ? 'مقارنة الوكيلين (2)' : 'Compare Selected (2)'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Metrics Stats Bar (#4) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-emerald-700/50">
            <div className="bg-emerald-900/40 backdrop-blur-sm rounded-xl p-3.5 border border-emerald-700/40">
              <span className="text-xs text-emerald-200/80 block">{isArabic ? 'الوكلاء المعتمدون' : 'Approved Agents'}</span>
              <span className="text-2xl font-bold text-white mt-1 block">
                {agents.filter(a => a.stage === 'Active Production').length}
              </span>
            </div>
            <div className="bg-emerald-900/40 backdrop-blur-sm rounded-xl p-3.5 border border-emerald-700/40">
              <span className="text-xs text-emerald-200/80 block">{isArabic ? 'إجمالي الاستخدام الجامعي' : 'Total Campus Uses'}</span>
              <span className="text-2xl font-bold text-white mt-1 block">
                {agents.reduce((acc, curr) => acc + curr.totalExecutions, 0).toLocaleString()}
              </span>
            </div>
            <div className="bg-emerald-900/40 backdrop-blur-sm rounded-xl p-3.5 border border-emerald-700/40">
              <span className="text-xs text-emerald-200/80 block">{isArabic ? 'دعم العربية وثنائي اللغة' : 'Arabic / Bilingual Ready'}</span>
              <span className="text-2xl font-bold text-emerald-300 mt-1 block">
                {agents.filter(a => a.language === 'arabic' || a.language === 'bilingual').length}
              </span>
            </div>
            <div className="bg-emerald-900/40 backdrop-blur-sm rounded-xl p-3.5 border border-emerald-700/40">
              <span className="text-xs text-emerald-200/80 block">{isArabic ? 'قيد المراجعة' : 'Under Review'}</span>
              <span className="text-2xl font-bold text-amber-300 mt-1 block">
                {agents.filter(a => a.stage === 'Under Review').length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Success Alert Banner */}
        {actionSuccessMsg && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-center justify-between shadow-sm animate-fade-in">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <p className="text-sm font-semibold">{actionSuccessMsg}</p>
            </div>
            <button onClick={() => setActionSuccessMsg(null)} className="text-emerald-600 hover:text-emerald-800">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Deprecation Warning Banner if any deprecated agents are visible */}
        {agents.some(a => a.stage === 'Deprecated') && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-start gap-3 shadow-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm space-y-1">
              <p className="font-semibold">
                {isArabic ? 'تنبيه حوكمة: توجد وكلاء مجدولة للإحالة إلى التقاعد خلال 30 يوماً' : 'Governance Notice: Legacy agents scheduled for retirement within 30 days'}
              </p>
              <p className="text-amber-800/90 dark:text-amber-300/80 text-xs leading-relaxed">
                {isArabic
                  ? 'وفق متطلبات ALW-502، يتم إشعار الباحثين قبل إيقاف أي وكيل رسمي برابط مباشر للبديل المعتمد لضمان استمرارية المشاريع دون انقطاع.'
                  : 'In compliance with ALW-502, researchers receive a 30-day notice with direct migration paths to verified alternatives before agent deactivation.'}
              </p>
            </div>
          </div>
        )}

        {/* Search & Filter Toolbar (ALW-501) */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-700/80 space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            {/* Search Bar */}
            <div className="relative flex-1">
              <Search className={`absolute top-3 ${isArabic ? 'right-3.5' : 'left-3.5'} w-4 h-4 text-slate-400`} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isArabic
                    ? 'ابحث باسم الوكيل، الكلية، اسم المشرف، الكلمات المفتاحية...'
                    : 'Search by agent title, faculty creator, keywords, tags...'
                }
                className={`w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition ${
                  isArabic ? 'pr-10 pl-4' : 'pl-10 pr-4'
                }`}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className={`absolute top-3 ${isArabic ? 'left-3' : 'right-3'} text-slate-400 hover:text-slate-600`}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Department Filter */}
            <div className="w-full md:w-64">
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 py-2.5 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
              >
                {departments.map((d) => (
                  <option key={d.key} value={d.key}>
                    {isArabic ? d.labelAr : d.labelEn}
                  </option>
                ))}
              </select>
            </div>

            {/* Language Filter */}
            <div className="w-full md:w-56">
              <select
                value={selectedLang}
                onChange={(e) => setSelectedLang(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 py-2.5 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
              >
                {languages.map((l) => (
                  <option key={l.key} value={l.key}>
                    {isArabic ? l.labelAr : l.labelEn}
                  </option>
                ))}
              </select>
            </div>

            {/* Lifecycle Stage Filter */}
            <div className="w-full md:w-56">
              <select
                value={selectedStage}
                onChange={(e) => setSelectedStage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 py-2.5 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
              >
                {stages.map((s) => (
                  <option key={s.key} value={s.key}>
                    {isArabic ? s.labelAr : s.labelEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Filter Tabs (#3) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'all' as const, label: isArabic ? 'الكل' : 'All' },
                { key: 'favorites' as const, label: isArabic ? `المفضلة (${favoriteIds.length})` : `Favorites (${favoriteIds.length})` },
                { key: 'most_used' as const, label: isArabic ? 'الأكثر استخداماً' : 'Most Used' },
                { key: 'arabic' as const, label: isArabic ? 'عربي أولاً' : 'Arabic First' },
                { key: 'bilingual' as const, label: isArabic ? 'ثنائي اللغة' : 'Bilingual' },
                { key: 'approved' as const, label: isArabic ? 'معتمد فقط' : 'Approved Only' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setQuickTab(tab.key);
                    setOnlyFavorites(tab.key === 'favorites');
                  }}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold border transition ${
                    quickTab === tab.key
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500'
                  }`}
                >
                  {tab.key === 'favorites' && <Star className={`w-3 h-3 ${quickTab === 'favorites' ? 'fill-white text-white' : 'text-amber-500 fill-amber-400'}`} />}
                  <span>{tab.label}</span>
                </button>
              ))}
              <span className="ms-2">{isArabic ? 'النتائج:' : 'Showing:'} <strong className="text-slate-800 dark:text-slate-200">{filteredAgents.length}</strong></span>
            </div>
            {(onlyFavorites || quickTab !== 'all' || selectedDept !== 'all' || selectedLang !== 'all' || selectedStage !== 'all' || searchQuery) && (
              <button
                onClick={() => {
                  setSelectedDept('all');
                  setSelectedLang('all');
                  setSelectedStage('all');
                  setSearchQuery('');
                }}
                className="text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 font-medium ms-2"
              >
                <X className="w-3 h-3" />
                {isArabic ? 'إعادة ضبط التصفية' : 'Reset all filters'}
              </button>
            )}
          </div>
        </div>

        {/* Agents Grid (ALW-501) */}
        {filteredAgents.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-12 text-center border border-slate-200 dark:border-slate-700">
            <Layers className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">
              {isArabic ? 'لا توجد نتائج مطابقة' : 'No matching agents found'}
            </h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              {isArabic
                ? 'جرّب تعديل معايير البحث أو اختيار كلية ولغة مختلفة لاستكشاف الوكلاء.'
                : 'Try adjusting your search query or removing department and language filters.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAgents.map((agent) => (
              <div
                key={agent.id}
                className={`bg-white dark:bg-slate-800 rounded-2xl border transition hover:shadow-lg flex flex-col justify-between overflow-hidden relative ${
                  agent.stage === 'Deprecated'
                    ? 'border-rose-200 dark:border-rose-900/60 ring-1 ring-rose-500/20'
                    : 'border-slate-200/90 dark:border-slate-700/80 hover:border-emerald-500/50'
                }`}
              >
                {/* Deprecation Top Banner if applicable */}
                {agent.stage === 'Deprecated' && (
                  <div className="bg-rose-500 text-white text-[11px] font-semibold py-1 px-4 text-center flex items-center justify-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>
                      {isArabic
                        ? `مجدول للإحالة للتقاعد: ${agent.deprecationNotice?.retiredAfterDate}`
                        : `Retiring on: ${agent.deprecationNotice?.retiredAfterDate}`}
                    </span>
                  </div>
                )}

                <div className="p-6 space-y-4">
                  {/* Department & Lifecycle Header */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-emerald-800 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-100 dark:border-emerald-900/50 truncate max-w-[160px]">
                      {isArabic ? agent.departmentAr : agent.departmentEn}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {getStageBadge(agent.stage)}
                      <button
                        type="button"
                        onClick={() => toggleFavorite(agent.id, isArabic ? agent.titleAr : agent.titleEn)}
                        title={favoriteIds.includes(agent.id) ? 'Remove from Favorites' : 'Save to Favorites'}
                        className={`rounded-lg p-1.5 border transition ${
                          favoriteIds.includes(agent.id)
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-amber-500'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${favoriteIds.includes(agent.id) ? 'fill-amber-400 text-amber-500' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Title & Tagline */}
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-600 transition leading-snug">
                      {isArabic ? agent.titleAr : agent.titleEn}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {isArabic ? agent.taglineAr : agent.taglineEn}
                    </p>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5">
                    {agent.tags.slice(0, 3).map((tag, i) => (
                      <span
                        key={i}
                        className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300"
                      >
                        #{tag}
                      </span>
                    ))}
                    {agent.tags.length > 3 && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded text-slate-400">
                        +{agent.tags.length - 3}
                      </span>
                    )}
                  </div>

                  {/* Creator & Version */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                        {isArabic ? agent.ownerNameAr : agent.ownerNameEn}
                      </span>
                      <span className="text-[10px] text-slate-400 block truncate max-w-[150px]">
                        {isArabic ? agent.ownerRoleAr : agent.ownerRoleEn}
                      </span>
                    </div>
                    <div className="text-end">
                      <span className="inline-block px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-mono text-[11px] font-bold">
                        {agent.currentVersion}
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        {agent.versionHistory.length} {isArabic ? 'إصدارات' : 'versions'}
                      </span>
                    </div>
                  </div>

                  {/* Rating & Stats Bar */}
                  <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/60 rounded-xl p-2.5 text-xs">
                    <div className="flex items-center gap-1.5 text-amber-500 font-bold">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <span>{agent.rating}</span>
                      <span className="text-slate-400 font-normal text-[11px]">({agent.reviewCount})</span>
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 text-[11px]">
                      <span>{agent.totalExecutions.toLocaleString()} {isArabic ? 'عملية' : 'runs'}</span>
                    </div>
                    <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 text-[11px] font-medium">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{isArabic ? 'مفحوص أمنياً' : 'Audited'}</span>
                    </div>
                  </div>
                </div>

                {/* Card Action Footer (#5 Use in Project + #6 Compare) */}
                <div className="p-4 bg-slate-50/70 dark:bg-slate-850 border-t border-slate-100 dark:border-slate-700/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedAgent(agent)}
                      className="flex-1 text-center py-2 px-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 transition"
                    >
                      {isArabic ? 'التفاصيل' : 'Details'}
                    </button>

                    <button
                      onClick={() => handleAddToActiveProject(agent)}
                      className="flex-1 text-center py-2 px-2.5 rounded-xl text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800 transition"
                    >
                      {isArabic ? 'استخدام في مشروعي' : 'Use in Project'}
                    </button>

                    <button
                      onClick={() => {
                        setProjectAttachedMode(false);
                        setLiveTestAgent(agent);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 shadow-sm transition"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{isArabic ? 'تجربة سريعة' : 'Test Run'}</span>
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={compareIds.includes(agent.id)}
                        onChange={() => toggleCompare(agent.id)}
                        className="accent-emerald-700 rounded"
                      />
                      <span>{isArabic ? 'مقارنة جنباً إلى جنب' : 'Compare side-by-side'}</span>
                    </label>
                    {compareIds.length === 2 && compareIds.includes(agent.id) && (
                      <button
                        type="button"
                        onClick={() => setShowCompareModal(true)}
                        className="text-[11px] font-bold text-emerald-700 hover:underline"
                      >
                        {isArabic ? 'عرض المقارنة' : 'Open comparison'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* DETAIL & GOVERNANCE MODAL (ALW-501 & ALW-502) */}
      {selectedAgent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-slate-850 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden my-8">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-emerald-800 to-teal-900 text-white p-6 relative">
              <button
                onClick={() => setSelectedAgent(null)}
                className="absolute top-5 end-5 text-white/70 hover:text-white p-1 rounded-lg bg-black/20"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs bg-emerald-500/30 border border-emerald-400/30 text-emerald-100 px-2.5 py-0.5 rounded-full font-medium">
                  {isArabic ? selectedAgent.departmentAr : selectedAgent.departmentEn}
                </span>
                <span className="text-xs bg-white/20 text-white px-2 py-0.5 rounded-full font-mono font-bold">
                  {selectedAgent.currentVersion}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold">
                {isArabic ? selectedAgent.titleAr : selectedAgent.titleEn}
              </h2>
              <p className="text-emerald-100 text-xs sm:text-sm mt-1">
                {isArabic ? selectedAgent.taglineAr : selectedAgent.taglineEn}
              </p>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto text-sm text-slate-700 dark:text-slate-300">
              {/* Deprecation alert inside modal */}
              {selectedAgent.stage === 'Deprecated' && selectedAgent.deprecationNotice && (
                <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>{isArabic ? 'إشعار إحالة إلى التقاعد' : 'Deprecation Notice'}</span>
                  </div>
                  <p className="text-xs leading-relaxed">
                    {isArabic ? selectedAgent.deprecationNotice.reasonAr : selectedAgent.deprecationNotice.reasonEn}
                  </p>
                  <div className="text-xs font-semibold pt-1">
                    {isArabic ? 'البديل الموصى به:' : 'Recommended Alternative:'}{' '}
                    <span className="underline">{selectedAgent.deprecationNotice.recommendedAlternativeTitle}</span>
                  </div>
                </div>
              )}

              {/* Description */}
              <div>
                <h4 className="font-bold text-slate-900 dark:text-slate-100 mb-1.5">
                  {isArabic ? 'نبذة عن الوكيل والمهام الأكاديمية' : 'Agent Overview & Scope'}
                </h4>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {isArabic ? selectedAgent.descriptionAr : selectedAgent.descriptionEn}
                </p>
              </div>

              {/* Governance & Compliance Metadata Matrix */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">{isArabic ? 'المشرف المسؤول' : 'Principal Creator'}</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100 mt-0.5 block">
                    {isArabic ? selectedAgent.ownerNameAr : selectedAgent.ownerNameEn}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {isArabic ? selectedAgent.ownerRoleAr : selectedAgent.ownerRoleEn}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">{isArabic ? 'حالة الحوكمة' : 'Governance Stage'}</span>
                  <div className="mt-1">{getStageBadge(selectedAgent.stage)}</div>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">{isArabic ? 'آخر تدقيق أمني' : 'Security Audit'}</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400 mt-1 block flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {selectedAgent.securityAuditDate}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">{isArabic ? 'السيادة والامتثال' : 'Sovereignty'}</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 mt-1 block">
                    {selectedAgent.complianceLevel}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">{isArabic ? 'دعم اللغات' : 'Language Support'}</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 mt-1 block capitalize">
                    {selectedAgent.language}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">{isArabic ? 'التقييم الأكاديمي' : 'Rating & Runs'}</span>
                  <span className="font-semibold text-amber-600 mt-1 block">
                    ★ {selectedAgent.rating} ({selectedAgent.totalExecutions} {isArabic ? 'تشغيل' : 'runs'})
                  </span>
                </div>
              </div>

              {/* Sample Prompts */}
              <div>
                <h4 className="font-bold text-slate-900 dark:text-slate-100 mb-2">
                  {isArabic ? 'أمثلة مطالبات سريعة جاهزة للاختبار' : 'Sample Prompts'}
                </h4>
                <div className="space-y-2">
                  {(isArabic ? selectedAgent.samplePromptsAr : selectedAgent.samplePromptsEn).map((prompt, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5"
                    >
                      <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{prompt}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => {
                  setShowVersionHistoryModal(selectedAgent);
                }}
                className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 transition"
              >
                <History className="w-4 h-4" />
                <span>{isArabic ? 'سجل الإصدارات والتراجع (Rollback)' : 'Version History & Rollback'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleForkAgent(selectedAgent)}
                  disabled={isProcessing}
                  className="inline-flex items-center gap-1.5 py-2 px-3.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 transition"
                >
                  <GitBranch className="w-4 h-4 text-emerald-600" />
                  <span>{isArabic ? 'استنساخ إلى مختبري' : 'Fork to Sandbox'}</span>
                </button>

                <button
                  onClick={() => {
                    const agent = selectedAgent;
                    setSelectedAgent(null);
                    setLiveTestAgent(agent);
                  }}
                  className="inline-flex items-center gap-1.5 py-2 px-4 rounded-xl text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 shadow-sm transition"
                >
                  <Play className="w-4 h-4" />
                  <span>{isArabic ? 'تشغيل واختبار الوكيل' : 'Run Live Agent'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VERSION HISTORY & 1-CLICK ROLLBACK MODAL (ALW-502) */}
      {showVersionHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-slate-850 rounded-2xl max-w-xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="font-bold text-base">
                    {isArabic ? 'حوكمة الإصدارات وخاصية التراجع الفوري' : 'Agent Versioning & 1-Click Rollback'}
                  </h3>
                  <span className="text-xs text-slate-400">
                    {isArabic ? showVersionHistoryModal.titleAr : showVersionHistoryModal.titleEn}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowVersionHistoryModal(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {isArabic
                  ? 'يتيح نظام الحوكمة في جامعة الواحة مقارنة نتائج اختبارات الانحدار (Regression Tests) واستعادة أي إصدار سابق بضغطة زر واحدة لحماية أبحاث الطلبة من التراجع غير المقصود.'
                  : 'Enables instant 1-click rollback to any vetted earlier version with historical regression test scores.'}
              </p>

              <div className="space-y-3">
                {showVersionHistoryModal.versionHistory.map((ver, idx) => (
                  <div
                    key={ver.version}
                    className={`p-4 rounded-xl border transition ${
                      ver.isCurrent
                        ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/20'
                        : 'border-slate-200 dark:border-slate-750 bg-white dark:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">
                          {ver.version}
                        </span>
                        {ver.isCurrent && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white">
                            {isArabic ? 'الإصدار النشط حالياً' : 'Current Active'}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400 font-mono">{ver.releaseDate}</span>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 mb-3 leading-relaxed">
                      {isArabic ? ver.changelogAr : ver.changelogEn}
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>
                          {isArabic ? 'اختبار الانحدار:' : 'Regression Score:'}{' '}
                          <strong className="text-emerald-700 dark:text-emerald-400">{ver.regressionTestScore}%</strong>
                        </span>
                      </div>

                      {!ver.isCurrent && (
                        <button
                          onClick={() => handleRollback(showVersionHistoryModal.id, ver.version)}
                          disabled={isProcessing}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-800 transition"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{isArabic ? `تراجع إلى ${ver.version}` : `Rollback to ${ver.version}`}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-end">
              <button
                onClick={() => setShowVersionHistoryModal(null)}
                className="py-2 px-4 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                {isArabic ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LIVE TEST AGENT MODAL (Interactive Chatbot Powered by Fanar) */}
      {liveTestAgent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-hidden">
          <div className="bg-white dark:bg-slate-850 rounded-2xl max-w-4xl w-full h-[85vh] border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-emerald-800 to-teal-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-white font-bold">
                  <Play className="w-4 h-4 fill-white" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-base">
                      {isArabic ? liveTestAgent.titleAr : liveTestAgent.titleEn}
                    </h3>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/20">
                      {liveTestAgent.currentVersion}
                    </span>
                    {projectAttachedMode && (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-400/30 border border-emerald-300/40 text-emerald-50">
                        {isArabic ? `مرتبط بـ: ${activeProjectTitle}` : `Project Attached: ${activeProjectTitle}`}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-emerald-100">
                    {projectAttachedMode
                      ? (isArabic ? 'يعمل الآن باستخدام سياق مشروعك النشط مباشرة' : 'Running with your active project context attached · Powered by Gemini 3.5 Flash-Lite')
                      : (isArabic ? 'بيئة تشغيل واختبار مباشرة مدعومة بالذكاء الاصطناعي' : 'Live interactive execution powered by Gemini 3.5 Flash-Lite')}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setLiveTestAgent(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg bg-black/20"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Chatbot Interface Body */}
            <div className="flex-1 p-4 overflow-hidden">
              <AgentChatInterface
                agentType="custom"
                agentId={liveTestAgent.id}
                agentNameAr={liveTestAgent.titleAr}
                agentNameEn={liveTestAgent.titleEn}
                agentRoleAr={liveTestAgent.ownerRoleAr}
                agentRoleEn={liveTestAgent.ownerRoleEn}
                initialGreetingAr={`مرحباً بك! أنا ${liveTestAgent.titleAr}، جاهز لمساعدتك في أبحاثك الأكاديمية تحت معايير جامعة الواحة.`}
                initialGreetingEn={
                  projectAttachedMode
                    ? `Ready! I am ${liveTestAgent.titleEn}, now connected to your active project: "${activeProjectTitle}". Ask me anything about your research!`
                    : `Welcome! I am ${liveTestAgent.titleEn}, ready to assist your academic research under Al-Waha governance standards.`
                }
                suggestedPromptsAr={liveTestAgent.samplePromptsAr}
                suggestedPromptsEn={liveTestAgent.samplePromptsEn}
                currentContext={projectAttachedMode ? activeProjectContext : undefined}
                accentColor="emerald"
              />
            </div>
          </div>
        </div>
      )}
      {/* PIN TO SIDEBAR AS AGENT 5+ CONFIRMATION MODAL */}
      {pinConfirmAgent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-850 rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {isArabic ? `إضافة الوكيل كـ Agent ${5 + pinnedAgentCount}؟` : `Add to Sidebar as Agent ${5 + pinnedAgentCount}?`}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {isArabic
                    ? `هل ترغب في تثبيت "${pinConfirmAgent.titleAr}" في القائمة الجانبية بجانب الوكلاء 1–4 لسهولة الوصول؟`
                    : `Would you like to pin "${pinConfirmAgent.titleEn}" in your sidebar right below Agent 4 for quick access?`}
                </p>
              </div>
              <button onClick={() => setPinConfirmAgent(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                onClick={() => confirmOpenAgent(true)}
                className="flex-1 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-xs font-bold text-white transition"
              >
                {isArabic ? `نعم، أضف كـ Agent ${5 + pinnedAgentCount} وافتح` : `Add as Agent ${5 + pinnedAgentCount} & Open`}
              </button>
              <button
                onClick={() => confirmOpenAgent(false)}
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                {isArabic ? 'فتح فقط بدون تثبيت' : 'Just Open Agent'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SIDE-BY-SIDE AGENT COMPARISON MODAL (#6) */}
      {showCompareModal && compareIds.length === 2 && (() => {
        const a = agents.find((x) => x.id === compareIds[0]);
        const b = agents.find((x) => x.id === compareIds[1]);
        if (!a || !b) return null;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
            <div className="bg-white dark:bg-slate-850 rounded-2xl max-w-3xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden my-8">
              <div className="bg-gradient-to-r from-emerald-800 to-teal-900 text-white p-5 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">{isArabic ? 'مقارنة الوكيلين جنباً إلى جنب' : 'Side-by-Side Agent Comparison'}</h3>
                  <p className="text-xs text-emerald-100/80">Compare governance, language, usage, and ownership.</p>
                </div>
                <button onClick={() => setShowCompareModal(false)} className="text-white/80 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="py-2.5 pe-4 text-start text-slate-400 uppercase text-[10px]">Attribute</th>
                      <th className="py-2.5 px-3 text-start font-bold text-emerald-800 dark:text-emerald-300">{isArabic ? a.titleAr : a.titleEn}</th>
                      <th className="py-2.5 px-3 text-start font-bold text-emerald-800 dark:text-emerald-300">{isArabic ? b.titleAr : b.titleEn}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {[
                      ['Department', a.departmentEn, b.departmentEn],
                      ['Language', a.language, b.language],
                      ['Lifecycle Stage', a.stage, b.stage],
                      ['Current Version', a.currentVersion, b.currentVersion],
                      ['Campus Runs', a.totalExecutions.toLocaleString(), b.totalExecutions.toLocaleString()],
                      ['Rating', `${a.rating} / 5.0 (${a.reviewCount})`, `${b.rating} / 5.0 (${b.reviewCount})`],
                      ['Owner', a.ownerNameEn, b.ownerNameEn],
                      ['Security Status', 'Audited · Guardrails v3', 'Audited · Guardrails v3'],
                    ].map(([label, va, vb]) => (
                      <tr key={label}>
                        <td className="py-3 pe-4 font-semibold text-slate-500">{label}</td>
                        <td className="py-3 px-3 text-slate-900 dark:text-white font-medium">{va}</td>
                        <td className="py-3 px-3 text-slate-900 dark:text-white font-medium">{vb}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
