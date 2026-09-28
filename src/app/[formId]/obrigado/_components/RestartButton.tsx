import { ArrowLeft } from 'lucide-react';
import { restartFormAction } from '@/actions/forms';

export function RestartButton({ formId }: { formId: string }) {
  return (
    <form action={restartFormAction.bind(null, formId)} className="mt-8">
      <button
        type="submit"
        className="bg-brand text-on-brand hover:bg-brand-dark focus-visible:ring-brand rounded-card inline-flex items-center gap-2 px-6 py-3 font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Voltar ao início
      </button>
    </form>
  );
}
