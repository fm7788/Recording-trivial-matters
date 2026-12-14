import { CanvasComponent } from './registry';

interface LinkState {
  title: string;
  url: string;
  icon: string;    // 图标 URL，空则自动 favicon
  size: number;    // 图标整体尺寸 px
}

// 从 URL 提取域名 favicon（Google s2 服务，免密钥）
function faviconOf(url: string): string {
  try {
    const host = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${host}&sz=64`;
  } catch { return ''; }
}

export const linkWidget: CanvasComponent = {
  type: 'link',
  title: '网站图标',
  icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>`,
  width: 84,
  height: 100,
  defaultState: (): LinkState => ({ title: '新网站', url: '', icon: '', size: 48 }),
  create(root, state: LinkState, ctx) {
    const iconSize = state.size || 48;
    const label = state.title || '未命名';
    const iconSrc = state.icon || faviconOf(state.url);
    root.innerHTML = `
      <div class="link-body" ${state.url ? '' : 'data-empty="1"'}>
        <div class="link-icon" style="width:${iconSize}px;height:${iconSize}px">
          ${iconSrc ? `<img src="${escapeAttr(iconSrc)}" alt="" draggable="false"
              onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'link-icon-fallback',textContent:'${escapeAttr((label[0] || '?').toUpperCase())}'}))">`
            : `<span class="link-icon-fallback">${escapeHtml((label[0] || '?').toUpperCase())}</span>`}
        </div>
        <div class="link-title" title="${escapeAttr(state.url)}">${escapeHtml(label)}</div>
      </div>`;

    const body = root.querySelector('.link-body')! as HTMLElement;
    // 单击打开网站：原生 click（懒捕获后不受劫持）+ widgettap 兜底，防重复
    if (state.url) {
      const widget = root.closest('.widget') as HTMLElement;
      let lastOpen = 0;
      const open = () => {
        const now = Date.now();
        if (now - lastOpen < 500) return;   // click 和 widgettap 同一次点击只开一次
        lastOpen = now;
        const win = window.open(state.url, '_blank', 'noopener');
        if (!win) {
          // 弹窗被浏览器拦截：给出可点击的降级提示
          showToast && showToast(state.title, state.url);
        }
      };
      widget.addEventListener('widgettap', open);
      body.addEventListener('click', e => { e.stopPropagation(); open(); });
    }

    // 右键编辑菜单（在组件内部右键时弹出，避免和画布菜单冲突）
    body.addEventListener('contextmenu', e => {
      e.preventDefault();
      e.stopPropagation();
      showLinkEditor(e.clientX, e.clientY, state, ctx, root);
    });
  }
};

// ===== 编辑弹窗 =====
function showLinkEditor(x: number, y: number, state: LinkState, ctx: any, root: HTMLElement) {
  hideLinkEditor();
  const panel = document.createElement('div');
  panel.id = 'link-editor';
  panel.innerHTML = `
    <div class="le-row"><label>标题</label><input class="le-title" value="${escapeAttr(state.title)}"></div>
    <div class="le-row"><label>网址</label><input class="le-url" placeholder="https://…" value="${escapeAttr(state.url)}"></div>
    <div class="le-row"><label>图标地址</label>
      <div class="le-icon-row">
        <input class="le-icon" placeholder="留空自动抓取 favicon" value="${escapeAttr(state.icon || '')}">
        <img class="le-preview" src="${escapeAttr(state.icon || faviconOf(state.url) || '')}" onerror="this.style.visibility='hidden'" onload="this.style.visibility='visible'">
      </div>
    </div>
    <div class="le-row"><label>大小</label>
      <div class="le-size-row">
        <input type="range" class="le-size" min="32" max="96" step="4" value="${state.size || 48}">
        <span class="le-size-val">${state.size || 48}px</span>
      </div>
    </div>
    <div class="le-actions">
      <button class="le-del" title="删除此图标">删除</button>
      <button class="le-save">保存</button>
    </div>`;
  Object.assign(panel.style, {
    position: 'fixed', zIndex: '1500',
    left: Math.min(x, window.innerWidth - 280) + 'px',
    top: Math.min(y, window.innerHeight - 240) + 'px',
  });
  document.body.appendChild(panel);

  const sizeInput = panel.querySelector<HTMLInputElement>('.le-size')!;
  const sizeVal = panel.querySelector('.le-size-val')!;
  const iconInput = panel.querySelector<HTMLInputElement>('.le-icon')!;
  const preview = panel.querySelector<HTMLImageElement>('.le-preview')!;
  sizeInput.addEventListener('input', () => { sizeVal.textContent = sizeInput.value + 'px'; });
  iconInput.addEventListener('change', () => {
    preview.src = iconInput.value.trim() || faviconOf(panel.querySelector<HTMLInputElement>('.le-url')!.value.trim());
  });
  // 网址变化时预览自动 favicon
  panel.querySelector<HTMLInputElement>('.le-url')!.addEventListener('change', () => {
    if (!iconInput.value.trim()) preview.src = faviconOf(panel.querySelector<HTMLInputElement>('.le-url')!.value.trim()) || '';
  });

  panel.querySelector('.le-save')!.addEventListener('click', e => {
    e.stopPropagation();
    state.title = panel.querySelector<HTMLInputElement>('.le-title')!.value.trim() || '未命名';
    state.url = panel.querySelector<HTMLInputElement>('.le-url')!.value.trim();
    state.icon = iconInput.value.trim();
    state.size = Number(sizeInput.value);
    ctx.save();
    hideLinkEditor();
    rerender(root, state, ctx);
  });
  panel.querySelector('.le-del')!.addEventListener('click', e => {
    e.stopPropagation();
    hideLinkEditor();
    // 找到所属 widget 的关闭按钮触发删除
    const widget = root.closest('.widget');
    const close = widget?.querySelector('.widget-close') as HTMLElement;
    close?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  });
  setTimeout(() => {
    const outside = (ev: MouseEvent) => {
      if (!panel.contains(ev.target as Node)) { hideLinkEditor(); window.removeEventListener('click', outside); }
    };
    window.addEventListener('click', outside);
  }, 0);
}

function hideLinkEditor() { document.getElementById('link-editor')?.remove(); }

// 弹窗被拦截时的降级提示条（内含真实 <a> 链接，浏览器不会拦截用户点击的链接）
function showToast(title: string, url: string) {
  document.getElementById('link-toast')?.remove();
  const t = document.createElement('div');
  t.id = 'link-toast';
  t.innerHTML = `「${escapeHtml(title)}」被浏览器拦截，<a href="${escapeAttr(url)}" target="_blank" rel="noopener">点此打开</a>`;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 8000);
}

function rerender(root: HTMLElement, state: LinkState, ctx: any) {
  const widget = root.closest('.widget') as HTMLElement;
  const def = getWidgetDef();
  if (def) {
    widget.style.width = Math.max(def.width, (state.size || 48) + 36) + 'px';
  }
  linkWidget.create(root, state, ctx);
}

// 延迟导入避免循环依赖
import { getWidget } from './registry';
function getWidgetDef() { return getWidget('link'); }

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function escapeAttr(s: string) {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
