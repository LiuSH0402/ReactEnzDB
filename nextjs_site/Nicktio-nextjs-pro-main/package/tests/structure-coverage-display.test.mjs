import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const source = fs.readFileSync(new URL('../src/components/ReactEnz/StructureViewer.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText;
const componentModule = { exports: {} };
new Function('require', 'module', 'exports', compiled)((name) => {
  if (name === './Badge') return { __esModule: true, default: ({ children }) => React.createElement('span', null, children) };
  if (name === './DataStatus') return { __esModule: true, default: () => React.createElement('span', null, 'not reported') };
  return require(name);
}, componentModule, componentModule.exports);
const Viewer = componentModule.exports.default;
const renderCoverage = (coverage) => renderToStaticMarkup(React.createElement(Viewer, {
  pdb: [{ pdb_id: 'TEST', chain_id: 'A', coverage, resolution: 1.5, experimental_method: 'X-ray' }],
  alphafold: [],
}));

test('PDB coverage fractions render as percentages, including measured zero', () => {
  for (const [fraction, percent] of [[1, 100], [0.9975728155339806, 100], [0.55, 55], [0, 0]]) {
    assert.ok(renderCoverage(fraction).includes(`coverage ${percent}%`));
  }
});

test('missing or non-finite coverage is not presented as measured zero', () => {
  for (const missing of [null, undefined, NaN, Infinity]) {
    assert.ok(renderCoverage(missing).includes('coverage not reported'));
  }
});
