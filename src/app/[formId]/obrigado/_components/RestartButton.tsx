import { restartFormAction } from '@/actions/forms';
import { BackChevron } from '@/lib/_components/BackChevron';

/** Descarta a sessão e recomeça o formulário: chevron no topo ou botão de texto no fim da tela. */
export function RestartButton({ formId, variant }: { formId: string; variant: 'icon' | 'text' }) {
  const action = restartFormAction.bind(null, formId);
  if (variant === 'icon') return <BackChevron action={action} label="Voltar ao início" />;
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
