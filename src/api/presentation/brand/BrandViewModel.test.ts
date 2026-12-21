import type { Brand } from '@/api/domain/form/Brand';
import { DEFAULT_BRAND, contrastRatio, isHexColor, pickOnColor, toBrandViewModel } from './BrandViewModel';

describe('cores', () => {
  it('isHexColor', () => {
    expect(isHexColor('#0f766e')).toBe(true);
    expect(isHexColor('#FFF')).toBe(false);
    expect(isHexColor('red')).toBe(false);
  });

  it('contraste e cor sobre o primário', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(pickOnColor('#0f766e')).toBe('#ffffff');
    expect(pickOnColor('#fde047')).toBe('#000000');
  });
});

describe('toBrandViewModel', () => {
  const brand: Brand = {
    tenantId: 't',
    name: 'Clínica',
    domain: 'https://clinica.com',
    logo: { url: 'https://cdn.clinica.com/logo.png', alt: 'Clínica' },
    theme: {
      colors: {
        primary: '#0f766e',
        primaryLight: 'invalida',
        primaryDark: '#115e59',
      },
    },
  };

  it('gera variáveis --brand-* com fallback por cor inválida', () => {
    const vm = toBrandViewModel(brand);
    expect(vm.cssVars).toEqual({
      '--brand-primary': '#0f766e',
      '--brand-primary-light': DEFAULT_BRAND.theme.colors.primaryLight,
      '--brand-primary-dark': '#115e59',
      '--brand-on-dark': '#ffffff',
    });
    expect(vm.logo).toEqual({ url: 'https://cdn.clinica.com/logo.png', alt: 'Clínica' });
  });

  it('descarta logo com URL insegura e usa o brand padrão quando não há brand', () => {
    expect(toBrandViewModel({ ...brand, logo: { url: 'javascript:alert(1)', alt: 'x' } }).logo).toBeUndefined();
    expect(toBrandViewModel({ ...brand, domain: 'javascript:x' }).domain).toBe(DEFAULT_BRAND.domain);
    expect(toBrandViewModel(null).name).toBe('Presencia');
    expect(toBrandViewModel({ ...brand, logo: { url: '/\\evil.com/x.png', alt: 'x' } }).logo).toBeUndefined();
    expect(toBrandViewModel({ ...brand, logo: { url: '//evil.com/x.png', alt: 'x' } }).logo).toBeUndefined();
    expect(toBrandViewModel({ ...brand, logo: { url: '/brand/ok.png', alt: 'x' } }).logo?.url).toBe('/brand/ok.png');
  });

  it('legalName: aparado, limitado a 120 caracteres; vazio ou ausente usa o nome da marca', () => {
    expect(toBrandViewModel({ ...brand, legalName: '  Soila Medical Institute ' }).legalName).toBe(
      'Soila Medical Institute',
    );
    expect(toBrandViewModel({ ...brand, legalName: 'x'.repeat(300) }).legalName).toHaveLength(120);
    expect(toBrandViewModel({ ...brand, legalName: '   ' }).legalName).toBe(brand.name);
    expect(toBrandViewModel(brand).legalName).toBe(brand.name);
    expect(toBrandViewModel(null).legalName).toBe('Grupo Presencia');
  });

  it('logoStyle: wordmark só quando declarado; qualquer outro valor é ícone', () => {
    expect(toBrandViewModel({ ...brand, logoStyle: 'wordmark' }).logoStyle).toBe('wordmark');
    expect(toBrandViewModel(brand).logoStyle).toBe('icon');
    expect(toBrandViewModel({ ...brand, logoStyle: 'x' as never }).logoStyle).toBe('icon');
    expect(toBrandViewModel(null).logoStyle).toBe('icon');
  });

  it('logo para fundo escuro passa pela mesma checagem de URL', () => {
    const withDark = { ...brand, logoOnDark: { url: '/brand/branca.png', alt: 'Clínica' } };
    expect(toBrandViewModel(withDark).logoOnDark).toEqual({ url: '/brand/branca.png', alt: 'Clínica' });
    expect(
      toBrandViewModel({ ...brand, logoOnDark: { url: '//evil.com/x.png', alt: 'x' } }).logoOnDark,
    ).toBeUndefined();
    expect(toBrandViewModel(null).logoOnDark?.url).toBe('/brand/presencia-logo-white.png');
  });
});
