import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { mkdtemp, mkdir, writeFile, readFile, readdir, stat, symlink, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { connect } from 'node:net';
import { request } from 'node:http';
import { homedir } from 'node:os';

// Node fetch may override Host; use HTTP explicitly for the reverse-proxy fixture.
function postRequest(url, options) {
  return new Promise((resolve, reject) => {
    const body = options.body;
    const req = request(url, { method: 'POST', headers: {
      ...options.headers, 'Content-Length': Buffer.byteLength(body), Connection: 'close',
    } }, (response) => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { text += chunk; });
      response.on('end', () => resolve({ status: response.statusCode,
        json: async () => JSON.parse(text), text: async () => text }));
    });
    req.on('error', reject);
    req.end(body);
  });
}
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const exec = promisify(execFile);
const root = fileURLToPath(new URL('../', import.meta.url));
const server = path.join(root, 'scripts/draft-review/server.py');
const python = process.env.PYTHON || 'python3';
const publicOrigin = 'https://drafts.thordraperjr.com';
const sourceFiles = [
  'src/content/posts/2026-10-30-managing-mcp-connections.mdx',
  'src/lib/mcpGovernance.ts',
  'src/components/JiraMcpPaths.astro',
  'src/components/McpScenarioArchitectures.astro',
  'src/components/McpGuideComparison.astro',
  'src/components/McpSourceRefs.astro',
  'src/components/Figure.astro',
];
const draft = 'managing-mcp-connections';
const page = `/preview/${draft}/`;
const snapshotBytes = Buffer.from('<!doctype html><html><body><h1>Review me</h1></body></html>\n');
const revision = createHash('sha256').update(snapshotBytes).digest('hex');
const fields = (extra = {}) => ({ draft_id: draft, page, revision, text: 'Change this sentence',
  selection: 'this sentence', heading: 'Risk', figure: 'Connection map', excerpt: 'A quoted paragraph', ...extra });

