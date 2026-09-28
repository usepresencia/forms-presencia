import type { OptionViewModel } from '@/api/presentation/form/QuestionViewModel';

/**
 * Mesmo padrão dos formulários do web-presencia: <select> nativo com o estilo de
 * inputClass (src/lib/ui/form-styles.ts), com a cor do brand no lugar do accent.
 */
const selectClass =
  'w-full rounded-lg border border-border bg-card px-4 py-3 text-lg text-foreground focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20';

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
  return (
    <select
      id={id}
      name="value"
      autoFocus
      defaultValue={defaultValue ?? ''}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      className={selectClass}
    >
      <option value="">Selecione</option>
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
