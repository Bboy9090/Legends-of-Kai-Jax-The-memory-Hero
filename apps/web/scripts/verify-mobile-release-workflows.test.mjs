import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const load = name => readFileSync(join(root, '.github/workflows', name), 'utf8');
const debug = load('android-build.yml');
const signed = load('mobile-signed-release.yml');
const SHA = 'a'.repeat(40);
const OTHER = 'b'.repeat(40);

// Run the *actual* workflow shell blocks with isolated fixture functions.
// There are no real GitHub requests, signing credentials or artifact uploads.
function shellBlock(doc, name) {
  const lines = doc.split('\n');
  const index = lines.findIndex(line => line.trim() === '- name: ' + name);
  assert.ok(index >= 0, 'missing step: ' + name);
  const end = lines.findIndex((line, i) => i > index && /^      - name: /.test(line));
  const step = lines.slice(index, end < 0 ? undefined : end);
  const at = step.findIndex(line => line.trim() === 'run: |');
  assert.ok(at >= 0, 'missing run block: ' + name);
  const block = [];
  for (const line of step.slice(at + 1)) {
    if (line.trim() && !line.startsWith('          ')) break;
    block.push(line.slice(10));
  }
  return block.join('\n');
}

const fakeGh = `
gh() {
  printf '%s\\n' "$*" >> "$CALL_LOG"
  case "$2" in
    view)
      if [[ "$*" == *"--json"* ]]; then
        printf '%s\\n' "$RELEASE_JSON"
      elif [[ "$EXISTS" == 'false' ]]; then
        return 1
      fi
      ;;
    create)
      [[ "$*" == *"--draft"* && "$*" == *"--prerelease"* ]] || return 91
      ;;
    upload)
      [[ "$*" != *"--clobber"* ]] || return 92
      return "$UPLOAD_STATUS"
      ;;
    *) return 93 ;;
  esac
}
`;

function execute(script, fixture, vars = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'kai-release-fixture-'));
  try {
    mkdirSync(join(directory, 'app/build/outputs/bundle/release'), { recursive:true });
    mkdirSync(join(directory, 'build/export'), { recursive:true });
    writeFileSync(join(directory,'app/build/outputs/bundle/release/app-release.aab'),'fixture');
    writeFileSync(join(directory,'build/export/fixture.ipa'),'fixture');
    const log = join(directory, 'calls.log');
    writeFileSync(log, '');
    const result = spawnSync('bash', ['-e', '-o', 'pipefail', '-c', fixture + '\n' + script], {
      cwd: directory, encoding: 'utf8',
      env: { ...process.env, CALL_LOG: log, SHA, COMMIT_SHA: SHA, WORKFLOW_SHA: SHA,
        WORKFLOW_REF: 'refs/heads/main', REPOSITORY:'example/fixture', PR_NUMBER: '481',
        GITHUB_RUN_ID: '1234', GITHUB_RUN_ATTEMPT:'2',
        RELEASE_JSON: JSON.stringify({isDraft:true,isPrerelease:true,targetCommitish:SHA}),
        EXISTS: 'true', UPLOAD_STATUS: '0', ORIGIN_SHA:SHA, CHECKOUT_SHA:SHA,
        REGRESSION_STATUS:'0', APPROVAL_STATUS:'0', ...vars }
    });
    return { ...result, calls: readFileSync(log,'utf8') };
  } finally {
    rmSync(directory, { recursive:true, force:true });
  }
}

for (const [doc, name] of [
  [debug,'Publish PR debug APK as draft QA release'],
  [debug,'Preserve non-PR debug APK as private draft QA release'],
  [signed,'Persist signed AAB as private draft release asset'],
  [signed,'Persist signed IPA as private draft release asset']
]) {
  test(name + ': only matching unpublished prerelease; immutable per-attempt upload', () => {
    const script = shellBlock(doc, name);
    for (const existing of ['false','true']) {
      const r = execute(script, fakeGh, { EXISTS: existing });
      assert.equal(r.status, 0, r.stderr);
      assert.match(r.calls,/release upload .*r1234-a2/);
      assert.doesNotMatch(r.calls,/--clobber/);
      if (existing === 'false') assert.match(r.calls,/release create .*--draft --prerelease/);
      else assert.doesNotMatch(r.calls,/release create/);
      if (doc === debug) assert.match(r.calls,/QA-QUALIFICATION\.txt/);
    }
    for (const state of [
      {isDraft:false,isPrerelease:true,targetCommitish:SHA},
      {isDraft:true,isPrerelease:false,targetCommitish:SHA},
      {isDraft:true,isPrerelease:true,targetCommitish:OTHER},
      {isDraft:true,isPrerelease:true},
      null
    ]) {
      const r = execute(script, fakeGh, { RELEASE_JSON: JSON.stringify(state) });
      assert.notEqual(r.status, 0, 'invalid release metadata passed');
      assert.doesNotMatch(r.calls,/release upload/);
    }
    const rejectedUpload = execute(script, fakeGh, {UPLOAD_STATUS:'5'});
    assert.notEqual(rejectedUpload.status, 0);
  });
}

