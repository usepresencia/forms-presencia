import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(path.join(process.cwd(), file), 'utf8');
const minNode = (pkg: string) => {
  const engines = JSON.parse(read(`node_modules/${pkg}/package.json`)).engines?.node ?? '>=0';
  return Number(/>=\s*(\d+)/.exec(engines)?.[1] ?? 0);
};

// O Docker e o CI rodam a imagem; estes testes travam o que o runtime deles precisa.
describe('runtime da imagem', () => {
  const dockerNode = Number(/FROM \S*node:(\d+)/.exec(read('Dockerfile'))?.[1]);

  it('firebase-admin e o SDK do Firestore aceitam a versão do Node do Docker e do CI', () => {
    expect(read('.github/workflows/CI.yml')).toContain(`node-version: '${dockerNode}'`);
    for (const pkg of ['firebase-admin', '@google-cloud/firestore']) {
      expect(minNode(pkg), pkg).toBeLessThanOrEqual(dockerNode);
    }
  });

  it('o servidor aceita cabeçalhos de até 32 KB (3 cookies de sessão, UTMs e cookies de marketing)', () => {
    expect(read('Dockerfile')).toMatch(/NODE_OPTIONS=["']?--max-http-header-size=32768/);
  });

  it('imagem base vem do espelho público da AWS, sem o limite de downloads do Docker Hub', () => {
    const froms = read('Dockerfile').match(/^FROM \S+/gm) ?? [];
    expect(froms.length).toBeGreaterThan(0);
    for (const from of froms) expect(from).toMatch(/^FROM public\.ecr\.aws\/docker\/library\/node:/);
  });
});
