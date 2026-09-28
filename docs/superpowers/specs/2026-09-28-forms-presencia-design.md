# forms-presencia: app público de formulários

Data: 2026-09-28

## Contexto

A Presencia precisa captar e qualificar leads (interesse, diagnóstico do negócio,
pedido de demonstração) com formulários próprios, publicados em
`forms.presencia.com.br`. A administração dos formulários ficará no
`web-admin-console`, e os dados (formulários e respostas) ficarão na
api-presencia, onde cada resposta criará ou atualizará o `Contact` do tenant.

Esta spec cobre **só a primeira etapa: o app Next.js público**, no padrão do
`news-presencia`. A integração com a api-presencia e o construtor no admin são
etapas seguintes.

## Objetivo

Um app de formulários no estilo Typeform, uma pergunta por tela, multitenant
desde o início, com validação 100% no servidor (zero trust), pronto para ser
ligado à api-presencia trocando apenas a camada de repositório.

**Critério de sucesso desta etapa:** com dados locais, um visitante abre
`/{id}` de um formulário publicado, responde pergunta por pergunta (com e sem
JavaScript), não consegue pular nem adulterar respostas, e o envio chega ao
repositório já validado; tudo coberto por testes.

## Decisões

| Tema            | Decisão                                                                                                                            |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Primeiro uso    | Captação de leads da própria Presencia                                                                                             |
| Tenant          | O mesmo `Tenant` da api-presencia; a Presencia é um tenant                                                                         |
| Dados           | Na api-presencia (Postgres), na etapa de integração                                                                                |
| Esta etapa      | App pronto no front, com repositório local; só vai ao ar depois da integração                                                      |
| Formato         | Uma pergunta por tela; tipos input, card, checkbox, dropdown, toggle                                                               |
| URL             | `forms.presencia.com.br/{id}`, id opaco de 8 caracteres `[a-z0-9]`                                                                 |
| Domínio próprio | Preparado (resolução do tenant pelo host), não implementado                                                                        |
| Tema            | `Brand` por tenant, no padrão do `payments-agendaflow` (nome, domínio, logo e cores `--brand-*`); por formulário só título e frase |
| Validação       | 100% no servidor, a cada pergunta, com sessão cifrada                                                                              |
| Layout          | Duas colunas, igual ao login do `web-presencia`                                                                                    |
| Progresso       | Sem barra de progresso e sem contador                                                                                              |
| Borda           | Traefik cuida de TLS, roteamento e limite por IP                                                                                   |

## Fora do escopo

- Integração com a api-presencia (`FormRepositoryImpl`, endpoints, `Contact`,
  notificação da equipe).
- Construtor e listagem de respostas no `web-admin-console`.
- Domínio próprio por tenant.
- Lógica condicional entre perguntas.
- Métricas de abandono.
- DNS e deploy em produção.

## 1. Stack e estrutura

**Stack:** Next.js `16.3.6` fixado (versão exata, corrige GHSA-vcvr-r3jv-pc5j e
GHSA-2xp9-vwfh-vxw4), React 19, Tailwind 4.3 com configuração em CSS
(`@import "tailwindcss"` e `@theme`), `framer-motion`, `zod`, `server-only`,
Vitest com Testing Library, ESLint, Prettier, Husky com commitlint,
`standard-version`. Dockerfile multi-stage no molde do `news-presencia`, sem
Firebase. O app não usa `next/og` nem otimização de imagens de terceiros.

**Estrutura:**

```
src/
  app/
    [formId]/
      page.tsx              SSR: resolve tenant e formulário, entrega a 1ª pergunta
      _components/          FormRunner, QuestionScreen, um componente por tipo
      _hooks/               useFormRunner (estado de tela e transição)
      _utils/
      obrigado/page.tsx
    not-found.tsx
    page.tsx                página neutra, não lista formulários
  lib/
    _components/            UI compartilhada (layout de duas colunas, botões)
    _hooks/
    _utils/
  actions/
    forms.ts                todas as Server Actions ('use server')
    _lib/withActionError.ts
  api/
    domain/form/            Form, Question, Brand, FormSession, FormSubmission, FormRepository
    application/form/       StartFormUseCase, AnswerQuestionUseCase, GoBackUseCase, SubmitFormUseCase
    infrastructure/
      repositories/         RepositoryFactory, FormRepositoryImpl (na integração)
      repositories/mock/    MockFormRepository
      session/              FormSessionCodec (AES-256-GCM)
      tenant/               TenantResolver, MockTenantResolver
    presentation/form/      QuestionViewModel, EndingViewModel
  config/env.server.ts      variáveis validadas com zod
```

