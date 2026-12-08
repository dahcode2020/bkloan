'use strict';
// Dedicated Node worker: no network, filesystem writes, rendering, JavaScript execution or PDF rewriting.
const { parentPort, workerData } = require('node:worker_threads');

(async () => {
  try {
    // Internal safety hooks are deliberately pinned to this exact version. Upgrade only with the corpus tests.
    if (require('pdf-lib/package.json').version !== '1.17.1') throw new Error('pdf_inspection_unavailable');
    const DecodeStream = require('pdf-lib/cjs/core/streams/DecodeStream').default;
    const ObjectParser = require('pdf-lib/cjs/core/parser/PDFObjectParser').default;
    const { PDFDocument, PDFContext, PDFName, PDFDict, PDFArray, PDFRawStream, PDFInvalidObject, ParseSpeeds } = require('pdf-lib');
    if (typeof DecodeStream.prototype.ensureBuffer !== 'function' || typeof ObjectParser.prototype.parseObject !== 'function' || typeof PDFContext.prototype.assign !== 'function') throw new Error('pdf_inspection_unavailable');
    let allocated = 0, assigned = 0, parseDepth = 0;
    const ensureBuffer = DecodeStream.prototype.ensureBuffer;
    DecodeStream.prototype.ensureBuffer = function (requested) {
      if (!Number.isFinite(requested) || requested < 0 || requested > 8 * 1024 * 1024) throw new Error('pdf_resource_limit');
      if (requested > this.buffer.byteLength) {
        let capacity = this.minBufferLength;
        if (!Number.isFinite(capacity) || capacity < 1 || capacity > 8 * 1024 * 1024) throw new Error('pdf_resource_limit');
        while (capacity < requested) capacity *= 2;
        allocated += capacity - this.buffer.byteLength;
        if (allocated > 16 * 1024 * 1024) throw new Error('pdf_resource_limit');
      }
      return ensureBuffer.call(this, requested);
    };
    const parseObject = ObjectParser.prototype.parseObject;
    ObjectParser.prototype.parseObject = function (...args) {
      if (++parseDepth > 64) throw new Error('pdf_resource_limit');
      try { return parseObject.apply(this, args); } finally { parseDepth--; }
    };
    const assign = PDFContext.prototype.assign;
    PDFContext.prototype.assign = function (...args) {
      if (++assigned > 25000) throw new Error('pdf_resource_limit');
      return assign.apply(this, args);
    };

    const forbidden = new Set([
      'javascript', 'js', 'openaction', 'aa', 'launch', 'embeddedfile', 'embeddedfiles', 'ef', 'filespec',
      'richmedia', 'richmediaactivation', 'xfa', 'acroform', 'collection', 'submitform', 'importdata',
      'gotor', 'gotoe', 'uri', 'rendition', 'movie', 'sound', '3d', 'screen', 'widget',
      'named', 'setocgstate', 'trans', 'hide', 'resetform',
    ]);
    const decodeName = name => name.replace(/#([a-f0-9]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    const checkName = name => {
      // The parser normalises names, and the extra pass rejects ambiguous lower-case/double-encoded spellings conservatively.
      if (forbidden.has(decodeName(decodeName(name)).toLowerCase())) throw new Error('pdf_active_content');
    };
    const bytes = new Uint8Array(workerData);
    if (bytes.length > 3 * 1024 * 1024) throw new Error('pdf_resource_limit');
    const raw = Buffer.from(bytes).toString('latin1');
    if (!/^%PDF-1\.[0-7][\r\n]/.test(raw) && !/^%PDF-2\.0[\r\n]/.test(raw)) throw new Error('pdf_invalid');
    if (!/%%EOF\s*$/.test(raw)) throw new Error('pdf_invalid');
    // Defence for duplicate/unreferenced objects and parser differentials. Not the structural inspection itself.
    for (const match of raw.matchAll(/\/([^\s<>\[\](){}%/]+)/g)) checkName(match[1]);
    const pdf = await PDFDocument.load(bytes, { ignoreEncryption: false, throwOnInvalidObject: true, updateMetadata: false, parseSpeed: ParseSpeeds.Fastest });
    if (pdf.isEncrypted || pdf.getPageCount() < 1 || pdf.getPageCount() > 250) throw new Error('pdf_invalid');
    const seen = new Set(); let visited = 0;
    const inspect = (object, depth = 0) => {
      if (++visited > 100000 || depth > 64) throw new Error('pdf_resource_limit');
      if (object instanceof PDFName) { checkName(object.decodeText()); return; }
      if (object instanceof PDFInvalidObject) throw new Error('pdf_invalid');
      if (!object || seen.has(object)) return;
      seen.add(object);
      if (object instanceof PDFRawStream) { inspect(object.dict, depth + 1); return; }
      if (object instanceof PDFDict) {
        for (const [key, value] of object.entries()) {
          // Any action entry is refused, even an unknown action type. Resource names /A may be rejected conservatively.
          if (decodeName(key.decodeText()).toLowerCase() === 'a') throw new Error('pdf_active_content');
          inspect(key, depth + 1); inspect(value, depth + 1);
        }
      } else if (object instanceof PDFArray) {
        for (let i = 0; i < object.size(); i++) inspect(object.get(i), depth + 1);
      }
      // References are not followed recursively: all indirect objects, including decoded ObjStm entries, are inspected below.
    };
    for (const [, object] of pdf.context.enumerateIndirectObjects()) inspect(object);
    parentPort.postMessage('accepted');
  } catch (error) {
    parentPort.postMessage(error?.message === 'pdf_active_content' ? 'active' : 'rejected');
  }
})();
