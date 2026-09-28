'use client';

import { useState } from 'react';

export function ToggleField({
  label,
  policyUrl,
  defaultValue,
  describedBy,
  invalid,
}: {
  label: string;
  policyUrl?: string;
  defaultValue?: string;
  describedBy?: string;
  invalid: boolean;
}) {
  const [on, setOn] = useState(defaultValue === 'on');
  return (
    <div className="flex flex-col gap-3">
      <label className="flex cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          role="switch"
          name="value"
          value="on"
          autoFocus
          checked={on}
          aria-checked={on}
          aria-describedby={describedBy}
          aria-invalid={invalid}
          onChange={(e) => setOn(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="peer-checked:bg-brand bg-border peer-focus-visible:ring-brand relative h-7 w-12 rounded-full transition-colors peer-focus-visible:ring-2 after:absolute after:top-1 after:left-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5"
        />
        <span className="font-medium">{label}</span>
      </label>
      {policyUrl ? (
        <a href={policyUrl} target="_blank" rel="noopener noreferrer" className="text-brand-dark text-sm underline">
          Ler a política de privacidade
        </a>
      ) : null}
    </div>
  );
}
