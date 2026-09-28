import type { FormIntro } from '@/api/domain/form/Form';
import type { BrandViewModel } from '@/api/presentation/brand/BrandViewModel';
import { BrandLogo } from './BrandLogo';
import { BrandTheme } from './BrandTheme';
import { ConcaveMask } from './ConcaveMask';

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
        <aside className="bg-background hidden w-full md:sticky md:top-0 md:flex md:h-dvh md:w-1/2">
          {/* Mesmo tratamento da seção FinalCTA do grupo-presencia: máscara côncava, gradiente e decorações. */}
          <ConcaveMask
            minHeight={0}
            notchX={0.5}
            notchDepth={0.08}
            maxNotch={72}
            className="bg-gradient-brand text-on-dark flex h-full w-full overflow-hidden"
          >
            <div
              data-decoration
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage: 'radial-gradient(circle at 1px 1px, var(--brand-on-dark) 1px, transparent 0)',
                backgroundSize: '40px 40px',
              }}
            />
            <div
              data-decoration
              aria-hidden="true"
              className="bg-on-dark/10 pointer-events-none absolute -top-16 -left-20 h-72 w-72 rotate-12 rounded-[4rem]"
            />
            <div
              data-decoration
              aria-hidden="true"
              className="bg-on-dark/10 pointer-events-none absolute top-1/3 -right-16 h-56 w-56 -rotate-12 rounded-[4rem]"
            />
            <div
              data-decoration
              aria-hidden="true"
              className="bg-on-dark/10 pointer-events-none absolute bottom-8 left-1/2 h-56 w-80 -translate-x-1/2 translate-y-1/4 rotate-12 rounded-[4rem]"
            />

            {/* Logo no topo, rodapé no pé e título com a frase centralizados verticalmente entre os dois. */}
            <div className="relative z-10 mx-auto flex h-full w-full max-w-md flex-col px-8 py-16 md:px-12 lg:px-16 lg:py-20">
              <BrandLogo name={brand.name} domain={brand.domain} logo={brand.logo} size="md" />
              <div className="flex flex-1 flex-col justify-center py-12">
                <h1 className="text-3xl font-bold tracking-tight">{intro.title}</h1>
                <p className="mt-4 text-lg opacity-85">{intro.tagline}</p>
              </div>
              <p className="text-sm opacity-75">{`© ${year} ${brand.name} · Feito com Presencia`}</p>
            </div>
          </ConcaveMask>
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