const fakeAuthority = `
git() {
  printf 'git %s\\n' "$*" >> "$CALL_LOG"
  case "$1" in
    clone) mkdir source ;;
    fetch|checkout) : ;;
    rev-parse) if [[ "$2" == origin/main ]]; then echo "$ORIGIN_SHA"; else echo "$CHECKOUT_SHA"; fi ;;
    *) return 94 ;;
  esac
}
node() {
  printf 'node %s\\n' "$*" >> "$CALL_LOG"
  if [[ "$1" == --test ]]; then return "$REGRESSION_STATUS"; else return "$APPROVAL_STATUS"; fi
}
`;

test('signed mobile dispatch dependencies require success of an exact main authority job', () => {
  for (const name of ['android-signed-aab','ios-signed-ipa']) {
    const i = signed.indexOf('  '+name+':\n');
    assert.ok(i >= 0);
    const job = signed.slice(i).split('\n  ', 2)[0];
    // The next two lines are the actual job declaration and condition.
    const header = signed.slice(i).split('\n').slice(0,3).join('\n');
    assert.match(header,/needs: release-authority/);
    assert.match(header,/needs\.release-authority\.result == 'success'/);
    assert.ok(job.length > 0);
  }
  const script = shellBlock(signed,'Validate exact authorized source before any signing job');
  const pass = execute(script, fakeAuthority);
  assert.equal(pass.status,0,pass.stderr);
  assert.match(pass.calls,/node --test apps\/web\/scripts\/validate-core-character-assets\.test\.mjs/);
  assert.match(pass.calls,/node apps\/web\/scripts\/validate-core-character-assets\.mjs/);
  for (const [vars, expected] of [
    [{COMMIT_SHA:'invalid'},1],
    [{WORKFLOW_REF:'refs/heads/feature'},1],
    [{WORKFLOW_SHA:OTHER},1],
    [{ORIGIN_SHA:OTHER},1],
    [{CHECKOUT_SHA:OTHER},1],
    [{REGRESSION_STATUS:'1'},1],
    [{APPROVAL_STATUS:'1'},1],
    [{APPROVAL_STATUS:'2'},2]
  ]) {
    const r = execute(script, fakeAuthority, vars);
    assert.equal(r.status,expected,JSON.stringify(vars)+' '+r.stderr);
    if ('REGRESSION_STATUS' in vars) assert.doesNotMatch(r.calls,/^node apps\/web\/scripts\/validate-core-character-assets\.mjs$/m);
  }
});

const mobile = load('mobile-store-readiness.yml');
test('audio integrity distinguishes pending PR assets from production failures', () => {
  const script = shellBlock(mobile, 'Audit actual packaged audio and report missing assets');
  const fixture = `
node() {
  printf '%s\\n' "$*" >> "$CALL_LOG"
  printf '%s\\n' "$AUDIO_MARKER"
  return "$AUDIO_STATUS"
}
`;
  for (const [event, status, marker, expected] of [
    ['pull_request','0','AUDIO_ASSET_BYTES_AND_DECODE_OK',0],
    ['pull_request','2','BLOCKED_AUDIO_ASSETS_MISSING',0],
    ['pull_request','2','UNEXPECTED FAILURE',1],
    ['pull_request','1','ERROR_AUDIO_ASSET_INTEGRITY',1],
    ['workflow_dispatch','2','BLOCKED_AUDIO_ASSETS_MISSING',2],
    ['push','1','ERROR_AUDIO_ASSET_INTEGRITY',1],
  ]) {
    const result = execute(script, fixture, {GITHUB_EVENT_NAME:event,AUDIO_STATUS:status,AUDIO_MARKER:marker});
    assert.equal(result.status,expected,event+' '+status+' '+result.stderr);
    assert.match(result.calls,/validate-audio-assets\.mjs --packaged/);
    if (status === '2' && expected === 0) assert.match(result.stdout,/AUDIO_RELEASE_AUTHORITY=blocked-missing-assets/);
  }
  const authority = shellBlock(signed,'Validate exact authorized source before any signing job');
  assert.match(authority,/node apps\/web\/scripts\/validate-audio-assets\.mjs/);
  for (const doc of [signed,mobile]) {
    const nativeBuilds = [...doc.matchAll(/pnpm -C apps\/web build\n\s+node apps\/web\/scripts\/validate-audio-assets\.mjs --packaged\n\s+cd apps\/web/g)];
    assert.equal(nativeBuilds.length, doc === signed ? 2 : 3);
  }
});
