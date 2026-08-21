/*
 * Keyless model bridge for the portfolio demos.
 * Pollinations exposes a free text-generation endpoint; no account or API key
 * is required. Every call is made from the browser and falls back gracefully
 * when the visitor is offline or the public service is unavailable.
 */
(function () {
  const ENDPOINT = 'https://text.pollinations.ai/';
  const DEFAULT_TIMEOUT = 30000;

  function parseJson(text) {
    const cleaned = String(text || '').trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    try { return JSON.parse(cleaned); } catch (_) {}
    const startObject = cleaned.indexOf('{');
    const endObject = cleaned.lastIndexOf('}');
    const startArray = cleaned.indexOf('[');
    const endArray = cleaned.lastIndexOf(']');
    const start = startArray >= 0 && (startObject < 0 || startArray < startObject) ? startArray : startObject;
    const end = start === startArray ? endArray : endObject;
    if (start >= 0 && end > start) {
      try { return JSON.parse(cleaned.slice(start, end + 1)); } catch (_) {}
    }
    return null;
  }

  async function generate(prompt, { timeout = DEFAULT_TIMEOUT } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const url = ENDPOINT + encodeURIComponent(prompt) + '?model=openai-fast&seed=42';
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'text/plain' },
        signal: controller.signal,
        mode: 'cors'
      });
      if (!response.ok) throw new Error(response.status === 402 ? '公开免费额度暂时用尽，请稍后重试' : `model_http_${response.status}`);
      const text = (await response.text()).trim();
      if (!text) throw new Error('model_empty_response');
      return { text, json: parseJson(text), mode: 'REAL MODEL · POLLINATIONS' };
    } finally {
      clearTimeout(timer);
    }
  }

  window.freeModel = { generate, parseJson };
})();
