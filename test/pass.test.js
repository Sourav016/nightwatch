import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { runPass } from '../src/pass.js';
import { appendPassLog, readPassLog } from '../src/log.js';

describe('Slice 2A: pass and log tests', () => {
  it('runPass reads package.json and README.md, uses fetchLatest, and tags findings with checker name', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nightwatch-test-'));
    
    // Create package.json with an outdated dependency and a script not mentioned in README
    const packageJson = {
      dependencies: {
        'foo-pkg': '1.0.0'
      },
      devDependencies: {
        'bar-pkg': '2.0.0',
        'error-pkg': '1.0.0'
      },
      scripts: {
        'build': 'node build.js',
        'unmentioned': 'node unmentioned.js'
      }
    };
    fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify(packageJson, null, 2));

    // Create README.md mentioning build but not unmentioned
    fs.writeFileSync(path.join(tmpDir, 'README.md'), '# Test Project\nRun `npm run build` to build.');

    const fetchLatest = async (name) => {
      if (name === 'foo-pkg') return '1.2.0';
      if (name === 'bar-pkg') return '2.0.0'; // up to date
      if (name === 'error-pkg') throw new Error('Network timeout');
      return '1.0.0';
    };

    const passResult = await runPass({
      targetDir: tmpDir,
      fetchLatest,
      now: 1234567890
    });

    assert.equal(passResult.timestamp, 1234567890);
    assert.equal(passResult.targetDir, path.resolve(tmpDir));

    // Findings should include:
    // 1. foo-pkg outdated (dependencies checker)
    // 2. error-pkg fetch failure (dependencies checker with error: true)
    // 3. unmentioned script missing in README (readme checker)
    const findings = passResult.findings;
    
    const fooFinding = findings.find(f => f.name === 'foo-pkg');
    assert.ok(fooFinding);
    assert.equal(fooFinding.checker, 'dependencies');
    assert.equal(fooFinding.currentVersion, '1.0.0');
    assert.equal(fooFinding.latestVersion, '1.2.0');

    const errFinding = findings.find(f => f.packageName === 'error-pkg');
    assert.ok(errFinding);
    assert.equal(errFinding.checker, 'dependencies');
    assert.equal(errFinding.error, true);

    const readmeFinding = findings.find(f => f.scriptName === 'unmentioned');
    assert.ok(readmeFinding);
    assert.equal(readmeFinding.checker, 'readme');

    // Clean up
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('runPass handles missing README.md without crashing (empty string)', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nightwatch-test-'));
    
    const packageJson = {
      scripts: {
        'start': 'node index.js'
      }
    };
    fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify(packageJson, null, 2));
    // No README.md created

    const passResult = await runPass({
      targetDir: tmpDir,
      fetchLatest: async () => '1.0.0',
      now: 1000
    });

    assert.equal(passResult.timestamp, 1000);
    const readmeFinding = passResult.findings.find(f => f.scriptName === 'start');
    assert.ok(readmeFinding);
    assert.equal(readmeFinding.checker, 'readme');

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('log append and read round-trip correctly and skip torn final line', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nightwatch-log-'));
    const logFile = path.join(tmpDir, 'runs', 'nightwatch.jsonl');

    const pass1 = { timestamp: 100, targetDir: '/a', findings: [{ checker: 'readme', scriptName: 'test' }] };
    const pass2 = { timestamp: 200, targetDir: '/b', findings: [] };

    appendPassLog(logFile, pass1);
    appendPassLog(logFile, pass2);

    let logs = readPassLog(logFile);
    assert.equal(logs.length, 2);
    assert.deepEqual(logs[0], pass1);
    assert.deepEqual(logs[1], pass2);

    // Append a torn/corrupted final line (incomplete JSON)
    fs.appendFileSync(logFile, '{"timestamp":300,"targetDir":', 'utf8');

    logs = readPassLog(logFile);
    assert.equal(logs.length, 2); // torn last line skipped
    assert.deepEqual(logs[0], pass1);
    assert.deepEqual(logs[1], pass2);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
