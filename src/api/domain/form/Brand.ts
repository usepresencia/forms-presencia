import 'server-only';

/** Mesmo formato de cores do payments-agendaflow (src/lib/_data/brands.ts). */
export interface BrandThemeColors {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  accent: string;
  success: string;
  successLight: string;
}

export interface Brand {
  tenantId: string;
  name: string;
  /** Site do tenant; o logo da coluna esquerda leva para cá. */
  domain: string;
  logo?: { url: string; alt: string };
  /** Versão do logo para o gradiente da coluna esquerda; sem ela, usa o logo normal. */
  logoOnDark?: { url: string; alt: string };
  theme: { colors: BrandThemeColors };
}
