import { ChevronLeft } from 'lucide-react';
import { restartFormAction } from '@/actions/forms';

/** Descarta a sessão e recomeça o formulário: chevron no topo ou botão de texto no fim da tela. */
export function RestartButton({ formId, variant }: { formId: string; variant: 'icon' | 'text' }) {
  const action = restartFormAction.bind(null, formId);
  if (variant === 'icon') {
    return (
      <form action={action} className="mb-4">
        <button
          type="submit"
          aria-label="Voltar ao início"
          className="text-muted-foreground hover:text-foreground focus-visible:ring-brand -ml-2 rounded-md p-2 transition-colors focus-visible:ring-2 focus-visible:outline-none"
        >
          <ChevronLeft aria-hidden="true" className="h-6 w-6" />
        </button>
      </form>
    );
  }
  return (
    <form action={action} className="mt-8">
      <button
        type="submit"
        className="bg-brand text-brand-light hover:bg-brand-dark focus-visible:ring-brand rounded-card px-6 py-3 font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        Voltar ao início
      </button>
    </form>
  );
}
