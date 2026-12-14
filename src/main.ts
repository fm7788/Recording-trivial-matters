import { allWidgets, getWidget, registerWidget } from './widgets/registry';
import { calendarWidget } from './widgets/calendar';
import { noteWidget } from './widgets/note';
import { weatherWidget } from './widgets/weather';
import { fortuneWidget } from './widgets/fortune';
import { linkWidget } from './widgets/link';

// ===== 注册组件（以后新组件在这里加一行即可）=====
registerWidget(calendarWidget);
registerWidget(noteWidget);
registerWidget(weatherWidget);
registerWidget(fortuneWidget);
registerWidget(linkWidget);

// ===== 画布状态 =====
interface WidgetInstance {
  id: string;
  type: string;
  x: number;
  y: number;
  state: any;
}
interface CanvasState {
  widgets: WidgetInstance[];
  panX: number;
  panY: number;
}

const STORAGE_KEY = 'infinite-canvas-v1';
let canvas: CanvasState = load();
let viewport = document.getElementById('viewport')!;
let world = document.getElementById('world')!;

function load(): CanvasState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && Array.isArray(s.widgets)) return s;
    }
  } catch {}
  return { widgets: [], panX: 0, panY: 0 };
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(canvas));
}

// ===== 渲染所有组件 =====
function renderAll() {
  world.innerHTML = '';
  for (const w of canvas.widgets) renderWidget(w);
  applyPan();
}

function applyPan() {
  world.style.transform = `translate(${canvas.panX}px, ${canvas.panY}px)`;
}

function renderWidget(inst: WidgetInstance) {
  const def = getWidget(inst.type);
  if (!def) return;
  const el = document.createElement('div');
  el.className = `widget widget-${inst.type}`;
  // 恢复组件自身的持久化外观（如便签颜色）
  if (inst.state && typeof inst.state.color === 'string' && inst.state.color) {
    el.classList.add(inst.state.color);
  }
  el.style.left = inst.x + 'px';
  el.style.top = inst.y + 'px';
  el.style.width = def.width + 'px';
  el.style.minHeight = def.height + 'px';
  el.dataset.id = inst.id;

  const content = document.createElement('div');
  content.className = 'widget-content';
  el.appendChild(content);

  // 关闭按钮：pointerdown 后立即处理，不依赖 click（避免拖动逻辑吞掉 click）
  const close = document.createElement('button');
  close.className = 'widget-close';
  close.title = '移除组件';
  close.textContent = '×';
  const remove = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
    if ((el as any).__reminderTimer) clearInterval((el as any).__reminderTimer);
    canvas.widgets = canvas.widgets.filter(w => w.id !== inst.id);
    save();
    el.remove();
  };
  close.addEventListener('pointerdown', remove);  // 按下即关闭，最可靠
  close.addEventListener('click', remove);        // 兜底（pointerdown 已 remove 后无副作用）
  el.appendChild(close);

  world.appendChild(el);
  def.create(content, inst.state, { save });
  makeDraggable(el, inst);
}

