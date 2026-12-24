import type { EnvManagerApi } from '../shared/types';
import { initNewProjectDialog } from './newProjectDialog.js';
import { loadProjects } from './projects.js';
import { initUpdateNotice } from './updateNotice.js';

declare global {
  interface Window {
    envManager: EnvManagerApi;
  }
}

initNewProjectDialog(loadProjects);
void loadProjects();
void initUpdateNotice();
