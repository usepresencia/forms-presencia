import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('favicon', () => {
  it('app tem ícone padrão da Presencia, sem 404 em /favicon.ico', () => {
    expect(existsSync(path.join(process.cwd(), 'src/app/icon.png'))).toBe(true);
  });
});
