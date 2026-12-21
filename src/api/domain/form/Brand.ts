import 'server-only';

export interface BrandThemeColors {
  primary: string;
  primaryLight: string;
  primaryDark: string;
}

export type LogoStyle = 'icon' | 'wordmark';

export interface Brand {
  tenantId: string;
  name: string;
  /** Site do tenant; o logo da coluna esquerda leva para cá. */
  domain: string;
  logo?: { url: string; alt: string };
  /** Versão do logo para o gradiente da coluna esquerda; sem ela, usa o logo normal. */
  logoOnDark?: { url: string; alt: string };
  /**
   * icon (padrão): o logo é um ícone e o nome vem escrito ao lado.
   * wordmark: o logo já contém o nome; a página mostra só a imagem.
   */
  logoStyle?: LogoStyle;
  /**
   * Razão social do rodapé: "© ano {legalName}. Todos os direitos reservados." Sem ela, vale o
   * nome da marca. O rodapé sempre traz a assinatura "Uma plataforma desenvolvida pela Presencia".
   */
  legalName?: string;
  theme: { colors: BrandThemeColors };
}
