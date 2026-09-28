import { restartFormAction } from '@/actions/forms';
import { BackChevron } from '@/lib/_components/BackChevron';
import { cn } from '@/lib/_utils/cn';
import { brandButtonClass } from '@/lib/_utils/styles';

/** Descarta a sessão e recomeça o formulário: chevron no topo ou botão de texto no fim da tela. */
export function RestartButton({ formId, variant }: { formId: string; variant: 'icon' | 'text' }) {
  const action = restartFormAction.bind(null, formId);
  if (variant === 'icon') return <BackChevron action={action} label="Voltar ao início" />;
  return (
    <form action={action} className="mt-8">
      <button type="submit" className={cn(brandButtonClass, 'text-brand-light')}>
        Voltar ao início
      </button>
    </form>
  );
}
