import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { integrationPaths, authenticationPaths, delegationSteps, delegationActors, activityDestinations, attributionTypes } from '../src/lib/third-party-agent-governance.ts';

const post = '2026-11-29-governing-code-first-agents-agent-365.mdx';
const slug = 'governing-code-first-agents-agent-365';

test('external-agent visual preserves the three integration routes with local limits', () => {
  assert.equal(integrationPaths.length, 3);
  for (const route of integrationPaths) {
    assert.ok(route.gains.length && route.limits.length && route.detail);
  }
  assert.match(integrationPaths[0].examples, /Google Vertex AI/);
  assert.match(integrationPaths[0].examples, /Claude Managed Agents/);
  assert.match(integrationPaths[0].gains.join(' '), /Frontier/);
  assert.match(integrationPaths[0].limits.join(' '), /manual/);
  assert.doesNotMatch(integrationPaths.map(p => p.tag).join(' '), /Full governance/);
});

test('both token paths return the token to the agent before the API call', () => {
  assert.equal(authenticationPaths.length, 2);
  for (const pattern of authenticationPaths) {
    assert.equal(pattern.steps.length, 4);
    assert.equal(pattern.steps[2].to, 0);
    assert.deepEqual([pattern.steps[3].from, pattern.steps[3].to], [0, 3]);
    for (const step of pattern.steps) {
      assert.ok(pattern.nodes[step.from] && pattern.nodes[step.to]);
    }
  }
});

test('delegated exchange preserves five actors, seven steps and two assertions', () => {
  assert.equal(delegationActors.length, 5);
  assert.equal(delegationSteps.length, 7);
  assert.equal(delegationSteps[4].token, 'T1 + Tc');
  assert.match(delegationSteps[0].text, /audienced to the agent identity blueprint/);
  assert.match(delegationSteps[5].text, /Conditional Access.*user/);
  assert.equal(delegationSteps[6].to, 4);
});

test('evidence map separates operations, compliance, investigation and identity attribution', () => {
  assert.equal(activityDestinations.length, 3);
  assert.equal(attributionTypes.length, 3);
  assert.match(activityDestinations[0].detail, /30 days/);
  assert.match(activityDestinations[1].detail, /spans alone do not enable/);
  assert.match(activityDestinations[2].detail, /not an automatic copy/);
});

test('external-agent article declares publication status and contains exactly the four native scenes', () => {
  const source = fs.readFileSync(path.join('src/content/posts', post), 'utf8');
  const frontmatter = source.split('---')[1];
  assert.match(frontmatter, /^draft: (true|false)$/m);
  const scenes = [...source.matchAll(/<ThirdPartyAgentGovernance scene="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(scenes, ['integration','authentication','delegation','activity']);
});

test('production respects this article publication flag in routes and discovery surfaces', () => {
  const source = fs.readFileSync(path.join('src/content/posts', post), 'utf8');
  const isDraft = /^draft: true$/m.test(source.split('---')[1]);
  if (!isDraft) {
    assert.equal(fs.existsSync(path.join('dist/tech', slug, 'index.html')), true);
    assert.ok(fs.readFileSync('dist/rss.xml', 'utf8').includes(slug));
    return;
  }
  assert.equal(fs.existsSync(path.join('dist/tech', slug)), false);
  function walk(dir) {
    return fs.readdirSync(dir, {withFileTypes:true}).flatMap(entry => {
      const p = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(p) : [p];
    });
  }
  const files = walk('dist');
  // Astro may compile a draft's imported CSS; no public article or social image may be emitted.
  assert.equal(files.some(file => file.includes(slug) && /\.(html|png|jpe?g|webp|svg)$/.test(file)), false);
  for (const file of files.filter(p => /\.(html|xml|json)$/.test(p))) {
    assert.equal(fs.readFileSync(file, 'utf8').includes('Third-Party Agents in Agent 365: Follow the Integration'), false, file);
  }
});
