import { ChevronLeft } from 'lucide-react';
import { PendingOverlay } from './PendingOverlay';

const slotClass = 'mb-2 h-10';

/** Mesma altura do chevron, para o título não mudar de posição nas telas sem voltar. */
export function BackChevronSlot() {
  return <div data-back-slot aria-hidden="true" className={slotClass} />;
}

/** Chevron de voltar no topo à esquerda: um formulário próprio, para funcionar sem JavaScript. */
export function BackChevron({ action, label }: { action: () => Promise<void>; label: string }) {
  return (
    <form action={action} className={slotClass}>
      <button
        type="submit"
        aria-label={label}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-brand -ml-2 rounded-md p-2 transition-colors focus-visible:ring-2 focus-visible:outline-none"
      >
        <ChevronLeft aria-hidden="true" className="h-6 w-6" />
      </button>
      <PendingOverlay />
    </form>
  );
}
