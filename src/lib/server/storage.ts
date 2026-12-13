/**
 * Server-Side Persistent Storage Service
 * Manages Students, Research Projects, Proposals, Methodology, Datasets, Chapters & History
 */

export interface StudentProfile {
  id: string;
  studentId: string;
  email: string;
  fullName: string;
  fullNameAr: string;
  academicLevel: 'Undergraduate' | 'Masters' | 'PhD';
  department: string;
  college: string;
}

export interface StoredProposal {
  id: string;
  title: string;
  background: string;
  problemStatement: string;
  objectives: string[];
  questions: string[];
  hypotheses?: string[];
  scopeAndLimitations: string;
  expectedContribution: string;
  suggestedNextSteps?: string;
  updatedAt: string;
}

export interface StoredPublication {
  id: string;
  title: string;
  authors: string;
  year?: number;
  venue?: string;
  doi?: string;
  abstract?: string;
  url?: string;
  source: 'openalex' | 'crossref' | 'semanticscholar' | 'manual';
  notes?: string;
  savedAt: string;
}

export interface StoredMethodology {
  researchType: 'Quantitative' | 'Qualitative' | 'Mixed-Methods';
  suggestedDesign: string;
  justification: string;
  dataCollection: string;
  samplingStrategy: string;
  instruments: string;
  analysisPlan: string;
  limitations: string;
  ethicalConsiderations: string;
  updatedAt: string;
}

export interface StoredDatasetAnalysis {
  id: string;
  filename: string;
  uploadedAt: string;
  rowCount: number;
  columnCount: number;
  columns: string[];
  missingValuesSummary: Record<string, number>;
  numericalStats: Record<string, { mean: number; min: number; max: number; std: number }>;
  categoricalDistributions: Record<string, Record<string, number>>;
  aiInterpretation?: string;
}

export interface StoredThesisChapter {
  id: string;
  chapterNumber: number;
  title: string;
  content: string;
  wordCount: number;
  version: number;
  updatedAt: string;
  reviews: Array<{
    reviewedAt: string;
    feedback: string;
    suggestions: string[];
  }>;
}

export interface StoredLiteratureSynthesis {
  refinedProblemStatement: string;
  keyThemes: string[];
  researchGaps: string[];
  interestingFindings?: string[];
  paperComparisons: Array<{
    title: string;
    method: string;
    finding: string;
    limitation: string;
  }>;
  synthesisSummary: string;
  updatedAt: string;
}

export interface StoredExperimentDesign {
  track: 'software' | 'hardware';
  experimentTitle: string;
  hypothesis: string;
  setupOrArchitecture: string;
  variablesOrMetrics: string[];
  protocolSteps: string[];
  softwareSpec?: {
    stack: string;
    baselineModel: string;
    evaluationMetrics: string[];
    pseudoPipeline: string;
  };
  hardwareSpec?: {
    equipmentOrParticipants: string;
    dataCollectionMethod: string;
    safetyAndEthics: string;
  };
  updatedAt: string;
}

export interface StoredExperimentLog {
  id: string;
  trialName: string;
  track: 'software' | 'hardware';
  parametersOrConditions: string;
  observations: string;
  metricsSummary: string;
  status: 'Completed' | 'Needs Calibration';
  loggedAt: string;
}

export interface StoredResultsAnalysis {
  executiveSummary: string;
  answeredQuestions: Array<{
    question: string;
    finding: string;
    hypothesisStatus: 'Supported' | 'Partially Supported' | 'Needs More Data';
  }>;
  keyInsights: string[];
  limitations: string[];
  recommendedNextActions: string[];
  updatedAt: string;
}

export interface StoredCompiledPaper {
  reportType: 'university_paper' | 'journal_article' | 'executive_summary';
  title: string;
  abstract: string;
  sections: Array<{ heading: string; content: string }>;
  publishingReadinessScore: number;
  suggestedVenues: string[];
  updatedAt: string;
}

export interface SecurityAuditEntry {
  id: string;
  timestamp: string;
  action: string;
  actor: string;
  details: string;
  status: 'Allowed' | 'Protected' | 'Flagged';
}

