'use client';

import { useState, useSyncExternalStore } from 'react';
import type { OptionViewModel } from '@/api/presentation/form/QuestionViewModel';

function subscribeNoop(): () => void {
  return () => {};
}

export function DropdownField({
  id,
  options,
  defaultValue,
  describedBy,
  invalid,
}: {
  id: string;
  options: OptionViewModel[];
  defaultValue?: string;
  describedBy?: string;
  invalid: boolean;
}) {
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState(defaultValue ?? '');
  // A busca só aparece no navegador; sem JavaScript fica o <select> nativo.
  const enhanced = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const visible = options.filter(
    // A opção escolhida continua na lista, senão o filtro limparia a escolha.
    (o) => o.id === selected || o.label.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  return (
    <div className="flex flex-col gap-3">
      {enhanced && options.length > 6 ? (
        <input
          type="search"
          aria-label="Buscar opção"
          placeholder="Buscar..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="border-border rounded-card border px-4 py-2"
        />
      ) : null}
      <select
        id={id}
        name="value"
        autoFocus
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        className="border-border focus:border-brand rounded-card w-full border bg-transparent px-4 py-3 text-lg"
      >
        <option value="">Selecione</option>
        {visible.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
