/**
 * Host público da requisição. Atrás do Traefik o `x-forwarded-host` traz o domínio que a pessoa
 * acessou (o Traefik descarta o valor vindo do navegador). Ele é a fonte certa também quando o Next
 * remonta a página de um redirect de server action chamando a si mesmo em localhost:3000: o `host`
 * dessa chamada interna é o do container, e só o `x-forwarded-host` repassado guarda o domínio.
 */
export function publicHost(headers: { get(name: string): string | null }): string | null {
  const forwarded = headers.get('x-forwarded-host')?.split(',')[0].trim();
  return forwarded || headers.get('host');
}
