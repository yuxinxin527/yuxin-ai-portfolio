/*
  CYX AI client
  - Uses Google's Gemini REST API and its free developer quota.
  - The key is entered by the visitor and stored only in this browser's localStorage.
  - No key is bundled in the site files.
*/
(function () {
  const KEY_NAME = 'cyx_gemini_api_key';
  const MODEL_NAME = 'cyx_gemini_model';
  const DEFAULT_MODEL = 'gemini-2.0-flash';

  function getKey() { return (localStorage.getItem(KEY_NAME) || '').trim(); }
  function getModel() { return (localStorage.getItem(MODEL_NAME) || DEFAULT_MODEL).trim(); }

  function injectSettings() {
    if (document.getElementById('ai-settings')) return;
    const wrap = document.createElement('div');
    wrap.id = 'ai-settings';
    wrap.innerHTML = `
      <button class="ai-settings-trigger" type="button" id="ai-settings-open">AI KEY SETTINGS</button>
      <dialog class="ai-settings-dialog" id="ai-settings-dialog">
        <div class="ai-settings-inner">
          <div class="ai-settings-head"><div><span class="kicker">LOCAL CONFIG</span><h2>连接你的 <em>Gemini</em></h2></div><button class="ai-settings-close" type="button" id="ai-settings-close" aria-label="关闭">CLOSE ×</button></div>
          <p class="ai-settings-copy">使用 Google AI Studio 的免费 Gemini API Key，三个 Demo 就会从规则化原型切换为真实模型生成。Key 只保存在当前浏览器，不会写入网站文件。</p>
          <label for="ai-key-input">GEMINI API KEY</label>
          <input id="ai-key-input" type="password" autocomplete="off" placeholder="AIza..." />
          <div class="ai-settings-row"><label for="ai-model-input">MODEL</label><select id="ai-model-input"><option value="gemini-2.0-flash">gemini-2.0-flash · 免费额度常用</option><option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite · 轻量</option><option value="gemini-2.5-flash">gemini-2.5-flash · 更强推理</option></select></div>
          <div class="ai-settings-actions"><button type="button" id="ai-save-key">SAVE & TEST</button><button type="button" class="secondary" id="ai-clear-key">CLEAR KEY</button><span class="ai-settings-status" id="ai-settings-status"></span></div>
          <p class="ai-settings-foot">还没有 Key？打开 <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio ↗</a>，登录后点击 Create API key。免费额度和可用模型以 Google 当前页面为准。</p>
        </div>
      </dialog>`;
    document.body.appendChild(wrap);
    const dialog = document.getElementById('ai-settings-dialog');
    const keyInput = document.getElementById('ai-key-input');
    const modelInput = document.getElementById('ai-model-input');
    const status = document.getElementById('ai-settings-status');
    keyInput.value = getKey(); modelInput.value = getModel();
    const setStatus = (text, good) => { status.textContent = text; status.dataset.good = good ? 'true' : 'false'; };
    document.getElementById('ai-settings-open').addEventListener('click', () => { keyInput.value = getKey(); modelInput.value = getModel(); dialog.showModal(); });
    document.getElementById('ai-settings-close').addEventListener('click', () => dialog.close());
    document.getElementById('ai-clear-key').addEventListener('click', () => { localStorage.removeItem(KEY_NAME); keyInput.value = ''; setStatus('已清除当前浏览器中的 Key', true); });
    document.getElementById('ai-save-key').addEventListener('click', async () => {
      const key = keyInput.value.trim();
      if (!key) { setStatus('请先粘贴 Gemini API Key', false); return; }
      localStorage.setItem(KEY_NAME, key); localStorage.setItem(MODEL_NAME, modelInput.value);
      setStatus('Key 已保存，正在测试…', true);
      const result = await window.CYXAI.generate({ prompt: '请只回复：连接成功', temperature: 0 });
      if (result.ok) setStatus('连接成功 ✓ 现在可以运行真实 AI Demo', true);
      else setStatus(`连接失败：${result.error}`, false);
    });
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  }

  async function generate({ prompt, system = '', temperature = 0.4 }) {
    const key = getKey();
    if (!key) return { ok: false, reason: 'missing-key', error: '尚未配置 API Key' };
    const model = getModel();
    const contents = [{ role: 'user', parts: [{ text: `${system ? `系统要求：${system}\n\n` : ''}${prompt}` }] }];
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
      const request = body => fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      let response = await request({ contents, generationConfig: { temperature, responseMimeType: 'application/json' } });
      let data = await response.json();
      // Some free-tier model versions do not expose JSON mode; retry as plain text.
      if (!response.ok && /responseMimeType|response mime|not supported/i.test(data?.error?.message || '')) {
        response = await request({ contents, generationConfig: { temperature } });
        data = await response.json();
      }
      if (!response.ok) throw new Error(data?.error?.message || `HTTP ${response.status}`);
      const text = (data?.candidates?.[0]?.content?.parts || []).map(part => part.text || '').join('').trim();
      if (!text) throw new Error('模型没有返回内容');
      return { ok: true, text, model };
    } catch (error) { return { ok: false, reason: 'request-error', error: error.message || '请求失败' }; }
  }

  function parseJSON(text) {
    try { return JSON.parse(text); } catch (_) {
      const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      try { return JSON.parse(cleaned); } catch (_) {
        const start = cleaned.indexOf('{'); const end = cleaned.lastIndexOf('}');
        if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
        throw new Error('模型返回格式无法解析');
      }
    }
  }

  window.CYXAI = { generate, parseJSON, getKey, getModel, injectSettings };
  document.addEventListener('DOMContentLoaded', injectSettings);
})();
