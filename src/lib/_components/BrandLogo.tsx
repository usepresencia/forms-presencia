'use client';

import Image from 'next/image';
import { useState } from 'react';

interface BrandLogoProps {
  name: string;
  domain: string;
  logo?: { url: string; alt: string };
  size: 'md' | 'sm';
}

export function BrandLogo({ name, domain, logo, size }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const px = size === 'md' ? 40 : 32;
  return (
    <a href={domain} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3">
      {logo && !failed ? (
        <Image
          src={logo.url}
          alt={logo.alt}
          width={px}
          height={px}
          unoptimized
          onError={() => setFailed(true)}
          className="shrink-0 object-contain"
          style={{ width: px, height: px }}
        />
      ) : null}
      <span className={size === 'md' ? 'text-2xl font-bold tracking-tight' : 'text-xl font-bold tracking-tight'}>
        {name}
      </span>
    </a>
  );
}
