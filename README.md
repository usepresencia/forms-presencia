# forms-presencia

Formulários públicos da Presencia em `forms.presencia.com.br`, uma pergunta por tela, com validação 100% no servidor.

## Desenvolvimento

```bash
cp .env.example .env.local   # preencha FORMS_SESSION_SECRET com: openssl rand -base64 32
npm install
npm run dev
```

Formulários de exemplo (dados locais): `http://localhost:3000/diag2026` e `http://localhost:3000/fech2026`.
O host `http://demo.localhost:3000/demo2026` simula o domínio próprio do tenant de demonstração.

## Marcas e domínios próprios (`FORMS_DATA_SOURCE=firestore`)

Duas collections do Firestore, lidas com cache de 1 minuto (um cadastro novo vale em até 1 minuto):

- `form_brands/{tenantId}`: a marca do tenant. Campos: `name`, `domain` (site, `https://`), `logo` e `logoOnDark` (opcionais, `{ url, alt }` com URL `https://`), `logoStyle` (opcional: `icon`, o padrão, escreve o nome ao lado do logo; `wordmark` mostra só a imagem, para logos que já contêm o nome) e `legalName` (opcional, até 120 caracteres: razão social do rodapé "© ano {legalName}. Todos os direitos reservados."; sem ele vale o `name`). O rodapé de todos os formulários traz também a assinatura "Uma plataforma desenvolvida pela Presencia" à direita e `theme.colors` (`primary`, `primaryLight`, `primaryDark`, em `#rrggbb`). Sem documento, ou com documento inválido (registrado no log), a página usa a marca da Presencia.
- `form_domains/{host}`: domínio próprio, com `tenantId` apontando para a marca. Pelo domínio só abrem formulários desse tenant. Quem cadastra é o administrador, em `/forms/dominios` do `web-admin-console`.

Ativar um domínio novo (o DNS do cliente já deve apontar para a VPS):

1. Cadastrar a marca em `form_brands` (uma vez por tenant) e o domínio em `/forms/dominios`.
2. No `docker-compose` de `/srv/presencia`, incluir o host na regra do roteador: ``Host(`forms.presencia.com.br`) || Host(`forms.cliente.com.br`)``. O Traefik emite o certificado do novo host.

## PDF na tela final

Quando o formulário tem um PDF (`ending.download`, enviado pelo editor do `web-admin-console` ao Cloudinary), a tela final mostra o botão de download (`fl_attachment`, o navegador baixa em vez de abrir) e o redirecionamento deixa de ser automático: `redirectUrl` vira o link "Continuar". Só vale PDF do Cloudinary na pasta `presencia/forms/{tenant}/`; qualquer outra URL no documento é ignorada e o formulário segue funcionando sem o botão.

## Mensagem personalizada do WhatsApp na tela final

Quando `ending.redirectUrl` é um link `https://wa.me/{número}` e o formulário tem `ending.message`, a tela final acrescenta `?text=` com a mensagem pronta. A mensagem aceita duas variáveis: `{{saudacao}}` (bom dia das 5h às 11h59, boa tarde das 12h às 17h59 e boa noite das 18h às 4h59, sempre no horário de Brasília) e `{{id da pergunta}}`, que vira a resposta da pessoa.

- As respostas usadas na mensagem (cortadas em 200 caracteres cada, até 2.400 no total) vão para um cookie cifrado `fe_{formId}`, restrito a `/{formId}`, que vive 10 minutos. Só as perguntas citadas na mensagem entram nele.
- CPF, CNPJ e o aceite da LGPD nunca viram variável. Resposta ausente (cookie expirado ou página aberta direto) vira texto vazio e a mensagem segue.
- Mensagem com link que não seja `wa.me/{número}` é ignorada.

## Deploy (depois da integração com a api-presencia)

O Traefik da VPS cuida de TLS, roteamento e limite por IP. Serviço no `docker-compose` de `/srv/presencia`
(alinhe o nome do entrypoint, do certresolver e da rede com os usados pelo serviço `news-presencia`):

```yaml
forms-presencia:
  image: ghcr.io/usepresencia/forms-presencia:${FORMS_PRESENCIA_TAG}
  restart: unless-stopped
  environment:
    FORMS_SESSION_SECRET: ${FORMS_SESSION_SECRET}
    FORMS_PLATFORM_HOSTS: forms.presencia.com.br
    FORMS_DATA_SOURCE: api
  labels:
    - traefik.enable=true
    - traefik.http.routers.forms.rule=Host(`forms.presencia.com.br`)
    - traefik.http.routers.forms.entrypoints=websecure
    - traefik.http.routers.forms.tls.certresolver=letsencrypt
    - traefik.http.routers.forms.middlewares=forms-ratelimit
    - traefik.http.middlewares.forms-ratelimit.ratelimit.average=20
    - traefik.http.middlewares.forms-ratelimit.ratelimit.burst=40
    - traefik.http.services.forms.loadbalancer.server.port=3000
```
