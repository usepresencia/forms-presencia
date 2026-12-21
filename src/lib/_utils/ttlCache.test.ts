import { describe, expect, it } from 'vitest';
import { TtlCache } from './ttlCache';

describe('TtlCache', () => {
  it('devolve o valor até vencer e guarda null', () => {
    let now = 1000;
    const cache = new TtlCache<string | null>(100, 10, () => now);
    cache.set('a', 'x');
    cache.set('b', null);
    expect(cache.get('a')).toEqual({ value: 'x' });
    expect(cache.get('b')).toEqual({ value: null });
    now = 1100;
    expect(cache.get('a')).toBeUndefined();
  });

  it('descarta o mais antigo ao passar do limite', () => {
    const cache = new TtlCache<number>(1000, 2);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toEqual({ value: 2 });
    expect(cache.get('c')).toEqual({ value: 3 });
  });
});
