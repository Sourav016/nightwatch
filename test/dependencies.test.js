import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkDependencies } from '../src/checkers/dependencies.js';

describe('dependencies checker', () => {
  it('returns findings for outdated dependencies and devDependencies', () => {
    const packageJson = {
      dependencies: {
        express: '^4.17.0',
        lodash: '4.17.20'
      },
      devDependencies: {
        eslint: '8.0.0'
      }
    };

    const latestVersions = {
      express: '4.18.2',
      lodash: '4.17.21',
      eslint: '8.50.0'
    };

    const findings = checkDependencies(packageJson, latestVersions);

    assert.equal(findings.length, 3);

    assert.deepEqual(findings[0], {
      name: 'express',
      currentVersion: '^4.17.0',
      latestVersion: '4.18.2',
      type: 'dependencies'
    });

    assert.deepEqual(findings[1], {
      name: 'lodash',
      currentVersion: '4.17.20',
      latestVersion: '4.17.21',
      type: 'dependencies'
    });

    assert.deepEqual(findings[2], {
      name: 'eslint',
      currentVersion: '8.0.0',
      latestVersion: '8.50.0',
      type: 'devDependencies'
    });
  });

  it('returns empty findings when all dependencies are up to date', () => {
    const packageJson = {
      dependencies: {
        react: '^18.2.0',
        'react-dom': '18.2.0'
      },
      devDependencies: {
        prettier: '3.0.0'
      }
    };

    const latestVersions = {
      react: '18.2.0',
      'react-dom': '18.2.0',
      prettier: '3.0.0'
    };

    const findings = checkDependencies(packageJson, latestVersions);

    assert.equal(findings.length, 0);
    assert.deepEqual(findings, []);
  });

  it('ignores packages that have no entry in latestVersions', () => {
    const packageJson = {
      dependencies: {
        'internal-package': '1.0.0'
      }
    };

    const latestVersions = {};

    const findings = checkDependencies(packageJson, latestVersions);

    assert.equal(findings.length, 0);
  });

  it('handles empty or invalid inputs gracefully', () => {
    assert.deepEqual(checkDependencies(null, null), []);
    assert.deepEqual(checkDependencies({}, {}), []);
    assert.deepEqual(checkDependencies({ dependencies: null }, {}), []);
  });
});
