const test = require('node:test');
const assert = require('node:assert');
const { classesNeeded, buildRecovery, fallbackPlan } = require('../utils/attendanceMath');
const { _test } = require('../controllers/experimentController');

test('classesNeeded matches 3t - 4p for the 75% rule', () => {
  assert.strictEqual(classesNeeded(6, 10), 6);   // 6/10 -> need 6 more in a row: 12/16 = 75%
  assert.strictEqual(classesNeeded(30, 40), 0);  // exactly 75%
  assert.strictEqual(classesNeeded(0, 8), 24);   // 24/32 = 75%
  assert.strictEqual(classesNeeded(9, 10), 0);
  assert.strictEqual(classesNeeded(0, 0), 0);
});

test('result actually reaches the target', () => {
  for (const [p, t] of [[6, 10], [13, 20], [1, 9], [44, 61]]) {
    const x = classesNeeded(p, t);
    assert.ok((p + x) / (t + x) >= 0.75, `${p}/${t}`);
    if (x > 0) assert.ok((p + x - 1) / (t + x - 1) < 0.75, `minimal ${p}/${t}`);
  }
});

test('buildRecovery sorts below-target subjects by effort and plan fallback mentions them', () => {
  const r = buildRecovery([
    { subjectName: 'DBMS', present: 6, total: 10 },
    { subjectName: 'OS', present: 9, total: 10 },
    { subjectName: 'CN', present: 2, total: 10 },
  ]);
  assert.deepStrictEqual(r.belowTarget.map((s) => s.subject), ['CN', 'DBMS']);
  assert.strictEqual(r.overall.total, 30);
  assert.match(fallbackPlan(r), /CN/);
});

test('extractVariantStats finds win probabilities in unknown payload shapes', () => {
  const stats = _test.extractVariantStats({ analysis: { rows: [
    { variation: 'control', win_probability: 0.04 },
    { variation: 'floating_button', win_probability: 0.96 },
  ] } });
  assert.deepStrictEqual(stats, [
    { variation: 'control', winProbability: 4 },
    { variation: 'floating_button', winProbability: 96 },
  ]);
});