Tudo em `src/api` e `src/config` é `server-only`. Fluxo: página ou componente,
`actions/forms.ts`, caso de uso em `api/application`, repositório e sessão em
`api/infrastructure`, resposta convertida em `api/presentation`.

`RepositoryFactory` devolve `MockFormRepository` nesta etapa (mesmo padrão do
`web-admin-console`). Na integração passa a devolver `FormRepositoryImpl`, sem
mudança acima da infraestrutura.

**Rotas:**

| Rota             | Conteúdo                                                   |
| ---------------- | ---------------------------------------------------------- |
| `/{id}`          | Formulário; `id` casa com `^[a-z0-9]{8}$`, senão not-found |
| `/{id}/obrigado` | Tela final                                                 |
| `/`              | Página neutra                                              |

**Resolução do tenant:** `TenantResolver.resolve(host)` devolve `{ mode: 'platform' }`
para `forms.presencia.com.br` (serve qualquer formulário publicado) ou
`{ mode: 'tenant', tenantId }` para um domínio próprio (serve só formulários
daquele tenant). Nesta etapa o mapa de domínios próprios é vazio; o
`MockTenantResolver` trata `localhost` como `platform` e um host de teste como
`tenant`.

## 2. Modelo de domínio

```ts
type FormId = string; // ^[a-z0-9]{8}$

interface Form {
  id: FormId;
  tenantId: string;
  version: number;
  status: 'draft' | 'published' | 'closed';
  intro: { title: string; tagline: string };
  questions: Question[]; // em ordem, uma por tela
  ending: { title: string; description?: string; redirectUrl?: string };
}

// Mesmo formato de brand do payments-agendaflow (src/lib/_data/brands.ts),
// com tenantId no lugar do BrandId fixo.
interface BrandThemeColors {
  primary: string; // hex
  primaryLight: string;
  primaryDark: string;
  accent: string;
  success: string;
  successLight: string;
}

interface Brand {
  tenantId: string;
  name: string;
  domain: string; // site do tenant, link do logo na coluna esquerda
  logo?: { url: string; alt: string };
  theme: { colors: BrandThemeColors };
}

interface QuestionBase {
  id: string;
  title: string;
  description?: string;
  required: boolean;
  contactField?: 'name' | 'email' | 'phone'; // usado só na integração
}

type Question =
  | (QuestionBase & {
      type: 'input';
      format: 'short_text' | 'long_text' | 'email' | 'phone' | 'number' | 'date';
      placeholder?: string;
    })
  | (QuestionBase & { type: 'card'; options: ChoiceOption[] })
  | (QuestionBase & {
      type: 'checkbox';
      options: ChoiceOption[];
      minSelected?: number;
      maxSelected?: number;
    })
  | (QuestionBase & { type: 'dropdown'; options: ChoiceOption[] })
  | (QuestionBase & {
      type: 'toggle';
      label: string;
      mustBeTrue?: boolean;
      policyUrl?: string;
    });

interface ChoiceOption {
  id: string; // estável; a resposta guarda o id
  label: string;
  description?: string;
}

type AnswerValue = string | number | boolean | string[];

interface FormSubmission {
  formId: FormId;
  tenantId: string;
  formVersion: number;
  nonce: string; // chave de idempotência
  answers: Record<string, AnswerValue>;
  submittedAt: string;
  meta: { userAgent?: string; referrer?: string; utm?: Record<string, string> };
}

interface FormRepository {
  findById(id: FormId): Promise<Form | null>;
  findBrand(tenantId: string): Promise<Brand | null>;
  saveSubmission(submission: FormSubmission): Promise<{ duplicated: boolean }>;
}
```

**Regras:**

- Só `published` é servido; `draft` e formulário de outro tenant (no modo
  `tenant`) dão not-found; `closed` mostra "Este formulário não está mais
  recebendo respostas".
- `toggle` com `mustBeTrue` só avança ligado (aceite LGPD, com `policyUrl`).
- Validação por formato: e-mail (RFC simplificada), telefone brasileiro
  normalizado para E.164 (`+55...`), número finito, data ISO válida, texto
  curto até 200 caracteres, texto longo até 1000.
