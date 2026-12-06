import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Garante a separação de camadas (ver CLAUDE.md → "Arquitetura").
 * Se este teste falhar, NÃO o afrouxe: mova o código para a camada certa.
 */

const SRC = dirname(fileURLToPath(import.meta.url));

type Layer = 'core' | 'data' | 'logic' | 'render' | 'ui' | 'platform';

/** Quem cada camada pode importar (além de si mesma). */
const ALLOWED: Record<Layer, readonly Layer[]> = {
  core: [],
  data: ['core'],
  logic: ['core', 'data'],
  render: ['core', 'data', 'logic'],
  ui: ['core', 'data', 'logic'],
  platform: ['core', 'logic'],
};

/** Pacotes externos permitidos por camada. */
const PACKAGES: Record<Layer, readonly string[]> = {
  core: [],
  data: [],
  logic: [],
  render: ['three'],
  ui: [],
  platform: [],
};

/** Camadas que precisam rodar sem navegador (Node, Worker, testes). */
const HEADLESS: readonly Layer[] = ['core', 'data', 'logic'];
const BROWSER_GLOBALS = /\b(window|document|navigator|localStorage|requestAnimationFrame|HTMLElement|performance)\b/;

const listFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : full.endsWith('.ts') ? [full] : [];
  });

const layerOf = (file: string): Layer | null => {
  const top = relative(SRC, file).split(sep)[0];
  return top && top in ALLOWED ? (top as Layer) : null;
};

const stripComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

const files = listFiles(SRC).filter((f) => !f.endsWith('.test.ts') && layerOf(f) !== null);

describe('arquitetura: separação lógica × renderização', () => {
  it('encontrou arquivos em todas as camadas', () => {
    const layers = new Set(files.map(layerOf));
    for (const layer of Object.keys(ALLOWED)) expect(layers).toContain(layer);
  });

  for (const file of files) {
    const layer = layerOf(file)!;
    const name = relative(SRC, file);

    it(`${name} respeita as dependências da camada "${layer}"`, () => {
      const code = stripComments(readFileSync(file, 'utf8'));
      const specifiers = [...code.matchAll(/(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]/g)].map((m) => m[1]!);
      for (const spec of specifiers) {
        if (spec.startsWith('.')) {
          const target = layerOf(resolve(dirname(file), spec));
          if (target && target !== layer) {
            expect(ALLOWED[layer], `${name} importa "${spec}" (camada ${target})`).toContain(target);
          }
        } else {
          const pkg = spec.split('/')[0]!;
          expect(PACKAGES[layer], `${name} importa o pacote "${spec}"`).toContain(pkg);
        }
      }
      if (HEADLESS.includes(layer)) {
        expect(code, `${name} usa API de navegador`).not.toMatch(BROWSER_GLOBALS);
      }
    });
  }
});
