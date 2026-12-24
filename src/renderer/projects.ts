import type { Project } from '../shared/types';
import { $, el, errorBanner, icon, iconButton, statusText, toggleButton } from './dom.js';
import { VariablesPanel } from './envVariables.js';

const api = window.envManager;

export const NO_ENV_FILES_MSG = 'El proyecto actual no tiene archivos de variables de entorno';

const projectsBody = $<HTMLTableSectionElement>('#projects-body');
const projectsCount = $<HTMLSpanElement>('#projects-count');

function messageRow(colspan: number, content: Node) {
  return el('tr', {}, [el('td', { class: 'py-6 text-center', attrs: { colspan: String(colspan) } }, [content])]);
}

function variableCountText(n: number) {
  return `${n} variable${n === 1 ? '' : 's'}`;
}

export async function loadProjects(): Promise<void> {
  const res = await api.listProjects();
  projectsBody.replaceChildren();

  if (!res.ok) {
    projectsCount.textContent = '';
    projectsBody.append(messageRow(4, errorBanner(`Error al cargar proyectos: ${res.error}`)));
    return;
  }

  projectsCount.textContent = String(res.data.length);
  if (res.data.length === 0) {
    projectsBody.append(
      messageRow(4, statusText('Aún no hay proyectos. Pulsa "Nuevo proyecto" para añadir uno.')),
    );
    return;
  }
  for (const project of res.data) {
    projectsBody.append(...renderProjectRows(project));
  }
}

/** Pide confirmación una sola vez si alguno de los paneles tiene cambios sin guardar. */
function confirmDiscardAll(panels: VariablesPanel[]): boolean {
  const dirty = panels.filter((p) => p.hasUnsavedChanges());
  return dirty.length === 0 || (dirty.length === 1 ? dirty[0]!.confirmDiscard() : confirm('Hay archivos con cambios sin guardar. ¿Descartarlos?'));
}

function renderProjectRows(project: Project): HTMLTableRowElement[] {
  const panels: VariablesPanel[] = [];
  const detailContainer = el('div', { class: 'py-3 pr-3 pl-11' });
  const detailRow = el('tr', { class: 'bg-panel' }, [el('td', { class: 'p-0!', attrs: { colspan: '4' } }, [detailContainer])]);
  detailRow.hidden = true;

  const remove = async () => {
    if (!confirmDiscardAll(panels)) return;
    if (!confirm(`¿Eliminar "${project.name}" de la lista?\nLos archivos del proyecto no se tocan.`)) return;
    const res = await api.deleteProject(project.id);
    if (!res.ok) alert(res.error);
    await loadProjects();
  };

  const row = el('tr', { class: 'data-row group' }, [
    el('td', {}, [toggleButton(
        detailRow,
        project.name,
        () => void loadEnvFiles(project, detailContainer, panels),
        () => confirmDiscardAll(panels),
      )]),
    el('td', { class: 'font-medium' }, [
      el('span', { class: 'flex items-center gap-2' }, [icon('folder', 'icon text-fg-secondary'), project.name]),
    ]),
    el('td', { class: 'truncate font-mono text-meta text-fg-secondary', text: project.path, attrs: { title: project.path } }),
    el('td', { class: 'text-right' }, [
      el('div', { class: 'opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100' }, [
        iconButton('trash', `Eliminar ${project.name} de la lista`, () => void remove(), 'btn-icon-danger'),
      ]),
    ]),
  ]);

  return [row, detailRow];
}

async function loadEnvFiles(project: Project, container: HTMLElement, panels: VariablesPanel[]): Promise<void> {
  panels.length = 0;
  container.replaceChildren(statusText('Cargando…'));
  const res = await api.listEnvFiles(project.id);

  if (!res.ok) {
    container.replaceChildren(errorBanner(res.error));
    return;
  }
  if (res.data.length === 0) {
    container.replaceChildren(statusText(NO_ENV_FILES_MSG, 'warning'));
    return;
  }

  const body = el('tbody');
  for (const file of res.data) {
    const countCell = el('td', { class: 'text-right text-meta text-fg-secondary', text: variableCountText(file.variableCount) });
    const varsContainer = el('div', { class: 'py-3 pr-3 pl-11' });
    const detailRow = el('tr', { class: 'bg-panel' }, [el('td', { class: 'p-0!', attrs: { colspan: '3' } }, [varsContainer])]);
    detailRow.hidden = true;

    const panel = new VariablesPanel(project, file.name, varsContainer, (n) => {
      countCell.textContent = variableCountText(n);
    });
    panels.push(panel);

    body.append(
      el('tr', { class: 'data-row' }, [
        el('td', {}, [toggleButton(detailRow, file.name, () => void panel.load(), () => panel.confirmDiscard())]),
        el('td', { class: 'font-mono text-meta' }, [
          el('span', { class: 'flex items-center gap-2' }, [icon('file', 'icon text-fg-secondary'), file.name]),
        ]),
        countCell,
      ]),
      detailRow,
    );
  }

  container.replaceChildren(
    el('div', { class: 'overflow-hidden rounded-md border border-line' }, [
      el('table', { class: 'data-table' }, [
        el('thead', {}, [
          el('tr', {}, [el('th', { class: 'w-11' }), el('th', { text: 'Archivo' }), el('th', { class: 'w-32' })]),
        ]),
        body,
      ]),
    ]),
  );
}
