export const dynamic = 'force-dynamic';

/** Healthcheck do deploy (CD.yml): se não responder 200, o deploy volta para a imagem anterior. */
export function GET() {
  return Response.json({ status: 'ok' });
}
