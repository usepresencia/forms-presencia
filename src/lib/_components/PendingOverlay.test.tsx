// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { status } = vi.hoisted(() => ({ status: { pending: false } }));

vi.mock('react-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-dom')>()),
  useFormStatus: () => status,
}));

import { PendingOverlay } from './PendingOverlay';

beforeEach(() => {
  status.pending = false;
});

describe('PendingOverlay', () => {
  it('sem requisição em andamento, não desenha nada', () => {
    const { container } = render(<PendingOverlay />);
    expect(container).toBeEmptyDOMElement();
  });

  it('com a requisição em andamento, cobre a pergunta com spinner e anuncia o carregamento', () => {
    status.pending = true;
    const { container } = render(<PendingOverlay />);
    const overlay = container.querySelector('[data-pending-overlay]')!;
    expect(overlay).toHaveClass('absolute', 'inset-0');
    expect(overlay.querySelector('svg.animate-spin')).not.toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Carregando');
  });
});
