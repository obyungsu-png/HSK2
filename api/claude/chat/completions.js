// AI tutor proxy for Vercel (POST /api/claude/chat/completions). tutor.js calls this first, and falls back
// to the AllMyExam deployment's proxy when the site is hosted somewhere without it.
// The key is read only from the environment: Vercel → Project Settings → Environment Variables → CLAUDE_API_KEY.
// No CORS headers: only pages on this site can use it, so the key isn't open to other websites.
const CLAUDE_API_URL = 'https://apiclaude.cc/v1/chat/completions';
const MODEL = 'claude-opus-5-6';

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end('Method Not Allowed');
    return;
  }
  const key = process.env.CLAUDE_API_KEY;
  if (!key) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Claude API key is not configured. Set CLAUDE_API_KEY environment variable.' }));
    return;
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const messages = Array.isArray(body.messages) ? body.messages.slice(-24) : [];
    const stream = !!body.stream;
    const upstream = await fetch(CLAUDE_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: MODEL, messages, max_tokens: Math.min(Number(body.max_tokens) || 900, 1500), temperature: 0.6, stream }),
    });
    if (stream) {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      if (!upstream.ok) {
        const text = await upstream.text();
        res.write(`data: ${JSON.stringify({ error: { message: text.slice(0, 200), code: String(upstream.status) } })}\n\n`);
        res.end('data: [DONE]\n\n');
        return;
      }
      const reader = upstream.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) res.write(value);
      }
      res.end();
      return;
    }
    const data = await upstream.text();
    res.statusCode = upstream.status;
    res.setHeader('Content-Type', 'application/json');
    res.end(data);
  } catch (error) {
    console.error('Claude proxy error:', error);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Internal Server Error' }));
  }
};
