'use client';

import { useEffect, useRef } from 'react';
import type { OptionViewModel } from '@/api/presentation/form/QuestionViewModel';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function CardField({ options, defaultValue }: { options: OptionViewModel[]; defaultValue?: string }) {
  const groupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement && event.target.type !== 'radio') return;
      const index = LETTERS.indexOf(event.key.toUpperCase());
      if (index < 0 || index >= options.length) return;
      const radio = groupRef.current?.querySelectorAll<HTMLInputElement>('input[type="radio"]')[index];
      if (!radio) return;
      radio.checked = true;
      radio.form?.requestSubmit();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [options.length]);

  return (
    <div ref={groupRef} role="radiogroup" className="flex flex-col gap-3">
      {options.map((option, index) => (
        <label
          key={option.id}
          className="border-border hover:border-brand has-[:checked]:border-brand has-[:checked]:bg-brand-light rounded-card flex cursor-pointer items-center gap-3 border px-4 py-3 transition-colors"
        >
          <input
            type="radio"
            name="value"
            value={option.id}
            defaultChecked={defaultValue === option.id}
            autoFocus={index === 0}
            className="sr-only"
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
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
