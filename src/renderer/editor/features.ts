import { el } from '../dom.js';
import type { EditorFeature, TextEditor } from './textEditor.js';

export const IS_MAC = navigator.platform.toUpperCase().includes('MAC');

/**
 * Comprueba si el evento coincide con un atajo como `Mod-s` o `Ctrl-Space`.
 * `Mod` es Cmd en macOS y Ctrl en el resto.
 */
export function matchesShortcut(event: KeyboardEvent, shortcut: string): boolean {
  const parts = shortcut.split('-');
  const key = parts.pop()!.toLowerCase();
  const mods = new Set(parts.map((p) => p.toLowerCase()));

  const wantMeta = mods.has('meta') || (IS_MAC && mods.has('mod'));
  const wantCtrl = mods.has('ctrl') || (!IS_MAC && mods.has('mod'));
  const eventKey = event.key === ' ' ? 'space' : event.key.toLowerCase();

  return (
    eventKey === key &&
    event.metaKey === wantMeta &&
    event.ctrlKey === wantCtrl &&
    event.shiftKey === mods.has('shift') &&
    event.altKey === mods.has('alt')
  );
}

/** Ejecuta un comando al pulsar su atajo (p. ej. `{ 'Mod-s': save }`). */
export function keymap(bindings: Record<string, (editor: TextEditor) => void>): EditorFeature {
  return {
    onKeyDown(editor, event) {
      for (const [shortcut, run] of Object.entries(bindings)) {
        if (matchesShortcut(event, shortcut)) {
          run(editor);
          return true;
        }
      }
      return false;
    },
  };
}

/**
 * Comenta o descomenta con `Mod-/` las líneas de la selección. Si todas las
 * líneas no vacías ya están comentadas, las descomenta; si no, las comenta.
 */
export function toggleComment(token = '#'): EditorFeature {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const commented = new RegExp(`^(\\s*)${escaped} ?`);

  return {
    onKeyDown(editor, event) {
      if (!matchesShortcut(event, 'Mod-/')) return false;

      const text = editor.value;
      const { start, end } = editor.selection;
      const blockStart = text.lastIndexOf('\n', start - 1) + 1;
      const lastLineEnd = end > start && text[end - 1] === '\n' ? end - 1 : end;
      const newline = text.indexOf('\n', lastLineEnd);
      const blockEnd = newline === -1 ? text.length : newline;

      const lines = text.slice(blockStart, blockEnd).split('\n');
      const filled = lines.filter((line) => line.trim() !== '');
      if (filled.length === 0) return true;

      const uncomment = filled.every((line) => commented.test(line));
      const next = lines.map((line) => {
        if (line.trim() === '') return line;
        return uncomment ? line.replace(commented, '$1') : `${token} ${line}`;
      });
      const block = next.join('\n');

      editor.replaceRange(blockStart, blockEnd, block);
      if (start === end) {
        const delta = next[0]!.length - lines[0]!.length;
        editor.setSelection(Math.max(blockStart, start + delta));
      } else {
        editor.setSelection(blockStart, blockStart + block.length);
      }
      return true;
    },
  };
}

export interface Completion {
  label: string;
  detail?: string;
}

export interface CompletionContext {
  /** Inicio del texto que se reemplazará al aceptar. */
  from: number;
  prefix: string;
}

export interface AutocompleteOptions {
  /** Devuelve el contexto en la posición del cursor, o null si no procede sugerir. */
  context(editor: TextEditor, explicit: boolean): CompletionContext | null;
  options(context: CompletionContext, editor: TextEditor): Completion[];
  /** Texto que se inserta al aceptar una sugerencia. */
  apply(completion: Completion): string;
}

let listboxCounter = 0;

/**
 * Lista de sugerencias bajo el cursor. Se abre al escribir o con `Ctrl-Space`;
 * se navega con las flechas y se acepta con Enter o Tab.
 */
export function autocomplete(config: AutocompleteOptions): EditorFeature {
  const listboxId = `completion-${++listboxCounter}`;
  const list = el('div', { class: 'completion', attrs: { role: 'listbox', id: listboxId } });
  list.hidden = true;

  let items: Completion[] = [];
  let active = 0;
  let context: CompletionContext | null = null;
  let editorRef: TextEditor | null = null;

  const close = () => {
    list.hidden = true;
    items = [];
    context = null;
    editorRef?.textarea.removeAttribute('aria-activedescendant');
    editorRef?.textarea.setAttribute('aria-expanded', 'false');
  };

  const accept = (editor: TextEditor, index: number) => {
    const completion = items[index];
    if (!completion || !context) return;
    const from = context.from;
    close();
    editor.replaceRange(from, editor.selection.end, config.apply(completion));
  };

  const render = (editor: TextEditor) => {
    list.replaceChildren(
      ...items.map((item, i) => {
        const option = el(
          'div',
          {
            class: 'completion-item',
            attrs: { role: 'option', id: `${listboxId}-${i}`, 'aria-selected': String(i === active) },
          },
          [el('span', { class: 'truncate', text: item.label }), item.detail && el('span', { class: 'completion-detail', text: item.detail })],
        );
        option.addEventListener('mousedown', (e) => {
          e.preventDefault();
          accept(editor, i);
        });
        return option;
      }),
    );
    editor.textarea.setAttribute('aria-activedescendant', `${listboxId}-${active}`);
    list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  };

  const position = (editor: TextEditor) => {
    const caret = editor.caretPosition();
    const areaWidth = editor.area.clientWidth;
    const areaHeight = editor.area.clientHeight;
    const height = list.offsetHeight;
    const width = list.offsetWidth;

    const below = caret.top + height <= areaHeight;
    const top = below ? caret.top : Math.max(0, caret.top - caret.lineHeight - height);
    const left = Math.max(0, Math.min(caret.left, areaWidth - width - 4));
    list.style.transform = `translate(${left}px, ${top}px)`;
  };

  const open = (editor: TextEditor, explicit: boolean) => {
    const ctx = config.context(editor, explicit);
    const found = ctx ? config.options(ctx, editor) : [];
    if (!ctx || found.length === 0 || (!explicit && ctx.prefix === '')) return close();

    context = ctx;
    items = found;
    active = 0;
    list.hidden = false;
    editor.textarea.setAttribute('aria-expanded', 'true');
    render(editor);
    position(editor);
  };

  return {
    attach(editor) {
      editorRef = editor;
      editor.textarea.setAttribute('aria-autocomplete', 'list');
      editor.textarea.setAttribute('aria-controls', listboxId);
      editor.textarea.setAttribute('aria-expanded', 'false');
      editor.textarea.addEventListener('mousedown', close);
      editor.area.append(list);
    },
    onInput(editor) {
      open(editor, false);
    },
    onKeyDown(editor, event) {
      if (matchesShortcut(event, 'Ctrl-Space')) {
        open(editor, true);
        return true;
      }
      if (list.hidden) return false;

      switch (event.key) {
        case 'ArrowDown':
          active = (active + 1) % items.length;
          render(editor);
          return true;
        case 'ArrowUp':
          active = (active - 1 + items.length) % items.length;
          render(editor);
          return true;
        case 'Enter':
        case 'Tab':
          accept(editor, active);
          return true;
        case 'Escape':
          close();
          return true;
        default:
          if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) close();
          return false;
      }
    },
    onScroll: close,
    onBlur: close,
    destroy() {
      list.remove();
    },
  };
}
