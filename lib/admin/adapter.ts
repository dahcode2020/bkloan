import 'server-only';
import { requireAdmin } from './auth';
import { BRAND } from '../brand';

export interface AdminPageEntry { title: string; path: string; status: 'Disponible dans le code' | 'Projet à valider' | 'En préparation'; }
export interface AdminProjectSnapshot {
  pages: AdminPageEntry[];
  requests: { connected: boolean; count: number | null };
  clients: { connected: boolean; count: number | null };
  publishingEnabled: boolean;
}
/** Contract for a future CMS/CRM adapter. Always invoke it through the guarded DAL below. */
export interface AdminDataAdapter { readProject(): Promise<AdminProjectSnapshot>; }
const projectAdapter: AdminDataAdapter = {
  async readProject() {
    return {
      pages: [
        { title: 'Accueil', path: '/', status: 'Disponible dans le code' },
        { title: 'Demande de financement', path: '/demande', status: 'Disponible dans le code' },
        { title: 'Portail clients et équipes', path: '/espace-client', status: 'Disponible dans le code' },
        { title: 'Mentions légales', path: '/mentions-legales', status: 'Projet à valider' },
        { title: 'Conditions d’utilisation', path: '/conditions-utilisation', status: 'Projet à valider' },
      ],
      requests: { connected: false, count: null },
      clients: { connected: false, count: null },
      publishingEnabled: false,
    };
  },
};
export async function readAdminProject() {
  // Do not cache per-user or private data globally. Every DAL call checks authorization.
  await requireAdmin();
  return { snapshot: await projectAdapter.readProject(), identity: BRAND };
}
