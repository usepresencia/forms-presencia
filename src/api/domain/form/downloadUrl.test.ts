import { describe, expect, it } from 'vitest';
import { isFormPdfUrl, toDownloadUrl } from './downloadUrl';

const OK = 'https://res.cloudinary.com/presencia/image/upload/v1766300000/presencia/forms/tenant-soila/guia_ab12cd.pdf';

describe('downloadUrl', () => {
  it('aceita PDF do Cloudinary na pasta de formulários, com versão e transformações', () => {
    expect(isFormPdfUrl(OK)).toBe(true);
    expect(isFormPdfUrl(OK.replace('/v1766300000', ''))).toBe(true);
    expect(isFormPdfUrl(OK.replace('/upload/', '/upload/f_auto,q_auto/'))).toBe(true);
  });

  it.each([
    ['outro site', 'https://evil.com/presencia/forms/t/a.pdf'],
    ['http', OK.replace('https', 'http')],
    ['host parecido', OK.replace('res.cloudinary.com', 'res.cloudinary.com.evil.com')],
    ['outra pasta', OK.replace('presencia/forms', 'presencia/news')],
    ['não é PDF', OK.replace('.pdf', '.exe')],
    ['recurso raw', OK.replace('/image/', '/raw/')],
    ['com query', `${OK}?x=1`],
    ['com fragmento', `${OK}#x`],
    ['pasta do tenant com barra', OK.replace('tenant-soila', 'a/b')],
    ['longo demais', `${OK.slice(0, -4)}${'a'.repeat(500)}.pdf`],
  ])('recusa %s', (_nome, url) => {
    expect(isFormPdfUrl(url)).toBe(false);
  });

  it('toDownloadUrl insere fl_attachment depois de /upload/', () => {
    expect(toDownloadUrl(OK)).toBe(
      'https://res.cloudinary.com/presencia/image/upload/fl_attachment/v1766300000/presencia/forms/tenant-soila/guia_ab12cd.pdf',
    );
  });
});
