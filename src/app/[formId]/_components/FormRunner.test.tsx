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

  beforeEach(() => {
    vi.mocked(HTMLFormElement.prototype.requestSubmit).mockClear();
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
          maxLength: 200,
          canGoBack: true,
          isLast: false,
        }}
      />,
    );
    const input = screen.getByLabelText('Qual é o seu e-mail?');
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('maxlength', '200');
    expect(input).toHaveValue('ana@');
    expect(screen.getByRole('alert')).toHaveTextContent('Digite um e-mail válido.');
    const container = document.querySelector('input[name="questionId"]')!.closest('form')!;
    expect(container.querySelector('input[name="questionId"]')).toHaveValue('q_email');
    expect(container.querySelector('input[name="ticket"]')).toHaveValue('tk');
    expect(container.querySelector('input[name="utm_source"]')).toHaveValue('ig');
    expect(container.querySelector('input[name="website"]')).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('button', { name: 'OK' })).toHaveClass('bg-brand', 'text-brand-light');
    const back = screen.getByRole('button', { name: 'Voltar' });
    // O véu de carregamento de qualquer um dos dois formulários cobre a área inteira da pergunta.
    expect(back.closest('form')!.parentElement).toHaveClass('relative');
    expect(container.parentElement).toBe(back.closest('form')!.parentElement);

    expect(back.querySelector('svg.lucide-chevron-left')).not.toBeNull();
    // O chevron vem antes do título da pergunta, no topo à esquerda.
    expect(back.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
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
    expect(input).not.toHaveAttribute('maxlength');
    await userEvent.type(input, '11987654321');
    expect(input).toHaveValue('(11) 98765-4321');
    expect(screen.queryByRole('button', { name: /voltar/i })).not.toBeInTheDocument();
    // Sem voltar, o espaço do chevron continua reservado: o título não muda de altura entre perguntas.
    expect(document.querySelector('[data-back-slot]')).toHaveClass('h-10', 'mb-2');
    // O erro fica colado ao campo, no mesmo bloco.
    expect(screen.getByRole('alert').parentElement).toContainElement(input);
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

  const cardQuestion = {
    id: 'q_seg',
    type: 'card' as const,
    title: 'Segmento',
    required: true,
    options: [
      { id: 'salao', label: 'Salão' },
      { id: 'clinica', label: 'Clínica' },
      { id: 'estetica', label: 'Estética' },
    ],
    canGoBack: false,
    isLast: false,
  };

  it('card: atalho com Ctrl, Cmd ou Alt não escolhe nem envia', async () => {
    render(<FormRunner {...base} question={cardQuestion} />);
    await userEvent.keyboard('{Control>}c{/Control}');
    await userEvent.keyboard('{Meta>}b{/Meta}');
    expect(screen.getByRole('radio', { name: /estética/i })).not.toBeChecked();
    expect(HTMLFormElement.prototype.requestSubmit).not.toHaveBeenCalled();
  });

  it('card: setas só navegam; clique envia', async () => {
    render(<FormRunner {...base} question={cardQuestion} />);
    await userEvent.keyboard('{ArrowDown}');
    expect(HTMLFormElement.prototype.requestSubmit).not.toHaveBeenCalled();
    await userEvent.click(screen.getByText('Estética'));
    expect(screen.getByRole('radio', { name: /estética/i })).toBeChecked();
    expect(HTMLFormElement.prototype.requestSubmit).toHaveBeenCalledTimes(1);
  });

  it('grupos de escolha têm nome e ficam ligados à dica e ao erro', () => {
    render(
      <FormRunner
        {...base}
        question={{ ...cardQuestion, type: 'checkbox', title: 'Canais', hint: 'Escolha até 3.', error: 'Escolha 1.' }}
      />,
    );
    const group = screen.getByRole('group', { name: 'Canais' });
    expect(group).toHaveAttribute('aria-describedby', expect.stringContaining('error-q_seg'));
    expect(group).toHaveAttribute('aria-describedby', expect.stringContaining('hint-q_seg'));
    expect(group).toHaveAttribute('aria-invalid', 'true');
  });

  it('card tem nome no radiogroup; input e toggle marcam aria-invalid', () => {
    const { unmount } = render(<FormRunner {...base} question={{ ...cardQuestion, error: 'Escolha.' }} />);
    expect(screen.getByRole('radiogroup', { name: 'Segmento' })).toHaveAttribute('aria-invalid', 'true');
    unmount();
    render(
      <FormRunner
        {...base}
        question={{
          id: 'q_t',
          type: 'toggle',
          title: 'Aceite',
          label: 'Aceito',
          required: true,
          error: 'Aceite para continuar.',
          canGoBack: false,
          isLast: true,
        }}
      />,
    );
    const toggle = screen.getByRole('switch', { name: 'Aceito' });
    expect(toggle).toHaveAttribute('aria-invalid', 'true');
    expect(toggle).toHaveAttribute('aria-describedby', 'error-q_t');
  });
});
