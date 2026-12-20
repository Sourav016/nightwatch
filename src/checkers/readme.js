/**
 * Checks if package.json scripts are mentioned in the README content.
 * @param {string} [readmeText=''] - The contents of the README file.
 * @param {Array<string>} [scriptNames=[]] - List of script names to check.
 * @returns {Array<{scriptName: string, message: string}>} Array of findings for missing script mentions.
 */
export function checkReadmeScripts(readmeText = '', scriptNames = []) {
  const findings = [];

  if (typeof readmeText !== 'string' || !Array.isArray(scriptNames)) {
    return findings;
  }

  for (const scriptName of scriptNames) {
    if (typeof scriptName !== 'string' || scriptName.trim() === '') {
      continue;
    }

    if (!readmeText.includes(scriptName)) {
      findings.push({
        scriptName,
        message: `Script "${scriptName}" is not mentioned in the README`
      });
    }
  }

  return findings;
}

export default checkReadmeScripts;
