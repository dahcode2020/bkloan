import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,statSync} from 'node:fs';
import {PORTAL_PIN_QUERY} from '@/lib/portal-motion';
test('portail : huit cases illustrées, six nouveaux visuels locaux optimisés et deux photos conservées',()=>{
 const source=readFileSync('components/portal/PortalLanding.tsx','utf8');
 const cells=source.slice(source.indexOf('const CELLS = ['),source.indexOf('] as const;'));
 const paths=[...cells.matchAll(/src: '([^']+)'/g)].map(match=>match[1]);assert.equal(paths.length,8);assert.equal(new Set(paths).size,8);
 for(const file of paths){assert.ok(file.startsWith('/media/'));assert.ok(statSync('public'+file).size>1000);}
 const images=paths.filter(path=>path.endsWith('.webp'));assert.equal(images.length,6);assert.ok(images.reduce((total,file)=>total+statSync('public'+file).size,0)<800_000);
 for(const path of ['/media/portal-europe.jpg','/media/portal-finance.jpg'])assert.ok(paths.includes(path));
 assert.match(source,/className="portal-service-image object-cover"/);assert.match(source,/src=\{cell.src\} alt="" aria-hidden="true" fill/);
 for(const href of ["href: '#connexion'","href: '/#simulateur'","href: '/#solutions'","href: '/#credit-bail'","href: '/demande'"])assert.ok(cells.includes(href));
 assert.match(source,/Photos générées à titre illustratif/);
});
test('portail : légendes opaques, pas de fond pêche au survol et épinglage réservé aux écrans assez hauts',()=>{
 const css=readFileSync('app/espace-client/portal.css','utf8');assert.match(css,/\.portal-service-info \{[^}]*background:#fff/);assert.match(css,/\.portal-service-illustrated::before \{ display:none/);
 assert.match(css,/\.portal-service-illustrated \{[^}]*overflow:hidden/);assert.match(PORTAL_PIN_QUERY,/min-height: 900px/);
 assert.match(css,/prefers-reduced-motion: reduce/);
});
