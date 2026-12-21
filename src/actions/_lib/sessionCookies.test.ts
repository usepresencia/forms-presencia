import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionTooLargeError } from '@/api/domain/form/errors';
import { MAX_TOKEN_LENGTH } from '@/api/infrastructure/session/FormSessionCodec';
import {
  chunkCookieNames,
  clearEndingToken,
  clearSessionToken,
  COOKIE_CHUNK_SIZE,
  MAX_COOKIE_CHUNKS,
  readEndingToken,
  readSessionToken,
  splitToken,
  writeEndingToken,
  writeSessionToken,
} from './sessionCookies';

function fakeStore(initial: Record<string, string> = {}) {
  const jar = new Map(Object.entries(initial));
  return {
    jar,
    get: vi.fn((name: string) => (jar.has(name) ? { value: jar.get(name)! } : undefined)),
    set: vi.fn((name: string, value: string) => void jar.set(name, value)),
    delete: vi.fn(({ name }: { name: string; path: string }) => void jar.delete(name)),
  };
}

afterEach(() => vi.unstubAllEnvs());

describe('sessionCookies', () => {
  it('teto do codec é exatamente 3 pedaços de 3.800', () => {
    expect(COOKIE_CHUNK_SIZE * MAX_COOKIE_CHUNKS).toBe(MAX_TOKEN_LENGTH);
    expect(chunkCookieNames('diag2026')).toEqual(['fs_diag2026', 'fs_diag2026_1', 'fs_diag2026_2']);
  });

  it('divide em pedaços e recusa mais de 3', () => {
    expect(splitToken('a'.repeat(3800))).toHaveLength(1);
    expect(splitToken('a'.repeat(3801))).toEqual(['a'.repeat(3800), 'a']);
    expect(() => splitToken('a'.repeat(11_401))).toThrow(SessionTooLargeError);
  });

  it('grava e lê de volta o mesmo token, com os atributos de hoje', () => {
    const store = fakeStore();
    const token = 'x'.repeat(5000);
    writeSessionToken(store, 'diag2026', token);
    expect(store.set).toHaveBeenCalledWith(
      'fs_diag2026_1',
      'x'.repeat(1200),
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/diag2026', maxAge: 7200, secure: false }),
    );
    expect(readSessionToken(store, 'diag2026')).toBe(token);
  });

  it('em produção os pedaços saem com secure', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const store = fakeStore();
    writeSessionToken(store, 'diag2026', 'curto');
    expect(store.set).toHaveBeenCalledWith('fs_diag2026', 'curto', expect.objectContaining({ secure: true }));
  });

  it('gravação menor apaga os pedaços que sobraram da anterior', () => {
    const store = fakeStore({ fs_diag2026: 'a', fs_diag2026_1: 'b', fs_diag2026_2: 'c' });
    writeSessionToken(store, 'diag2026', 'novo');
    expect(store.delete).toHaveBeenCalledWith({ name: 'fs_diag2026_1', path: '/diag2026' });
    expect(store.delete).toHaveBeenCalledWith({ name: 'fs_diag2026_2', path: '/diag2026' });
    expect(readSessionToken(store, 'diag2026')).toBe('novo');
  });

  it('apaga sempre os pedaços não usados, mesmo que não tenham vindo na requisição', () => {
    // Outra aba pode ter gravado mais pedaços depois desta requisição sair do navegador.
    const store = fakeStore();
    writeSessionToken(store, 'diag2026', 'novo');
    expect(store.delete).toHaveBeenCalledWith({ name: 'fs_diag2026_1', path: '/diag2026' });
    expect(store.delete).toHaveBeenCalledWith({ name: 'fs_diag2026_2', path: '/diag2026' });
  });

  it('pedaço do meio faltando: lê só até onde há sequência (o codec recusa o resto)', () => {
    const store = fakeStore({ fs_diag2026: 'a', fs_diag2026_2: 'c' });
    expect(readSessionToken(store, 'diag2026')).toBe('a');
    expect(readSessionToken(fakeStore(), 'diag2026')).toBeUndefined();
  });

  it('sem o primeiro pedaço mas com os outros: token inválido, para a sessão recomeçar com aviso', () => {
    const token = readSessionToken(fakeStore({ fs_diag2026_1: 'b', fs_diag2026_2: 'c' }), 'diag2026');
    expect(token).toBeDefined();
    expect(token).not.toBe('bc');
  });

  it('limpar apaga os três', () => {
    const store = fakeStore({ fs_diag2026: 'a', fs_diag2026_1: 'b' });
    clearSessionToken(store, 'diag2026');
    for (const name of ['fs_diag2026', 'fs_diag2026_1', 'fs_diag2026_2']) {
      expect(store.delete).toHaveBeenCalledWith({ name, path: '/diag2026' });
    }
  });

  it('cookie da tela final: um só, de 10 minutos, só para /{formId} e fora do alcance do JavaScript', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const store = fakeStore();
    writeEndingToken(store, 'diag2026', 'token');
    expect(store.set).toHaveBeenCalledWith('fe_diag2026', 'token', {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/diag2026',
      maxAge: 600,
    });
    expect(readEndingToken(store, 'diag2026')).toBe('token');
    clearEndingToken(store, 'diag2026');
    expect(readEndingToken(store, 'diag2026')).toBeUndefined();
    expect(store.delete).toHaveBeenCalledWith({ name: 'fe_diag2026', path: '/diag2026' });
  });
});
