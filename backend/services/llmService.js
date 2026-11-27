/**
 * Shared LLM access for every AI feature (chat, attendance plan, experiment explainer).
 * Provider order (unchanged from the original project): Gemini keys -> Groq keys -> Adaption.
 */
const { callAdaption } = require('./adaptionService');

const TIMEOUT = Number(process.env.AI_TIMEOUT) || 30000;
const getKeys = (variable) =>
  (process.env[variable] || '').split(',').map((k) => k.trim()).filter(Boolean);

async function readResponse(response) {
  const text = await response.text();
  try { return text ? JSON.parse(text) : {}; }
  catch { throw new Error(`Invalid API response: ${text.slice(0, 200)}`); }
}

// messages: [{ role: 'user'|'assistant', content }]
async function callGemini(system, messages, apiKey, temperature) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(TIMEOUT),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        generationConfig: { temperature, maxOutputTokens: 1200 },
      }),
    }
  );
  const data = await readResponse(response);
  if (!response.ok) throw new Error(data.error?.message || `Gemini HTTP ${response.status}`);
  const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
  if (!reply) throw new Error('Gemini returned an empty response');
  return reply;
}

async function callGroq(system, messages, apiKey, temperature) {
  const url = process.env.LLM_API_URL || 'https://api.groq.com/openai/v1/chat/completions';
  const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(TIMEOUT),
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: system }, ...messages],
      temperature,
      max_tokens: 1200,
    }),
  });
  const data = await readResponse(response);
  if (!response.ok) throw new Error(data.error?.message || `Groq HTTP ${response.status}`);
  const reply = data.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error('Groq returned an empty response');
  return reply;
}

const PROVIDERS = {
  gemini: async (system, messages, temperature) => {
    for (const key of getKeys('GEMINI_API_KEYS')) {
      try { return { reply: await callGemini(system, messages, key, temperature), provider: 'Gemini' }; }
      catch (e) { console.error('Gemini failed:', e.message); }
    }
    return null;
  },
  groq: async (system, messages, temperature) => {
    for (const key of getKeys('GROQ_API_KEYS')) {
      try { return { reply: await callGroq(system, messages, key, temperature), provider: 'Groq' }; }
      catch (e) { console.error('Groq failed:', e.message); }
    }
    return null;
  },
  adaption: async (system, messages) => {
    if (!process.env.ADAPTION_API_KEY) return null;
    try {
      const reply = await callAdaption([{ role: 'system', content: system }, ...messages]);
      return { reply, provider: 'Adaption' };
    } catch (e) { console.error('Adaption failed:', e.message); return null; }
  },
};

// Some reasoning models wrap their thinking in <think>...</think>; never show that to students.
const cleanReply = (text) => String(text).replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

/**
 * Provider order comes from AI_PROVIDER_ORDER (default "gemini,groq,adaption").
 * Set AI_PROVIDER_ORDER=adaption,gemini,groq to make Adaption the primary model.
 * @returns {Promise<{reply: string, provider: string}>}
 * @throws if every provider fails
 */
async function generate({ system, messages, temperature = 0.5 }) {
  const order = (process.env.AI_PROVIDER_ORDER || 'gemini,groq,adaption')
    .split(',').map((p) => p.trim().toLowerCase()).filter((p) => PROVIDERS[p]);
  for (const name of order) {
    const out = await PROVIDERS[name](system, messages, temperature);
    if (out && cleanReply(out.reply)) return { ...out, reply: cleanReply(out.reply) };
  }
  throw new Error('All AI providers are currently unavailable.');
}

module.exports = { generate };
