import { el } from '../dom.js';

/** Funcionalidad acoplable al editor. `onKeyDown` devuelve true si consumió la tecla. */
export interface EditorFeature {
  attach?(editor: TextEditor): void;
  onKeyDown?(editor: TextEditor, event: KeyboardEvent): boolean;
  onInput?(editor: TextEditor): void;
  onScroll?(editor: TextEditor): void;
  onBlur?(editor: TextEditor): void;
  destroy?(): void;
}

export interface TextEditorOptions {
  value: string;
  ariaLabel: string;
  /** Devuelve el contenido resaltado; debe reproducir `text` carácter a carácter. */
  highlight: (text: string) => Node;
  features?: EditorFeature[];
  onChange?: (value: string) => void;
  minLines?: number;
  maxLines?: number;
}

export interface Selection {
  start: number;
  end: number;
}

/**
 * Editor de texto plano basado en un `<textarea>` transparente sobre una capa
 * de resaltado. El textarea aporta selección, portapapeles, IME, accesibilidad
 * y deshacer nativos; las funcionalidades se añaden como `EditorFeature`.
 */
export class TextEditor {
  readonly root: HTMLDivElement;
  readonly area: HTMLDivElement;
  readonly textarea: HTMLTextAreaElement;
  private readonly highlightContent: HTMLDivElement;
  private readonly gutterContent: HTMLDivElement;
  private readonly features: EditorFeature[];
  private charWidth = 0;

  constructor(private readonly options: TextEditorOptions) {
    this.textarea = el('textarea', {
      class: 'code-editor-input',
      attrs: {
        spellcheck: 'false',
        autocomplete: 'off',
        autocapitalize: 'off',
        wrap: 'off',
        'aria-label': options.ariaLabel,
        'aria-multiline': 'true',
      },
    });
    this.textarea.value = options.value;

    this.highlightContent = el('div');
    this.gutterContent = el('div');
    this.area = el('div', { class: 'code-editor-area' }, [
      el('pre', { class: 'code-editor-highlight', attrs: { 'aria-hidden': 'true' } }, [this.highlightContent]),
      this.textarea,
    ]);
    this.root = el('div', { class: 'code-editor' }, [
      el('div', { class: 'code-editor-gutter', attrs: { 'aria-hidden': 'true' } }, [this.gutterContent]),
      this.area,
    ]);

    this.features = options.features ?? [];

    this.textarea.addEventListener('input', () => {
      this.refresh();
      for (const f of this.features) f.onInput?.(this);
      this.options.onChange?.(this.value);
    });
    this.textarea.addEventListener('keydown', (event) => {
      for (const f of this.features) {
        if (f.onKeyDown?.(this, event)) {
          event.preventDefault();
          return;
        }
      }
    });
    this.textarea.addEventListener('scroll', () => {
      this.syncScroll();
      for (const f of this.features) f.onScroll?.(this);
    });
    this.textarea.addEventListener('blur', () => {
      for (const f of this.features) f.onBlur?.(this);
    });

    this.refresh();
    for (const f of this.features) f.attach?.(this);
  }

  get value(): string {
    return this.textarea.value;
  }

  get selection(): Selection {
    return { start: this.textarea.selectionStart, end: this.textarea.selectionEnd };
  }

  setSelection(start: number, end = start): void {
    this.textarea.setSelectionRange(start, end);
  }

  focus(): void {
    this.textarea.focus({ preventScroll: true });
  }

  /**
   * Sustituye `[from, to)` por `text` registrándolo en el historial nativo,
   * de modo que Cmd/Ctrl+Z lo deshace como cualquier escritura.
   */
  replaceRange(from: number, to: number, text: string): void {
    this.focus();
    this.textarea.setSelectionRange(from, to);
    // execCommand está obsoleto, pero es la única vía que conserva el deshacer nativo.
    const done = text === '' ? document.execCommand('delete') : document.execCommand('insertText', false, text);
    if (!done) {
      this.textarea.setRangeText(text, from, to, 'end');
      this.textarea.dispatchEvent(new Event('input'));
    }
  }

  /** Posición (en px, relativa a `area`) justo debajo del cursor. */
  caretPosition(): { top: number; left: number; lineHeight: number } {
    const style = getComputedStyle(this.textarea);
    const lineHeight = parseFloat(style.lineHeight);
    const before = this.value.slice(0, this.selection.end);
    const line = before.split('\n').length - 1;
    const column = before.length - before.lastIndexOf('\n') - 1;

    return {
      top: parseFloat(style.paddingTop) + (line + 1) * lineHeight - this.textarea.scrollTop,
      left: parseFloat(style.paddingLeft) + column * this.measureCharWidth() - this.textarea.scrollLeft,
      lineHeight,
    };
  }

  destroy(): void {
    for (const f of this.features) f.destroy?.();
    this.root.remove();
  }

  private refresh(): void {
    const text = this.value;
    this.highlightContent.replaceChildren(this.options.highlight(text));

    const lineCount = text.split('\n').length;
    this.gutterContent.textContent = Array.from({ length: lineCount }, (_, i) => i + 1).join('\n');

    const { minLines = 10, maxLines = 24 } = this.options;
    this.area.style.setProperty('--rows', String(Math.min(Math.max(lineCount + 1, minLines), maxLines)));
    this.syncScroll();
  }

  private syncScroll(): void {
    const { scrollLeft, scrollTop } = this.textarea;
    this.highlightContent.style.transform = `translate(${-scrollLeft}px, ${-scrollTop}px)`;
    this.gutterContent.style.transform = `translateY(${-scrollTop}px)`;
  }

  private measureCharWidth(): number {
    if (!this.charWidth) {
      const probe = el('span', { class: 'code-editor-probe', text: 'M'.repeat(100) });
      this.area.append(probe);
      this.charWidth = probe.getBoundingClientRect().width / 100;
      probe.remove();
    }
    return this.charWidth;
  }
}
