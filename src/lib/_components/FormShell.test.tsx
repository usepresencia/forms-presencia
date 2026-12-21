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
  logoStyle: 'icon' as const,
  legalName: 'Grupo Presencia',
  cssVars: { '--brand-primary': '#f26a10' },
};

describe('FormShell', () => {
  it('rodapé da coluna esquerda com o aviso legal da razão social', () => {
    render(
      <FormShell brand={brand} intro={{ title: 'Diagnóstico', tagline: 'Frase' }}>
        <p>conteúdo</p>
      </FormShell>,
    );
    const year = new Date().getFullYear();
    expect(screen.getAllByText(`© ${year} Grupo Presencia. Todos os direitos reservados.`).length).toBeGreaterThan(0);
  });

  it('aviso legal na esquerda e assinatura da Presencia na direita', () => {
    const { container } = render(
      <FormShell brand={{ ...brand, legalName: 'Soila Medical Institute' }} intro={{ title: 'A', tagline: 'B' }}>
        <p>conteúdo</p>
      </FormShell>,
    );
    const year = new Date().getFullYear();
    const aviso = `© ${year} Soila Medical Institute. Todos os direitos reservados.`;
    const aside = container.querySelector('aside') as HTMLElement;
    expect(aside).toHaveTextContent(aviso);
    expect(aside).not.toHaveTextContent('Powered by');
    const footer = container.querySelector('main footer') as HTMLElement;
    expect(footer).toHaveTextContent('Uma plataforma desenvolvida pela Presencia.');
    expect(footer).not.toHaveTextContent('Um produto');
    const link = footer.querySelector('a') as HTMLAnchorElement;
    expect(link).toHaveAttribute('href', 'https://presencia.com.br');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    // No celular a coluna esquerda some: o aviso legal também vai para o rodapé da direita.
    expect(footer.querySelector('p.md\\:hidden')).toHaveTextContent(aviso);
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

  it('logo de ícone escreve o nome ao lado; wordmark mostra só a imagem, sem repetir o nome', () => {
    const logo = { url: '/brand/soila.png', alt: 'Soila Medical Institute' };
    const intro = { title: 'Agende', tagline: 'Frase' };
    const icon = render(
      <FormShell brand={{ ...brand, name: 'Soila', logo }} intro={intro}>
        <p>c</p>
      </FormShell>,
    );
    expect(icon.container.querySelectorAll('aside span').length).toBeGreaterThan(0);
    expect(icon.container.querySelector('aside a')).toHaveTextContent('Soila');
    icon.unmount();

    const { container } = render(
      <FormShell brand={{ ...brand, name: 'Soila', logo, logoStyle: 'wordmark' }} intro={intro}>
        <p>c</p>
      </FormShell>,
    );
    expect(container.querySelector('aside img')).toHaveAttribute('alt', 'Soila Medical Institute');
    expect(container.querySelector('aside a')).toHaveTextContent('');
    expect(container.querySelector('main a')).toHaveTextContent('');
  });

  it('wordmark sem imagem volta a escrever o nome', () => {
    const { container } = render(
      <FormShell brand={{ ...brand, name: 'Soila', logoStyle: 'wordmark' }} intro={{ title: 'A', tagline: 'B' }}>
        <p>c</p>
      </FormShell>,
    );
    expect(container.querySelector('aside a')).toHaveTextContent('Soila');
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
    // O alinhamento vive no contêiner do conteúdo: o rodapé fica fora dele, preso à base do card.
    expect(main.firstElementChild).toHaveClass('flex-1', 'items-start', 'md:items-center');
    expect(main).not.toHaveClass('rounded-t-2xl');
  });
});
