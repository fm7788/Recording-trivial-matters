import { CanvasComponent } from './registry';

interface NoteState {
  text: string;
  reminder: string; // ISO datetime，空表示无提醒
  reminded: boolean;
  color: string;    // 便签颜色索引
}

const NOTE_COLORS = ['', 'note-c-pink', 'note-c-blue', 'note-c-green', 'note-c-purple'];
const NOTE_DOTS = ['#fbbf24', '#f472b6', '#60a5fa', '#34d399', '#a78bfa'];

export const noteWidget: CanvasComponent = {
  type: 'note',
  title: '便签纸',
  icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 3h16v13l-5 5H4z"/><path d="M15 21v-5h5"/></svg>`,
  width: 240,
  height: 220,
  defaultState: (): NoteState => ({ text: '', reminder: '', reminded: false, color: '' }),
  create(root, state: NoteState, ctx) {
    root.innerHTML = `
      <div class="pin"></div>
      <div class="note-colors">${NOTE_DOTS.map((c, i) =>
        `<button class="note-dot${(state.color || '') === NOTE_COLORS[i] ? ' note-dot-on' : ''}" data-c="${NOTE_COLORS[i]}" style="background:${c}" title="换个颜色"></button>`
      ).join('')}</div>
      <textarea class="note-text" placeholder="记点事情…">${escapeHtml(state.text || '')}</textarea>
      <div class="note-foot">
        <input type="datetime-local" class="note-remind" value="${state.reminder || ''}" title="设置提醒时间" />
        <button class="note-clear" title="清除提醒">×</button>
      </div>
      <div class="note-alert${state.reminder && !state.reminded ? ' note-alert-on' : ''}" hidden></div>`;

    // 颜色切换：只作用于自身
    root.querySelectorAll<HTMLButtonElement>('.note-dot').forEach(dot => {
      dot.addEventListener('click', e => {
        e.stopPropagation();
        state.color = dot.dataset.c || '';
        ctx.save();
        const widget = root.closest('.widget') as HTMLElement;
        NOTE_COLORS.forEach(c => { if (c) widget.classList.remove(c); });
        if (state.color) widget.classList.add(state.color);
        root.querySelectorAll('.note-dot').forEach(d => d.classList.remove('note-dot-on'));
        dot.classList.add('note-dot-on');
      });
    });

    const ta = root.querySelector<HTMLTextAreaElement>('.note-text')!;
    ta.addEventListener('input', () => { state.text = ta.value; ctx.save(); });

    const remindInput = root.querySelector<HTMLInputElement>('.note-remind')!;
    remindInput.addEventListener('change', () => {
      state.reminder = remindInput.value;
      state.reminded = false;
      ctx.save();
      updateAlert();
    });
    root.querySelector('.note-clear')!.addEventListener('click', e => {
      e.stopPropagation();
      state.reminder = ''; state.reminded = false;
      remindInput.value = '';
      ctx.save();
      updateAlert();
    });

    function updateAlert() {
      const alert = root.querySelector<HTMLDivElement>('.note-alert')!;
      if (state.reminder && !state.reminded) {
        alert.hidden = false;
        alert.classList.add('note-alert-on');
        alert.textContent = '⏰ 提醒：' + state.reminder.replace('T', ' ');
      } else {
        alert.hidden = true;
      }
    }

    function checkReminder() {
      if (state.reminder && !state.reminded && new Date(state.reminder) <= new Date()) {
        state.reminded = true;
        ctx.save();
        updateAlert();
        showToast(`便签提醒：${(state.text || '（空便签）').slice(0, 30)}`);
      }
    }
    updateAlert();
    (root as any).__reminderTimer = setInterval(checkReminder, 15000);
    checkReminder();
  }
};

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function showToast(msg: string) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 6000);
}
