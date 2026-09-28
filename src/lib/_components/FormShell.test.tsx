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
});
