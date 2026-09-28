// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/actions/forms', () => ({ answerQuestionAction: vi.fn(), goBackAction: vi.fn() }));
vi.mock('framer-motion', () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
  motion: { div: ({ children, ...props }: React.ComponentProps<'div'>) => <div {...props}>{children}</div> },
}));

import { FormRunner } from './FormRunner';

const base = { formId: 'diag2026', ticket: 'tk', referrer: 'https://ig.com', utm: { utm_source: 'ig' } };

describe('FormRunner', () => {
  beforeAll(() => {
    HTMLFormElement.prototype.requestSubmit = vi.fn();
  });

  it('input: foco no campo, campos ocultos e erro anunciado', () => {
    render(
      <FormRunner
        {...base}
        question={{
          id: 'q_email',
          type: 'input',
          format: 'email',
          title: 'Qual é o seu e-mail?',
          required: true,
          value: 'ana@',
          error: 'Digite um e-mail válido.',
          canGoBack: true,
          isLast: false,
        }}
      />,
    );
    const input = screen.getByLabelText('Qual é o seu e-mail?');
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveValue('ana@');
    expect(screen.getByRole('alert')).toHaveTextContent('Digite um e-mail válido.');
    const container = document.querySelector('form')!;
    expect(container.querySelector('input[name="questionId"]')).toHaveValue('q_email');
    expect(container.querySelector('input[name="ticket"]')).toHaveValue('tk');
    expect(container.querySelector('input[name="utm_source"]')).toHaveValue('ig');
    expect(container.querySelector('input[name="website"]')).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('button', { name: /voltar/i })).toBeInTheDocument();
    expect(screen.queryByText(/de \d+/)).not.toBeInTheDocument();
  });

  it('telefone aplica máscara', async () => {
    render(
      <FormRunner
        {...base}
        question={{
          id: 'q',
          type: 'input',
          format: 'phone',
          title: 'WhatsApp',
          required: true,
          canGoBack: false,
          isLast: false,
        }}
      />,
    );
    const input = screen.getByLabelText('WhatsApp');
    await userEvent.type(input, '11987654321');
    expect(input).toHaveValue('(11) 98765-4321');
    expect(screen.queryByRole('button', { name: /voltar/i })).not.toBeInTheDocument();
  });

  it('card: tecla B escolhe a segunda opção e envia', async () => {
    render(
      <FormRunner
        {...base}
        question={{
          id: 'q',
          type: 'card',
          title: 'Segmento',
          required: true,
          options: [
            { id: 'salao', label: 'Salão' },
            { id: 'clinica', label: 'Clínica' },
          ],
          canGoBack: false,
          isLast: false,
        }}
      />,
    );
    await userEvent.keyboard('b');
    expect(screen.getByRole('radio', { name: /clínica/i })).toBeChecked();
    expect(HTMLFormElement.prototype.requestSubmit).toHaveBeenCalled();
  });

  it('última pergunta mostra Enviar e o aviso aparece', () => {
    render(
      <FormRunner
        {...base}
        notice="Vamos recomeçar."
        question={{
          id: 'q',
          type: 'toggle',
          title: 'Aceite',
          label: 'Aceito',
          required: true,
          canGoBack: false,
          isLast: true,
        }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Aceito' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Vamos recomeçar.');
  });
});