- `card` e `dropdown` aceitam só um id de opção existente; `checkbox` aceita
  ids distintos e existentes, respeitando `minSelected` e `maxSelected`.
- O IP não é lido nem gravado pelo app.

## 3. Sessão de preenchimento e Server Actions

**Token de sessão:** cookie por formulário (`fs_{formId}`), `httpOnly`,
`secure`, `sameSite=lax`, `path=/{formId}`, validade de 2h, cifrado e
autenticado com AES-256-GCM usando `FORMS_SESSION_SECRET` (32 bytes, validado
no `env.server.ts`). Conteúdo:

```ts
interface FormSession {
  formId: FormId;
  tenantId: string;
  formVersion: number;
  currentIndex: number;
  answers: Record<string, AnswerValue>;
  startedAt: number;
  submitAttempts: number;
  nonce: string;
  utm?: Record<string, string>;
  referrer?: string;
  flash?: { questionId: string; value?: string | string[]; error?: string; notice?: string };
}
```

Token ilegível, adulterado, expirado ou de outro formulário é descartado e o
preenchimento recomeça com um aviso curto. `formVersion` diferente da versão
atual do formulário também recomeça.

**Fluxo (PRG):** a página (Server Component) lê o cookie e renderiza a pergunta
atual; ela não grava cookie. As Server Actions validam, gravam o cookie e
redirecionam para `/{id}` (ou `/{id}/obrigado`). O `flash` leva para a página o
erro, o valor digitado e avisos de uma resposta, e é substituído na ação
seguinte. O fluxo é o mesmo com e sem JavaScript.

**Ticket de renderização:** a página emite, a cada renderização, um valor
cifrado com o instante em que foi mostrada (campo oculto `ticket`). A sessão,
criada na primeira resposta, usa esse instante como `startedAt`, para que o
tempo mínimo de preenchimento conte desde a página, inclusive em formulários de
uma pergunta só, sem confiar num horário vindo do cliente.

**Server Actions (`actions/forms.ts`):**

| Action                                   | Comportamento                                                                                                                                                                                                                                                                                                                                        |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `answerQuestionAction(formId, formData)` | Cria a sessão na primeira resposta; lê a pergunta atual **do token**, valida o valor, grava no token e avança. Na última pergunta, envia no mesmo passo: confere tentativas (máximo 5), campo-armadilha e tempo mínimo de 3s desde `startedAt`, revalida todas as respostas, grava com o `nonce`, apaga o cookie e redireciona para `/{id}/obrigado` |
| `goBackAction(formId)`                   | Volta uma pergunta, mantendo a resposta já dada                                                                                                                                                                                                                                                                                                      |

Campo-armadilha preenchido ou tempo abaixo do mínimo fingem sucesso sem gravar.

O formulário envia o id da pergunta mostrada só para detectar dessincronia
(clique duplo, duas abas, id forjado): se não for a pergunta atual segundo o
token, a resposta é ignorada e a pergunta atual é mostrada de novo. O cliente
não escolhe qual pergunta responde. O cliente recebe só
`QuestionViewModel` (id, tipo, título, descrição, formato, opções, rótulos,
valor já respondido e mensagem de erro), nunca o formulário inteiro, as regras
de validação nem o `contactField`.

Reenvio com o mesmo `nonce` é ignorado pelo repositório (`duplicated: true`) e
responde como sucesso. Erros para o cliente são genéricos; o detalhe vai para o
log com um id de correlação. As Server Actions contam com a checagem de origem
do Next.

**Cookie:** o conjunto de respostas tem teto para caber em ~4KB; a validação
recusa com mensagem clara o que ultrapassar.

## 4. Interface

**Layout**, copiado da tela de login do `web-presencia`:

- **Esquerda, fixa:** logo e nome do tenant, `intro.title`, `intro.tagline`
  (frase fixa definida por quem cria o formulário) e rodapé com
  "© {ano} {tenant}" e "Feito com Presencia". Sem carrossel, sem animação.
- **Direita:** card com a pergunta atual, botão "OK" com dica de teclado e botão
  de voltar. Transição entre perguntas só dentro do card (`framer-motion`,
  sobe e desvanece). A tela final também aparece no card.
