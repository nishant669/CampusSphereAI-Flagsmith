const test = require('node:test');
const assert = require('node:assert');

const okResponse = (content) => ({ ok: true, status: 200, text: async () => '', json: async () => ({ choices: [{ message: { content } }] }) });

test('Adaption is used (and <think> is stripped) when it is first in AI_PROVIDER_ORDER', async () => {
  process.env.AI_PROVIDER_ORDER = 'adaption,gemini,groq';
  process.env.ADAPTION_API_KEY = 'test';
  process.env.GEMINI_API_KEYS = 'k1';
  let urls = [];
  global.fetch = async (url) => { urls.push(String(url)); return okResponse('<think>secret reasoning</think>Hello student'); };
  const { generate } = require('../services/llmService');
  const out = await generate({ system: 's', messages: [{ role: 'user', content: 'hi' }] });
  assert.strictEqual(out.provider, 'Adaption');
  assert.strictEqual(out.reply, 'Hello student');
  assert.strictEqual(urls.length, 1);
  assert.match(urls[0], /adaptionlabs/);
});

test('falls through to the next provider when the first one fails', async () => {
  process.env.AI_PROVIDER_ORDER = 'gemini,adaption';
  process.env.GEMINI_API_KEYS = 'k1';
  process.env.ADAPTION_API_KEY = 'test';
  global.fetch = async (url) => {
    if (String(url).includes('googleapis')) return { ok: false, status: 500, text: async () => '{"error":{"message":"boom"}}', json: async () => ({}) };
    return okResponse('from adaption');
  };
  const { generate } = require('../services/llmService');
  const out = await generate({ system: 's', messages: [{ role: 'user', content: 'hi' }] });
  assert.strictEqual(out.provider, 'Adaption');
});

test('throws when every provider fails', async () => {
  process.env.AI_PROVIDER_ORDER = 'adaption';
  delete process.env.ADAPTION_API_KEY;
  const { generate } = require('../services/llmService');
  await assert.rejects(() => generate({ system: 's', messages: [{ role: 'user', content: 'hi' }] }));
});
