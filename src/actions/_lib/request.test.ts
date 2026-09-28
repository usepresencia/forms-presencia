import { readRawAnswer, readText, readUtm, readUtmFromQuery } from './request';

function fd(entries: [string, string][]): FormData {
  const data = new FormData();
  for (const [k, v] of entries) data.append(k, v);
  return data;
}

describe('request helpers', () => {
  it('readRawAnswer: nenhum, um ou vários valores', () => {
    expect(readRawAnswer(fd([]))).toBeUndefined();
    expect(readRawAnswer(fd([['value', 'a']]))).toBe('a');
    expect(
      readRawAnswer(
        fd([
          ['value', 'a'],
          ['value', 'b'],
        ]),
      ),
    ).toEqual(['a', 'b']);
  });

  it('readUtm aceita só chaves conhecidas e corta o tamanho', () => {
    expect(
      readUtm(
        fd([
          ['utm_source', 'x'.repeat(200)],
          ['utm_evil', 'y'],
          ['utm_medium', ''],
        ]),
      ),
    ).toEqual({ utm_source: 'x'.repeat(100) });
  });

  it('readText corta e ignora vazio', () => {
    expect(readText(fd([['referrer', 'abc']]), 'referrer', 2)).toBe('ab');
    expect(readText(fd([['referrer', '  ']]), 'referrer', 10)).toBeUndefined();
  });

  it('readUtmFromQuery usa as mesmas regras na query da página', () => {
    expect(
      readUtmFromQuery({ utm_source: ' ig ', utm_medium: ['a', 'b'], utm_evil: 'x', utm_term: 'y'.repeat(150) }),
    ).toEqual({ utm_source: 'ig', utm_term: 'y'.repeat(100) });
  });
});
