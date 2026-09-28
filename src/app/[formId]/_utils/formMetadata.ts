import type { Metadata } from 'next';

interface FormMetadataInput {
  formId: string;
  brandName: string;
  intro: { title: string; tagline: string };
  origin: string | undefined;
  /** Logo do tenant na aba do navegador; sem ele, fica o ícone padrão do app. */
  icon?: string;
}

/** Fora dos buscadores, mas com a prévia de compartilhamento (WhatsApp, redes, anúncios) completa. */
export function buildFormMetadata({ formId, brandName, intro, origin, icon }: FormMetadataInput): Metadata {
  const path = `/${formId}`;
  return {
    title: `${intro.title} | ${brandName}`,
    description: intro.tagline,
    robots: { index: false, follow: false },
    ...(icon ? { icons: { icon } } : {}),
    ...(origin ? { metadataBase: new URL(origin), alternates: { canonical: path } } : {}),
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: brandName,
      title: intro.title,
      description: intro.tagline,
      url: path,
    },
    twitter: { card: 'summary_large_image', title: intro.title, description: intro.tagline },
  };
}
