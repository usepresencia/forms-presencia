// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DropdownField } from './DropdownField';

const options = ['Acre', 'Bahia', 'Ceará', 'Goiás', 'Pará', 'Paraná', 'Piauí'].map((label, i) => ({
  id: `o${i}`,
  label,
}));

describe('DropdownField', () => {
  it('é um select nativo, sem campo de busca, com todas as opções', () => {
    render(<DropdownField id="f" invalid={false} options={options} />);
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    const labels = screen.getAllByRole('option').map((o) => o.textContent);
    expect(labels).toEqual(['Selecione', ...options.map((o) => o.label)]);
  });

  it('usa o estilo de campo do web-presencia com a cor do brand no foco', () => {
    render(<DropdownField id="f" invalid={false} options={options} />);
    const select = screen.getByRole('combobox');
    expect(select).toHaveClass('bg-card', 'rounded-lg', 'focus:border-brand', 'focus:ring-brand/20');
  });

  it('mantém a escolha e respeita o valor já respondido', async () => {
    render(<DropdownField id="f" invalid={false} options={options} defaultValue="o2" />);
    const select = screen.getByRole('combobox');
    expect(select).toHaveValue('o2');
    await userEvent.selectOptions(select, 'o5');
    expect(select).toHaveValue('o5');
  });
});