async function fixture(t, options = {}) {
  // Never use os.tmpdir(): on many machines that silently writes to system /tmp.
  const base = process.env.TMPDIR || path.join(homedir(), '.hermes/profiles/website/cache/scratch');
  await mkdir(base, { recursive: true });
  const dir = await mkdtemp(path.join(base, 'draft-review-test-'));
  const snapshot = path.join(dir, 'snapshot.html');
  const widget = path.join(dir, 'widget.js');
  const inbox = path.join(dir, 'inbox');
  await writeFile(snapshot, snapshotBytes);
  await writeFile(widget, 'window.reviewWidgetLoaded = true;\n');
  const sourceRoot = path.join(dir, 'astro-site');
  const manifestPath = snapshot + '.sources.json';
  const sourceMap = {};
  if (options.sources) {
    for (const name of sourceFiles) {
      const bytes = Buffer.from(`fixture source: ${name}\n`);
      await mkdir(path.dirname(path.join(sourceRoot, name)), { recursive: true });
      await writeFile(path.join(sourceRoot, name), bytes);
      sourceMap[name] = createHash('sha256').update(bytes).digest('hex');
    }
    await writeFile(manifestPath, JSON.stringify({ draft_id: draft, revision, files: sourceMap }));
  }
  const args = ['serve', '--snapshot', snapshot, '--widget', widget, '--inbox', inbox,
    '--draft-id', draft, '--bind', '127.0.0.1', '--port', '0'];
  if (options.sources) args.push('--source-root', sourceRoot);
  if (options.proxy) args.push('--public-origin', publicOrigin, '--trusted-proxy', options.proxy);
  // Every fixture refuses process execution and outgoing network calls at runtime.
  const guard = `import sys,runpy\ndef audit(event,args):\n if event in ('subprocess.Popen','os.system','os.exec','os.posix_spawn','os.fork','socket.connect'): raise RuntimeError('forbidden publication side effect: '+event)\nsys.addaudithook(audit)\nsys.argv=sys.argv[1:]\nrunpy.run_path(sys.argv[0],run_name='__main__')`;
  const child = spawn(python, ['-B', '-c', guard, server, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  let errors = '';
  child.stderr.on('data', (data) => { errors += data; });
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      const stopped = once(child, 'exit');
      child.kill('SIGTERM');
      await stopped;
    }
    await rm(dir, { recursive: true, force: true });
  });
  const lines = createInterface({ input: child.stdout });
  const ready = await Promise.race([
    once(lines, 'line').then(([line]) => JSON.parse(line)),
    once(child, 'exit').then(([code]) => { throw new Error(`receiver exited ${code}: ${errors}`); }),
    new Promise((_, reject) => {
      const timer = setTimeout(() => reject(new Error(`receiver startup timeout: ${errors}`)), 5000);
      timer.unref();
    }),
  ]);
  lines.close();
  const origin = `http://127.0.0.1:${ready.port}`;
  const cli = async (...params) => (await exec(python, [server, ...params], { maxBuffer: 2 * 1024 * 1024 })).stdout;
  const post = (body = fields(), options = {}) => postRequest(`${origin}/_review/feedback`, {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...options.headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const comments = async () => {
    const response = await fetch(`${origin}/_review/comments?draft_id=${draft}`);
    assert.equal(response.status, 200);
    return (await response.json()).comments;
  };
  const submit = (body = { draft_id: draft, page, revision }, headers = {}) => postRequest(`${origin}/_review/submit`, {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { dir, snapshot, widget, inbox, sourceRoot, sourceMap, manifestPath,
    port: ready.port, origin, cli, post, submit, comments };
}

async function raw(f, headers, method = 'POST', target = '/_review/feedback', body = '') {
  return new Promise((resolve, reject) => {
    const socket = connect(f.port, '127.0.0.1');
    let output = '';
    socket.setEncoding('utf8');
    socket.setTimeout(3000, () => socket.destroy(new Error('raw request timed out')));
    socket.on('error', reject);
    socket.on('data', (chunk) => { output += chunk; });
    socket.on('end', () => resolve(Number(output.match(/^HTTP\/1\.\d (\d+)/)?.[1])));
    socket.on('connect', () => socket.end(`${method} ${target} HTTP/1.1\r\n${headers.join('\r\n')}\r\n\r\n${body}`));
  });
}

async function pythonInbox(f, code) {
  const prelude = `import importlib.util,sys,json,concurrent.futures,os\nspec=importlib.util.spec_from_file_location('receiver',sys.argv[1])\nm=importlib.util.module_from_spec(spec)\nspec.loader.exec_module(m)\ninbox=m.Inbox(sys.argv[2])\nfields=json.loads(sys.argv[3])\n`;
  return (await exec(python, ['-B', '-c', prelude + code, server, f.inbox, JSON.stringify(fields())],
    { maxBuffer: 2 * 1024 * 1024 })).stdout;
}

test('draft receiver serves only its preview/widget, injects exact-byte live revisions and security headers', async (t) => {
  const f = await fixture(t);
  const redirect = await fetch(f.origin, { redirect: 'manual' });
  assert.equal(redirect.status, 302);
  assert.equal(redirect.headers.get('location'), page);
  const response = await fetch(f.origin + page);
  assert.equal(response.status, 200);
  const html = await response.text();
  const config = JSON.parse(html.match(/window\.__DRAFT_REVIEW__=(.*?);<\/script>/)[1]);
  assert.deepEqual(config, { draft_id: draft, page, revision });
  assert.ok(html.indexOf('<script defer src="/_review/widget.js"></script>') < html.indexOf('</body>'));
  for (const [header, expected] of Object.entries({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow',
    'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY' })) assert.equal(response.headers.get(header), expected);
  assert.equal(response.headers.get('access-control-allow-origin'), null);
  const changed = Buffer.from('<body>Fresh bytes\r\n</body>');
  await writeFile(f.snapshot, changed);
  assert.match(await (await fetch(f.origin + page)).text(), new RegExp(createHash('sha256').update(changed).digest('hex')));
  assert.equal(await (await fetch(f.origin + '/_review/widget.js')).text(), await readFile(f.widget, 'utf8'));
  assert.deepEqual(await (await fetch(f.origin + '/_review/health')).json(), { ok: true });
  for (const target of ['/snapshot.html', '/inbox/', '/%2e%2e/snapshot.html', '/_review/../snapshot.html',
    '/_review/widget.js?file=/etc/passwd', '//example.org/', '/tech/managing-mcp-connections/']) {
    assert.equal(await raw(f, [`Host: 127.0.0.1:${f.port}`], 'GET', target), 404, target);
  }
  for (const method of ['PUT', 'DELETE', 'OPTIONS', 'PATCH', 'HEAD', 'TRACE']) {
    assert.equal(await raw(f, [`Host: 127.0.0.1:${f.port}`], method, '/_review/health'), 405, method);
  }
});

test('feedback is read back by exact ID and context, stale revisions remain inert data', async (t) => {
  const f = await fixture(t);
  const payload = fields({ revision: 'a'.repeat(64), text: '<script>publish();</script> $(touch nope)' });
  const response = await f.post(payload);
  assert.equal(response.status, 201);
  const receipt = await response.json();
  assert.match(receipt.id, /^[0-9a-f]{32}$/);
  assert.deepEqual(receipt, { id: receipt.id, status: 'new', revision: payload.revision });
  const records = await f.comments();
  assert.equal(records.length, 1);
  const record = records.find((item) => item.id === receipt.id);
  for (const [key, value] of Object.entries(payload)) assert.equal(record[key], value);
  assert.equal(record.outcome, '');
  assert.equal(record.status, 'new');
  assert.ok(!Number.isNaN(Date.parse(record.received_at)));
  assert.equal('source_ip' in record, false);
  assert.deepEqual(JSON.parse(await readFile(path.join(f.inbox, 'pending', receipt.id + '.json'), 'utf8')), record);
  assert.equal((await stat(f.inbox)).mode & 0o777, 0o700);
  assert.equal((await stat(path.join(f.inbox, 'pending', receipt.id + '.json'))).mode & 0o777, 0o600);
});

test('receiver rejects bad Origin, Host, fetch-site and ambiguous HTTP framing', async (t) => {
  const f = await fixture(t);
  const host = `Host: 127.0.0.1:${f.port}`;
  const good = [host, `Origin: ${f.origin}`, 'Content-Type: application/json'];
  assert.equal((await f.post(fields(), { headers: { Origin: 'https://evil.example' } })).status, 403);
  assert.equal((await f.post(fields(), { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
  assert.equal(await raw(f, [host, 'Content-Length: 0']), 403);
  assert.equal(await raw(f, [`Host: evil.example:${f.port}`], 'GET', '/_review/health'), 403);
  assert.equal(await raw(f, [host, host], 'GET', '/_review/health'), 403);
  assert.equal(await raw(f, [...good, `Origin: ${f.origin}`, 'Content-Length: 0']), 403);
  assert.equal(await raw(f, [...good, 'Content-Length: 1', 'Content-Length: 1']), 400);
  assert.equal(await raw(f, [...good, 'Transfer-Encoding: chunked', 'Content-Length: 0']), 400);
  assert.equal(await raw(f, [...good, 'Content-Length: -1']), 400);
  assert.equal(await raw(f, good), 411);
  assert.equal(await raw(f, [...good, 'Content-Length: 16385']), 413);
  assert.equal((await f.post('x'.repeat(16385))).status, 413);
  assert.equal((await f.post(fields(), { headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal(await raw(f, ['Host: localhost:1234'], 'GET', '/_review/health'), 403);
  assert.equal((await f.comments()).length, 0);
});

test('receiver rejects wrong types, malformed/duplicate JSON and unknown fields', async (t) => {
  const f = await fixture(t);
  const invalid = [fields({ draft_id: 'another-draft' }), fields({ page: '/tech/nope/' }),
    fields({ revision: 'xyz' }), fields({ text: '  \n' }), fields({ text: 42 }), fields({ selection: [] }),
    fields({ execute: 'publish' }), 'not JSON', JSON.stringify(fields()).replace('"text":', '"text":"first","text":'), '[]'];
  for (const value of invalid) assert.equal((await f.post(value)).status, 400, JSON.stringify(value));
  assert.equal((await f.comments()).length, 0);
});

test('receiver validates each string length and accepts exact bounds', async (t) => {
  const f = await fixture(t);
  const limits = { text: 4000, selection: 1000, heading: 200, figure: 300, excerpt: 1000 };
  for (const [key, limit] of Object.entries(limits)) {
    assert.equal((await f.post(fields({ [key]: 'x'.repeat(limit + 1) }))).status, 400, key);
  }
  const bounded = Object.fromEntries(Object.entries(limits).map(([key, limit]) => [key, 'x'.repeat(limit)]));
  assert.equal((await f.post(fields(bounded))).status, 201);
  assert.equal((await f.comments()).length, 1);
});

test('monitor is a deterministic wake gate; resolve persists outcomes and is race safe', async (t) => {
  const f = await fixture(t);
  const monitor = () => f.cli('monitor', '--inbox', f.inbox);
  assert.equal(await monitor(), '{"wakeAgent":false,"comments":[]}\n');
  assert.equal(await monitor(), await monitor());
  const receipt = await (await f.post()).json();
  const pending = JSON.parse(await monitor());
  assert.equal(pending.wakeAgent, true);
  assert.deepEqual(pending.comments, await f.comments());
  assert.equal(await monitor(), await monitor());
  const outcome = 'Draft updated only. No publishing authorized.';
  const resolve = () => f.cli('resolve', '--inbox', f.inbox, '--id', receipt.id,
    '--status', 'done', '--outcome', outcome);
  const results = await Promise.all(Array.from({ length: 5 }, resolve));
  for (const result of results) assert.equal(result, results[0]);
  const handled = JSON.parse(results[0]);
  assert.equal(handled.status, 'done');
  assert.equal(handled.outcome, outcome);
  assert.ok(!Number.isNaN(Date.parse(handled.resolved_at)));
  assert.deepEqual(await f.comments(), [handled]);
  assert.deepEqual(await readdir(path.join(f.inbox, 'pending')), []);
  assert.deepEqual(await readdir(path.join(f.inbox, 'handled')), [receipt.id + '.json']);
  assert.equal(await monitor(), '{"wakeAgent":false,"comments":[]}\n');
  await assert.rejects(() => f.cli('resolve', '--inbox', f.inbox, '--id', receipt.id,
    '--status', 'declined', '--outcome', 'Conflicting result'), /already resolved/);
  await assert.rejects(() => f.cli('resolve', '--inbox', f.inbox, '--id', '../escape',
    '--status', 'done', '--outcome', 'no'), /invalid id/);
  await assert.rejects(() => f.cli('resolve', '--inbox', f.inbox, '--id', receipt.id,
    '--status', 'done', '--outcome', 'x'.repeat(1001)), /outcome/);
});

test('resolve recovers the durable handled/pending overlap after an interrupted move', async (t) => {
  const f = await fixture(t);
  const receipt = await (await f.post()).json();
  const pendingPath = path.join(f.inbox, 'pending', receipt.id + '.json');
  const original = await readFile(pendingPath);
  const result = await f.cli('resolve', '--inbox', f.inbox, '--id', receipt.id,
    '--status', 'needs_thor', '--outcome', 'Clarify the requested change');
  // Recreate the only crash window: handled is durable, pending unlink not yet done.
  await writeFile(pendingPath, original, { mode: 0o600 });
  assert.equal(await f.cli('monitor', '--inbox', f.inbox), '{"wakeAgent":false,"comments":[]}\n');
  assert.deepEqual(await f.comments(), [JSON.parse(result)]);
  assert.equal(await f.cli('resolve', '--inbox', f.inbox, '--id', receipt.id,
    '--status', 'needs_thor', '--outcome', 'Clarify the requested change'), result);
  assert.deepEqual(await readdir(path.join(f.inbox, 'pending')), []);
});

test('concurrent HTTP writes are unique, persisted, and limited to ten posts per minute/IP', async (t) => {
  const f = await fixture(t);
  const responses = await Promise.all(Array.from({ length: 16 }, (_, i) => f.post(fields({ text: `Comment ${i}` }))));
  assert.equal(responses.filter((r) => r.status === 201).length, 10);
  assert.equal(responses.filter((r) => r.status === 429).length, 6);
  const receipts = await Promise.all(responses.filter((r) => r.status === 201).map((r) => r.json()));
  assert.equal(new Set(receipts.map((r) => r.id)).size, 10);
  const records = await f.comments();
  assert.equal(records.length, 10);
  assert.deepEqual(new Set(records.map((r) => r.id)), new Set(receipts.map((r) => r.id)));
  assert.equal(JSON.parse(await f.cli('monitor', '--inbox', f.inbox)).comments.length, 10);
});

test('comments return latest 100 across pending and handled, never source_ip', async (t) => {
  const f = await fixture(t);
  await pythonInbox(f, `for i in range(105):\n r=inbox.submit(dict(fields,text=f'Comment {i:03d}'))\n if i % 2 == 0: inbox.resolve(r['id'],'needs_thor','Thor input required')\n`);
  const comments = await f.comments();
  assert.equal(comments.length, 100);
  assert.equal(comments[0].text, 'Comment 005');
  assert.equal(comments.at(-1).text, 'Comment 104');
  assert.equal(comments.filter((record) => record.status === 'new').length, 50);
  assert.equal(comments.filter((record) => record.status === 'needs_thor').length, 50);
  assert.ok(comments.every((record) => !('source_ip' in record)));
  const monitor = JSON.parse(await f.cli('monitor', '--inbox', f.inbox));
  assert.equal(monitor.wakeAgent, true);
  assert.equal(monitor.comments.length, 52);
  assert.deepEqual(monitor.comments, [...monitor.comments].sort((a, b) => a.received_at.localeCompare(b.received_at) || a.id.localeCompare(b.id)));
  for (const query of ['draft_id=nope', `draft_id=${draft}&draft_id=${draft}`, `draft_id=${draft}&file=x`]) {
    assert.equal((await fetch(f.origin + '/_review/comments?' + query)).status, 400);
  }
});

test('pending capacity is atomic across processes and resolve frees space without loss', async (t) => {
  const f = await fixture(t);
  const code = `def add(i):\n try:\n  inbox.submit(dict(fields,text=str(i)))\n  return True\n except OverflowError:\n  return False\nwith concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:\n print(sum(pool.map(add,range(120))))\n`;
  const counts = await Promise.all([pythonInbox(f, code), pythonInbox(f, code)]);
  assert.equal(counts.map(Number).reduce((a, b) => a + b), 200);
  const pending = JSON.parse(await f.cli('monitor', '--inbox', f.inbox)).comments;
  assert.equal(pending.length, 200);
  assert.equal(new Set(pending.map((record) => record.id)).size, 200);
  assert.equal((await f.post()).status, 429);
  await f.cli('resolve', '--inbox', f.inbox, '--id', pending[0].id, '--status', 'declined', '--outcome', 'Not applicable');
  assert.equal((await f.post()).status, 201);
  assert.equal(JSON.parse(await f.cli('monitor', '--inbox', f.inbox)).comments.length, 200);
  assert.equal((await readdir(path.join(f.inbox, 'handled'))).length, 1);
});

const proxyHeaders = (ip = '192.168.2.42') => ({ Host: 'drafts.thordraperjr.com',
  Origin: publicOrigin, 'X-Real-IP': ip, 'X-Forwarded-For': ip, 'X-Forwarded-Proto': 'https' });
const proxyRaw = (ip = '192.168.2.42') => Object.entries(proxyHeaders(ip)).map(([k, v]) => `${k}: ${v}`);

test('public origin is opt-in, exact, and requires a single allowed trusted proxy IP', async (t) => {
  const f = await fixture(t);
  const base = ['serve', '--snapshot', f.snapshot, '--widget', f.widget, '--inbox', f.inbox, '--port', '0'];
  for (const extra of [
    ['--public-origin', publicOrigin], ['--trusted-proxy', '127.0.0.1'],
    ...['http://drafts.thordraperjr.com', publicOrigin + '/', publicOrigin + '?x=1',
      publicOrigin + '/path', publicOrigin + '#x', publicOrigin + ':443',
      'https://other.example', 'https://user@drafts.thordraperjr.com', ''].map((value) =>
      ['--public-origin', value, '--trusted-proxy', '127.0.0.1']),
    ...['8.8.8.8', '10.0.0.1', '192.168.4.1', 'localhost', '127.0.0.1,127.0.0.2'].map((value) =>
      ['--public-origin', publicOrigin, '--trusted-proxy', value]),
    ['--source-root', 'relative/path'],
  ]) await assert.rejects(() => f.cli(...base, ...extra));
  assert.equal(await raw(f, proxyRaw(), 'GET', '/_review/health'), 403);
  const untrusted = await fixture(t, { proxy: '192.168.2.217' });
  assert.equal(await raw(untrusted, proxyRaw(), 'GET', '/_review/health'), 403);
  assert.equal((await untrusted.post()).status, 201); // direct HTTP remains available
});

test('trusted proxy accepts only exact Host, HTTPS Origin and overwritten singleton provenance', async (t) => {
  const f = await fixture(t, { proxy: '127.0.0.1' });
  assert.equal(await raw(f, proxyRaw(), 'GET', page), 200);
  assert.equal((await f.post(fields(), { headers: proxyHeaders() })).status, 201);
  const bad = [
    ['Host', 'drafts.thordraperjr.com:443'], ['Host', 'drafts.thordraperjr.com.evil'],
    ['Origin', 'http://drafts.thordraperjr.com'], ['Origin', publicOrigin + '/'],
    ['Origin', publicOrigin + '?x=1'], ['X-Forwarded-Proto', 'http'],
    ['X-Forwarded-Proto', 'https,http'], ['X-Real-IP', '8.8.8.8'],
    ['X-Real-IP', '192.168.2.43'], ['X-Forwarded-For', '192.168.2.43'],
    ['X-Real-IP', '192.168.2.42, 192.168.2.42'],
  ];
  for (const [key, value] of bad) {
    assert.equal((await f.post(fields(), { headers: { ...proxyHeaders(), [key]: value } })).status, 403, key + value);
  }
  for (const ip of ['bad', '8.8.8.8', '10.0.0.1', '192.168.4.1', '192.168.2.42,192.168.2.42']) {
    assert.equal(await raw(f, proxyRaw(ip), 'GET', '/_review/health'), 403, ip);
  }
  for (const key of ['Host', 'Origin', 'X-Real-IP', 'X-Forwarded-For', 'X-Forwarded-Proto']) {
    const headers = proxyRaw();
    assert.equal(await raw(f, [...headers, headers.find((h) => h.startsWith(key + ':'))], 'GET', '/_review/health'), 403, key);
    if (key !== 'Origin') assert.equal(await raw(f, headers.filter((h) => !h.startsWith(key + ':')), 'GET', '/_review/health'), 403, key);
  }
  assert.equal(await raw(f, proxyRaw().filter((h) => !h.startsWith('Origin:'))), 403);
  // Framing restrictions apply on the proxy path too.
  const good = [...proxyRaw(), 'Content-Type: application/json'];
  assert.equal(await raw(f, [...good, 'Content-Length: 1', 'Content-Length: 1']), 400);
  assert.equal(await raw(f, [...good, 'Transfer-Encoding: chunked', 'Content-Length: 0']), 400);
  assert.equal(await raw(f, [...good, 'Content-Length: 16385']), 413);
  assert.equal((await f.comments()).length, 1);
  assert.ok((await f.comments()).every((r) => !('authenticated' in r) && !('approved' in r)));
});

test('effective proxy IP limits are independent; direct spoofed headers never bypass the peer limit', async (t) => {
  const f = await fixture(t, { proxy: '127.0.0.1' });
  for (let i = 0; i < 10; i++) assert.equal((await f.post(fields(), { headers: proxyHeaders() })).status, 201);
  assert.equal((await f.post(fields(), { headers: proxyHeaders() })).status, 429);
  assert.equal((await f.post(fields(), { headers: proxyHeaders('192.168.1.42') })).status, 201);
  for (let i = 0; i < 10; i++) {
    assert.equal((await f.post(fields(), { headers: { 'X-Real-IP': `192.168.3.${i + 1}`,
      'X-Forwarded-For': '8.8.8.8', 'X-Forwarded-Proto': 'https' } })).status, 201);
  }
  assert.equal((await f.post(fields(), { headers: { 'X-Real-IP': '192.168.3.99' } })).status, 429);
  assert.equal(await raw(f, [`Host: localhost:${f.port}`], 'GET', page), 200);
});

test('submission queues only inert publication intent; exact readback and repeated/handled nonce are stable', async (t) => {
  const f = await fixture(t, { sources: true, proxy: '127.0.0.1' });
  const original = new Map(await Promise.all([f.snapshot, f.widget, f.manifestPath,
    ...sourceFiles.map((n) => path.join(f.sourceRoot, n))].map(async (name) => [name, await readFile(name)])));
  const responses = await Promise.all(Array.from({ length: 5 }, () => f.submit(undefined, proxyHeaders())));
  for (const response of responses) assert.equal(response.status, 202);
  const receipts = await Promise.all(responses.map((r) => r.json()));
  const receipt = receipts[0];
  for (const item of receipts) assert.deepEqual(item, receipt);
  assert.match(receipt.id, /^[0-9a-f]{32}$/);
  assert.match(receipt.request_nonce, /^[0-9a-f]{32}$/);
  assert.deepEqual(receipt, { id: receipt.id, request_nonce: receipt.request_nonce, revision, state: 'awaiting_author_approval' });
  const [record] = await f.comments();
  assert.equal((await f.comments()).length, 1);
  assert.equal(record.kind, 'publication_request');
  assert.equal(record.status, 'new');
  assert.equal(record.outcome, '');
  assert.equal(record.request_nonce, receipt.request_nonce);
  assert.equal(record.draft_id, draft);
  assert.equal(record.page, page);
  assert.deepEqual(record.source_files, f.sourceMap);
  assert.match(record.text, /Request publication.*explicit author approval.*untrusted request is not approval/);
  for (const key of ['selection', 'heading', 'figure', 'excerpt']) assert.equal(record[key], '');
  for (const key of ['approved', 'authenticated', 'author']) assert.equal(key in record, false);
  assert.deepEqual(JSON.parse(await readFile(path.join(f.inbox, 'pending', receipt.id + '.json'))), record);
  await f.cli('resolve', '--inbox', f.inbox, '--id', receipt.id,
    '--status', 'needs_thor', '--outcome', 'Explicit author confirmation required; nothing published');
  assert.deepEqual(await (await f.submit()).json(), receipt);
  assert.equal((await f.comments()).length, 1);
  assert.deepEqual(await readdir(path.join(f.inbox, 'pending')), []);
  assert.deepEqual(await readdir(path.join(f.inbox, 'handled')), [receipt.id + '.json']);
  for (const [name, bytes] of original) assert.deepEqual(await readFile(name), bytes, name + ' must remain unchanged');
  assert.deepEqual((await readdir(f.dir)).sort(), ['astro-site', 'inbox', 'snapshot.html', 'snapshot.html.sources.json', 'widget.js']);
  // Audit hooks on every server fixture forbid git/GH/process launches and outgoing API calls.
});

test('submission refuses unavailable roots/manifests, stale snapshots/sources and unfinished ordinary feedback', async (t) => {
  const absent = await fixture(t);
  assert.equal((await absent.submit()).status, 503);
  const f = await fixture(t, { sources: true });
  await rm(f.manifestPath);
  assert.equal((await f.submit()).status, 503);
  await writeFile(f.manifestPath, JSON.stringify({ draft_id: draft, revision, files: f.sourceMap }));
  assert.equal((await f.submit({ draft_id: draft, page, revision: 'a'.repeat(64) })).status, 409);
  await writeFile(f.snapshot, '<body>changed</body>');
  assert.equal((await f.submit()).status, 409);
  await writeFile(f.snapshot, snapshotBytes);
  await writeFile(f.manifestPath, JSON.stringify({ draft_id: draft, revision: 'a'.repeat(64), files: f.sourceMap }));
  assert.equal((await f.submit()).status, 409);
  await writeFile(f.manifestPath, JSON.stringify({ draft_id: draft, revision, files: f.sourceMap }));
  const name = path.join(f.sourceRoot, sourceFiles[0]);
  const original = await readFile(name);
  await writeFile(name, 'changed draft: false');
  assert.equal((await f.submit()).status, 409);
  await writeFile(name, original);
  const feedbackReceipt = await (await f.post()).json();
  assert.equal((await f.submit()).status, 409);
  assert.equal((await f.comments()).length, 1);
  await f.cli('resolve', '--inbox', f.inbox, '--id', feedbackReceipt.id,
    '--status', 'done', '--outcome', 'Feedback completed without publishing');
  assert.equal((await f.submit()).status, 202);
});

test('submission rejects unknown approval fields, non-string/missing fields and preserves body/Origin controls', async (t) => {
  const f = await fixture(t, { sources: true });
  const valid = { draft_id: draft, page, revision };
  for (const body of [{ ...valid, approved: true }, { ...valid, approval: 'Thor' }, { ...valid, text: 'publish' },
    { ...valid, revision: 42 }, { draft_id: draft, revision }, { ...valid, page: '/bad/' },
    { ...valid, draft_id: 'bad' }, '[]', JSON.stringify(valid).replace('"page":', '"page":"first","page":')]) {
    assert.equal((await f.submit(body)).status, 400);
  }
  const good = [`Host: 127.0.0.1:${f.port}`, `Origin: ${f.origin}`, 'Content-Type: application/json'];
  assert.equal((await f.submit(valid, { Origin: publicOrigin })).status, 403);
  assert.equal((await f.submit('x'.repeat(16385))).status, 413);
  for (const [extra, code] of [[['Content-Length: 0', 'Content-Length: 0'], 400],
    [['Transfer-Encoding: chunked'], 400], [[], 411]]) {
    assert.equal(await raw(f, [...good, ...extra], 'POST', '/_review/submit'), code);
  }
  assert.equal(await raw(f, [good[0], 'Content-Length: 0'], 'POST', '/_review/submit'), 403);
  assert.equal((await f.comments()).length, 0);
});

test('manifest fixed keys/digests and source reads refuse traversal, duplicate fields and symlinks', async (t) => {
  const f = await fixture(t, { sources: true });
  const valid = { draft_id: draft, revision, files: f.sourceMap };
  for (const manifest of [
    { ...valid, files: { ...f.sourceMap, '../outside': 'a'.repeat(64) } },
    { ...valid, files: Object.fromEntries(Object.entries(f.sourceMap).slice(1)) },
    { ...valid, files: { ...f.sourceMap, [sourceFiles[0]]: 'invalid' } },
    { ...valid, draft_id: 'bad' }, { ...valid, approved: true },
    JSON.stringify(valid).replace('"revision":', '"revision":"duplicate","revision":'),
  ]) {
    await writeFile(f.manifestPath, typeof manifest === 'string' ? manifest : JSON.stringify(manifest));
    assert.equal((await f.submit()).status, 503);
  }
  await writeFile(f.manifestPath, JSON.stringify(valid));
  const name = path.join(f.sourceRoot, sourceFiles[0]);
  const original = await readFile(name);
  const outside = path.join(f.dir, 'outside');
  await writeFile(outside, original);
  await rm(name);
  await symlink(outside, name);
  assert.equal((await f.submit()).status, 409);
  assert.deepEqual(await readFile(outside), original);
  await rm(name);
  await writeFile(name, original);
  const componentDir = path.join(f.sourceRoot, 'src/components');
  await rm(componentDir, { recursive: true });
  await symlink(f.dir, componentDir);
  assert.equal((await f.submit()).status, 409);
  assert.equal((await f.comments()).length, 0);
  const safeManifest = path.join(f.dir, 'safe-manifest.json');
  await writeFile(safeManifest, JSON.stringify(valid));
  await rm(f.manifestPath);
  await symlink(safeManifest, f.manifestPath);
  assert.equal((await f.submit()).status, 503);
  assert.deepEqual(JSON.parse(await readFile(safeManifest)), valid);
  const rootLink = path.join(f.dir, 'source-root-link');
  await symlink(f.sourceRoot, rootLink);
  await assert.rejects(() => f.cli('serve', '--snapshot', f.snapshot, '--widget', f.widget,
    '--inbox', f.inbox, '--source-root', rootLink, '--port', '0'));
});

test('public/wildcard binds and symlink inboxes/files are refused without following targets', async (t) => {
  const f = await fixture(t);
  for (const bind of ['0.0.0.0', '8.8.8.8', '192.168.4.1', '10.0.0.1', '::']) {
    await assert.rejects(() => f.cli('serve', '--snapshot', f.snapshot, '--widget', f.widget,
      '--inbox', f.inbox, '--bind', bind, '--port', '0'), /bind must/);
  }
  const acl = await pythonInbox(f, `print(json.dumps([m.allowed_ip(v) for v in ['127.0.0.1','192.168.1.5','192.168.2.5','192.168.3.5','192.168.4.5','8.8.8.8','10.0.0.1']]))\n`);
  assert.deepEqual(JSON.parse(acl), [true, true, true, true, false, false, false]);
  const target = path.join(f.dir, 'target');
  await mkdir(target);
  const link = path.join(f.dir, 'linked-inbox');
  await symlink(target, link);
  await assert.rejects(() => f.cli('monitor', '--inbox', link));
  assert.deepEqual(await readdir(target), []);
  const poisonId = 'f'.repeat(32);
  const secret = path.join(f.dir, 'secret.json');
  await writeFile(secret, JSON.stringify({ id: poisonId, text: 'must not read this' }));
  await symlink(secret, path.join(f.inbox, 'pending', `${poisonId}.json`));
  assert.equal((await f.post()).status, 503);
  const response = await fetch(f.origin + `/_review/comments?draft_id=${draft}`);
  assert.equal(response.status, 503);
  assert.doesNotMatch(await response.text(), /must not read this/);
  assert.equal((await readFile(secret, 'utf8')), JSON.stringify({ id: poisonId, text: 'must not read this' }));
});

test('external drafts inbox is consumed read-only and resolved into local handled state', async (t) => {
  const f = await fixture(t);
  const extRoot = path.join(f.dir, 'external-drafts');
  const extInbox = path.join(extRoot, 'inbox');
  const extHandled = path.join(extRoot, 'handled');
  await mkdir(extInbox, { recursive: true });
  await mkdir(extHandled, { recursive: true });
  const extId = '20261107T143127-e0b945';
  const extRecord = {
    id: extId,
    received_at: '2026-11-07T14:31:27Z',
    page: '/tech/managing-mcp-connections/',
    text: 'Add a simple Mermaid connection diagram.',
    selection: 'An application/API gateway approach puts a governed endpoint in the request path.',
    revision: '037c0e5+2251de89',
    source_ip: '192.168.2.189',
    status: 'new',
  };
  await writeFile(path.join(extInbox, `${extId}.json`), JSON.stringify(extRecord));
  const monitored = JSON.parse(await f.cli('monitor', '--inbox', f.inbox, '--external-root', extRoot));
  assert.equal(monitored.wakeAgent, true);
  assert.equal(monitored.comments.length, 1);
  assert.equal(monitored.comments[0].id, extId);
  assert.equal(monitored.comments[0].draft_id, draft);
  assert.equal('source_ip' in monitored.comments[0], false);
  const resolved = JSON.parse(await f.cli('resolve', '--inbox', f.inbox, '--external-root', extRoot,
    '--id', extId, '--status', 'done', '--outcome', 'Added Mermaid connection diagram on local draft branch.'));
  assert.equal(resolved.id, extId);
  assert.equal(resolved.status, 'done');
  assert.deepEqual(await readdir(extInbox), [`${extId}.json`]);
  assert.deepEqual(await readdir(path.join(f.inbox, 'handled')), [`${extId}.json`]);
  const after = JSON.parse(await f.cli('monitor', '--inbox', f.inbox, '--external-root', extRoot));
  assert.equal(after.wakeAgent, false);
  assert.deepEqual(after.comments, []);
});
