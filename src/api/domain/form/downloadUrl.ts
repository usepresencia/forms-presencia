/**
 * PDF da tela final: só do Cloudinary, na pasta de formulários (`presencia/forms/{tenant}/`). O
 * admin valida o mesmo formato ao salvar; aqui é a segunda checagem, para um documento editado à
 * mão não virar link para outro site.
 */
const PDF_URL =
  /^https:\/\/res\.cloudinary\.com\/[a-z0-9_-]+\/image\/upload\/(?:[^/?#]+\/)*presencia\/forms\/[A-Za-z0-9_-]+\/[^/?#]+\.pdf$/i;

export function isFormPdfUrl(value: string): boolean {
  return value.length <= 500 && PDF_URL.test(value);
}

/** Troca a entrega inline por `fl_attachment`: o navegador baixa o PDF em vez de abrir. */
export function toDownloadUrl(url: string): string {
  return url.replace('/image/upload/', '/image/upload/fl_attachment/');
}
