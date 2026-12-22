import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { formatFindingsForInspector, formatReviewInput, createCrewApp } from '../src/crew.js';

describe('Slice 2B: Crew formatting and app structure tests', () => {
  it('formatFindingsForInspector formats findings correctly', () => {
    const findings = [
      { checker: 'dependencies', name: 'lodash', currentVersion: '4.17.20', latestVersion: '4.17.21' },
      { checker: 'readme', scriptName: 'build', message: 'Script "build" not found' }
    ];

    const text = formatFindingsForInspector(findings);
    assert.ok(text.includes('lodash'));
    assert.ok(text.includes('dependencies'));
    assert.ok(text.includes('Script "build" not found'));
  });

  it('formatFindingsForInspector handles empty or invalid findings', () => {
    assert.equal(formatFindingsForInspector([]), 'No findings recorded.');
    assert.equal(formatFindingsForInspector(null), 'No findings recorded.');
  });

  it('formatReviewInput combines raw findings and inspector text', () => {
    const findings = [{ checker: 'readme', scriptName: 'test' }];
    const inspectorText = 'Finding 1 is about test script.';
    const combined = formatReviewInput(findings, inspectorText);

    assert.ok(combined.includes('=== Raw Findings ==='));
    assert.ok(combined.includes('=== Inspector Explanations ==='));
    assert.ok(combined.includes('test'));
    assert.ok(combined.includes('Finding 1 is about test script.'));
  });

  it('createCrewApp builds app and agents matching provider id', () => {
    const { app, provider, inspector, reviewer, workflow } = createCrewApp();
    assert.ok(app);
    assert.equal(inspector.model, provider.id);
    assert.equal(reviewer.model, provider.id);
    assert.ok(workflow);
  });
});
