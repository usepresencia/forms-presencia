// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DownloadActions } from './DownloadActions';

const download = {
  url: 'https://res.cloudinary.com/presencia/image/upload/v1/presencia/forms/tenant-soila/guia.pdf',
  label: 'Baixar o guia',
};

describe('DownloadActions', () => {
  it('botão baixa o PDF com fl_attachment', () => {
    render(<DownloadActions download={download} />);
    const link = screen.getByRole('link', { name: 'Baixar o guia' });
    expect(link).toHaveAttribute(
      'href',
      'https://res.cloudinary.com/presencia/image/upload/fl_attachment/v1/presencia/forms/tenant-soila/guia.pdf',
    );
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('o redirecionamento é um link manual "Continuar", só quando existe', () => {
    const { rerender } = render(<DownloadActions download={download} />);
    expect(screen.queryByRole('link', { name: 'Continuar' })).toBeNull();
    rerender(<DownloadActions download={download} redirectUrl="https://soila.com/obrigado" />);
    expect(screen.getByRole('link', { name: 'Continuar' })).toHaveAttribute('href', 'https://soila.com/obrigado');
  });

  it('usa o texto definido no admin para o link de continuar', () => {
    render(<DownloadActions download={download} redirectUrl="https://soila.com" redirectLabel="Falar com a clínica" />);
    expect(screen.getByRole('link', { name: 'Falar com a clínica' })).toHaveAttribute('href', 'https://soila.com');
    expect(screen.queryByRole('link', { name: 'Continuar' })).toBeNull();
  });
});
