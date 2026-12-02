import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const guard = readFileSync(new URL('../../../scripts/ensure-capacitor-tar7-compat.mjs', import.meta.url), 'utf8');
const androidWorkflow = readFileSync(new URL('../../../../../.github/workflows/android-build.yml', import.meta.url), 'utf8');
const storeWorkflow = readFileSync(new URL('../../../../../.github/workflows/mobile-store-readiness.yml', import.meta.url), 'utf8');

describe('Capacitor tar 7 sync compatibility', () => {
  it('fails closed outside the qualified Capacitor/tar contract', () => {
    expect(guard).toContain("cliPackage.version !== '5.7.8'");
    expect(guard).toContain("atLeast(tarPackage.version, '7.5.21')");
    expect(guard).toContain("const legacyCall = 'tar_1.default.extract'");
    expect(guard).toContain("const patchedCall = 'tar_1.extract'");
    expect(guard).toContain('Unexpected Capacitor template extractor shape');
  });

  it('routes executable Android store paths through the guarded sync command', () => {
    expect(androidWorkflow).toContain('pnpm -C apps/web cap:sync:android');
    expect(storeWorkflow).toContain('pnpm -C apps/web cap:sync:android');
    expect(androidWorkflow).not.toContain('npx cap sync android');
  });
});
