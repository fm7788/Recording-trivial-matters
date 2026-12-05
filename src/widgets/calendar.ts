import { CanvasComponent } from './registry';
import { solarToLunar, lunarCellText } from './lunar';

export const calendarWidget: CanvasComponent = {
  type: 'calendar',
  title: '日历',
  icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="17" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="16" y1="2" x2="16" y2="6"/></svg>`,
  width: 300,
  height: 350,
  defaultState: () => ({ offset: 0 }),
  create(root, state, ctx) {
    const today = new Date();
    const base = new Date(today.getFullYear(), today.getMonth() + (state.offset || 0), 1);
    const year = base.getFullYear(), month = base.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const isThisMonth = state.offset === 0;
    const lunarToday = solarToLunar(today);
    const weeks = ['日', '一', '二', '三', '四', '五', '六'];
    let cells = weeks.map(w => `<div class="cal-week">${w}</div>`).join('');
    for (let i = 0; i < firstDay; i++) cells += '<div></div>';
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      const isToday = isThisMonth && d === today.getDate();
      const lunarText = lunarCellText(date);
      const isFest = /^(春节|端午|中秋|除夕|元宵|国庆|元旦|劳动节|圣诞|清明|冬至|立春|重阳|七夕|腊八|中元)/.test(lunarText);
      cells += `<div class="cal-day${isToday ? ' cal-today' : ''}" title="农历${lunarText}">
        <span class="cal-solar">${d}</span>
        <span class="cal-lunar${isFest ? ' cal-fest' : ''}">${lunarText}</span>
      </div>`;
    }
    root.innerHTML = `
      <div class="cal-head">
        <button class="cal-nav" data-nav="-1">‹</button>
        <span class="cal-title">${year}年${month + 1}月</span>
        <button class="cal-nav" data-nav="1">›</button>
      </div>
      <div class="cal-sub">今日农历 ${lunarToday.text}</div>
      <div class="cal-grid">${cells}</div>`;
    root.querySelectorAll<HTMLButtonElement>('.cal-nav').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        state.offset = (state.offset || 0) + Number(btn.dataset.nav);
        ctx.save();
        calendarWidget.create(root, state, ctx);
      });
    });
  }
};
