'use client';

import { useState } from 'react';
import type { InputFormat } from '@/api/domain/form/Form';
import { formatPhoneInput } from '../../_utils/phoneMask';

const TYPES: Record<
  InputFormat,
  { type: string; inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']; autoComplete?: string }
> = {
  short_text: { type: 'text' },
  long_text: { type: 'text' },
  email: { type: 'email', inputMode: 'email', autoComplete: 'email' },
  phone: { type: 'tel', inputMode: 'tel', autoComplete: 'tel' },
  number: { type: 'text', inputMode: 'decimal' },
  date: { type: 'date' },
};

const fieldClass =
  'border-border focus:border-brand focus:ring-brand/30 w-full rounded-card border bg-transparent px-4 py-3 text-lg outline-none focus:ring-2';

export function InputField({
  id,
  format,
  placeholder,
  defaultValue,
  describedBy,
  invalid,
}: {
  id: string;
  format: InputFormat;
  placeholder?: string;
  defaultValue?: string;
  describedBy?: string;
  invalid: boolean;
}) {
  const [value, setValue] = useState(format === 'phone' ? formatPhoneInput(defaultValue ?? '') : (defaultValue ?? ''));

  if (format === 'long_text') {
    return (
      <textarea
        id={id}
        name="value"
        rows={4}
        autoFocus
        maxLength={1000}
        placeholder={placeholder}
        defaultValue={defaultValue}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        className={fieldClass}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
      />
    );
  }

  const config = TYPES[format];
  // Mesmo limite do servidor (LIMITS.shortText) para textos livres; os demais formatos já são curtos.
  const maxLength = format === 'short_text' || format === 'email' ? 200 : undefined;
  return (
    <input
      id={id}
      name="value"
      autoFocus
      type={config.type}
      inputMode={config.inputMode}
      autoComplete={config.autoComplete}
      maxLength={maxLength}
      placeholder={placeholder}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      className={fieldClass}
      value={value}
      onChange={(event) => setValue(format === 'phone' ? formatPhoneInput(event.target.value) : event.target.value)}
    />
  );
}
