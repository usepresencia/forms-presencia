// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/forms', () => ({ restartFormAction: vi.fn() }));

import { RestartButton } from './RestartButton';

describe('RestartButton', () => {
  it('botão de texto: só o texto, na cor clara do brand, dentro do formulário de recomeçar', () => {
    const { container } = render(<RestartButton formId="diag2026" variant="text" />);
    const button = screen.getByRole('button', { name: 'Voltar ao início' });
    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toHaveClass('bg-brand', 'text-brand-light');
    expect(button.querySelector('svg')).toBeNull();
    expect(container.querySelector('form')).toContainElement(button);
  });

  it('botão de ícone: chevron à esquerda, com nome acessível', () => {
    const { container } = render(<RestartButton formId="diag2026" variant="icon" />);
    const button = screen.getByRole('button', { name: 'Voltar ao início' });
    expect(button.querySelector('svg.lucide-chevron-left')).not.toBeNull();
    expect(container.querySelector('form')).toContainElement(button);
  });
});
