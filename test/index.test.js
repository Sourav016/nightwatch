import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import url from 'node:url';
import path from 'node:path';
import { isMain } from '../src/index.js';

describe('CLI isMain helper', () => {
  it('returns true when argv1 matches import.meta.url', () => {
    const metaUrl = import.meta.url;
    const filePath = url.fileURLToPath(metaUrl);
    assert.equal(isMain(filePath, metaUrl), true);
  });

  it('returns false when argv1 does not match import.meta.url', () => {
    const metaUrl = 'file:///C:/Users/Sourav%20Biswas/Documents/nightwatch/src/index.js';
    const fakeArgv1 = 'C:\\Users\\Sourav Biswas\\Documents\\nightwatch\\src\\other.js';
    assert.equal(isMain(fakeArgv1, metaUrl), false);
    assert.equal(isMain(undefined, metaUrl), false);
  });
});
