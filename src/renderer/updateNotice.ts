import type { UpdateStatus } from '../shared/types';
import { $, el, icon } from './dom.js';

const api = window.envManager;
const container = $<HTMLDivElement>('#update-status');

function render(status: UpdateStatus): void {
  if (status.state === 'idle') {
    container.replaceChildren();
    return;
  }

  if (status.state === 'downloading') {
    const version = status.version ? ` v${status.version}` : '';
    container.replaceChildren(
      el('span', { class: 'text-meta text-fg-secondary', text: `Descargando actualización${version}… ${status.percent}%` }),
    );
    return;
  }

  const button = el('button', { class: 'btn btn-secondary', attrs: { type: 'button' } }, [
    icon('refresh-cw', 'icon text-accent'),
    `Reiniciar y actualizar a v${status.version}`,
  ]);
  button.addEventListener('click', async () => {
    button.disabled = true;
    const res = await api.installUpdate();
    if (!res.ok) {
      button.disabled = false;
      alert(res.error);
    }
  });
  container.replaceChildren(button);
}

/** Muestra el progreso de la descarga y, al terminar, el botón para instalarla. */
export async function initUpdateNotice(): Promise<void> {
  api.onUpdateStatus(render);
  render(await api.getUpdateStatus());
}
