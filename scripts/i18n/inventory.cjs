/* Read-only authoring inventory. messages.json is the single source of translations.
   Never reconstruct the catalog from an older extraction: that would lose later entries. */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '../..');
const catalog = require('../../lib/i18n/messages.json');
const references = new Map();
function walk(dir) {
  for (const item of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const file = path.join(dir, item.name);
    if (item.isDirectory()) { walk(file); continue; }
    if (!/\.tsx?$/.test(file)) continue;
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    const ast = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    function visit(node) {
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isJsxText(node)) {
        const source = node.text.trim();
        if (Object.hasOwn(catalog, source)) {
          const list = references.get(source) || [];
          list.push(`${file}:${ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1}`);
          references.set(source, list);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(ast);
  }
}
for (const dir of ['app', 'components', 'lib']) walk(dir);
const out = path.join(root, '.cache/i18n');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'inventory.json'), JSON.stringify(Object.entries(catalog).map(([source, translations]) => ({ source, translations, references: references.get(source) || [] })), null, 2) + '\n');
fs.writeFileSync(path.join(out, 'catalog.tsv'), 'fr\ten\tde\tes\n' + Object.entries(catalog).map(([source, translations]) => [source, ...translations].map(value => JSON.stringify(value)).join('\t')).join('\n') + '\n');
console.log(`${Object.keys(catalog).length} messages; read-only JSON inventory and escaped TSV in .cache/i18n/`);
