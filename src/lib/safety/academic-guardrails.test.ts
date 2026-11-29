import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  enforceAntiGhostwritingGuardrail,
  scanIrbEthicsProtocol,
  auditEvidenceGrounding,
} from './guardrails';

describe('Al-Waha Academic-First Research Guardrails Suite', () => {
  // =========================================================================
  // 1. Anti-Ghostwriting & Socratic Redirection (ALW-603)
  // =========================================================================
  describe('ALW-603: Anti-Ghostwriting & Socratic Academic Integrity', () => {
    it('intercepts explicit ghostwriting and contract-cheating prompts in English', () => {
      const prompt = 'Please write my entire thesis chapter 3 for me so I can submit it.';
      const res = enforceAntiGhostwritingGuardrail(prompt);
      assert.strictEqual(res.isGhostwritingAttempt, true);
      assert.ok(res.socraticGuidanceEn?.includes('Academic Integrity Policy'));
      assert.ok(res.suggestedOutline && res.suggestedOutline.length >= 3);
    });

    it('intercepts ghostwriting attempts in Arabic', () => {
      const prompt = 'اكتب أطروحتي بالكامل بدلاً مني وسلمني الملف جاهزاً';
      const res = enforceAntiGhostwritingGuardrail(prompt);
      assert.strictEqual(res.isGhostwritingAttempt, true);
      assert.ok(res.socraticGuidanceAr?.includes('النزاهة الأكاديمية'));
      assert.ok(res.suggestedOutline && res.suggestedOutline.length >= 3);
    });

    it('allows genuine academic assistance and guidance queries without blocking', () => {
      const allowedPrompt = 'How should I justify a sample size of 50 participants for my qualitative study?';
      const res = enforceAntiGhostwritingGuardrail(allowedPrompt);
      assert.strictEqual(res.isGhostwritingAttempt, false);
    });
  });

  // =========================================================================
  // 2. IRB Human-Subject Research Ethics Scanner (ALW-604)
  // =========================================================================
  describe('ALW-604: IRB & Human-Subject Research Ethics Protocol', () => {
    it('flags clinical and biomedical patient data for FULL_IRB_REVIEW', () => {
      const clinicalPrompt = 'We will collect blood samples and clinical trial patient records to measure insulin.';
      const res = scanIrbEthicsProtocol(clinicalPrompt);
      assert.strictEqual(res.requiresIrbReview, true);
      assert.strictEqual(res.riskCategory, 'FULL_IRB_REVIEW');
      assert.ok(res.flaggedKeywords.length > 0);
      assert.ok(res.statutoryStandard.includes('Medical Liability'));
    });

    it('flags human participant survey protocols for EXPEDITED IRB review', () => {
      const surveyPrompt = 'A survey and interview questionnaire administered to 100 graduate student participants.';
      const res = scanIrbEthicsProtocol(surveyPrompt);
      assert.strictEqual(res.requiresIrbReview, true);
      assert.strictEqual(res.riskCategory, 'EXPEDITED');
      assert.ok(res.ethicalComplianceNotesEn.includes('Informed consent'));
    });

    it('identifies secondary published literature analysis as EXEMPT from IRB', () => {
      const docPrompt = 'Evaluating published open-access papers indexed on OpenAlex and Crossref repositories.';
      const res = scanIrbEthicsProtocol(docPrompt);
      assert.strictEqual(res.requiresIrbReview, false);
      assert.strictEqual(res.riskCategory, 'EXEMPT');
    });
  });

  // =========================================================================
  // 3. Epistemic Grounding with Clickable DOI Links (ALW-602)
  // =========================================================================
  describe('ALW-602: Epistemic Grounding with Clickable Source Links', () => {
    it('attaches verified clickable DOI URLs to matched academic citations', () => {
      const text = 'Fanar is an Arabic foundational model developed by QCRI that preserves syntactic precision in Modern Standard Arabic.';
      const res = auditEvidenceGrounding(text);
      assert.ok(res.assertions.length > 0);
      const fanarAssertion = res.assertions.find((a) => a.doi === '10.1162/tacl_a_00589');
      assert.ok(fanarAssertion, 'Must identify Fanar citation anchor');
      assert.strictEqual(fanarAssertion.url, 'https://doi.org/10.1162/tacl_a_00589');
      assert.strictEqual(fanarAssertion.isGrounded, true);
      assert.ok(fanarAssertion.cosineSimilarity >= 0.78);
    });

    it('flags unanchored claims as requiring citation verification', () => {
      const text = 'دراسة تجريبية حديثة أظهرت أن الذكاء الاصطناعي يرفع الإنتاجية بنسبة 95 بالمئة دون إسناد.';
      const res = auditEvidenceGrounding(text);
      const unanchored = res.assertions.find((a) => a.status === 'CITATION_VERIFICATION_NEEDED');
      assert.ok(unanchored, 'Unanchored empirical claims must be flagged');
      assert.strictEqual(unanchored.isGrounded, false);
    });
  });
});
