// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';

vi.mock('next/image', () => ({
  default: ({ alt }: { alt: string }) => <span data-testid="logo">{alt}</span>,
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

  it('coluna esquerda com máscara côncava, gradiente do brand e decorações', () => {
    const { container } = render(
      <FormShell brand={brand} intro={{ title: 'Diagnóstico', tagline: 'Frase' }}>
        <p>conteúdo</p>
      </FormShell>,
    );
    const panel = container.querySelector('aside [data-concave-mask]') as HTMLElement;
    expect(panel).not.toBeNull();
    expect(panel).toHaveClass('bg-gradient-brand', 'text-on-dark');
    expect(panel.style.maskImage || panel.style.getPropertyValue('mask-image')).toContain('data:image/svg+xml');
    expect(panel.querySelectorAll('[data-decoration]').length).toBe(4);
    panel.querySelectorAll('[data-decoration]').forEach((el) => expect(el).toHaveAttribute('aria-hidden', 'true'));
    expect(screen.getByRole('heading', { level: 1, name: 'Diagnóstico' })).toBeInTheDocument();
  });
});
