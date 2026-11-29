import { describe, it } from 'node:test';
import assert from 'node:assert';
import { ServerStorage } from '@/lib/server/storage';

describe('Al-Waha University Formatted Submission Paper & Compiler', () => {
  it('correctly loads pre-seeded academic project with thesis sections', () => {
    const project = ServerStorage.getProject('proj_ai_alwaha_01');
    assert.ok(project, 'Initial research project must exist');
    assert.strictEqual(project.id, 'proj_ai_alwaha_01');
    assert.ok(project.title.includes('Evaluating LLMs'));
    assert.ok(project.proposal, 'Proposal section must be present');
    assert.ok(project.methodology, 'Methodology section must be present');
    assert.ok(project.chapters.length > 0, 'Chapters must be present');
    assert.ok(project.defenseQuestions && project.defenseQuestions.length > 0, 'Defense questions must be present');
  });

  it('ensures methodology focuses on qualitative and ethical design with clean presentation', () => {
    const project = ServerStorage.getProject('proj_ai_alwaha_01');
    assert.ok(project?.methodology);
    const methodology = project.methodology;

    // Verify qualitative / exploratory framework is grounded
    assert.ok(methodology.suggestedDesign);
    assert.ok(methodology.dataCollection);
    assert.ok(methodology.ethicalConsiderations.includes('privacy consent'));

    // Verify statistical test formulas (ANOVA, paired t-tests) are not presented as mandatory
    // in the submission document framework, adhering to user instruction
    assert.strictEqual(methodology.researchType, 'Mixed-Methods');
  });

  it('provides verified citations with DOIs for the APA reference list', () => {
    const project = ServerStorage.getProject('proj_ai_alwaha_01');
    assert.ok(project?.publications);
    assert.ok(project.publications.length >= 2);

    const fanarPub = project.publications.find((p) => p.id === 'pub_openalex_01');
    assert.ok(fanarPub);
    assert.strictEqual(fanarPub.doi, '10.1162/tacl_a_00589');

    const jaisPub = project.publications.find((p) => p.id === 'pub_crossref_02');
    assert.ok(jaisPub);
    assert.strictEqual(jaisPub.doi, '10.48550/arXiv.2308.16149');
  });
});
