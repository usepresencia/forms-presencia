// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';

vi.mock('next/image', () => ({
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}));

import { FormShell } from './FormShell';

const brand = {
  tenantId: 't',
  name: 'Presencia',
  domain: 'https://presencia.com.br',
  cssVars: { '--brand-primary': '#f26a10' },
};

describe('FormShell', () => {
  it('rodapé da coluna esquerda numa linha só, separado por bolinha', () => {
    render(
      <FormShell brand={brand} intro={{ title: 'Diagnóstico', tagline: 'Frase' }}>
        <p>conteúdo</p>
      </FormShell>,
    );
    const year = new Date().getFullYear();
    expect(screen.getByText(`© ${year} Presencia · Feito com Presencia`)).toBeInTheDocument();
  });

  it('coluna esquerda com gradiente do brand e decorações, sem máscara', () => {
    const { container } = render(
      <FormShell brand={brand} intro={{ title: 'Diagnóstico', tagline: 'Frase' }}>
        <p>conteúdo</p>
      </FormShell>,
    );
    const panel = container.querySelector('aside [data-brand-panel]') as HTMLElement;
    expect(panel).not.toBeNull();
    expect(panel).toHaveClass('bg-gradient-brand', 'text-on-dark');
    expect(container.querySelector('[data-concave-mask]')).toBeNull();
    expect(panel.style.maskImage).toBe('');
    expect(panel.querySelectorAll('[data-decoration]').length).toBe(4);
    panel.querySelectorAll('[data-decoration]').forEach((el) => expect(el).toHaveAttribute('aria-hidden', 'true'));
    expect(screen.getByRole('heading', { level: 1, name: 'Diagnóstico' })).toBeInTheDocument();
  });

  it('coluna esquerda usa a logo para fundo escuro; o topo do celular, a logo normal', () => {
    const { container } = render(
      <FormShell
        brand={{
          ...brand,
          logo: { url: '/brand/presencia-logo.png', alt: 'Presencia' },
          logoOnDark: { url: '/brand/presencia-logo-white.png', alt: 'Presencia' },
        }}
        intro={{ title: 'Diagnóstico', tagline: 'Frase' }}
      >
        <p>conteúdo</p>
      </FormShell>,
    );
    expect(container.querySelector('aside img')).toHaveAttribute('src', '/brand/presencia-logo-white.png');
    expect(container.querySelector('main img')).toHaveAttribute('src', '/brand/presencia-logo.png');
  });

  it('card da direita avança sobre o gradiente, para os cantos arredondados não mostrarem o fundo cinza', () => {
    const { container } = render(
      <FormShell brand={brand} intro={{ title: 'Diagnóstico', tagline: 'Frase' }}>
        <p>conteúdo</p>
      </FormShell>,
    );
    const main = container.querySelector('main');
    expect(main).toHaveClass('md:rounded-l-2xl', 'md:-ml-8', 'md:relative', 'md:z-10');
  });

  it('no celular o card começa no topo e sem cantos arredondados; no desktop fica centralizado', () => {
    const { container } = render(
      <FormShell brand={brand} intro={{ title: 'Diagnóstico', tagline: 'Frase' }}>
        <p>conteúdo</p>
      </FormShell>,
    );
    const main = container.querySelector('main')!;
    expect(main).toHaveClass('items-start', 'md:items-center');
    expect(main).not.toHaveClass('rounded-t-2xl');
  });
});
