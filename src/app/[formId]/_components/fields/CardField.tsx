'use client';

import { useEffect, useRef } from 'react';
import type { OptionViewModel } from '@/api/presentation/form/QuestionViewModel';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function chooseAndSubmit(radio: HTMLInputElement | undefined | null) {
  if (!radio) return;
  radio.checked = true;
  radio.form?.requestSubmit();
}

/**
 * Envia no clique do cartão, em Enter/Espaço ou no atalho de letra. A mudança de seleção por
 * setas do teclado só navega, para quem usa teclado conseguir chegar à opção desejada.
 */
export function CardField({
  options,
  defaultValue,
  labelledBy,
  describedBy,
  invalid,
}: {
  options: OptionViewModel[];
  defaultValue?: string;
  labelledBy: string;
  describedBy?: string;
  invalid: boolean;
}) {
  const groupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (event.target instanceof HTMLInputElement && event.target.type !== 'radio') return;
      if (event.target instanceof HTMLTextAreaElement) return;
      const index = LETTERS.indexOf(event.key.toUpperCase());
      if (event.key.length !== 1 || index < 0 || index >= options.length) return;
      chooseAndSubmit(groupRef.current?.querySelectorAll<HTMLInputElement>('input[type="radio"]')[index]);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [options.length]);

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      className="flex flex-col gap-3"
    >
      {options.map((option, index) => (
        <label
          key={option.id}
          onClick={(event) => {
            if (event.target instanceof HTMLInputElement) return;
            event.preventDefault();
            chooseAndSubmit(event.currentTarget.querySelector('input'));
          }}
          className="border-border hover:border-brand has-[:checked]:border-brand has-[:checked]:bg-brand-light has-[:focus-visible]:ring-brand rounded-card flex cursor-pointer items-center gap-3 border px-4 py-3 transition-colors has-[:focus-visible]:ring-2"
        >
          <input
            type="radio"
            name="value"
            value={option.id}
            defaultChecked={defaultValue === option.id}
            autoFocus={index === 0}
            className="sr-only"
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                chooseAndSubmit(event.currentTarget);
              }
            }}
          />
          <span className="border-border text-muted-foreground flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-sm font-semibold">
            {LETTERS[index]}
          </span>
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
