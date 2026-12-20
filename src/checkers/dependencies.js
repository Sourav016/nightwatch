/**
 * Strip semver range specifiers (e.g., ^, ~, >=, =, v) from a version string.
 * @param {string} version - The raw version string.
 * @returns {string} The normalized version string.
 */
function normalizeVersion(version) {
  if (typeof version !== 'string') {
    return '';
  }
  return version.replace(/^[^\d]+/, '');
}

/**
 * Checks package.json dependencies against latest package versions.
 * @param {Object} [packageJson={}] - The parsed package.json object.
 * @param {Object} [latestVersions={}] - Map of package names to their latest versions.
 * @returns {Array<{name: string, currentVersion: string, latestVersion: string, type: string}>} Array of outdated dependency findings.
 */
export function checkDependencies(packageJson = {}, latestVersions = {}) {
  const findings = [];
  const dependencyTypes = ['dependencies', 'devDependencies'];

  if (!packageJson || typeof packageJson !== 'object') {
    return findings;
  }

  if (!latestVersions || typeof latestVersions !== 'object') {
    return findings;
  }

  for (const type of dependencyTypes) {
    const dependenciesMap = packageJson[type];
    if (!dependenciesMap || typeof dependenciesMap !== 'object') {
      continue;
    }

    for (const [packageName, currentVersion] of Object.entries(dependenciesMap)) {
      const latestVersion = latestVersions[packageName];
      if (!latestVersion) {
        continue;
      }

      const cleanCurrent = normalizeVersion(currentVersion);
      const cleanLatest = normalizeVersion(latestVersion);

      if (cleanCurrent !== cleanLatest) {
        findings.push({
          name: packageName,
          currentVersion,
          latestVersion,
          type
        });
      }
    }
  }

  return findings;
}

export default checkDependencies;
