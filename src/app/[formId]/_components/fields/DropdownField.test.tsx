// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';

vi.mock('framer-motion', () => {
  const strip =
    (Tag: 'ul' | 'span') =>
    ({
      children,
      initial: _i,
      animate: _a,
      exit: _e,
      transition: _t,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) => <Tag {...props}>{children}</Tag>;
  return {
    AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
    motion: { ul: strip('ul'), span: strip('span') },
  };
});

import { DropdownField } from './DropdownField';

const options = ['Acre', 'Bahia', 'Ceará', 'Goiás', 'Pará', 'Paraná', 'Piauí'].map((label, i) => ({
  id: `o${i}`,
  label,
}));

function setup(props: Partial<Parameters<typeof DropdownField>[0]> = {}) {
  const view = render(
    <form>
      <DropdownField id="f" invalid={false} options={options} describedBy="err" {...props} />
    </form>,
  );
  const hidden = () => view.container.querySelector<HTMLInputElement>('input[type="hidden"][name="value"]');
  return { ...view, hidden };
}

describe('DropdownField', () => {
  beforeAll(() => {
    HTMLFormElement.prototype.requestSubmit = vi.fn();
  });

  it('com JavaScript não usa a lista nativa: mostra o gatilho fechado', () => {
    const { container } = setup();
    expect(container.querySelector('select')).toBeNull();
    expect(screen.getByRole('combobox')).toHaveTextContent('Selecione');
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('abre no clique, escolhe com clique, fecha e grava no campo oculto', async () => {
    const { hidden } = setup();
    await userEvent.click(screen.getByRole('combobox'));
    expect(screen.getAllByRole('option')).toHaveLength(options.length);
    await userEvent.click(screen.getByRole('option', { name: 'Paraná' }));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox')).toHaveTextContent('Paraná');
    expect(hidden()).toHaveValue('o5');
  });

  it('teclado: seta abre e move, Enter escolhe; Esc fecha sem escolher', async () => {
    const { hidden } = setup();
    screen.getByRole('combobox').focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(hidden()).toHaveValue('o2');
    await userEvent.keyboard('{ArrowDown}{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(hidden()).toHaveValue('o2');
  });

  it('com valor escolhido e lista fechada, Enter envia a resposta', async () => {
    setup({ defaultValue: 'o1' });
    screen.getByRole('combobox').focus();
    await userEvent.keyboard('{Enter}');
    expect(HTMLFormElement.prototype.requestSubmit).toHaveBeenCalled();
  });

  it('valor já respondido, erro e marcação de acessibilidade', () => {
    const { hidden } = setup({ defaultValue: 'o3', invalid: true });
    const trigger = screen.getByRole('combobox');
    expect(trigger).toHaveTextContent('Goiás');
    expect(trigger).toHaveAttribute('aria-invalid', 'true');
    expect(trigger).toHaveAttribute('aria-describedby', 'err');
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
    expect(hidden()).toHaveValue('o3');
  });

  it('no HTML do servidor (sem JavaScript) sai o select nativo', () => {
    const html = renderToString(<DropdownField id="f" invalid={false} options={options} defaultValue="o1" />);
    expect(html).toContain('<select');
    expect(html).toContain('name="value"');
    expect(html).not.toContain('role="combobox"');
  });
});
