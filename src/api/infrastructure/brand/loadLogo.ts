import 'server-only';
import path from 'node:path';

const MAX_BYTES = 1_000_000;
const FETCH_TIMEOUT_MS = 3000;
/** Formatos que o gerador de imagem (next/og) desenha. */
const RENDERABLE = new Set(['image/png', 'image/jpeg']);
const EXTENSION_TYPES: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };

interface LoadLogoDeps {
  readFile: (file: string) => Promise<Buffer>;
  fetch: typeof fetch;
}

/**
 * Logo como data URI para a imagem de compartilhamento. Qualquer falha devolve undefined,
 * e a imagem sai só com o nome da marca: um logo quebrado não pode derrubar a prévia.
 */
export async function loadLogoDataUri(url: string | undefined, deps: LoadLogoDeps): Promise<string | undefined> {
  if (!url) return undefined;
  try {
    if (url.startsWith('/')) return await fromPublic(url, deps);
    if (/^https:\/\//i.test(url)) return await fromRemote(url, deps);
  } catch {
    // Cai no fallback abaixo.
  }
  return undefined;
}

async function fromPublic(url: string, deps: LoadLogoDeps): Promise<string | undefined> {
  const root = path.join(process.cwd(), 'public');
  const file = path.join(root, path.normalize(url));
  if (!file.startsWith(root + path.sep)) return undefined;
  const type = EXTENSION_TYPES[path.extname(file).toLowerCase()];
  if (!type) return undefined;
  const bytes = await deps.readFile(file);
  return bytes.length <= MAX_BYTES ? toDataUri(type, bytes) : undefined;
}

async function fromRemote(url: string, deps: LoadLogoDeps): Promise<string | undefined> {
  const response = await deps.fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), redirect: 'error' });
  const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (!response.ok || !type || !RENDERABLE.has(type)) return undefined;
  const bytes = Buffer.from(await response.arrayBuffer());
  return bytes.length <= MAX_BYTES ? toDataUri(type, bytes) : undefined;
}

function toDataUri(type: string, bytes: Buffer): string {
  return `data:${type};base64,${bytes.toString('base64')}`;
}