export interface StoredProject {
  id: string;
  studentId: string;
  title: string;
  titleAr?: string;
  researchField: string;
  academicLevel: 'Undergraduate' | 'Masters' | 'PhD';
  preferredLanguage?: 'ar' | 'en';
  guideName?: string;
  description?: string;
  completionProgress: number;
  dataClassification: 'Restricted' | 'Internal' | 'Public';
  encryptionAtRest: boolean;
  exportRestricted: boolean;
  auditLogs: SecurityAuditEntry[];
  createdAt: string;
  updatedAt: string;
  proposal?: StoredProposal;
  publications: StoredPublication[];
  literatureSynthesis?: StoredLiteratureSynthesis;
  methodology?: StoredMethodology;
  experimentDesign?: StoredExperimentDesign;
  datasets: StoredDatasetAnalysis[];
  experimentLogs?: StoredExperimentLog[];
  resultsAnalysis?: StoredResultsAnalysis;
  compiledPaper?: StoredCompiledPaper;
  chapters: StoredThesisChapter[];
  defenseQuestions?: string[];
}

export const MOCK_STUDENT_PROFILE: StudentProfile = {
  id: 'std_alwaha_2026_01',
  studentId: 'U22104589',
  email: 'student@alwaha.ac.ae',
  fullName: 'Tariq Mansoor Al-Ketbi',
  fullNameAr: 'طارق منصور الكتبي',
  academicLevel: 'Masters',
  department: 'Computer Science & AI',
  college: 'College of Computing & Informatics (جامعة الواحة)',
};

// In-Memory Database with Pre-Seeded Academic Project
const memoryProjects: Map<string, StoredProject> = new Map();

