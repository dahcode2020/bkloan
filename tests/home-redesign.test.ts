import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import HomePage from '../components/home/HomePage';

test('la page d’accueil conserve les accès utiles et des exemples explicitement illustratifs', () => {
  const html = renderToStaticMarkup(React.createElement(HomePage, { simulator: React.createElement('div', { id: 'simulateur' }), faq: React.createElement('div', { id: 'faq' }) }));
  for (const id of ['top', 'a-propos', 'solutions', 'projets', 'processus', 'simulateur', 'faq', 'contact', 'credit-bail', 'expertises']) assert.ok(html.includes(`id="${id}"`), id);
  for (const href of ['/demande', '/espace-client', '/mentions-legales', '/conditions-utilisation']) assert.ok(html.includes(`href="${href}"`), href);
  assert.match(html, /Exemple illustratif/);
  assert.match(html, /ne constituent pas une promesse de financement/);
  assert.doesNotMatch(html, /<form/); // Aucun faux formulaire de contact ou de newsletter.
});

test('les interactions et styles de la refonte restent locaux à l’accueil', () => {
  const component = readFileSync('components/home/HomePage.tsx', 'utf8');
  const css = readFileSync('app/home.css', 'utf8');
  const page = readFileSync('app/page.tsx', 'utf8');
  assert.match(component, /aria-expanded=\{menu\}/);
  assert.match(component, /aria-pressed=\{active === i\}/);
  assert.match(component, /IntersectionObserver/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /@media\(max-width:700px\)/);
  assert.match(page, /<LoanSimulator \/>/);
  assert.match(page, /<FAQs \/>/);
  assert.doesNotMatch(readFileSync('app/espace-client/page.tsx', 'utf8'), /home\.css|HomePage/);
});


test('le mot-symbole SVG de l’accueil conserve une hauteur de lettres lisible', () => {
  const css = readFileSync('app/home.css', 'utf8');
  assert.match(css, /\.home-hero-word\{[^}]*font-size:145px/);
});
