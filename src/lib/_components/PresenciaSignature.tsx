import Image from 'next/image';

/** Assinatura do rodapé de todos os formulários: a plataforma é da Presencia. */
export function PresenciaSignature() {
  return (
    <p className="text-muted-foreground flex flex-wrap items-center justify-center gap-1.5 text-sm">
      Uma plataforma desenvolvida pela{' '}
      <span>
        <a
          href="https://presencia.com.br"
          target="_blank"
          rel="noopener noreferrer"
          className="text-foreground focus-visible:ring-ring inline-flex items-center gap-1 rounded font-medium transition-opacity hover:opacity-70 focus-visible:ring-2 focus-visible:outline-none"
        >
          <Image src="/brand/presencia-icon.png" alt="" width={16} height={16} className="size-4" unoptimized />
          Presencia
        </a>
        .
      </span>
    </p>
  );
}
