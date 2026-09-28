import 'server-only';
import type { Brand, BrandThemeColors } from '@/api/domain/form/Brand';

export interface BrandViewModel {
  tenantId: string;
  name: string;
  domain: string;
  logo?: { url: string; alt: string };
  logoOnDark?: { url: string; alt: string };
  cssVars: Record<string, string>;
}

export const DEFAULT_BRAND: Brand = {
  tenantId: 'tenant-presencia',
  name: 'Presencia',
  domain: 'https://presencia.com.br',
  logo: { url: '/brand/presencia-logo.png', alt: 'Presencia' },
  logoOnDark: { url: '/brand/presencia-logo-white.png', alt: 'Presencia' },
  theme: {
    colors: {
      primary: '#f26a10',
      primaryLight: '#fff5ed',
      primaryDark: '#c2410c',
      accent: '#f26a10',
      success: '#16a34a',
      successLight: '#dcfce7',
    },
  },
};

export function isHexColor(value: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(value);
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Preto ou branco, o que tiver mais contraste sobre a cor de fundo. */
export function pickOnColor(background: string): '#000000' | '#ffffff' {
  return contrastRatio(background, '#000000') >= contrastRatio(background, '#ffffff') ? '#000000' : '#ffffff';
}

function safeUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  // Caminho relativo ao próprio app; "//" e "/\\" o navegador trata como outro domínio.
  if (url.startsWith('/')) return /^\/[\\/]/.test(url) ? undefined : url;
  return /^https:\/\//i.test(url) ? url : undefined;
}

export function toBrandViewModel(brand: Brand | null): BrandViewModel {
  const source = brand ?? DEFAULT_BRAND;
  const colors = {} as BrandThemeColors;
  for (const key of Object.keys(DEFAULT_BRAND.theme.colors) as (keyof BrandThemeColors)[]) {
    const value = source.theme.colors[key];
    colors[key] = isHexColor(value) ? value : DEFAULT_BRAND.theme.colors[key];
  }
  const logoUrl = safeUrl(source.logo?.url);
  const logoOnDarkUrl = safeUrl(source.logoOnDark?.url);
  return {
    tenantId: source.tenantId,
    name: source.name,
    domain: safeUrl(source.domain) ?? DEFAULT_BRAND.domain,
    ...(logoUrl ? { logo: { url: logoUrl, alt: source.logo?.alt || source.name } } : {}),
    ...(logoOnDarkUrl ? { logoOnDark: { url: logoOnDarkUrl, alt: source.logoOnDark?.alt || source.name } } : {}),
    cssVars: {
      '--brand-primary': colors.primary,
      '--brand-primary-light': colors.primaryLight,
      '--brand-primary-dark': colors.primaryDark,
      '--brand-accent': colors.accent,
      '--brand-success': colors.success,
      '--brand-success-light': colors.successLight,
      '--brand-on-primary': pickOnColor(colors.primary),
      // Texto sobre o gradiente da coluna esquerda, que parte do tom escuro do brand.
      '--brand-on-dark': pickOnColor(colors.primaryDark),
    },
  };
}
