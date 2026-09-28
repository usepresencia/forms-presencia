// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BackChevron } from './BackChevron';

describe('BackChevron', () => {
  it('chevron à esquerda que envia o formulário da action, com nome acessível', () => {
    const { container } = render(<BackChevron action={vi.fn()} label="Voltar" />);
    const button = screen.getByRole('button', { name: 'Voltar' });
    expect(button).toHaveAttribute('type', 'submit');
    expect(button.querySelector('svg.lucide-chevron-left')).not.toBeNull();
    expect(container.querySelector('form')).toContainElement(button);
  });
});
