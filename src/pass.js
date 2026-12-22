import fs from 'node:fs';
import path from 'node:path';
import { checkDependencies } from './checkers/dependencies.js';
import { checkReadmeScripts } from './checkers/readme.js';

/**
 * Runs a NightWatch pass over targetDir.
 * @param {Object} options
 * @param {string} options.targetDir - The target directory to inspect.
 * @param {Function} options.fetchLatest - Function taking package name and returning latest version string (or rejecting/throwing on error).
 * @param {Date|number} [options.now=Date.now()] - Timestamp or Date for the pass.
 * @returns {Promise<{timestamp: string|number, targetDir: string, findings: Array<Object>}>}
 */
export async function runPass({ targetDir = process.cwd(), fetchLatest, now = Date.now() } = {}) {
  const timestamp = typeof now === 'function' ? now() : now;
  const resolvedTarget = path.resolve(targetDir);
  const findings = [];

  // 1. Read package.json
  let packageJson = {};
  const packageJsonPath = path.join(resolvedTarget, 'package.json');
  try {
    if (fs.existsSync(packageJsonPath)) {
      const content = fs.readFileSync(packageJsonPath, 'utf8');
      packageJson = JSON.parse(content);
    }
  } catch (err) {
    // If package.json is missing or invalid, treat as empty or record finding if appropriate
  }

  // 2. Read README.md (missing README = empty string, not a crash)
  let readmeText = '';
  const readmePath = path.join(resolvedTarget, 'README.md');
  try {
    if (fs.existsSync(readmePath)) {
      readmeText = fs.readFileSync(readmePath, 'utf8');
    }
  } catch (err) {
    readmeText = '';
  }

  // Collect dependencies and devDependencies names
  const allDeps = new Set();
  if (packageJson.dependencies && typeof packageJson.dependencies === 'object') {
    for (const name of Object.keys(packageJson.dependencies)) {
      allDeps.add(name);
    }
  }
  if (packageJson.devDependencies && typeof packageJson.devDependencies === 'object') {
    for (const name of Object.keys(packageJson.devDependencies)) {
      allDeps.add(name);
    }
  }

  // 3. Call fetchLatest(name) for each dependency and devDependency
  const latestVersions = {};
  if (typeof fetchLatest === 'function') {
    for (const name of allDeps) {
      try {
        const latest = await fetchLatest(name);
        if (latest !== undefined && latest !== null) {
          latestVersions[name] = String(latest);
        }
      } catch (err) {
        // A fetchLatest failure for one package must be recorded as a finding, never crash the pass.
        findings.push({
          checker: 'dependencies',
          error: true,
          packageName: name,
          message: `Failed to fetch latest version for ${name}: ${err.message || err}`
        });
      }
    }
  }

  // 4. Run checkDependencies
  const depFindings = checkDependencies(packageJson, latestVersions);
  for (const f of depFindings) {
    findings.push({
      checker: 'dependencies',
      ...f
    });
  }

  // 5. Run checkReadmeScripts
  const scriptsObj = packageJson.scripts || {};
  const scriptNames = Object.keys(scriptsObj);
  const readmeFindings = checkReadmeScripts(readmeText, scriptNames);
  for (const f of readmeFindings) {
    findings.push({
      checker: 'readme',
      ...f
    });
  }

  return {
    timestamp,
    targetDir: resolvedTarget,
    findings
  };
}

export default runPass;
