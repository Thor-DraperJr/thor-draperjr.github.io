import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const source = new URL('../src/', import.meta.url);
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const name = path.join(dir, entry.name);
  return entry.isDirectory() ? walk(name) : [name];
});
test('palette declarations do not invalidate inherited tokens through self-reference', () => {
  const cycles = walk(source.pathname).filter((file) => /\.(astro|css)$/.test(file)).flatMap((file) => {
    const text = fs.readFileSync(file, 'utf8');
    return [...text.matchAll(/(--[\w-]+)\s*:\s*var\(\s*\1\s*\)/g)].map(([declaration]) => ({ file, declaration }));
  });
  assert.deepEqual(cycles, [], 'inherit a global token or use a distinct local alias');
});

test('retired Wada Sanzo, Mako Refined, and legacy Tailwind blue hexes stay out of site styles and components', () => {
  const retired = /#(?:009087|006e93|041b23|062a36|fff3b2|a0d2a8|008fd3|0a2130|f4c430|2563eb)\b/gi;
  const hits = walk(source.pathname)
    .filter((file) => /\.(astro|css|ts)$/.test(file) || file.endsWith('/resume.md'))
    .flatMap((file) => {
      const text = fs.readFileSync(file, 'utf8');
      const matches = [...text.matchAll(retired)].map(([hex]) => hex.toLowerCase());
      return matches.length ? [{ file: path.relative(source.pathname, file), matches: [...new Set(matches)] }] : [];
    });
  assert.deepEqual(hits, [], 'use canonical Japanese Traditional tokens from global.css');
});