- **Sem barra de progresso e sem contador.**
- **Celular:** a coluna da esquerda some; o card ganha no topo o logo e o título
  do formulário em versão compacta.

**Tipos:**

| Tipo     | Comportamento                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------- |
| input    | `type`/`inputMode` por formato, máscara de telefone BR, Enter avança, Shift+Enter quebra linha no texto longo |
| card     | Cards clicáveis e navegáveis por teclado (A, B, C...); escolher avança sozinho                                |
| checkbox | Várias escolhas; avança no "OK"                                                                               |
| dropdown | Lista com busca                                                                                               |
| toggle   | Interruptor; no aceite, link para a política                                                                  |

**Sem JavaScript:** cada tela é um `<form action={...}>` ligado às Server
Actions e funciona com recarregamento; com JavaScript, as transições acontecem
sem recarregar.

**Brand**, no padrão do `payments-agendaflow`: um componente `BrandTheme`
(Server Component) envolve a página e aplica as cores do `Brand` do tenant como
variáveis `--brand-primary`, `--brand-primary-light`, `--brand-primary-dark`,
`--brand-accent`, `--brand-success` e `--brand-success-light`, e marca
`data-brand={tenantId}`. Os tokens base (`--background`, `--foreground`,
`--card`, `--muted`, `--border`, `--radius`) vêm do `theme.css` do
`web-presencia`, copiado para o app, e não mudam por tenant; os componentes
usam `--brand-*` para botões, foco, seleção e destaques, pelo `@theme` do
Tailwind 4. Cores hex inválidas caem no brand padrão da Presencia. O texto sobre
`--brand-primary` (ex.: botão "OK") é preto ou branco, o que tiver contraste
WCAG AA maior. O logo usa `next/image` com `unoptimized` e, se não carregar,
mostra só o nome (componente cliente pequeno, como no `BrandTheme` do payments).
O logo leva ao `brand.domain`.

**Acessibilidade:** foco no campo a cada tela, `aria-live` para erros, rótulos
ligados aos campos, navegação completa por teclado. Botão desativado com
carregamento enquanto a action responde.

## 5. Dados locais, erros, testes e entrega

**`MockFormRepository`:** dois tenants (Presencia e um fictício com tema
diferente) e três formulários: "Diagnóstico do seu negócio" (todos os tipos e
formatos), um curto de demonstração e um `closed`. Respostas guardadas em
memória, deduplicadas por `nonce` e registradas no log em desenvolvimento.

**Erros:**

| Situação                                             | Resultado                                              |
| ---------------------------------------------------- | ------------------------------------------------------ |
| Id inválido, inexistente, `draft` ou de outro tenant | not-found, sem revelar o motivo                        |
| `closed`                                             | Aviso de que não recebe mais respostas                 |
| Token inválido, expirado ou de versão antiga         | Recomeça com aviso curto                               |
| Resposta inválida                                    | Mensagem na pergunta, com `aria-live`                  |
| Falha inesperada                                     | Mensagem genérica; detalhe no log com id de correlação |

**Testes (Vitest):**

- Schemas de cada tipo e formato de pergunta.
- `FormSessionCodec`: ida e volta, e rejeição de token adulterado, expirado ou
  de outro formulário.
- Casos de uso: não pula pergunta obrigatória, voltar preserva a resposta,
  mudança de versão reinicia, envio revalida tudo, campo-armadilha, tempo
  mínimo, limite de tentativas e reenvio com o mesmo `nonce`.
- `TenantResolver`: modo `platform` e modo `tenant` barrando formulário de
  outro tenant.
- Actions: erros sempre genéricos.
- Componentes: teclado e acessibilidade dos tipos principais.

**Entrega desta etapa:**

- Dockerfile pronto; README com as labels do Traefik (roteamento de
  `forms.presencia.com.br`, TLS e middleware `rateLimit`).
- CI com lint, testes, build e `npm audit`.
- Sem DNS e sem deploy.

## Repositório

`usepresencia/forms-presencia` no GitHub, na mesma organização da
`api-presencia`.

## Observação fora do escopo

O `web-presencia` usa Next `16.2.12` e o `news-presencia` aceita `^16.1.6`,
ambos na faixa das vulnerabilidades críticas GHSA-vcvr-r3jv-pc5j e
GHSA-2xp9-vwfh-vxw4. Atualizar os dois para `16.3.6` como tarefa separada e
prioritária.
