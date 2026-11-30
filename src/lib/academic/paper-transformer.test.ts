import { describe, it } from 'node:test';
import assert from 'node:assert';
import { transformRawDraftToProject, DEMO_SAMPLE_RAW_DRAFT } from './paper-transformer';

describe('Academic Paper AI Transformation Engine', () => {
  it('correctly transforms raw demo draft into official project with all 5 chapters', () => {
    const project = transformRawDraftToProject(DEMO_SAMPLE_RAW_DRAFT);

    assert.ok(project.id.startsWith('proj_custom_'), 'Should generate unique project ID');
    assert.strictEqual(project.academicLevel, 'Masters');
    assert.ok(project.title.includes('Sovereign Arabic Large Language Models'));
    assert.ok(project.proposal, 'Proposal must be defined');
    assert.ok(project.proposal.objectives.length >= 3, 'Must extract at least 3 objectives');
    assert.ok(project.proposal.questions.length >= 2, 'Must extract research questions');

    // Verify 5 Chapters
    assert.strictEqual(project.chapters.length, 5, 'Must generate full 5 chapters');
    assert.strictEqual(project.chapters[0].chapterNumber, 1);
    assert.strictEqual(project.chapters[1].chapterNumber, 2);
    assert.strictEqual(project.chapters[2].chapterNumber, 3);
    assert.strictEqual(project.chapters[3].chapterNumber, 4);
    assert.strictEqual(project.chapters[4].chapterNumber, 5);

    // Verify Qualitative Methodology without heavy ANOVA statistics formulas
    assert.ok(project.methodology, 'Methodology must be defined');
    assert.strictEqual(project.methodology.researchType, 'Qualitative');
    assert.ok(project.methodology.ethicalConsiderations.includes('UAE Federal Decree-Law No. 45/2021'));

    // Verify APA References with valid DOIs
    assert.ok(project.publications.length >= 2);
    assert.ok(project.publications.some(p => p.doi === '10.1162/tacl_a_00589'));
  });

  it('handles arbitrary messy text and extracts meaningful structure', () => {
    const rawMessy = `
      Project: Healthcare AI in Dubai
      Author: Mariam Al-Suwaidi
      Problem: Clinical decision support needs local ethics.
      Objectives:
      - Analyze doctor acceptance of AI tools.
      - Ensure compliance with UAE health laws.
      Methodology:
      Interviews with 15 physicians in Dubai hospitals.
    `;
    const project = transformRawDraftToProject(rawMessy);

    assert.strictEqual(project.title, 'Healthcare AI in Dubai');
    assert.ok(project.proposal, 'Proposal must be defined');
    assert.ok(project.proposal.problemStatement.includes('Clinical decision support'));
    assert.ok(project.proposal.objectives.length >= 2);
    assert.strictEqual(project.chapters.length, 5);
  });
});
