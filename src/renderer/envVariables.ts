import type { EnvVariableView, Project, Result } from '../shared/types';
import { el, errorBanner, icon, iconButton, statusText } from './dom.js';

const api = window.envManager;
const KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * Subtabla `Variable | Valor` de un archivo .env, con edición en línea,
 * alta y borrado. Cada cambio se escribe en disco desde el proceso main
 * (parseEnv → setEnv/deleteEnv → serializeEnv), y la tabla se repinta con
 * el estado que devuelve.
 */
export class VariablesPanel {
  private vars: EnvVariableView[] = [];
  private editingKey: string | null = null;
  private adding = false;
  private draft = { key: '', value: '' };
  private editValue = '';
  private error: string | null = null;
  private busy = false;

  constructor(
    private readonly project: Project,
    private readonly fileName: string,
    private readonly container: HTMLElement,
    private readonly onCountChange: (count: number) => void,
  ) {}

  async load(): Promise<void> {
    this.editingKey = null;
    this.adding = false;
    this.error = null;
    this.container.replaceChildren(statusText('Cargando…'));

    const res = await api.readEnvFile(this.project.id, this.fileName);
    if (!res.ok) {
      this.container.replaceChildren(errorBanner(res.error));
      return;
    }
    this.vars = res.data;
    this.onCountChange(this.vars.length);
    this.render();
  }

  private target(key: string) {
    return { projectId: this.project.id, fileName: this.fileName, key };
  }

  /** Ejecuta una mutación y aplica el nuevo estado. Devuelve true si fue bien. */
  private async mutate(request: () => Promise<Result<EnvVariableView[]>>): Promise<boolean> {
    if (this.busy) return false;
    this.busy = true;
    this.render();
    try {
      const res = await request();
      if (!res.ok) {
        this.error = res.error;
        return false;
      }
      this.vars = res.data;
      this.error = null;
      this.onCountChange(this.vars.length);
      return true;
    } finally {
      this.busy = false;
    }
  }

  private startEdit(key: string) {
    this.editingKey = key;
    this.editValue = this.vars.find((v) => v.key === key)?.value ?? '';
    this.adding = false;
    this.error = null;
    this.render();
  }

  private cancel() {
    this.editingKey = null;
    this.adding = false;
    this.error = null;
    this.render();
  }

  private async saveEdit(variable: EnvVariableView, value: string) {
    if (value === variable.value) return this.cancel();

    const ok = await this.mutate(() =>
      api.updateEnvVariable({ ...this.target(variable.key), value, expectedValue: variable.value }),
    );
    if (ok) {
      this.editingKey = null;
      this.render();
      return;
    }
    const error = this.error;
    await this.load();
    this.error = error;
    this.render();
  }

  private async saveNew() {
    const key = this.draft.key.trim();
    if (!KEY_PATTERN.test(key)) {
      this.error = 'Nombre de variable no válido: usa letras, números y "_", sin empezar por número';
      return this.render();
    }
    if (this.vars.some((v) => v.key === key)) {
      this.error = `La variable ${key} ya existe en el archivo`;
      return this.render();
    }

    const ok = await this.mutate(() => api.addEnvVariable({ ...this.target(key), value: this.draft.value }));
    if (ok) {
      this.adding = false;
      this.draft = { key: '', value: '' };
    }
    this.render();
  }

  private async remove(variable: EnvVariableView) {
    const extra = variable.occurrences > 1 ? ` (sus ${variable.occurrences} definiciones)` : '';
    if (!confirm(`¿Eliminar ${variable.key}${extra} de ${this.fileName}?`)) return;
    await this.mutate(() => api.deleteEnvVariable(this.target(variable.key)));
    this.render();
  }

