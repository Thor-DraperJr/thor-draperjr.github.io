import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const expected = {
  walking: ['signal-human', 'signal-cover', 'signal-strengths', 'signal-voices', 'signal-ask'],
  'website-presentation': ['vw-ask', 'vw-rules', 'vw-team', 'vw-proof', 'vw-gate'],
  'first-pr': ['fpr-cover', 'fpr-safety', 'fpr-github', 'fpr-path', 'fpr-tools', 'fpr-loop', 'fpr-diff', 'fpr-correction', 'fpr-recap', 'fpr-finish'],
};

for (const [deck, ids] of Object.entries(expected)) {
  test(`deck audit discovers and navigates ${deck} live at mobile size`, { timeout: 120000 }, () => {
    const run = spawnSync(process.execPath, ['scripts/deck-audit.mjs', `--deck=${deck}`, '--viewport=mobile-port'], {
      cwd: process.cwd(), encoding: 'utf8', timeout: 100000,
    });
    assert.equal(run.status, 0, `${run.error || ''}\n${run.stdout}\n${run.stderr}`);
    const out = deck === 'walking' ? 'deck-audit' : deck === 'first-pr' ? 'first-pr-audit' : '.artifacts/website-presentation-audit';
    const reportPath = path.resolve(out, 'mobile-port', 'report.json');
    const report = JSON.parse(readFileSync(reportPath, 'utf8'));
    assert.deepEqual(report.sections, ids);
    assert.deepEqual(Object.keys(report.results), ids);
    assert.deepEqual(report.failures, []);
    for (const id of ids) {
      assert.ok(existsSync(path.resolve(out, 'mobile-port', `${id}.png`)), `${id} screenshot`);
      assert.deepEqual(report.results[id].failures, [], id);
    }
  });
}
