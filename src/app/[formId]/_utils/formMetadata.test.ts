import { describe, expect, it } from 'vitest';
import { buildFormMetadata } from './formMetadata';

const input = {
  formId: 'diag2026',
  brandName: 'Clínica Demo',
  intro: { title: 'Diagnóstico', tagline: 'Descubra em 2 minutos' },
};

describe('buildFormMetadata', () => {
  it('título, descrição e Open Graph do formulário, com a marca do tenant', () => {
    const meta = buildFormMetadata({ ...input, origin: 'https://forms.presencia.com.br' });
    expect(meta.title).toBe('Diagnóstico | Clínica Demo');
    expect(meta.description).toBe('Descubra em 2 minutos');
    expect(String(meta.metadataBase)).toBe('https://forms.presencia.com.br/');
    expect(meta.alternates).toEqual({ canonical: '/diag2026' });
    expect(meta.openGraph).toMatchObject({
      type: 'website',
      locale: 'pt_BR',
      siteName: 'Clínica Demo',
      title: 'Diagnóstico',
      description: 'Descubra em 2 minutos',
      url: '/diag2026',
    });
    expect(meta.twitter).toMatchObject({ card: 'summary_large_image', title: 'Diagnóstico' });
  });

  it('fora dos buscadores', () => {
    expect(buildFormMetadata({ ...input, origin: 'https://x.com.br' }).robots).toEqual({
      index: false,
      follow: false,
    });
  });

  it('sem origem confiável: sem metadataBase nem canonical', () => {
    const meta = buildFormMetadata({ ...input, origin: undefined });
    expect(meta).not.toHaveProperty('metadataBase');
    expect(meta).not.toHaveProperty('alternates');
  });

  it('aba do navegador com o logo do tenant, quando ele tem um', () => {
    const withLogo = buildFormMetadata({ ...input, origin: undefined, icon: '/brand/presencia-logo.png' });
    expect(withLogo.icons).toEqual({ icon: '/brand/presencia-logo.png' });
    expect(buildFormMetadata({ ...input, origin: undefined })).not.toHaveProperty('icons');
  });
});
