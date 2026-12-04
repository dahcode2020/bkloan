export const FINANCING_SLIDES = [
  {
    src: '/media/financing-workspace.jpg',
    alt: 'Illustration générée : des entrepreneurs et une conseillère étudient un dossier de financement dans un bureau contemporain.',
    category: 'Prêt direct',
    title: 'Un financement pensé pour votre projet.',
    description: 'En France, en Europe et au-delà, chaque demande fait l’objet d’une étude selon les conditions et règles locales.',
    position: '50% 35%',
  },
  {
    src: '/media/financing-investment.jpg',
    alt: 'Illustration générée : une équipe étudie une maquette architecturale et les plans d’un projet de développement.',
    category: 'Investissement',
    title: 'Donnons une nouvelle dimension à vos idées.',
    description: 'Un regard sur votre stratégie, votre modèle économique et vos perspectives de développement.',
    position: '50% 40%',
  },
  {
    src: '/media/financing-equipment.jpg',
    alt: 'Illustration générée : une dirigeante et un spécialiste examinent des équipements dans un atelier industriel.',
    category: 'Crédit-bail',
    title: 'Les équipements pour aller plus loin.',
    description: 'Des solutions pour vos outils de travail, selon votre activité et l’éligibilité de votre dossier.',
    position: '50% 35%',
  },
] as const;
export const CAROUSEL_INTERVAL_MS = 6_000;
export function nextSlide(index: number, direction = 1): number {
  return ((index + direction) % FINANCING_SLIDES.length + FINANCING_SLIDES.length) % FINANCING_SLIDES.length;
}
