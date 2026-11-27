const test = require('node:test');
const assert = require('node:assert');
const { _test } = require('../controllers/experimentController');

test('validateProposal accepts a sane proposal and always includes control', () => {
  const p = _test.validateProposal({ flag: 'signup_cta', variations: ['big_button', 'short_form'], metricEvent: 'ai_chat_opened', hypothesis: 'h' });
  assert.deepStrictEqual(p.variations, ['control', 'big_button', 'short_form']);
  assert.strictEqual(p.needsNewEvent, false);
  assert.strictEqual(p.splitPercentPerVariation, 33);
});

test('validateProposal rejects shell-unsafe or malformed names', () => {
  assert.throws(() => _test.validateProposal({ flag: 'x; rm -rf /', variations: ['a_b'], metricEvent: 'click_it' }));
  assert.throws(() => _test.validateProposal({ flag: 'good_flag', variations: ['ok_one'], metricEvent: 'Bad Event' }));
  assert.throws(() => _test.validateProposal({ flag: 'good_flag', variations: [], metricEvent: 'click_it' }));
});

test('buildCommands emits keyed variants', () => {
  const cmds = _test.buildCommands({ flag: 'f_one', variations: ['control', 'v_two'] });
  assert.match(cmds[1], /--value v_two --key v_two --weight 0/);
});
