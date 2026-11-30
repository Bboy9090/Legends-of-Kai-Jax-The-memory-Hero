const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createRequire } = require('node:module');
const { test } = require('node:test');
const cliRequire = createRequire(require.resolve('@capacitor/cli/package.json'));
const tar = cliRequire('tar');
const { extractTemplate } = cliRequire('./dist/util/template.js');

test('Capacitor extracts a real Android template with resolved tar', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'capacitor-template-test-'));
  try {
    const source = path.join(root, 'source');
    await fs.mkdir(source);
    const contents = '<manifest package="test.fixture" />\n';
    await fs.writeFile(path.join(source, 'AndroidManifest.xml'), contents);
    const archive = path.join(root, 'template.tar.gz');
    await tar.create({ gzip: true, file: archive, cwd: source }, ['AndroidManifest.xml']);
    const target = path.join(root, 'target');
    await extractTemplate(archive, target);
    assert.equal(await fs.readFile(path.join(target, 'AndroidManifest.xml'), 'utf8'), contents);
    await assert.rejects(extractTemplate(path.join(root, 'missing.tar'), path.join(root, 'bad')));
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
