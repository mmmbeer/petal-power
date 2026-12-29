import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, dirname } from 'node:path';
import { SourceTextModule } from 'node:vm';

const root = process.cwd();
const skip = new Set(['.git', 'node_modules', 'dist', 'coverage', '.openai']);
const modules = new Map();
const graph = new Map();
let largest = { lines: 0 };

function* scripts(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory() && !skip.has(entry.name)) yield* scripts(file);
    if (entry.isFile() && /\.[cm]?js$/.test(file)) yield file;
  }
}

function inspect(file) {
  const name = relative(root, file);
  const source = readFileSync(file, 'utf8');
  const lines = source.replace(/\r?\n$/, '').split(/\r?\n/).length;
  if (lines > 500) throw new Error(`${name} has ${lines} lines. Limit each script to 500.`);
  if (lines > largest.lines) largest = { name, lines };
  modules.set(file, new SourceTextModule(source, { identifier: file }));
  graph.set(file, new Set());
}

function resolveImport(specifier, parent) {
  const path = resolve(dirname(parent.identifier), specifier);
  if (!modules.has(path)) throw new Error(`Missing ${specifier} in ${parent.identifier}`);
  graph.get(parent.identifier).add(path);
  return modules.get(path);
}

const visited = new Set();
function checkCycles(file, path = []) {
  if (path.includes(file)) throw new Error(`Import cycle in ${[...path, file].join(' -> ')}`);
  if (visited.has(file)) return;
  visited.add(file);
  for (const dependency of graph.get(file)) checkCycles(dependency, [...path, file]);
}

for (const file of scripts(root)) inspect(file);
// Link browser code without executing it or simulating a DOM.
for (const entry of ['main.js', 'workers/finish.js', 'workers/studies.js', 'workers/swatches.js']) {
  const file = resolve('src', entry);
  await modules.get(file).link(resolveImport);
  checkCycles(file);
}
for (const file of modules.keys()) {
  if (relative(root, file).startsWith('src/') && !visited.has(file))
    throw new Error('Unused module ' + file);
}
console.log(`Checked ${modules.size} scripts. Largest is ${largest.name} at ${largest.lines} lines.`);
