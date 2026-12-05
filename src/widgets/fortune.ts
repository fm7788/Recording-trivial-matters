import { CanvasComponent } from './registry';

interface FortuneState {
  date: string;      // 出生年月日 YYYY-MM-DD
  zodiac: string;    // 星座（可由日期推算，允许手动覆盖）
  result: string;    // 上次 AI 结果缓存
  cachedAt: string;
  apiKey: string;    // 用户的免费 API key（存本地，不上传）
}

const ZODIACS = ['白羊', '金牛', '双子', '巨蟹', '狮子', '处女', '天秤', '天蝎', '射手', '摩羯', '水瓶', '双鱼'];

function zodiacOf(m: number, d: number): string {
  const idx = (d < 21 ? (m + 10) % 12 : m % 12);
  return ZODIACS[idx] + '座';
}

export const fortuneWidget: CanvasComponent = {
  type: 'fortune',
  title: 'AI 运势',
  icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.4 5.2L20 8.5l-4 3.9.9 5.6L12 15.4 7.1 18l.9-5.6-4-3.9 5.6-1.3z"/></svg>`,
  width: 310,
  height: 360,
  defaultState: (): FortuneState => ({ date: '', zodiac: '', result: '', cachedAt: '', apiKey: '' }),
  create(root, state: FortuneState, ctx) {
    root.innerHTML = `
      <div class="fortune-form">
        <label>生日 <input type="date" class="fortune-date" value="${state.date || ''}"></label>
        <label>星座 <select class="fortune-zodiac">
          <option value="">自动推算</option>
          ${ZODIACS.map(z => `<option value="${z}座"${state.zodiac === z + '座' ? ' selected' : ''}>${z}座</option>`).join('')}
        </select></label>
        <button class="fortune-btn">✨ 测算运势</button>
        <button class="fortune-key-btn" title="设置免费 API Key">🔑</button>
      </div>
      <div class="fortune-key${state.apiKey ? '' : ' fortune-key-open'}">
        <input type="password" class="fortune-key-input" placeholder="粘贴 Gemini 免费 API Key（aistudio.google.com 可免费申请）" value="${state.apiKey || ''}">
        <button class="fortune-key-save">保存</button>
        <div class="fortune-key-hint">Key 只保存在你的浏览器里，不会上传</div>
      </div>
      <div class="fortune-body">${renderResult(state)}</div>`;

    const dateInput = root.querySelector<HTMLInputElement>('.fortune-date')!;
    const zodiacSel = root.querySelector<HTMLSelectElement>('.fortune-zodiac')!;
    const btn = root.querySelector<HTMLButtonElement>('.fortune-btn')!;
    const body = root.querySelector('.fortune-body')!;

    dateInput.addEventListener('change', () => { state.date = dateInput.value; ctx.save(); });
    zodiacSel.addEventListener('change', () => { state.zodiac = zodiacSel.value; ctx.save(); });
    btn.addEventListener('click', e => { e.stopPropagation(); query(); });

    // Key 设置面板
    const keyPanel = root.querySelector('.fortune-key')!;
    root.querySelector('.fortune-key-btn')!.addEventListener('click', e => {
      e.stopPropagation();
      keyPanel.classList.toggle('fortune-key-open');
    });
    root.querySelector('.fortune-key-save')!.addEventListener('click', e => {
      e.stopPropagation();
      state.apiKey = root.querySelector<HTMLInputElement>('.fortune-key-input')!.value.trim();
      ctx.save();
      keyPanel.classList.remove('fortune-key-open');
    });

    function buildPrompt(zodiac: string): string {
      const today = new Date();
      const y = today.getFullYear(), m = today.getMonth() + 1, d = today.getDate();
      return `你是一位温和专业的运势解读师。请根据以下信息用简体中文回答，总字数控制在 260 字以内：
出生：${state.date}（${zodiac}）
今天：${y}年${m}月${d}日

请严格按以下格式输出（不要额外开场白）：
【当年情感】
【当月健康】
【今日运事】
【建议注意】（2-3 条简短建议）`;
    }

    function extractSections(text: string): string {
      // 去掉可能的 markdown 包裹
      return text.replace(/```[a-z]*\n?/g, '').trim();
    }

    async function callGemini(prompt: string): Promise<string> {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(state.apiKey)}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) });
      if (!resp.ok) {
        const j = await resp.json().catch(() => null);
        throw new Error(j?.error?.message || 'http ' + resp.status);
      }
      const j = await resp.json();
      return extractSections(j.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('') || '');
    }

    async function callPollinations(prompt: string): Promise<string> {
      const resp = await fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`);
      if (!resp.ok) throw new Error('pollinations ' + resp.status);
      return extractSections(await resp.text());
    }

    async function query() {
      if (!state.date) { body.innerHTML = '<div class="fortune-error">请先填写生日</div>'; return; }
      const [y, m, d] = state.date.split('-').map(Number);
      const zodiac = state.zodiac || zodiacOf(m, d);
      const prompt = buildPrompt(zodiac);

      body.innerHTML = '<div class="fortune-loading">AI 测算中…</div>';
      btn.disabled = true;
      try {
        let text = '';
        if (state.apiKey) {
          text = await callGemini(prompt);
        } else {
          // 无 key：先试免密钥接口，失败则提示填 key
          try {
            text = await callPollinations(prompt);
          } catch {
            throw new Error('NEED_KEY');
          }
        }
        if (!text || text.length < 20) throw new Error('empty');
        state.result = text;
        state.zodiac = zodiac;
        state.cachedAt = new Date().toLocaleString('zh-CN');
        ctx.save();
        body.innerHTML = renderResult(state);
      } catch (err: any) {
        if (err.message === 'NEED_KEY' || /API key|API_KEY|permission|quota|403/i.test(err.message)) {
          body.innerHTML = `<div class="fortune-error">免费 AI 接口需要 API Key<br>
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">点此免费申请 Gemini Key</a>（不需要信用卡）<br>
            然后点击组件右上角 🔑 粘贴保存</div>`;
        } else {
          body.innerHTML = '<div class="fortune-error">AI 接口暂时不可用，稍后再试<br><span class="fortune-err-detail"></span></div>';
          body.querySelector('.fortune-err-detail')!.textContent = (err.message || '').slice(0, 80);
        }
      } finally {
        btn.disabled = false;
      }
    }
  }
};

function renderResult(state: FortuneState): string {
  if (!state.result) return '<div class="fortune-empty">填写生日后点击「测算运势」</div>';
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const sections = state.result.split(/【|】/).filter(s => s.trim());
  let html = '';
  for (let i = 0; i < sections.length; i += 2) {
    if (i + 1 < sections.length) {
      html += `<div class="fortune-sec"><b>${esc(sections[i])}</b><p>${esc(sections[i + 1])}</p></div>`;
    } else {
      html += `<p>${esc(sections[i])}</p>`;
    }
  }
  return html + (state.cachedAt ? `<div class="fortune-time">${esc(state.zodiac || '')} · ${esc(state.cachedAt)}测算</div>` : '');
}
