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
