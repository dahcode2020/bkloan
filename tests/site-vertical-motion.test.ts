import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const sections = ['CapitalaHeader', 'BrandLogos', 'AboutUs', 'InvestmentPortfolio', 'Testimonials', 'Allocation', 'Process', 'Investors', 'FAQs', 'Footer'];

test('toutes les entrées et variantes des sections publiques utilisent l’axe vertical', () => {
  for (const section of sections) {
    const source = readFileSync(`components/${section}.tsx`, 'utf8');
    const motionProps = source.match(/(?:initial|animate|whileInView|exit|variants)=\{.*?\}(?=\s(?:\w|\/|>))/g) || [];
    assert.ok(motionProps.length > 0, section);
    for (const prop of motionProps) assert.doesNotMatch(prop, /\bx\s*:|rotateY|translateX/, section);
    assert.doesNotMatch(source, /translate-x-|translateX\(|infiniteScrollLeft|infiniteScrollRight|horizontalScroll|style=\{\{ x(?:[, }])/, section);
    assert.match(source, /\by: (?:\d+|'-?100%')/, section);
  }
});

test('le menu s’ouvre et se ferme verticalement sans déplacer les sections', () => {
  const header = readFileSync('components/CapitalaHeader.tsx', 'utf8');
  assert.match(header, /initial=\{\{ y: '-100%' \}\} animate=\{\{ y: 0 \}\} exit=\{\{ y: '-100%' \}\}/);
  assert.match(header, /aria-expanded=\{isMenuOpen\}/);
  for (const id of ['solutions', 'a-propos', 'simulateur', 'credit-bail', 'faq']) assert.ok(header.includes(`"href": "#${id}"`));
  assert.doesNotMatch(header, /scrollLeft|deltaY|onWheel/);
});

test('les expertises mobiles sont dans le flux vertical plutôt que dans deux bandes latérales', () => {
  const investors = readFileSync('components/Investors.tsx', 'utf8');
  assert.match(investors, /data-testid="expertise-mobile-grid" className="grid grid-cols-1 sm:grid-cols-2/);
  assert.match(investors, /\[\.\.\.col1Investors, \.\.\.col2Investors, \.\.\.col3Investors\]/);
  assert.match(investors, /inset\(100% 0% 0% 0%\)/);
  const process = readFileSync('components/Process.tsx', 'utf8');
  assert.match(process, /rotateX: isActive/);
  assert.match(process, /rotateX\(180deg\)/);
});

test('la composition et les préférences de mouvement sont conservées', () => {
  const home = readFileSync('app/page.tsx', 'utf8');
  assert.match(home, /<VerticalSiteMotion><HomePage/);
  assert.match(home, /simulator=\{<LoanSimulator \/>\} faq=\{<FAQs \/>\}/);
  const redesign = readFileSync('components/home/HomePage.tsx', 'utf8');
  assert.match(redesign, /<Header \/><main>/);
  assert.match(redesign, /\{faq\}.*<\/main><Footer \/>/);
  assert.match(readFileSync('app/home.css', 'utf8'), /prefers-reduced-motion:reduce/);
  assert.match(readFileSync('components/VerticalSiteMotion.tsx', 'utf8'), /reducedMotion="user"/);
  assert.match(readFileSync('components/Investors.tsx', 'utf8'), /prefers-reduced-motion: reduce/);
  // The image carousel is still the requested fade, not a lateral section transition.
  assert.match(readFileSync('components/FinancingHero.tsx', 'utf8'), /transition-opacity/);
});


test('la galerie solutions ne convertit plus la progression verticale en piste horizontale', () => {
  const gallery = readFileSync('components/InvestmentPortfolio.tsx', 'utf8');
  assert.doesNotMatch(gallery, /useScroll|useTransform|scrollDistance|trackRef|sticky|h-\[200vh\]|w-max/);
  assert.match(gallery, /data-testid="solutions-grid" className="grid/);
  assert.match(gallery, /sm:grid-cols-2/);
  assert.match(gallery, /xl:grid-cols-3/);
  assert.match(gallery, /data-testid="solution-card"/);
  assert.match(gallery, /id: 20,/);
});
