import type { OptionViewModel } from '@/api/presentation/form/QuestionViewModel';

export function CheckboxField({
  options,
  defaultValue,
  labelledBy,
  describedBy,
  invalid,
}: {
  options: OptionViewModel[];
  defaultValue?: string[];
  labelledBy: string;
  describedBy?: string;
  invalid: boolean;
}) {
  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      className="flex flex-col gap-3"
    >
      {options.map((option, index) => (
        <label
          key={option.id}
          className="border-border hover:border-brand has-[:checked]:border-brand has-[:checked]:bg-brand-light rounded-card flex cursor-pointer items-center gap-3 border px-4 py-3 transition-colors"
        >
          <input
            type="checkbox"
            name="value"
            value={option.id}
            autoFocus={index === 0}
            defaultChecked={defaultValue?.includes(option.id)}
            className="accent-brand h-5 w-5"
          />
          <span>
            <span className="block font-medium">{option.label}</span>
            {option.description ? (
              <span className="text-muted-foreground block text-sm">{option.description}</span>
            ) : null}
          </span>
        </label>
      ))}
    </div>
  );
}
