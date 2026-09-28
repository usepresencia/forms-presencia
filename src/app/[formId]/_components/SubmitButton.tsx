'use client';

import { useFormStatus } from 'react-dom';
import { cn } from '@/lib/_utils/cn';
import { brandButtonClass } from '@/lib/_utils/styles';

export function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={cn(brandButtonClass, 'text-on-brand disabled:opacity-60')}
    >
      {pending ? 'Enviando...' : label}
    </button>
  );
}
