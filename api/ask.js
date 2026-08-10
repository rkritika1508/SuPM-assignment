// Vercel serverless function — runs server-side, keeps API key hidden from the browser.
// Set OPENAI_API_KEY in your Vercel project's Environment Variables before deploying.
// Uses OpenAI's Responses API with the web_search tool.

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { question } = req.body || {};
  if (!question || typeof question !== 'string') {
    return res.status(400).json({ error: 'Missing "question" in request body' });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server is missing OPENAI_API_KEY environment variable' });
  }

  const systemPrompt = `You answer the user's question, breaking your answer into an ordered sequence of discrete claim fragments that together form a complete, natural-sounding answer when concatenated with spaces.

For each fragment, use the web_search tool when the fragment involves a checkable fact (a date, number, price, quote, name, current status, recent event). Then classify it honestly:

- "verified": you used web_search and found a source that directly and specifically supports this exact fragment.
- "fetched_unconfirmed": you searched and found a related source, but it does not precisely or directly confirm this specific detail.
- "unverified": this fragment is from your own knowledge with no search performed, or it's connective/opinion/interpretive text not requiring verification.

Be honest and conservative — do not mark something "verified" unless a fetched source really does support that specific fragment.

Respond with ONLY valid JSON, no markdown fences, no other text. Schema:
{"claims":[{"text":"fragment text","status":"verified|fetched_unconfirmed|unverified","source_title":"string or null","source_url":"string or null","note":"one short sentence on why"}]}`;

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4.1',
        instructions: systemPrompt,
        input: question,
        tools: [{ type: 'web_search_preview' }]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'API error', raw: data });
    }

    // Responses API returns an "output" array with mixed item types
    // (e.g. web_search_call, message). Pull text from message items.
    const messageItems = (data.output || []).filter(item => item.type === 'message');
    const textParts = [];
    messageItems.forEach(item => {
      (item.content || []).forEach(c => {
        if (c.type === 'output_text' && c.text) textParts.push(c.text);
      });
    });

    let raw = textParts.join('\n').trim();
    raw = raw.replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/```\s*$/, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      console.log('PARSE_FAILURE', JSON.stringify({ question, rawFallback: raw }));
      return res.status(200).json({ claims: null, rawFallback: raw || JSON.stringify(data).slice(0, 2000) });
    }

    // Logged so you can pull results straight from Vercel's function logs
    // instead of copy-pasting from the UI. Search logs for "CLAIM_LOG".
    console.log('CLAIM_LOG', JSON.stringify({ question, claims: parsed.claims }));

    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
};
