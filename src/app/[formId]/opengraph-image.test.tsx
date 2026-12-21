import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { hostRef } = vi.hoisted(() => ({ hostRef: { value: 'localhost:3000' } }));

vi.mock('next/headers', () => ({
  headers: async () => ({ get: (key: string) => (key === 'host' ? hostRef.value : null) }),
}));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw Object.assign(new Error('NEXT_NOT_FOUND'), { notFound: true });
  },
}));
vi.mock('next/og', () => ({
  ImageResponse: class {
    constructor(
      public element: ReactElement,
      public init: { width: number; height: number },
    ) {}
  },
}));

process.env.FORMS_SESSION_SECRET = Buffer.alloc(32, 9).toString('base64');

import Image, { size } from './opengraph-image';

async function render(formId: string) {
  const out = (await Image({ params: Promise.resolve({ formId }) })) as unknown as {
    element: ReactElement;
    init: { width: number; height: number };
  };
  return { html: renderToStaticMarkup(out.element), init: out.init };
}

beforeEach(() => {
  hostRef.value = 'localhost:3000';
});

describe('opengraph-image', () => {
  it('1200x630 com gradiente, logo branca e textos do formulário', async () => {
    const { html, init } = await render('diag2026');
    expect(init).toMatchObject(size);
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(html).toContain('linear-gradient(135deg, #c2410c, #f26a10)');
    expect(html).toMatch(/<img[^>]+src="data:image\/png;base64,/);
    expect(html).toContain(`© ${new Date().getFullYear()} Grupo Presencia`);
    expect(html).not.toContain('Powered by');
  });

  it('marca sem logo sai só com o nome', async () => {
    hostRef.value = 'demo.localhost:3000';
    const { html } = await render('demo2026');
    expect(html).not.toContain('<img');
    expect(html).toContain('Clínica Demo');
  });

  it('formulário inexistente ou de outro tenant: not-found', async () => {
    await expect(render('zzzz9999')).rejects.toMatchObject({ notFound: true });
    hostRef.value = 'demo.localhost:3000';
    await expect(render('diag2026')).rejects.toMatchObject({ notFound: true });
    await expect(render('../etc')).rejects.toMatchObject({ notFound: true });
  });
});
