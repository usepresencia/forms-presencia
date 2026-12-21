import { readFile } from 'node:fs/promises';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { ImageResponse } from 'next/og';
import { getFormShare } from '@/api/application/form/getFormShare';
import { isValidFormId } from '@/api/domain/form/Form';
import { FormNotFoundError } from '@/api/domain/form/errors';
import { loadLogoDataUri } from '@/api/infrastructure/brand/loadLogo';
import { RepositoryFactory } from '@/api/infrastructure/repositories/RepositoryFactory';
import { publicHost } from '@/lib/_utils/publicHost';

export const alt = 'Prévia do formulário';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Prévia de compartilhamento no visual da coluna esquerda: gradiente, decorações e logo do tenant. */
export default async function Image({ params }: { params: Promise<{ formId: string }> }) {
  const { formId } = await params;
  if (!isValidFormId(formId)) notFound();
  const scope = await RepositoryFactory.hostScope(publicHost(await headers()));
  let share;
  try {
    share = await getFormShare(RepositoryFactory.formDeps(), { formId, scope });
  } catch (error) {
    if (error instanceof FormNotFoundError) notFound();
    throw error;
  }
  const { brand, intro } = share;
  const colors = brand.cssVars;
  const onDark = colors['--brand-on-dark'];
  const logo = brand.logoOnDark ?? brand.logo;
  const logoSrc = await loadLogoDataUri(logo?.url, { readFile, fetch });
  // O wordmark já traz o nome; sem a imagem, o nome escrito volta.
  const wordmark = brand.logoStyle === 'wordmark' && Boolean(logoSrc);
  const blob = { position: 'absolute', background: onDark, opacity: 0.1, borderRadius: 64 } as const;

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        position: 'relative',
        overflow: 'hidden',
        color: onDark,
        backgroundImage: `linear-gradient(135deg, ${colors['--brand-primary-dark']}, ${colors['--brand-primary']})`,
      }}
    >
      <div style={{ ...blob, top: -80, left: -100, width: 320, height: 320, transform: 'rotate(12deg)' }} />
      <div style={{ ...blob, top: 200, right: -80, width: 260, height: 260, transform: 'rotate(-12deg)' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        {logoSrc && wordmark ? (
          <img
            src={logoSrc}
            alt={logo?.alt}
            width={360}
            height={112}
            style={{ objectFit: 'contain', objectPosition: 'left center' }}
          />
        ) : (
          <>
            {logoSrc ? (
              <img src={logoSrc} alt={logo?.alt} width={64} height={64} style={{ objectFit: 'contain' }} />
            ) : null}
            <span style={{ fontSize: 40, fontWeight: 700 }}>{brand.name}</span>
          </>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 960 }}>
        <span style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>{intro.title}</span>
        <span style={{ fontSize: 34, marginTop: 24, opacity: 0.85 }}>{intro.tagline}</span>
      </div>
      <span style={{ fontSize: 24, opacity: 0.75 }}>{`© ${new Date().getFullYear()} ${brand.legalName}`}</span>
    </div>,
    size,
  );
}