// Initialize initial graduation / master's project
const initialProject: StoredProject = {
  id: 'proj_ai_alwaha_01',
  studentId: MOCK_STUDENT_PROFILE.id,
  title: 'Evaluating LLMs in Arabic Academic Writing & Thesis Defense in UAE Higher Education',
  titleAr: 'تقييم نماذج اللغة الكبيرة في الكتابة الأكاديمية ومناقشة الأطروحات في التعليم العالي الإماراتي',
  researchField: 'Artificial Intelligence & Higher Education',
  academicLevel: 'Masters',
  description: 'An empirical investigation into Arabic-native LLMs (Fanar, Jais) for thesis proposal generation and methodological literature review in Al-Waha University graduate programs.',
  completionProgress: 65,
  dataClassification: 'Restricted',
  encryptionAtRest: true,
  exportRestricted: true,
  auditLogs: [
    {
      id: 'aud_01',
      timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
      action: 'Document Read',
      actor: 'Maryam Al-Mazrouei (مريم المزروعي)',
      details: 'Read draft thesis chapter: Chapter 3 - Research Methodology.pdf',
      status: 'Allowed',
    },
    {
      id: 'aud_02',
      timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
      action: 'Literature RAG Query',
      actor: 'Maryam Al-Mazrouei (مريم المزروعي)',
      details: 'Crossref & OpenAlex search for Arabic LLM evaluation benchmarks (8 papers indexed)',
      status: 'Allowed',
    },
    {
      id: 'aud_03',
      timestamp: new Date(Date.now() - 3600000 * 6).toISOString(),
      action: 'Export Intercepted',
      actor: 'Maryam Al-Mazrouei (مريم المزروعي)',
      details: 'Unpublished raw survey responses export blocked: Secondary Supervisor Authorization Required',
      status: 'Protected',
    },
  ],
  createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
  updatedAt: new Date().toISOString(),
  proposal: {
    id: 'prop_01',
    title: 'Evaluating LLMs in Arabic Academic Writing & Thesis Defense in UAE Higher Education',
    background: 'With the emergence of Arabic-first foundational LLMs like Fanar and Jais, academic research workflows are undergoing transformative shifts. However, empirical studies examining syntactic fidelity, citation reliability, and hallucination containment in Arabic graduate theses remain nascent.',
    problemStatement: 'Graduate students face acute challenges in maintaining classical Modern Standard Arabic (MSA) syntactic rigor and rigorous citation formatting, while existing global LLMs often introduce hallucinations and dialectal distortion.',
    objectives: [
      'Assess Arabic LLM fidelity in generating structured academic thesis proposals.',
      'Measure accuracy in literature review citation grounding using cross-referenced APIs.',
      'Develop an empirical framework for thesis defense question generation.'
    ],
    questions: [
      'To what extent do Arabic foundation models preserve academic syntactic rigor in postgraduate literature reviews?',
      'How effectively can Fanar AI generate plausible, defense-grade examiner questions for master’s theses?'
    ],
    hypotheses: [
      'Arabic-native models exhibit statistically lower Character Error Rates in technical terminology than generic multilingual LLMs.'
    ],
    scopeAndLimitations: 'Limited to graduate computing and engineering programs across Al-Waha University over the 2025-2026 academic year.',
    expectedContribution: 'A verified evaluation rubric and open benchmark dataset for UAE academic institutions.',
    suggestedNextSteps: 'Proceed to empirical data collection with faculty evaluation rubrics.',
    updatedAt: new Date().toISOString(),
  },
  publications: [
    {
      id: 'pub_openalex_01',
      title: 'Fanar: A Foundational Arabic Multimodal AI Model for Regional Dialects and Modern Standard Arabic',
      authors: 'QCRI Research Team, Hamad Bin Khalifa University',
      year: 2024,
      venue: 'Transactions of the Association for Computational Linguistics',
      doi: '10.1162/tacl_a_00589',
      abstract: 'We introduce Fanar, an Arabic-first language model family designed specifically to preserve syntactic precision in MSA and dialectal resilience across Gulf Arabic academic corpora.',
      url: 'https://doi.org/10.1162/tacl_a_00589',
      source: 'openalex',
      notes: 'Key reference for Fanar architecture and dialectal benchmark comparison.',
      savedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    },
    {
      id: 'pub_crossref_02',
      title: 'Jais and Jais-chat: Arabic-English Foundation Models for Scientific Academic Discovery',
      authors: 'Inception, Cerebras Systems & MBZUAI',
      year: 2023,
      venue: 'Proceedings of NeurIPS 2023',
      doi: '10.48550/arXiv.2308.16149',
      abstract: 'A 30-billion parameter bilingual Arabic-English language model trained on massive Arabic web corpora and scientific publications.',
      url: 'https://arxiv.org/abs/2308.16149',
      source: 'crossref',
      notes: 'Methodological baseline for bilingual academic reasoning.',
      savedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    }
  ],
  methodology: {
    researchType: 'Mixed-Methods',
    suggestedDesign: 'Convergent Parallel Mixed-Methods Design combining quantitative evaluation scores with qualitative examiner feedback.',
    justification: 'Quantifying syntactic error rates provides objective benchmarks, while qualitative professor reviews capture stylistic and scholarly nuances.',
    dataCollection: 'A structured evaluation corpus of 50 student drafts evaluated across 6 criteria by certified Arabic language experts.',
    samplingStrategy: 'Stratified purposeful sampling of graduate researchers at the College of Computing & Informatics.',
    instruments: 'Rubric with 5-point Likert scale, automated BLEU/ROUGE scripts, and structured interview guides.',
    analysisPlan: 'Descriptive statistics, paired t-tests for model comparisons, and thematic analysis of reviewer comments.',
    limitations: 'Limited sample size of 50 student theses across one university institution.',
    ethicalConsiderations: 'All student submissions anonymized with strict student privacy consent and zero external AI training on proprietary drafts.',
    updatedAt: new Date().toISOString(),
  },
  datasets: [],
  chapters: [
    {
      id: 'chap_01',
      chapterNumber: 1,
      title: 'Chapter 1: Introduction and Research Background',
      content: 'تُمثل تقنيات الذكاء الاصطناعي التوليدي، وتحديداً النماذج اللغوية الكبيرة (LLMs)، منعطفاً جذرياً في منظومة التعليم العالي والبحث الأكاديمي. وفي سياق الجامعات العربية، تبرز الحاجة الملحة لتبني نماذج تفهم البنية النحوية والصرفية للغة العربية الفصحى المعاصرة، مثل نموذج فنار (Fanar)، لتمكين طلبة الدراسات العليا في جامعة الواحة من صياغة مقترحات بحثية متماسكة وتدقيق الأطروحات العلمية.',
      wordCount: 56,
      version: 1,
      updatedAt: new Date().toISOString(),
      reviews: []
    }
  ],
  defenseQuestions: [
    'كيف تضمن عدم إدخال النموذج اللغوي لمعلومات مضللة (Hallucinations) في استعراض الدراسات السابقة؟',
    'ما هي الضوابط الأخلاقية التي اتبعتها في جامعة الواحة لضمان نزاهة الملكية الفكرية لأطروحة الطالب؟',
    'لماذا تم اختيار التصميم المنهجي الهجين بدلاً من الاكتفاء بالتحليل الإحصائي الكمي الصرف؟'
  ]
};