// ===== 拖动组件 =====
// 关键设计：按下时不立即捕获指针，让原生 click 正常工作；
// 移动超过阈值才接管为拖动（此后原生 click 因捕获而被抑制，改为派发 widgettap）
function makeDraggable(el: HTMLElement, inst: WidgetInstance) {
  let pressed = false, dragging = false, moved = false;
  let sx = 0, sy = 0, ox = 0, oy = 0;
  el.addEventListener('pointerdown', e => {
    if ((e.target as HTMLElement).closest('input, textarea, button, select')) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pressed = true; dragging = false; moved = false;
    sx = e.clientX; sy = e.clientY;
    ox = inst.x; oy = inst.y;
    // 注意：这里不调用 setPointerCapture，不干扰原生点击
  });
  el.addEventListener('pointermove', e => {
    // 防跑图标的两个关键守卫：
    // 1. 必须是按住状态（鼠标松开后的 hover 移动绝不能触发拖动）
    if (!pressed) return;
    // 2. 鼠标按键必须确实处于按下状态（pointerup 丢失时自愈，不会带着旧起点漂移）
    if (e.pointerType === 'mouse' && e.buttons === 0) { pressed = false; return; }
    if (dragging && moved) {
      inst.x = Math.round(ox + e.clientX - sx);
      inst.y = Math.round(oy + e.clientY - sy);
      el.style.left = inst.x + 'px';
      el.style.top = inst.y + 'px';
      return;
    }
    // 移动超过阈值才成为拖动
    if (Math.abs(e.clientX - sx) >= 6 || Math.abs(e.clientY - sy) >= 6) {
      dragging = true; moved = true;
      el.setPointerCapture(e.pointerId);   // 此刻才捕获，接管后续指针
      el.classList.add('dragging');
    }
  });
  const end = (e: PointerEvent) => {
    if (dragging && moved) {
      el.classList.remove('dragging');
      save();
      bringToFront(inst.id);
    } else if (pressed) {
      // 未拖动：让原生 click 正常派发。同时派发 widgettap 兜底（click 若被
      // 浏览器吞掉——如某些触屏环境——组件仍能收到 tap）
      el.dispatchEvent(new CustomEvent('widgettap', { bubbles: false }));
    }
    pressed = false; dragging = false; moved = false;
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

function bringToFront(id: string) {
  const el = world.querySelector<HTMLElement>(`[data-id="${id}"]`);
  if (el) world.appendChild(el);
}

// ===== 画布平移（空白处拖拽）=====
let panning = false, px = 0, py = 0, ppx = 0, ppy = 0;
viewport.addEventListener('pointerdown', e => {
  if (e.target !== viewport && (e.target as HTMLElement).id !== 'world' && !(e.target as HTMLElement).classList.contains('grid-layer')) return;
  if (e.button !== 0) return;
  panning = true;
  px = e.clientX; py = e.clientY;
  ppx = canvas.panX; ppy = canvas.panY;
});
window.addEventListener('pointermove', e => {
  if (!panning) return;
  canvas.panX = ppx + e.clientX - px;
  canvas.panY = ppy + e.clientY - py;
  applyPan();
});
window.addEventListener('pointerup', () => {
  if (panning) { panning = false; save(); }
});

// ===== 右键菜单 =====
const menu = document.getElementById('context-menu')!;
viewport.addEventListener('contextmenu', e => {
  e.preventDefault();
  menu.innerHTML = '';
  const header = document.createElement('div');
  header.className = 'menu-header';
  header.textContent = '添加组件';
  menu.appendChild(header);
  for (const def of allWidgets()) {
    const item = document.createElement('button');
    item.className = 'menu-item';
    item.innerHTML = `<span class="menu-icon">${def.icon}</span>${def.title}`;
    item.addEventListener('click', () => {
      addWidget(def.type, e.clientX, e.clientY);
      hideMenu();
    });
    menu.appendChild(item);
  }
  menu.style.display = 'block';
  const mw = menu.offsetWidth, mh = menu.offsetHeight;
  menu.style.left = Math.min(e.clientX, window.innerWidth - mw - 8) + 'px';
  menu.style.top = Math.min(e.clientY, window.innerHeight - mh - 8) + 'px';
});

function hideMenu() { menu.style.display = 'none'; }
window.addEventListener('click', hideMenu);
window.addEventListener('blur', hideMenu);

function addWidget(type: string, cx: number, cy: number) {
  const def = getWidget(type)!;
  // 转为画布坐标（画布可能被平移过）
  const x = cx - canvas.panX - def.width / 2;
  const y = cy - canvas.panY - 20;
  const inst: WidgetInstance = {
    id: 'w' + Date.now() + Math.random().toString(36).slice(2, 6),
    type,
    x: Math.round(x), y: Math.round(y),
    state: def.defaultState ? def.defaultState() : {}
  };
  canvas.widgets.push(inst);
  save();
  renderWidget(inst);
}

// ===== 启动 =====
renderAll();
