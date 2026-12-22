import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

/**
 * Appends one JSON line per pass to logFile, creating parent folders if needed.
 * @param {string} logFile - Path to the log file (e.g., runs/nightwatch.jsonl).
 * @param {Object} passResult - The pass result object.
 */
export function appendPassLog(logFile, passResult) {
  const resolvedPath = path.resolve(logFile);
  const dir = path.dirname(resolvedPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const line = JSON.stringify(passResult) + '\n';
  fs.appendFileSync(resolvedPath, line, 'utf8');
}

/**
 * Reads and parses pass logs from logFile, skipping a torn final line.
 * @param {string} logFile - Path to the log file.
 * @returns {Array<Object>} Array of parsed pass result objects.
 */
export function readPassLog(logFile) {
  const resolvedPath = path.resolve(logFile);
  if (!fs.existsSync(resolvedPath)) {
    return [];
  }

  const content = fs.readFileSync(resolvedPath, 'utf8');
  if (!content) {
    return [];
  }

  const lines = content.split(/\r?\n/);
  const results = [];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    // If it's the very last line and empty (due to trailing newline), skip
    if (i === lines.length - 1 && rawLine === '') {
      continue;
    }
    try {
      const parsed = JSON.parse(rawLine);
      results.push(parsed);
    } catch (err) {
      // If parsing fails, check if this is the last line (torn final line).
      // If it's not the last line, or if we want to be robust against torn final lines:
      // A torn final line is typically the last line in the file.
      if (i === lines.length - 1 || (i === lines.length - 2 && lines[lines.length - 1] === '')) {
        // Skip torn final line
        continue;
      }
      // Non-last line JSON error could also be skipped or handled, but requirement says:
      // "skipping a torn final line."
      continue;
    }
  }

  return results;
}

export default { appendPassLog, readPassLog };
