import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatFindingsForInspector } from '../src/crew.js';

describe('Checker finding formatting helpers', () => {
  it('formats dependency findings correctly', () => {
    const finding = {
      checker: 'dependencies',
      name: 'express',
      currentVersion: '^4.17.0',
      latestVersion: '4.18.2',
      type: 'dependencies'
    };
    const text = formatFindingsForInspector([finding]);
    assert.ok(text.includes('[dependencies]'));
    assert.ok(text.includes('express'));
    assert.ok(text.includes('current=^4.17.0'));
    assert.ok(text.includes('latest=4.18.2'));
    assert.ok(!text.includes('undefined'));
  });

  it('formats dependency error findings correctly', () => {
    const finding = {
      checker: 'dependencies',
      packageName: 'foo',
      error: true,
      message: 'Network error'
    };
    const text = formatFindingsForInspector([finding]);
    assert.ok(text.includes('[dependencies]'));
    assert.ok(text.includes('foo'));
    assert.ok(text.includes('error fetching latest version'));
  });

  it('formats readme script findings correctly', () => {
    const finding = {
      checker: 'readme',
      scriptName: 'build',
      message: 'Script "build" is not mentioned in the README'
    };
    const text = formatFindingsForInspector([finding]);
    assert.ok(text.includes('[readme]'));
    assert.ok(text.includes('script "build"'));
    assert.ok(text.includes('Script "build" is not mentioned'));
    assert.ok(!text.includes('undefined'));
  });
});
