import { describe, expect, it, vi } from 'vitest';
import { loadLogoDataUri } from './loadLogo';

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

describe('loadLogoDataUri', () => {
  it('logo do próprio app é lido da pasta public', async () => {
    const readFile = vi.fn(async () => png);
    const out = await loadLogoDataUri('/brand/presencia-logo-white.png', { readFile, fetch: vi.fn() });
    expect(readFile).toHaveBeenCalledWith(expect.stringMatching(/public[\\/]brand[\\/]presencia-logo-white\.png$/));
    expect(out).toBe(`data:image/png;base64,${png.toString('base64')}`);
  });

  it('não sai da pasta public', async () => {
    const readFile = vi.fn(async () => png);
    expect(await loadLogoDataUri('/../.env', { readFile, fetch: vi.fn() })).toBeUndefined();
    expect(readFile).not.toHaveBeenCalled();
  });

  it('logo https: aceita png e jpeg até 1 MB', async () => {
    const fetch = vi.fn(async () => new Response(png, { headers: { 'content-type': 'image/jpeg' } }));
    const out = await loadLogoDataUri('https://cdn.clinica.com/logo.jpg', { readFile: vi.fn(), fetch });
    expect(out).toBe(`data:image/jpeg;base64,${png.toString('base64')}`);
  });

  it('formato que a imagem não desenha, resposta com erro ou falha de rede: sem logo', async () => {
    const webp = vi.fn(async () => new Response(png, { headers: { 'content-type': 'image/webp' } }));
    const notFound = vi.fn(async () => new Response('x', { status: 404, headers: { 'content-type': 'image/png' } }));
    const broken = vi.fn(async () => {
      throw new Error('rede');
    });
    const big = vi.fn(async () => new Response(Buffer.alloc(1_000_001), { headers: { 'content-type': 'image/png' } }));
    for (const fetch of [webp, notFound, broken, big]) {
      expect(await loadLogoDataUri('https://cdn.clinica.com/logo', { readFile: vi.fn(), fetch })).toBeUndefined();
    }
  });

  it('sem URL ou URL que não é https: sem logo', async () => {
    const deps = { readFile: vi.fn(), fetch: vi.fn() };
    expect(await loadLogoDataUri(undefined, deps)).toBeUndefined();
    expect(await loadLogoDataUri('http://cdn.clinica.com/logo.png', deps)).toBeUndefined();
    expect(deps.fetch).not.toHaveBeenCalled();
  });
});
