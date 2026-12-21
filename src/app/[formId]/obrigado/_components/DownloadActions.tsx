import { Download } from 'lucide-react';
import { toDownloadUrl } from '@/api/domain/form/downloadUrl';
import { brandButtonClass } from '@/lib/_utils/styles';

/** Com PDF na tela final o redirecionamento é manual: a pessoa baixa e depois segue por conta própria. */
export function DownloadActions({
  download,
  redirectUrl,
  redirectLabel,
}: {
  download: { url: string; label: string };
  redirectUrl?: string;
  redirectLabel?: string;
}) {
  return (
    <div className="mt-6 flex flex-col items-center gap-4">
      <a
        href={toDownloadUrl(download.url)}
        rel="noopener noreferrer"
        className={`${brandButtonClass} inline-flex items-center gap-2`}
      >
        <Download aria-hidden="true" className="size-5" />
        {download.label}
      </a>
      {redirectUrl ? (
        <a href={redirectUrl} className="text-brand-dark text-sm underline">
          {redirectLabel || 'Continuar'}
        </a>
      ) : null}
    </div>
  );
}
