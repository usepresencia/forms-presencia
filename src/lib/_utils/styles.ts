/** Classes compartilhadas entre campos, opções e botões, para o visual não divergir entre telas. */
export const fieldClass =
  'w-full rounded-card border border-border bg-card px-4 py-3 text-lg text-foreground focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20';

export const optionClass =
  'border-border hover:border-brand has-[:checked]:border-brand has-[:checked]:bg-brand-light rounded-card flex cursor-pointer items-center gap-3 border px-4 py-3 transition-colors';

export const brandButtonClass =
  'bg-brand text-brand-light hover:bg-brand-dark focus-visible:ring-brand rounded-card px-6 py-3 font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none';
