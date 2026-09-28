'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Seção com recorte côncavo no topo e na base, copiada do ConcaveMask do grupo-presencia
 * (src/app/(home)/_components/ConcaveMask.tsx). A máscara SVG é recalculada no resize.
 */
export type ConcaveMaskProps = {
  minHeight?: number;
  notchX?: number;
  notchDepth?: number;
  /** Teto em px para a profundidade do notch, para o recorte não crescer com a altura. */
  maxNotch?: number;
  className?: string;
  children?: React.ReactNode;
};

function buildMask(H: number, notchX: number, notchDepth: number, smooth: number) {
  const W = 1000;
  const XTop = Math.round(W * notchX);
  const DTop = Math.round(H * notchDepth);
  const XBot = W - XTop;
  const r = Math.round(DTop * smooth);

  const path = `
    M 0 0
    H ${XTop - r}
    C ${XTop + r} 0 ${XTop - r} ${DTop} ${XTop + r} ${DTop}
    H ${W}
    V ${H}
    H ${XBot + r}
    C ${XBot - r} ${H} ${XBot + r} ${H - DTop} ${XBot - r} ${H - DTop}
    H 0
    Z
  `;

  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' preserveAspectRatio='none'>
    <path d='${path}' fill='white' shape-rendering='geometricPrecision'/>
  </svg>`;

  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

export function ConcaveMask({
  minHeight = 420,
  notchX = 0.64,
  notchDepth = 0.42,
  maxNotch = 72,
  className = '',
  children,
}: ConcaveMaskProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  // Altura provisória até o ResizeObserver medir a real: com 0 a máscara esconderia o conteúdo.
  const [maskUrl, setMaskUrl] = useState(() =>
    buildMask(Math.max(minHeight, 600), notchX, Math.min(notchDepth, maxNotch / Math.max(minHeight, 600)), 0.3),
  );

  const updateMask = useCallback(() => {
    if (!wrapperRef.current) return;
    const h = Math.max(wrapperRef.current.offsetHeight, minHeight);
    const isMobile = window.innerWidth < 768;
    const depth = isMobile ? notchDepth * 0.75 : notchDepth;
    const smooth = isMobile ? 0.8 : 0.3;
    // o teto é em px, então converte de volta para fração da altura atual
    const capped = Math.min(depth, maxNotch / h);
    setMaskUrl(buildMask(h, notchX, capped, smooth));
  }, [minHeight, notchX, notchDepth, maxNotch]);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateMask);
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateMask]);

  const maskStyle = {
    WebkitMaskImage: maskUrl,
    WebkitMaskRepeat: 'no-repeat' as const,
    WebkitMaskSize: '100% 100%',
    maskImage: maskUrl,
    maskRepeat: 'no-repeat' as const,
    maskSize: '100% 100%',
  };

  // Uma camada só: fundo, conteúdo e máscara no mesmo elemento, para não surgir emenda
  // de anti-aliasing na borda do notch.
  return (
    <div ref={wrapperRef} data-concave-mask className={`relative ${className}`} style={{ ...maskStyle, minHeight }}>
      {children}
    </div>
  );
}
