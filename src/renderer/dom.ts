type Child = Node | string | null | undefined | false;

export interface ElProps {
  class?: string;
  text?: string;
  attrs?: Record<string, string>;
  on?: { [E in keyof HTMLElementEventMap]?: (ev: HTMLElementEventMap[E]) => void };
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: ElProps = {},
  children: Child[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (props.class) node.className = props.class;
  if (props.text !== undefined) node.textContent = props.text;
  if (props.attrs) for (const [k, v] of Object.entries(props.attrs)) node.setAttribute(k, v);
  if (props.on) {
    for (const [type, handler] of Object.entries(props.on)) {
      node.addEventListener(type, handler as EventListener);
    }
  }
  for (const child of children) {
    if (child) node.append(child);
  }
  return node;
}

export function $<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`No se encontró ${selector}`);
  return node;
}

/** Iconos outline de Lucide (licencia ISC). */
const ICONS = {
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  'square-plus': '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12h8"/><path d="M12 8v8"/>',
  'square-minus': '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12h8"/>',
  pencil:
    '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  trash:
    '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  key: '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  'refresh-cw':
    '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  folder:
    '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
  'alert-circle':
    '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
} as const;

export type IconName = keyof typeof ICONS;

export function icon(name: IconName, className = 'icon'): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', className);
  svg.innerHTML = ICONS[name]; // contenido estático, nunca datos del usuario
  return svg;
}

/** Botón solo-icono con etiqueta accesible y tooltip. */
export function iconButton(
  name: IconName,
  label: string,
  onClick: (ev: MouseEvent) => void,
  extraClass = '',
): HTMLButtonElement {
  const btn = el('button', {
    class: `btn-icon ${extraClass}`,
    attrs: { type: 'button', 'aria-label': label, title: label },
    on: { click: onClick },
  });
  btn.append(icon(name));
  return btn;
}

/**
 * Botón "+"/"−" que alterna una fila de detalle. `onExpand` se ejecuta cada
 * vez que se abre, para recargar el contenido desde disco; si `beforeCollapse`
 * devuelve false, la fila no se pliega.
 */
export function toggleButton(
  detailRow: HTMLTableRowElement,
  label: string,
  onExpand: () => void,
  beforeCollapse: () => boolean = () => true,
) {
  const btn = el('button', {
    class: 'btn-icon size-6',
    attrs: { type: 'button', 'aria-expanded': 'false', 'aria-label': `Desplegar ${label}`, title: 'Desplegar' },
  });
  btn.append(icon('square-plus'));
  btn.addEventListener('click', () => {
    const expanded = detailRow.hidden === true;
    if (!expanded && !beforeCollapse()) return;
    detailRow.hidden = !expanded;
    btn.replaceChildren(icon(expanded ? 'square-minus' : 'square-plus'));
    btn.setAttribute('aria-expanded', String(expanded));
    btn.setAttribute('aria-label', `${expanded ? 'Plegar' : 'Desplegar'} ${label}`);
    btn.title = expanded ? 'Plegar' : 'Desplegar';
    btn.classList.toggle('text-fg', expanded);
    if (expanded) onExpand();
  });
  return btn;
}

export function statusText(text: string, tone: 'muted' | 'error' | 'warning' = 'muted') {
  const color = { muted: 'text-fg-secondary', error: 'text-danger', warning: 'text-warning' }[tone];
  return el('p', { class: `text-meta ${color}`, text });
}

export function errorBanner(text: string) {
  return el('div', { class: 'flex items-start gap-2 rounded-md bg-danger-bg px-3 py-2 text-meta text-danger', attrs: { role: 'alert' } }, [
    icon('alert-circle', 'icon mt-px'),
    el('span', { text }),
  ]);
}

export interface SegmentOption<T extends string> {
  value: T;
  icon: IconName;
  label: string;
}

let segmentedCounter = 0;

/**
 * Interruptor segmentado construido con radios del mismo grupo: solo una
 * opción puede estar activa y se navega con las flechas del teclado.
 * `select` cambia la opción activa sin disparar `onChange`.
 */
export function segmentedControl<T extends string>(
  label: string,
  options: SegmentOption<T>[],
  selected: T,
  onChange: (value: T) => void,
) {
  const name = `segmented-${++segmentedCounter}`;
  const inputs = new Map<T, HTMLInputElement>();
  const element = el('div', { class: 'segmented', attrs: { role: 'radiogroup', 'aria-label': label } });

  for (const option of options) {
    const input = el('input', {
      class: 'peer sr-only',
      attrs: { type: 'radio', name, value: option.value, 'aria-label': option.label },
    });
    input.checked = option.value === selected;
    input.addEventListener('change', () => {
      if (input.checked) onChange(option.value);
    });
    inputs.set(option.value, input);

    element.append(
      el('label', { class: 'segmented-option', attrs: { title: option.label } }, [
        input,
        el('span', { class: 'segmented-face' }, [icon(option.icon)]),
      ]),
    );
  }

  return {
    element,
    select(value: T) {
      const input = inputs.get(value);
      if (input) input.checked = true;
    },
  };
}
