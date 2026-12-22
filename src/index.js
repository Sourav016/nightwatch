import runPass from './pass.js';
import { appendPassLog } from './log.js';
import path from 'node:path';

/**
 * Main CLI entry point for NightWatch.
 */
export async function main() {
  const args = process.argv.slice(2);
  const targetDir = args[0] || process.cwd();

  // Real npm registry fetchLatest implementation
  const fetchLatest = async (name) => {
    const url = `https://registry.npmjs.org/${encodeURIComponent(name)}/latest`;
    const response = await fetch(url);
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
  } catch (err) {
    console.error('Error running NightWatch pass:', err);
    process.exit(1);
  }
}

// Run if called directly
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main();
}

export default main;
