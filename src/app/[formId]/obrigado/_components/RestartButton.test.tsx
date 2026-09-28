// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/forms', () => ({ restartFormAction: vi.fn() }));

import { RestartButton } from './RestartButton';

describe('RestartButton', () => {
  it('botão de voltar envia um formulário para recomeçar do início', () => {
    const { container } = render(<RestartButton formId="diag2026" />);
    const button = screen.getByRole('button', { name: 'Voltar ao início' });
    expect(button).toHaveAttribute('type', 'submit');
    expect(container.querySelector('form')).toContainElement(button);
  });
});
