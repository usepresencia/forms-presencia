'use client';

import { useEffect } from 'react';

export function AutoRedirect({ url }: { url: string }) {
  useEffect(() => {
    const timer = setTimeout(() => window.location.assign(url), 5000);
    return () => clearTimeout(timer);
  }, [url]);
  return (
    <p className="text-muted-foreground mt-6 text-sm">
      Você será redirecionado em instantes.{' '}
      <a href={url} className="text-brand-dark underline">
        Ir agora
      </a>
    </p>
  );
}
