import type { PathValidation } from '../shared/types';
import { $, el, icon } from './dom.js';
import { NO_ENV_FILES_MSG } from './projects.js';

const api = window.envManager;

const dialog = $<HTMLDialogElement>('#new-project-dialog');
const form = $<HTMLFormElement>('#new-project-form');
const pathInput = $<HTMLInputElement>('#project-path');
const nameInput = $<HTMLInputElement>('#project-name');
const pathFeedback = $<HTMLDivElement>('#path-feedback');
const formError = $<HTMLDivElement>('#form-error');
const saveBtn = $<HTMLButtonElement>('#save-btn');

let validation: PathValidation | null = null;
let nameTouched = false;
let validationSeq = 0;
let debounceTimer: number | undefined;

type Tone = 'muted' | 'ok' | 'warning' | 'error';

function setFeedback(text: string, tone: Tone) {
  const color = { muted: 'text-fg-secondary', ok: 'text-success', warning: 'text-warning', error: 'text-danger' }[tone];
  pathFeedback.className = `min-h-4 text-label ${color}`;
  pathFeedback.textContent = text;
}

function setFormError(message: string | null) {
  formError.replaceChildren();
  if (message) formError.append(icon('alert-circle', 'icon mt-px'), el('span', { text: message }));
  formError.hidden = !message;
}

function updateSaveState() {
  saveBtn.disabled = !(validation?.isDirectory && nameInput.value.trim());
}

function resetForm() {
  form.reset();
  validation = null;
  nameTouched = false;
  validationSeq++;
  clearTimeout(debounceTimer);
  setFeedback('', 'muted');
  setFormError(null);
  updateSaveState();
}

async function runValidation(rawPath: string) {
  const seq = ++validationSeq;
  const res = await api.validatePath(rawPath);
  if (seq !== validationSeq) return; // respuesta obsoleta

  if (!res.ok) {
    validation = null;
    setFeedback(res.error, 'error');
    updateSaveState();
    return;
  }

  const v = (validation = res.data);

  if (!nameTouched) nameInput.value = v.folderName;

  if (!v.exists) setFeedback('La ruta no existe', 'error');
  else if (!v.isDirectory) setFeedback('La ruta no es una carpeta', 'error');
  else if (v.envFiles.length === 0) setFeedback(NO_ENV_FILES_MSG, 'warning');
  else setFeedback(`Encontrados: ${v.envFiles.join(', ')}`, 'ok');

  updateSaveState();
}

export function initNewProjectDialog(onCreated: () => Promise<void>): void {
  pathInput.addEventListener('input', () => {
    validation = null;
    updateSaveState();
    clearTimeout(debounceTimer);

    const raw = pathInput.value.trim();
    if (!raw) {
      validationSeq++;
      setFeedback('', 'muted');
      if (!nameTouched) nameInput.value = '';
      return;
    }
    setFeedback('Comprobando…', 'muted');
    debounceTimer = window.setTimeout(() => void runValidation(raw), 250);
  });

  nameInput.addEventListener('input', () => {
    // Si el usuario vacía el nombre, vuelve a sugerirse el de la carpeta.
    nameTouched = nameInput.value.trim() !== '';
    updateSaveState();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validation?.isDirectory) return;

    saveBtn.disabled = true;
    setFormError(null);
    const res = await api.createProject({ name: nameInput.value.trim(), path: validation.resolvedPath });
    if (!res.ok) {
      setFormError(res.error);
      updateSaveState();
      return;
    }
    dialog.close();
    await onCreated();
  });

  $<HTMLButtonElement>('#new-project-btn').addEventListener('click', () => {
    resetForm();
    dialog.showModal();
    pathInput.focus();
  });

  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-close-dialog]')) {
    btn.addEventListener('click', () => dialog.close());
  }
}