  private render(): void {
    const body = el('tbody');

    if (this.vars.length === 0 && !this.adding) {
      body.append(
        el('tr', {}, [
          el('td', { class: 'text-meta text-fg-muted', text: 'El archivo no tiene variables.', attrs: { colspan: '3' } }),
        ]),
      );
    }

    for (const v of this.vars) {
      body.append(v.key === this.editingKey ? this.editRow(v) : this.viewRow(v));
    }
    if (this.adding) body.append(this.addRow());

    const table = el('table', { class: 'data-table table-fixed' }, [
      el('colgroup', {}, [el('col', { class: 'w-[32%]' }), el('col'), el('col', { class: 'w-20' })]),
      el('thead', {}, [
        el('tr', {}, [el('th', { text: 'Variable' }), el('th', { text: 'Valor' }), el('th')]),
      ]),
      body,
    ]);

    const addButton = el(
      'button',
      {
        class: 'btn btn-ghost h-7 px-2 text-meta',
        attrs: { type: 'button' },
        on: {
          click: () => {
            this.adding = true;
            this.editingKey = null;
            this.error = null;
            this.draft = { key: '', value: '' };
            this.render();
          },
        },
      },
      [icon('plus'), 'Añadir variable'],
    );
    addButton.disabled = this.adding || this.busy;

    this.container.replaceChildren(
      el('div', { class: 'overflow-hidden rounded-md border border-line' }, [table]),
      el('div', { class: 'mt-2 flex flex-col gap-2' }, [this.error && errorBanner(this.error), el('div', {}, [addButton])]),
    );

    this.container.querySelector<HTMLInputElement>('input[data-autofocus]')?.focus();
  }

  private keyCell(v: EnvVariableView) {
    return el('td', { class: 'truncate font-mono text-meta text-syntax-variable', attrs: { title: v.key } }, [
      v.key,
      v.occurrences > 1 &&
        el('span', {
          class: 'badge badge-warning ml-2 font-sans',
          text: `×${v.occurrences}`,
          attrs: {
            title: `Definida ${v.occurrences} veces. Se muestra y edita la última (línea ${v.line}).`,
          },
        }),
    ]);
  }

  private viewRow(v: EnvVariableView) {
    const valueCell =
      v.value === ''
        ? el('td', { class: 'text-meta text-fg-muted italic', text: 'vacío' })
        : el('td', { class: 'font-mono text-meta break-all text-syntax-text py-2', text: v.value });

    const actions = el('div', { class: 'flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100' }, [
      iconButton('pencil', `Editar ${v.key}`, () => this.startEdit(v.key)),
      iconButton('trash', `Eliminar ${v.key}`, () => void this.remove(v), 'btn-icon-danger'),
    ]);
    for (const b of actions.querySelectorAll('button')) b.disabled = this.busy;

    const row = el('tr', { class: 'data-row group' }, [this.keyCell(v), valueCell, el('td', {}, [actions])]);
    row.addEventListener('dblclick', () => this.startEdit(v.key));
    return row;
  }

  private editRow(v: EnvVariableView) {
    const input = el('input', {
      class: 'input input-sm',
      attrs: { type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': `Valor de ${v.key}`, 'data-autofocus': '' },
    });
    input.value = this.editValue;
    input.disabled = this.busy;
    input.addEventListener('input', () => (this.editValue = input.value));
    const save = () => void this.saveEdit(v, input.value);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') save();
      if (e.key === 'Escape') this.cancel();
    });

    return el('tr', { class: 'data-row bg-card' }, [
      this.keyCell(v),
      el('td', {}, [input]),
      el('td', {}, [this.confirmButtons(save)]),
    ]);
  }

  private addRow() {
    const keyInput = el('input', {
      class: 'input input-sm',
      attrs: { type: 'text', spellcheck: 'false', autocomplete: 'off', placeholder: 'NOMBRE', 'aria-label': 'Nombre de la variable', 'data-autofocus': '' },
    });
    const valueInput = el('input', {
      class: 'input input-sm',
      attrs: { type: 'text', spellcheck: 'false', autocomplete: 'off', placeholder: 'valor', 'aria-label': 'Valor de la variable' },
    });
    keyInput.value = this.draft.key;
    valueInput.value = this.draft.value;
    keyInput.disabled = valueInput.disabled = this.busy;

    keyInput.addEventListener('input', () => (this.draft.key = keyInput.value));
    valueInput.addEventListener('input', () => (this.draft.value = valueInput.value));

    const save = () => void this.saveNew();
    for (const input of [keyInput, valueInput]) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') save();
        if (e.key === 'Escape') this.cancel();
      });
    }

    return el('tr', { class: 'data-row bg-card' }, [
      el('td', {}, [keyInput]),
      el('td', {}, [valueInput]),
      el('td', {}, [this.confirmButtons(save)]),
    ]);
  }

  private confirmButtons(onSave: () => void) {
    const wrap = el('div', { class: 'flex justify-end gap-1' }, [
      iconButton('check', 'Guardar (Enter)', onSave, 'btn-icon-success'),
      iconButton('x', 'Cancelar (Esc)', () => this.cancel()),
    ]);
    for (const b of wrap.querySelectorAll('button')) b.disabled = this.busy;
    return wrap;
  }
}
