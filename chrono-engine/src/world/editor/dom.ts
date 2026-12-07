/** Tiny DOM helpers for the world editor (no framework). */

type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown> & {
  class?: string;
  style?: string;
  dataset?: Record<string, string>;
};

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") el.className = String(value);
    else if (key === "style") el.setAttribute("style", String(value));
    else if (key === "dataset") Object.assign(el.dataset, value as Record<string, string>);
    else if (key.startsWith("on") && typeof value === "function")
      el.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
    else if (key in el && typeof value !== "string")
      (el as unknown as Record<string, unknown>)[key] = value;
    else el.setAttribute(key, String(value));
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return el;
}

export function clear(el: HTMLElement): void {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export function row(label: string, control: HTMLElement, testId?: string): HTMLElement {
  return h(
    "label",
    { class: "field", dataset: testId ? { field: testId } : undefined },
    h("span", { class: "field-label" }, label),
    control,
  );
}

export function numberInput(
  value: number,
  onCommit: (v: number) => void,
  opts: { step?: number; min?: number; max?: number; testId?: string } = {},
): HTMLInputElement {
  const input = h("input", {
    type: "number",
    value: String(Math.round(value * 1000) / 1000),
    step: String(opts.step ?? 0.1),
    min: opts.min !== undefined ? String(opts.min) : undefined,
    max: opts.max !== undefined ? String(opts.max) : undefined,
    dataset: opts.testId ? { testid: opts.testId } : undefined,
  });
  input.addEventListener("change", () => {
    const v = Number(input.value);
    if (Number.isFinite(v)) onCommit(v);
  });
  return input;
}

export function vecInput(
  value: [number, number, number],
  onCommit: (v: [number, number, number]) => void,
  opts: { step?: number; testId?: string } = {},
): HTMLElement {
  const current: [number, number, number] = [...value];
  const wrap = h("div", { class: "vec" });
  (["x", "y", "z"] as const).forEach((axis, i) => {
    const input = numberInput(
      value[i],
      (v) => {
        current[i] = v;
        onCommit([...current]);
      },
      { step: opts.step, testId: opts.testId ? `${opts.testId}-${axis}` : undefined },
    );
    input.title = axis.toUpperCase();
    wrap.append(h("span", { class: `axis axis-${axis}` }, axis.toUpperCase()), input);
  });
  return wrap;
}

export function textInput(
  value: string,
  onCommit: (v: string) => void,
  testId?: string,
): HTMLInputElement {
  const input = h("input", {
    type: "text",
    value,
    dataset: testId ? { testid: testId } : undefined,
  });
  input.addEventListener("change", () => onCommit(input.value));
  return input;
}

export function colorInput(value: string, onCommit: (v: string) => void): HTMLInputElement {
  const input = h("input", { type: "color", value });
  input.addEventListener("change", () => onCommit(input.value));
  return input;
}

export function checkbox(value: boolean, onCommit: (v: boolean) => void): HTMLInputElement {
  const input = h("input", { type: "checkbox", checked: value });
  input.addEventListener("change", () => onCommit(input.checked));
  return input;
}

export function select<T extends string>(
  value: T,
  options: readonly T[] | Array<{ value: T; label: string }>,
  onCommit: (v: T) => void,
  testId?: string,
): HTMLSelectElement {
  const el = h("select", { dataset: testId ? { testid: testId } : undefined });
  for (const opt of options) {
    const o = typeof opt === "string" ? { value: opt, label: opt } : opt;
    el.append(h("option", { value: o.value, selected: o.value === value }, o.label));
  }
  el.addEventListener("change", () => onCommit(el.value as T));
  return el;
}

export function button(
  label: string,
  onClick: () => void,
  opts: { title?: string; class?: string; testId?: string } = {},
): HTMLButtonElement {
  return h(
    "button",
    {
      type: "button",
      class: opts.class ?? "",
      title: opts.title,
      onclick: onClick,
      dataset: opts.testId ? { testid: opts.testId } : undefined,
    },
    label,
  );
}

export function section(title: string, ...children: Child[]): HTMLElement {
  return h("section", { class: "panel-section" }, h("h3", {}, title), ...children);
}

let toastHost: HTMLElement | null = null;
export function toast(
  message: string,
  kind: "info" | "ok" | "error" | "ai" = "info",
  ms = 3500,
): void {
  if (!toastHost) {
    toastHost = h("div", { class: "toasts" });
    document.body.append(toastHost);
  }
  const t = h("div", { class: `toast toast-${kind}` }, message);
  toastHost.append(t);
  setTimeout(() => t.remove(), ms);
}
