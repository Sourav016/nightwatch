import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkReadmeScripts } from '../src/checkers/readme.js';

describe('readme checker', () => {
  it('returns findings for scripts missing from the README', () => {
    const readmeText = '# Project\n\nRun `npm test` to run tests.';
    const scripts = ['test', 'build', 'lint'];

    const findings = checkReadmeScripts(readmeText, scripts);

    assert.equal(findings.length, 2);
    assert.deepEqual(findings[0], {
      scriptName: 'build',
      message: 'Script "build" is not mentioned in the README'
    });
    assert.deepEqual(findings[1], {
      scriptName: 'lint',
      message: 'Script "lint" is not mentioned in the README'
    });
  });

  it('returns empty findings when all scripts are mentioned in the README', () => {
    const readmeText = '# Project\n\nRun `npm test` or `npm run build` or `npm run lint`.';
    const scripts = ['test', 'build', 'lint'];

    const findings = checkReadmeScripts(readmeText, scripts);

    assert.equal(findings.length, 0);
    assert.deepEqual(findings, []);
  });

  it('handles invalid or empty inputs gracefully', () => {
    assert.deepEqual(checkReadmeScripts(null, null), []);
    assert.deepEqual(checkReadmeScripts('some text', null), []);
    assert.deepEqual(checkReadmeScripts('', []), []);
  });
});
