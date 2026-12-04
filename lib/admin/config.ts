import { BRAND } from '../brand';

/** Replace this object to reuse the module in another Next.js project. */
export const ADMIN_CONFIG = {
  productName: BRAND.name,
  label: 'Administration',
  accent: '#FD640F',
  publicHome: '/',
  navigation: [
    { slug: '', label: 'Vue d’ensemble', icon: 'overview', description: 'État du site et des connexions.' },
    { slug: 'demandes', label: 'Demandes', icon: 'requests', description: 'Module de suivi connectable.' },
    { slug: 'clients', label: 'Clients', icon: 'clients', description: 'Module clients connectable.' },
    { slug: 'contenus', label: 'Contenus du site', icon: 'content', description: 'Pages et informations publiques.' },
    { slug: 'documents', label: 'Documents', icon: 'documents', description: 'Modèles et génération locale.' },
    { slug: 'parametres', label: 'Paramètres', icon: 'settings', description: 'Identité et configuration du projet.' },
  ],
} as const;
export type AdminSectionSlug = typeof ADMIN_CONFIG.navigation[number]['slug'];
export function getAdminSection(slug: string) { return ADMIN_CONFIG.navigation.find(item => item.slug === slug); }
