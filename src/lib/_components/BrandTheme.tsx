import type { BrandViewModel } from '@/api/presentation/brand/BrandViewModel';

/** Aplica as cores do brand do tenant, no padrão do payments-agendaflow. */
export function BrandTheme({ brand, children }: { brand: BrandViewModel; children: React.ReactNode }) {
  return (
    <div data-brand={brand.tenantId} style={brand.cssVars as React.CSSProperties} className="min-h-dvh">
      {children}
    </div>
  );
}
