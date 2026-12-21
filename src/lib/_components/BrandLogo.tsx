'use client';

import Image from 'next/image';
import { useState } from 'react';

interface BrandLogoProps {
  name: string;
  domain: string;
  logo?: { url: string; alt: string };
  logoStyle?: 'icon' | 'wordmark';
  size: 'md' | 'sm';
}

export function BrandLogo({ name, domain, logo, logoStyle = 'icon', size }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const hasImage = Boolean(logo) && !failed;
  // O wordmark já traz o nome: escrevê-lo de novo ao lado duplica a marca. Se a imagem falhar, o nome volta.
  const wordmark = logoStyle === 'wordmark' && hasImage;
  const px = wordmark ? (size === 'md' ? 88 : 64) : size === 'md' ? 40 : 32;
  return (
    <a href={domain} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3">
      {logo && !failed ? (
        <Image
          src={logo.url}
          alt={logo.alt}
          // Wordmark: só a altura é fixa; a largura segue a proporção da imagem.
          width={wordmark ? px * 2 : px}
          height={px}
          unoptimized
          onError={() => setFailed(true)}
          className="shrink-0 object-contain"
          style={wordmark ? { height: px, width: 'auto' } : { width: px, height: px }}
        />
      ) : null}
      {wordmark ? null : (
        <span className={size === 'md' ? 'text-2xl font-bold tracking-tight' : 'text-xl font-bold tracking-tight'}>
          {name}
        </span>
      )}
    </a>
  );
}
