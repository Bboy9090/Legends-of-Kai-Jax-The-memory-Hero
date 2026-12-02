import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const workflow = readFileSync(
  new URL('../../../../../.github/workflows/mobile-store-readiness.yml', import.meta.url),
  'utf8',
);

describe('mobile store core-character authority gate', () => {
  it('evaluates the fail-closed character asset validator before store packaging', () => {
    expect(workflow).toContain('core-character-release-authority:');
    expect(workflow).toContain('node apps/web/scripts/validate-core-character-assets.mjs');
    expect(workflow).toContain('release_authorized:');
    expect(workflow).toContain('CORE_CHARACTER_RELEASE_AUTHORITY=BLOCKED');
    expect(workflow).toContain('GITHUB_EVENT_NAME');
  });

  it('blocks all store-facing packaging/runtime jobs behind character authority', () => {
    for (const job of [
      'android-release:',
      'ios-release-compile:',
      'runtime-mobile-e2e:',
      'ios-device-archive:',
    ]) {
      const index = workflow.indexOf(job);
      expect(index).toBeGreaterThan(-1);
      const block = workflow.slice(index, index + 220);
      expect(block).toContain('needs: core-character-release-authority');
      expect(block).toContain("if: needs.core-character-release-authority.outputs.release_authorized == 'true'");
    }
  });

  it('allows PR review while release/manual qualification remains fail-closed', () => {
    expect(workflow).toContain('Pull-request qualification remains mergeable');
    expect(workflow).toContain('Release/manual store qualification is blocked');
  });
});
