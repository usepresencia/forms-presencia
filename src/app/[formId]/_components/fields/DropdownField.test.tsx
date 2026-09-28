// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DropdownField } from './DropdownField';

const options = ['Acre', 'Bahia', 'Ceará', 'Goiás', 'Pará', 'Paraná', 'Piauí'].map((label, i) => ({
  id: `o${i}`,
  label,
}));

describe('DropdownField', () => {
  it('com mais de 6 opções mostra a busca e filtra a lista', async () => {
    render(<DropdownField id="f" invalid={false} options={options} />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar opção' }), 'par');
    const labels = screen.getAllByRole('option').map((o) => o.textContent);
    expect(labels).toEqual(['Selecione', 'Pará', 'Paraná']);
  });

  it('com poucas opções não mostra a busca', () => {
    render(<DropdownField id="f" invalid={false} options={options.slice(0, 3)} />);
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('a busca não esconde nem limpa a opção escolhida', async () => {
    render(<DropdownField id="f" invalid={false} options={options} />);
    await userEvent.selectOptions(screen.getByRole('combobox'), 'o1');
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar opção' }), 'par');
    expect(screen.getByRole('combobox')).toHaveValue('o1');
    expect(screen.getByRole('option', { name: 'Bahia' })).toBeInTheDocument();
  });
});
