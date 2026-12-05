// 组件注册中心：新组件只需实现 CanvasComponent 并在 COMPONENTS 里注册
export interface WidgetContext {
  save: () => void;
}

export interface CanvasComponent {
  type: string;                 // 组件类型标识
  title: string;                // 右键菜单显示名
  icon: string;                 // 菜单里的 SVG 字符串
  width: number;                // 默认尺寸
  height: number;
  create(root: HTMLElement, state: any, ctx: WidgetContext): void; // 渲染组件内容
  defaultState?(): any;         // 初始持久化数据
}

const registry: Record<string, CanvasComponent> = {};

export function registerWidget(w: CanvasComponent) {
  registry[w.type] = w;
}

export function getWidget(type: string): CanvasComponent | undefined {
  return registry[type];
}

export function allWidgets(): CanvasComponent[] {
  return Object.values(registry);
}

