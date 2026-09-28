import type { FormIntro } from '@/api/domain/form/Form';
import type { BrandViewModel } from '@/api/presentation/brand/BrandViewModel';
import { BrandLogo } from './BrandLogo';
import { BrandTheme } from './BrandTheme';

export function FormShell({
  brand,
  intro,
  children,
}: {
  brand: BrandViewModel;
  intro: FormIntro;
  children: React.ReactNode;
}) {
  const year = new Date().getFullYear();
  return (
    <BrandTheme brand={brand}>
      <div className="flex min-h-dvh flex-col md:flex-row">
        <aside className="bg-background hidden w-full flex-col justify-center p-8 md:sticky md:top-0 md:flex md:h-dvh md:w-1/2 md:p-12 lg:p-16">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
            <div className="mb-12">
              <BrandLogo name={brand.name} domain={brand.domain} logo={brand.logo} size="md" />
            </div>
            <h1 className="text-foreground text-3xl font-bold tracking-tight">{intro.title}</h1>
            <p className="text-muted-foreground mt-4 text-lg">{intro.tagline}</p>
            <div className="text-muted-foreground mt-auto flex flex-col gap-1 pt-12 text-sm">
              <span>
                © {year} {brand.name}
              </span>
              <span>Feito com Presencia</span>
            </div>
          </div>
        </aside>
        <main className="shadow-card bg-card flex w-full flex-1 items-center justify-center rounded-t-2xl p-8 md:w-1/2 md:rounded-t-none md:rounded-l-2xl md:p-12 lg:p-16">
          <div className="w-full max-w-md">
            <div className="mb-8 flex flex-col items-center gap-2 text-center md:hidden">
              <BrandLogo name={brand.name} domain={brand.domain} logo={brand.logo} size="sm" />
              <p className="text-foreground font-semibold">{intro.title}</p>
            </div>
            {children}
          </div>
        </main>
      </div>
    </BrandTheme>
  );
}
