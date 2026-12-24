// Checks that src/theme.ts uses the colours in the table in guftgu-design/DESIGN.md.
// Run: node scripts/check-theme.mjs
import { existsSync, readFileSync } from 'node:fs';

const designPath = 'guftgu-design/DESIGN.md';
if (!existsSync(designPath)) {
  console.log('skipped: guftgu-design/DESIGN.md is not in this checkout');
  process.exit(0);
}

const design = readFileSync(designPath, 'utf8');
const theme = readFileSync('src/theme.ts', 'utf8');

// Rows look like: | bg | #131211 | Screen background |
const rows = [...design.matchAll(/^\|\s*(\w+)\s*\|\s*(#[0-9a-fA-F]{6})\s*\|/gm)];
if (rows.length < 10) {
  console.error(`FAIL: expected at least 10 colours in DESIGN.md, found ${rows.length}`);
  process.exit(1);
}

let failed = 0;
for (const [, name, hex] of rows) {
  const used = new RegExp(`^\\s*${name}:\\s*'${hex}'`, 'im').test(theme);
  if (!used) {
    console.error(`FAIL: theme.ts has no ${name}: '${hex}'`);
    failed++;
  }
}
if (failed) process.exit(1);
console.log(`ok: all ${rows.length} colours in DESIGN.md match src/theme.ts`);
