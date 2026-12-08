# HelvetiaFlow — aperçu Bolt

Projet Next.js / TypeScript. Communiquer en français. La page d’accueil propose prêt direct, investissement, crédit-bail et simulateur ; l’espace client et l’administration sont séparés.

- Importer la branche `arena/a9ea950a-bkloan` et utiliser Node 22 (`.nvmrc`).
- Lancer `npm ci` puis `npm run dev:bolt`, et ouvrir le port 3000. Ne pas lancer `npx next dev` seul : Next 16 choisirait Turbopack, incompatible avec les bindings WASM des WebContainers. Le serveur écoute sur `0.0.0.0` et utilise Webpack.
- Le site public et son simulateur ne nécessitent ni `.env` ni compte externe ; les fonctions privées restent désactivées sans configuration serveur. Ne jamais placer de secrets ou de données clients réelles dans l’aperçu.
- Ne pas assouplir les protections des pages privées pour les intégrer à une iframe. Consulter `README.md` et `docs/security-audit.md` avant tout déploiement.
