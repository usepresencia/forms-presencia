import { readRawAnswer, readText, readUtm } from './request';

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
});
