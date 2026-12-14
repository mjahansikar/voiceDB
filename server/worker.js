/* Voice Dashboard — AI server (Cloudflare Worker).
   The page sends only the question, column names and a few example values; this Worker adds your
   Anthropic API key (kept as a secret in Cloudflare, never in the page) and forwards the request.

   Settings (Cloudflare → your Worker → Settings → Variables and Secrets):
     ANTHROPIC_API_KEY  (Secret, required)  your key from console.anthropic.com
     ALLOWED_ORIGINS    (Text, optional)    sites allowed to use it, comma separated
                                            default: https://mjahansikar.github.io
     DAILY_LIMIT        (Text, optional)    questions per visitor per day, default 200
                                            (needs a KV namespace bound as RATE; without it there is no daily limit)
*/
const MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5'];
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allowed = String(env.ALLOWED_ORIGINS || 'https://mjahansikar.github.io').split(',').map(s => s.trim()).filter(Boolean);
    const ok = allowed.includes(origin) || LOCAL.test(origin);
    const cors = {
      'Access-Control-Allow-Origin': ok ? origin : allowed[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'content-type',
      'Vary': 'Origin'
    };
    const reply = (status, body) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return reply(405, { error: 'Use POST' });
    if (!ok) return reply(403, { error: 'This site is not allowed to use this server' });
    if (!env.ANTHROPIC_API_KEY) return reply(500, { error: 'Server is missing ANTHROPIC_API_KEY' });

    const text = await req.text();
    if (text.length > 60000) return reply(413, { error: 'Question too large' });
    let j;
    try { j = JSON.parse(text) } catch (e) { return reply(400, { error: 'Bad JSON' }) }
    const messages = Array.isArray(j.messages) ? j.messages.slice(-4) : [];
    if (!messages.length) return reply(400, { error: 'No question' });

    /* optional daily limit per visitor, so a leaked link cannot run up your bill */
    if (env.RATE) {
      const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
      const day = new Date().toISOString().slice(0, 10);
      const key = day + ':' + ip;
      const used = +(await env.RATE.get(key)) || 0;
      const max = +env.DAILY_LIMIT || 200;
      if (used >= max) return reply(429, { error: 'Daily question limit reached, try again tomorrow' });
      await env.RATE.put(key, String(used + 1), { expirationTtl: 172800 });
    }

    const payload = {
      model: MODELS.includes(j.model) ? j.model : MODELS[0],
      max_tokens: Math.min(+j.max_tokens || 900, 1500),
      messages
    };
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify(payload)
    });
    return reply(r.status, await r.text());
  }
};