// Do not pre-seed projects on startup; students start clean at 0% and create their own project.

export class ServerStorage {
  public static getStudent(): StudentProfile {
    return MOCK_STUDENT_PROFILE;
  }

  public static listProjects(studentId: string = MOCK_STUDENT_PROFILE.id): StoredProject[] {
    return Array.from(memoryProjects.values()).filter((p) => p.studentId === studentId);
  }

  public static listAllProjects(): StoredProject[] {
    return Array.from(memoryProjects.values());
  }

  public static clearProjects(): void {
    memoryProjects.clear();
  }

  public static getProject(id: string): StoredProject | null {
    return memoryProjects.get(id) || (id === initialProject.id ? initialProject : null);
  }

  public static createProject(data: Partial<StoredProject> & { title: string; researchField: string; academicLevel: 'Undergraduate' | 'Masters' | 'PhD' }): StoredProject {
    const id = `proj_${Date.now()}`;
    const newProj: StoredProject = {
      id,
      studentId: MOCK_STUDENT_PROFILE.id,
      title: data.title,
      titleAr: data.titleAr,
      researchField: data.researchField,
      academicLevel: data.academicLevel,
      preferredLanguage: data.preferredLanguage || 'en',
      guideName: data.guideName || undefined,
      description: data.description || '',
      completionProgress: 0,
      dataClassification: data.dataClassification || 'Restricted',
      encryptionAtRest: true,
      exportRestricted: data.dataClassification === 'Public' ? false : true,
      auditLogs: [
        {
          id: `aud_${Date.now()}`,
          timestamp: new Date().toISOString(),
          action: 'Project Created',
          actor: 'Al-Waha Student',
          details: 'Project initialized with Al-Waha Data Boundary protection and AES-256 encryption.',
          status: 'Allowed',
        }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      publications: [],
      datasets: [],
      chapters: [],
      defenseQuestions: []
    };

    memoryProjects.set(id, newProj);
    return newProj;
  }

  public static updateProject(id: string, updates: Partial<StoredProject>): StoredProject {
    const existing = this.getOrCreateProject(id, updates.title);
    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    memoryProjects.set(existing.id, updated);
    return updated;
  }

  public static getOrCreateProject(projectId?: string, fallbackTitle?: string): StoredProject {
    if (projectId) {
      const existing = memoryProjects.get(projectId);
      if (existing) return existing;
    }

    // Check if we have any default project in memory
    const first = Array.from(memoryProjects.values())[0];
    if (first && !projectId) return first;

    // Create a new project dynamically
    const id = projectId || `proj_${Date.now()}`;
    const newProj: StoredProject = {
      id,
      studentId: MOCK_STUDENT_PROFILE.id,
      title: fallbackTitle || 'Academic Research Project',
      researchField: 'Artificial Intelligence & Computing',
      academicLevel: 'Masters',
      description: fallbackTitle || 'Academic research inquiry at Al-Waha University',
      completionProgress: 0,
      dataClassification: 'Restricted',
      encryptionAtRest: true,
      exportRestricted: true,
      auditLogs: [
        {
          id: `aud_${Date.now()}`,
          timestamp: new Date().toISOString(),
          action: 'Project Auto-Initialized',
          actor: MOCK_STUDENT_PROFILE.fullName,
          details: 'Initialized project context for AI agent collaboration.',
          status: 'Allowed',
        }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      publications: [],
      datasets: [],
      chapters: [],
      defenseQuestions: []
    };

    memoryProjects.set(id, newProj);
    return newProj;
  }

  public static deleteProject(id: string): boolean {
    return memoryProjects.delete(id);
  }

  public static saveProposal(projectId: string, proposal: StoredProposal): StoredProject {
    const proj = this.getOrCreateProject(projectId, proposal.title);
    proj.proposal = proposal;
    if (proposal.title && (!proj.title || proj.title === 'Academic Research Project')) {
      proj.title = proposal.title;
    }
    proj.completionProgress = Math.max(proj.completionProgress, 35);
    proj.updatedAt = new Date().toISOString();
    memoryProjects.set(proj.id, proj);
    return proj;
  }

  public static saveMethodology(projectId: string, methodology: StoredMethodology): StoredProject {
    const proj = this.getOrCreateProject(projectId);
    proj.methodology = methodology;
    proj.completionProgress = Math.max(proj.completionProgress, 60);
    proj.updatedAt = new Date().toISOString();
    memoryProjects.set(proj.id, proj);
    return proj;
  }

  public static savePublications(projectId: string, publications: StoredPublication[]): StoredProject {
    const proj = this.getOrCreateProject(projectId);
    
    // Merge publications without duplicates by DOI or title
    const existingMap = new Map(proj.publications.map(p => [p.doi || p.title.toLowerCase(), p]));
    for (const pub of publications) {
      existingMap.set(pub.doi || pub.title.toLowerCase(), pub);
    }
    proj.publications = Array.from(existingMap.values());
    proj.completionProgress = Math.max(proj.completionProgress, 50);
    proj.updatedAt = new Date().toISOString();
    memoryProjects.set(proj.id, proj);
    return proj;
  }

  public static addPublication(projectId: string, pub: Omit<StoredPublication, 'id' | 'savedAt'>): StoredProject {
    const proj = this.getOrCreateProject(projectId);

    const newPub: StoredPublication = {
      ...pub,
      id: `pub_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      savedAt: new Date().toISOString(),
    };

    proj.publications.unshift(newPub);
    proj.completionProgress = Math.max(proj.completionProgress, 45);
    proj.updatedAt = new Date().toISOString();
    memoryProjects.set(proj.id, proj);
    return proj;
  }

  public static addDatasetAnalysis(projectId: string, analysis: StoredDatasetAnalysis): StoredProject {
    const proj = this.getOrCreateProject(projectId);
    proj.datasets.unshift(analysis);
    proj.completionProgress = Math.max(proj.completionProgress, 75);
    proj.updatedAt = new Date().toISOString();
    memoryProjects.set(proj.id, proj);
    return proj;
  }

  public static updateChapter(projectId: string, chapterId: string, content: string, title?: string): StoredProject {
    const proj = this.getOrCreateProject(projectId);

    const chap = proj.chapters.find((c) => c.id === chapterId);
    if (chap) {
      chap.content = content;
      if (title) chap.title = title;
      chap.wordCount = content.trim().split(/\s+/).filter(Boolean).length;
      chap.version += 1;
      chap.updatedAt = new Date().toISOString();
    } else {
      proj.chapters.push({
        id: chapterId,
        chapterNumber: proj.chapters.length + 1,
        title: title || `Chapter ${proj.chapters.length + 1}`,
        content,
        wordCount: content.trim().split(/\s+/).filter(Boolean).length,
        version: 1,
        updatedAt: new Date().toISOString(),
        reviews: []
      });
    }

    proj.completionProgress = Math.max(proj.completionProgress, 85);
    proj.updatedAt = new Date().toISOString();
    memoryProjects.set(proj.id, proj);
    return proj;
  }

  public static addChapterReview(projectId: string, chapterId: string, feedback: string, suggestions: string[]): StoredProject {
    const proj = this.getOrCreateProject(projectId);

    const chap = proj.chapters.find((c) => c.id === chapterId);
    if (chap) {
      chap.reviews.unshift({
        reviewedAt: new Date().toISOString(),
        feedback,
        suggestions
      });
    }

    proj.updatedAt = new Date().toISOString();
    memoryProjects.set(proj.id, proj);
    return proj;
  }

  public static setDefenseQuestions(projectId: string, questions: string[]): StoredProject {
    const proj = this.getOrCreateProject(projectId);
    proj.defenseQuestions = questions;
    proj.completionProgress = Math.max(proj.completionProgress, 95);
    proj.updatedAt = new Date().toISOString();
    memoryProjects.set(proj.id, proj);
    return proj;
  }

  public static logSecurityAudit(
    projectId: string,
    action: string,
    actor: string,
    details: string,
    status: 'Allowed' | 'Protected' | 'Flagged' = 'Allowed'
  ): SecurityAuditEntry {
    const proj = this.getProject(projectId);
    const entry: SecurityAuditEntry = {
      id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      action,
      actor,
      details,
      status,
    };
    if (proj) {
      if (!proj.auditLogs) proj.auditLogs = [];
      proj.auditLogs.unshift(entry);
      memoryProjects.set(projectId, proj);
    }
    return entry;
  }

  public static authorizeExport(
    projectId: string,
    supervisorOverrideCode?: string
  ): { authorized: boolean; error?: string } {
    const proj = this.getProject(projectId);
    if (!proj) return { authorized: false, error: 'Project not found' };

    if (proj.dataClassification !== 'Restricted') {
      this.logSecurityAudit(
        projectId,
        'Data Export',
        'Maryam Al-Mazrouei (مريم المزروعي)',
        'Exported project files package.',
        'Allowed'
      );
      return { authorized: true };
    }

    const validCode = supervisorOverrideCode === 'ALWAHA-SUP-2026' || supervisorOverrideCode === 'OVERRIDE-DR-FATIMA';
    if (validCode) {
      this.logSecurityAudit(
        projectId,
        'Supervisor Export Override',
        'Dr. Fatima Al-Zahra (د. فاطمة الزهراء)',
        'Secondary supervisor signature verified. Restricted export permitted.',
        'Allowed'
      );
      return { authorized: true };
    }

    this.logSecurityAudit(
      projectId,
      'Export Intercepted',
      'Maryam Al-Mazrouei (مريم المزروعي)',
      'External copy/export blocked. Secondary supervisor signature required for Restricted research.',
      'Protected'
    );
    return {
      authorized: false,
      error: 'Prohibited: Secondary supervisor authorization required to export Restricted academic research files.',
    };
  }

  public static saveLiteratureSynthesis(projectId: string, literatureSynthesis: StoredLiteratureSynthesis, fallbackTitle?: string): StoredProject {
    const project = this.getOrCreateProject(projectId, fallbackTitle);
    return this.updateProject(project.id, {
      literatureSynthesis,
      completionProgress: Math.max(project.completionProgress, 34),
    });
  }

  public static saveExperimentDesign(projectId: string, experimentDesign: StoredExperimentDesign, fallbackTitle?: string): StoredProject {
    const project = this.getOrCreateProject(projectId, fallbackTitle);
    return this.updateProject(project.id, {
      experimentDesign,
      completionProgress: Math.max(project.completionProgress, 50),
    });
  }

  public static addExperimentLog(projectId: string, log: StoredExperimentLog, fallbackTitle?: string): StoredProject {
    const project = this.getOrCreateProject(projectId, fallbackTitle);
    const existing = Array.isArray(project.experimentLogs) ? project.experimentLogs : [];
    return this.updateProject(project.id, {
      experimentLogs: [log, ...existing],
      completionProgress: Math.max(project.completionProgress, 67),
    });
  }

  public static saveResultsAnalysis(projectId: string, resultsAnalysis: StoredResultsAnalysis, fallbackTitle?: string): StoredProject {
    const project = this.getOrCreateProject(projectId, fallbackTitle);
    return this.updateProject(project.id, {
      resultsAnalysis,
      completionProgress: Math.max(project.completionProgress, 84),
    });
  }

  public static saveCompiledPaper(projectId: string, compiledPaper: StoredCompiledPaper, fallbackTitle?: string): StoredProject {
    const project = this.getOrCreateProject(projectId, fallbackTitle);
    return this.updateProject(project.id, {
      compiledPaper,
      completionProgress: 100,
    });
  }
}
