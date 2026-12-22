import runPass from './pass.js';
import { appendPassLog, readPassLog } from './log.js';
import { startCrew, resumeCrew } from './crew.js';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

/**
 * Main CLI entry point for NightWatch.
 */
export async function main() {
  const args = process.argv.slice(2);
  const modeArg = args.find(arg => arg === '--crew' || arg === '--resume');
  const targetArgIndex = args.findIndex(arg => !arg.startsWith('--'));
  const targetDir = (targetArgIndex !== -1 && args[targetArgIndex]) || process.cwd();

  const checkpointFile = path.join('runs', 'crew-checkpoint.json');

  if (modeArg === '--resume') {
    console.log(`Resuming NightWatch crew run from ${checkpointFile}...`);
    try {
      const result = await resumeCrew(checkpointFile);
      console.log(`Crew resume completed successfully.`);
      console.log('Result:', JSON.stringify(result, null, 2));
    } catch (err) {
      console.error('Error resuming crew run:', err);
      process.exit(1);
    }
    return;
  }

  // Real npm registry fetchLatest implementation
  const fetchLatest = async (name) => {
    const registryUrl = `https://registry.npmjs.org/${encodeURIComponent(name)}/latest`;
    const response = await fetch(registryUrl);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    return data.version;
  };

  console.log(`Running NightWatch pass on target: ${path.resolve(targetDir)}...`);

  try {
    const passResult = await runPass({
      targetDir,
      fetchLatest,
      now: new Date().toISOString()
    });

    const logFile = path.join('runs', 'nightwatch.jsonl');
    appendPassLog(logFile, passResult);

    console.log(`Pass completed successfully at ${passResult.timestamp}`);
    console.log(`Target: ${passResult.targetDir}`);
    console.log(`Total findings: ${passResult.findings.length}`);
    if (passResult.findings.length > 0) {
      console.log('Findings:');
      for (const f of passResult.findings) {
        console.log(`  - [${f.checker}] ${f.name || f.scriptName || f.packageName || 'finding'}: ${f.message || f.latestVersion ? `outdated current=${f.currentVersion} latest=${f.latestVersion}` : JSON.stringify(f)}`);
      }
    }
    console.log(`Appended result to ${logFile}`);

    if (modeArg === '--crew') {
      console.log(`Starting NightWatch Omega crew pass...`);
      try {
        const crewResult = await startCrew(passResult, checkpointFile);
        console.log(`Crew run completed successfully.`);
        console.log('Crew Output:', JSON.stringify(crewResult, null, 2));
      } catch (crewErr) {
        console.error('Error running crew:', crewErr);
        process.exit(1);
      }
    }
  } catch (err) {
    console.error('Error running NightWatch pass:', err);
    process.exit(1);
  }
}

/**
 * Determines if the module is being run directly.
 * @param {string} [argv1=process.argv[1]]
 * @param {string} [metaUrl=import.meta.url]
 * @returns {boolean}
 */
export function isMain(argv1 = process.argv[1], metaUrl = import.meta.url) {
  if (!argv1) return false;
  try {
    const p1 = path.normalize(path.resolve(argv1));
    const p2 = path.normalize(path.resolve(url.fileURLToPath(metaUrl)));
    return p1.toLowerCase() === p2.toLowerCase();
  } catch {
    return false;
  }
}

// Run if called directly
if (isMain()) {
  main();
}

export default main;
