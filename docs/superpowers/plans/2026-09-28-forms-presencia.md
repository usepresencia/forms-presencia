# forms-presencia: Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** app Next.js público de formulários no estilo Typeform (uma pergunta por tela), multitenant, com validação 100% no servidor, rodando com dados locais atrás de `FormRepository`.

**Architecture:** o estado do preenchimento vive num cookie cifrado (AES-256-GCM). As Server Actions (`answerQuestion`, `goBackAction`) validam no servidor, gravam o cookie e redirecionam para a própria página (PRG); a página (Server Component) lê o cookie e renderiza a pergunta atual. Assim o fluxo é idêntico com e sem JavaScript, e o cliente nunca informa em qual pergunta está (só envia o id dela para detectar dessincronia). Camadas DDD em `src/api`, chamadas só por `src/actions` e pelas páginas.

**Tech Stack:** Next.js 16.3.6 (exato), React 19, Tailwind 4.3, framer-motion, zod 3, server-only, Vitest + Testing Library (jsdom para componentes).

**Spec:** `docs/superpowers/specs/2026-09-28-forms-presencia-design.md`

## Global Constraints

- Repositório `usepresencia/forms-presencia`; nesta etapa só local (sem criar o repositório no GitHub, sem push, sem deploy).
- `next` fixado em `16.3.6` exato no `package.json` (sem `^`).
- Tudo em `src/api` e `src/config` importa `'server-only'`.
- Id de formulário: `^[a-z0-9]{8}$`.
- Cookie de sessão `fs_{formId}`: `httpOnly`, `secure` em produção, `sameSite: 'lax'`, `path: /{formId}`, validade 2h.
- Limites: texto curto 200 caracteres, texto longo 1000, token de sessão até 3800 caracteres, tempo mínimo de preenchimento 3000 ms, no máximo 5 tentativas de envio.
- Erros para o cliente sempre genéricos; detalhe só no log com id de correlação.
- Sem barra de progresso e sem contador de perguntas.
- O app não lê nem grava IP.
- Brand no padrão do `payments-agendaflow`: variáveis `--brand-primary`, `--brand-primary-light`, `--brand-primary-dark`, `--brand-accent`, `--brand-success`, `--brand-success-light` (e `--brand-on-primary`), atributo `data-brand`.
- Textos de interface e comentários em português. Nunca usar travessão (U+2014) em código, comentários, textos ou commits.
- Commits: uma linha de cabeçalho conventional commit, até 100 caracteres, sem corpo e sem atribuição de IA.
- Prettier: `singleQuote`, `trailingComma: all`, `printWidth: 120`, `tabWidth: 2`, plugin `prettier-plugin-tailwindcss`.

## Review Focus

1. Clique duplo em "OK" ou duas abas abertas no mesmo formulário: o segundo envio carrega o id de uma pergunta que já não é a atual e não pode avançar duas vezes nem gravar a resposta na pergunta errada. Teste na Task 7.
2. Telefone digitado de formas diferentes (`(11) 98765-4321`, `+55 11 98765 4321`, `11987654321`, `011 98765-4321`) normaliza para o mesmo `+5511987654321`; fixo com 8 dígitos também vale. Teste na Task 3.
3. Formulário com uma pergunta só: o tempo mínimo precisa contar a partir da renderização da página (ticket assinado), senão todo envio legítimo seria tratado como robô. Teste na Task 7.
4. Host com porta, maiúsculas ou ponto final (`Forms.Presencia.com.br:443`, `forms.presencia.com.br.`) resolve como plataforma. Teste na Task 5.
5. Resposta de texto longo perto do limite, somada às outras, estourando o tamanho do cookie: a pessoa recebe a mensagem de resposta longa demais e a sessão continua válida. Teste na Task 7.

---

## Estrutura de arquivos

```
forms-presencia/
  package.json, tsconfig.json, next.config.ts, postcss.config.mjs, eslint.config.js,
  .prettierrc, .prettierignore, commitlint.config.js, vitest.config.ts, .gitignore,
  .env.example, Dockerfile, README.md, .github/workflows/CI.yml,
  public/brand/presencia-logo.png
  src/
    __mocks__/server-only.ts
    test/setup.ts
    config/env.server.ts
    api/
      domain/form/Form.ts, Brand.ts, HostScope.ts, FormSession.ts, FormRepository.ts, errors.ts
      domain/form/validation/validateAnswer.ts
      infrastructure/session/FormSessionCodec.ts
      infrastructure/tenant/HostTenantResolver.ts
      infrastructure/repositories/RepositoryFactory.ts
      infrastructure/repositories/mock/fixtures.ts, MockFormRepository.ts
      presentation/form/QuestionViewModel.ts
      presentation/brand/BrandViewModel.ts
      application/form/common.ts, getFormPage.ts, answerQuestion.ts, goBack.ts, getEnding.ts
    actions/forms.ts, actions/_lib/request.ts
    lib/_components/BrandTheme.tsx, BrandLogo.tsx, FormShell.tsx
    lib/_utils/cn.ts
    app/layout.tsx, globals.css, theme.css, page.tsx, not-found.tsx
    app/[formId]/page.tsx
    app/[formId]/_components/FormRunner.tsx, QuestionField.tsx, SubmitButton.tsx, ClosedNotice.tsx
    app/[formId]/_components/fields/InputField.tsx, CardField.tsx, CheckboxField.tsx, DropdownField.tsx, ToggleField.tsx
    app/[formId]/_utils/phoneMask.ts
    app/[formId]/obrigado/page.tsx
    app/[formId]/obrigado/_components/AutoRedirect.tsx
```

---

### Task 1: Scaffold do projeto

**Files:**

- Create: todos os arquivos de configuração da raiz listados acima, `src/__mocks__/server-only.ts`, `src/test/setup.ts`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/theme.css`, `src/app/page.tsx`, `src/app/not-found.tsx`, `src/lib/_utils/cn.ts`, `public/brand/presencia-logo.png`
- Test: `src/lib/_utils/cn.test.ts`

**Interfaces:**

- Produces: `cn(...inputs: ClassValue[]): string` em `@/lib/_utils/cn`; alias `@/*` para `src/*`; Tailwind com as cores `background`, `foreground`, `card`, `muted`, `muted-foreground`, `border`, `destructive`, `brand`, `brand-light`, `brand-dark`, `on-brand` e a fonte `sans` (Outfit).

- [ ] **Step 1: Repositório e dependências**

O diretório `/Users/cesarpisa/Projects/Presencia/forms-presencia` já existe e contém `docs/`. Nele:

```bash
cd /Users/cesarpisa/Projects/Presencia/forms-presencia
git init -b main
npm init -y
npm install --save-exact next@16.3.6
npm install react@^19 react-dom@^19 framer-motion@^12 zod@^3.25 server-only@^0.0.1 clsx@^2 tailwind-merge@^3 lucide-react
npm install -D typescript @types/node @types/react @types/react-dom tailwindcss@^4.3 @tailwindcss/postcss@^4.3 \
  eslint@^9 @eslint/js@^9 typescript-eslint@^8 eslint-plugin-react-hooks eslint-plugin-react-refresh globals \
  prettier@^3 prettier-plugin-tailwindcss vitest@^3 @vitejs/plugin-react jsdom @testing-library/react \
  @testing-library/jest-dom @testing-library/user-event @commitlint/cli @commitlint/config-conventional \
  husky lint-staged standard-version
npx husky init
```

Depois, confirme que `package.json` tem `"next": "16.3.6"` sem `^`.

- [ ] **Step 2: `package.json` (scripts e metadados)**

Substitua os campos `name`, `private`, `version`, `type` (remova se existir), `scripts` e acrescente `lint-staged`:

```json
{
  "name": "forms-presencia",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint . --max-warnings 0",
    "test": "vitest run",
    "test:watch": "vitest",
    "format:check": "prettier '**/*.{css,ts,tsx,js,json,md,yml}' --check",
    "prepare": "husky",
    "release": "standard-version"
  },
  "lint-staged": {
    "**/*.{css,ts,tsx,js,json,md,yml}": "prettier --write"
  }
}
```

(Mantenha `dependencies` e `devDependencies` como o npm gerou.)

`.husky/pre-commit`:

```sh
npx lint-staged
```

`.husky/commit-msg`:

```sh
npx --no -- commitlint --edit "$1"
```

- [ ] **Step 3: Configurações**

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "types": ["vitest/globals", "@testing-library/jest-dom"],
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts", ".next/dev/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

`next.config.ts`:

```ts
import type { NextConfig } from 'next';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
```

`postcss.config.mjs`:

```js
const config = {
  plugins: { '@tailwindcss/postcss': {} },
};

export default config;
```

`eslint.config.js`:

```js
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['node_modules', '.next', 'next-env.d.ts', '*.config.js', '*.config.mjs', '*.config.ts'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2022, globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...reactRefresh.configs.next.rules,
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
);
```

`.prettierrc`:

```json
{
  "singleQuote": true,
  "trailingComma": "all",
  "semi": true,
  "printWidth": 120,
  "tabWidth": 2,
  "endOfLine": "auto",
  "plugins": ["prettier-plugin-tailwindcss"]
}
```

`.prettierignore`:

```
.next
node_modules
package-lock.json
next-env.d.ts
```

`commitlint.config.js`:

```js
export default {
  extends: ['@commitlint/config-conventional'],
  rules: { 'header-max-length': [2, 'always', 100] },
};
```

Em `package.json`, adicione `"type": "module"` para que `eslint.config.js` e `commitlint.config.js` sejam ESM.

`vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      'server-only': path.resolve(__dirname, './src/__mocks__/server-only.ts'),
    },
  },
});
```

`src/__mocks__/server-only.ts`:

```ts
export {};
```

`src/test/setup.ts`:

```ts
import '@testing-library/jest-dom/vitest';
```

`.gitignore`:

```
node_modules
.next
out
coverage
.env
.env.local
*.tsbuildinfo
next-env.d.ts
.DS_Store
```

`.env.example`:

```
# 32 bytes em base64. Gere com: openssl rand -base64 32
FORMS_SESSION_SECRET=
# Hosts que servem qualquer formulário publicado, separados por vírgula
FORMS_PLATFORM_HOSTS=forms.presencia.com.br,localhost
# mock nesta etapa; api na integração com a api-presencia
FORMS_DATA_SOURCE=mock
```

- [ ] **Step 4: Tema, layout e páginas neutras**

Copie `/Users/cesarpisa/Projects/Presencia/web-presencia/public/image/icon-logo-presencia-v1.0.png` para `public/brand/presencia-logo.png`.

`src/app/theme.css` (subconjunto dos tokens do `web-presencia/src/app/theme.css`, mais o brand padrão da Presencia):

```css
:root {
  --background: hsl(240 4% 95%);
  --foreground: hsl(228 30% 8%);
  --card: #ffffff;
  --muted: hsl(240 14% 95%);
  --muted-foreground: hsl(222 12% 48%);
  --border: hsl(216 33% 89%);
  --destructive: hsl(0 86% 60%);
  --radius: 0.75rem;
  --shadow-card: 0 1px 3px hsl(228 30% 8% / 0.06), 0 8px 24px hsl(228 30% 8% / 0.06);

  --brand-primary: #f26a10;
  --brand-primary-light: #fff5ed;
  --brand-primary-dark: #c2410c;
  --brand-accent: #f26a10;
  --brand-success: #16a34a;
  --brand-success-light: #dcfce7;
  --brand-on-primary: #000000;
}
```

`src/app/globals.css`:

```css
@import './theme.css';
@import 'tailwindcss';

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-border: var(--border);
  --color-destructive: var(--destructive);
  --color-brand: var(--brand-primary);
  --color-brand-light: var(--brand-primary-light);
  --color-brand-dark: var(--brand-primary-dark);
  --color-on-brand: var(--brand-on-primary);
  --radius-card: var(--radius);
  --font-sans: var(--font-outfit), ui-sans-serif, system-ui, sans-serif;
}

body {
  background: var(--background);
  color: var(--foreground);
}

.shadow-card {
  box-shadow: var(--shadow-card);
}
```

`src/lib/_utils/cn.ts`:

```ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
```

`src/app/layout.tsx`:

```tsx
import type { Metadata } from 'next';
import { Outfit } from 'next/font/google';
import './globals.css';

const outfit = Outfit({ variable: '--font-outfit', subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: 'Formulários | Presencia',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={`${outfit.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
```

`src/app/page.tsx`:

```tsx
export default function HomePage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-8">
      <p className="text-muted-foreground text-center">Abra o link do formulário que você recebeu.</p>
    </main>
  );
}
```

`src/app/not-found.tsx`:

```tsx
export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-8">
      <div className="max-w-md text-center">
        <h1 className="text-foreground text-2xl font-bold">Formulário não encontrado</h1>
        <p className="text-muted-foreground mt-2">
          Confira se o link está completo ou peça um novo link a quem enviou.
        </p>
      </div>
    </main>
  );
}
```

- [ ] **Step 5: Teste de sanidade**

`src/lib/_utils/cn.test.ts`:

```ts
import { cn } from './cn';

describe('cn', () => {
  it('junta classes e resolve conflitos do Tailwind', () => {
    expect(cn('p-2', false && 'hidden', 'p-4')).toBe('p-4');
  });
});
```

Run: `npm test`
Expected: 1 teste passando.

- [ ] **Step 6: CI, Dockerfile e README**

`.github/workflows/CI.yml`:

```yaml
name: CI

on:
  push:
    branches: ['main']
  pull_request:
    branches: ['main']

jobs:
  build-and-test:
    runs-on: ubuntu-latest
    name: Build and Test
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - name: Validate Commit Messages
        if: github.event_name == 'pull_request'
        run: npx commitlint --from "${{ github.event.pull_request.base.sha }}" --to "${{ github.event.pull_request.head.sha }}" --verbose
      - name: Check Code Formatting
        run: npm run format:check
      - name: Audit dependencies
        run: npm audit --audit-level=high
      - name: Run unit tests
        run: npm test
      - name: Lint code
        run: npm run lint
      - name: Build Next.js
        env:
          FORMS_SESSION_SECRET: 'MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY='
        run: npm run build
```

`Dockerfile`:

```dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache libc6-compat
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
RUN apk add --no-cache curl
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
```

`README.md`:

````markdown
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
````

- [ ] **Step 7: Verificação e commit**

Run: `npm run lint && npm test && npm run format:check && FORMS_SESSION_SECRET=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY= npm run build`
Expected: tudo passa.

```bash
git add -A
git commit -m "chore: scaffold do app de formularios"
git switch -c feat/app-publico
```

---

### Task 2: Modelo de domínio

**Files:**

- Create: `src/api/domain/form/Form.ts`, `Brand.ts`, `HostScope.ts`, `FormSession.ts`, `FormRepository.ts`, `errors.ts`
- Test: `src/api/domain/form/Form.test.ts`

**Interfaces:**

- Produces (exports exatos):
  - `Form.ts`: `FORM_ID_PATTERN`, `isValidFormId(value: string): boolean`, tipos `FormId`, `FormStatus`, `InputFormat`, `ContactField`, `ChoiceOption`, `InputQuestion`, `CardQuestion`, `CheckboxQuestion`, `DropdownQuestion`, `ToggleQuestion`, `Question`, `AnswerValue`, `FormIntro`, `FormEnding`, `Form`, `SubmissionMeta`, `FormSubmission`
  - `Brand.ts`: `BrandThemeColors`, `Brand`
  - `HostScope.ts`: `HostScope`
  - `FormSession.ts`: `FormSessionFlash`, `FormSession`, `SESSION_TTL_MS`, `MIN_FILL_TIME_MS`, `MAX_SUBMIT_ATTEMPTS`, `sessionCookieName(formId: string): string`
  - `FormRepository.ts`: `FormRepository`
  - `errors.ts`: `FormNotFoundError`, `SessionTooLargeError`

- [ ] **Step 1: Teste**

`src/api/domain/form/Form.test.ts`:

```ts
import { isValidFormId } from './Form';
import { sessionCookieName } from './FormSession';

describe('isValidFormId', () => {
  it.each(['diag2026', 'abcdefgh', '12345678'])('aceita %s', (id) => {
    expect(isValidFormId(id)).toBe(true);
  });

  it.each(['diag202', 'diag20266', 'Diag2026', 'diag-026', '', '_next123', 'obrigado'])('recusa %s', (id) => {
    expect(isValidFormId(id)).toBe(false);
  });
});

describe('sessionCookieName', () => {
  it('usa o prefixo fs_', () => {
    expect(sessionCookieName('diag2026')).toBe('fs_diag2026');
  });
});
```

Run: `npx vitest run src/api/domain/form/Form.test.ts`
Expected: FAIL (módulo não existe).

- [ ] **Step 2: Implementação**

`src/api/domain/form/Form.ts`:

```ts
import 'server-only';

export const FORM_ID_PATTERN = /^[a-z0-9]{8}$/;

export function isValidFormId(value: string): boolean {
  return FORM_ID_PATTERN.test(value);
}

export type FormId = string;
export type FormStatus = 'draft' | 'published' | 'closed';
export type InputFormat = 'short_text' | 'long_text' | 'email' | 'phone' | 'number' | 'date';
export type ContactField = 'name' | 'email' | 'phone';

export interface ChoiceOption {
  id: string;
  label: string;
  description?: string;
}

interface QuestionBase {
  id: string;
  title: string;
  description?: string;
  required: boolean;
  /** Usado só na integração, quando a resposta vira Contact. */
  contactField?: ContactField;
}

export interface InputQuestion extends QuestionBase {
  type: 'input';
  format: InputFormat;
  placeholder?: string;
}

export interface CardQuestion extends QuestionBase {
  type: 'card';
  options: ChoiceOption[];
}

export interface CheckboxQuestion extends QuestionBase {
  type: 'checkbox';
  options: ChoiceOption[];
  minSelected?: number;
  maxSelected?: number;
}

export interface DropdownQuestion extends QuestionBase {
  type: 'dropdown';
  options: ChoiceOption[];
}

export interface ToggleQuestion extends QuestionBase {
  type: 'toggle';
  label: string;
  mustBeTrue?: boolean;
  policyUrl?: string;
}

export type Question = InputQuestion | CardQuestion | CheckboxQuestion | DropdownQuestion | ToggleQuestion;

export type AnswerValue = string | number | boolean | string[];

export interface FormIntro {
  title: string;
  /** Frase fixa da coluna esquerda, definida por quem cria o formulário. */
  tagline: string;
}

export interface FormEnding {
  title: string;
  description?: string;
  redirectUrl?: string;
}

export interface Form {
  id: FormId;
  tenantId: string;
  version: number;
  status: FormStatus;
  intro: FormIntro;
  questions: Question[];
  ending: FormEnding;
}

export interface SubmissionMeta {
  userAgent?: string;
  referrer?: string;
  utm?: Record<string, string>;
}

export interface FormSubmission {
  formId: FormId;
  tenantId: string;
  formVersion: number;
  /** Chave de idempotência: reenvio com o mesmo nonce é ignorado. */
  nonce: string;
  answers: Record<string, AnswerValue>;
  submittedAt: string;
  meta: SubmissionMeta;
}
```

`src/api/domain/form/Brand.ts`:

```ts
import 'server-only';

/** Mesmo formato de cores do payments-agendaflow (src/lib/_data/brands.ts). */
export interface BrandThemeColors {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  accent: string;
  success: string;
  successLight: string;
}

export interface Brand {
  tenantId: string;
  name: string;
  /** Site do tenant; o logo da coluna esquerda leva para cá. */
  domain: string;
  logo?: { url: string; alt: string };
  theme: { colors: BrandThemeColors };
}
```

`src/api/domain/form/HostScope.ts`:

```ts
import 'server-only';

/**
 * platform: host da Presencia, serve qualquer formulário publicado.
 * tenant: domínio próprio, serve só formulários daquele tenant.
 * unknown: host não reconhecido, não serve nada.
 */
export type HostScope = { mode: 'platform' } | { mode: 'tenant'; tenantId: string } | { mode: 'unknown' };
```

`src/api/domain/form/FormSession.ts`:

```ts
import 'server-only';
import type { AnswerValue } from './Form';

/** Mensagem de uma única exibição, gravada pela action e lida pela página. */
export interface FormSessionFlash {
  questionId: string;
  value?: string | string[];
  error?: string;
  notice?: string;
}

export interface FormSession {
  formId: string;
  tenantId: string;
  formVersion: number;
  currentIndex: number;
  answers: Record<string, AnswerValue>;
  startedAt: number;
  submitAttempts: number;
  nonce: string;
  utm?: Record<string, string>;
  referrer?: string;
  flash?: FormSessionFlash;
}

export const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
export const MIN_FILL_TIME_MS = 3000;
export const MAX_SUBMIT_ATTEMPTS = 5;

export function sessionCookieName(formId: string): string {
  return `fs_${formId}`;
}
```

`src/api/domain/form/FormRepository.ts`:

```ts
import 'server-only';
import type { Brand } from './Brand';
import type { Form, FormId, FormSubmission } from './Form';

export interface FormRepository {
  findById(id: FormId): Promise<Form | null>;
  findBrand(tenantId: string): Promise<Brand | null>;
  saveSubmission(submission: FormSubmission): Promise<{ duplicated: boolean }>;
}
```

`src/api/domain/form/errors.ts`:

```ts
import 'server-only';

/** Formulário inexistente, rascunho, de outro tenant ou host desconhecido: sempre o mesmo not-found. */
export class FormNotFoundError extends Error {
  constructor() {
    super('Formulário não encontrado');
    this.name = 'FormNotFoundError';
  }
}

export class SessionTooLargeError extends Error {
  constructor() {
    super('Sessão de preenchimento maior que o limite do cookie');
    this.name = 'SessionTooLargeError';
  }
}
```

- [ ] **Step 3: Verificação e commit**

Run: `npx vitest run src/api/domain/form/Form.test.ts`
Expected: PASS.

```bash
git add src/api/domain
git commit -m "feat(dominio): modelo de formulario, brand, sessao e repositorio"
```

---

### Task 3: Validação das respostas

**Files:**

- Create: `src/api/domain/form/validation/validateAnswer.ts`
- Test: `src/api/domain/form/validation/validateAnswer.test.ts`

**Interfaces:**

- Consumes: tipos de `Form.ts` (Task 2).
- Produces: `RawAnswer = string | string[] | undefined`; `AnswerResult = { ok: true; value: AnswerValue | undefined } | { ok: false; message: string }`; `LIMITS = { shortText: 200, longText: 1000 }`; `validateAnswer(question: Question, raw: RawAnswer): AnswerResult`; `toRawAnswer(value: AnswerValue | undefined): RawAnswer`; `normalizePhoneBR(input: string): string | null`.

- [ ] **Step 1: Testes**

`src/api/domain/form/validation/validateAnswer.test.ts`:

```ts
import type { Question } from '../Form';
import { LIMITS, normalizePhoneBR, toRawAnswer, validateAnswer } from './validateAnswer';

const input = (format: Extract<Question, { type: 'input' }>['format'], required = true): Question => ({
  id: 'q',
  type: 'input',
  title: 't',
  required,
  format,
});

const options = [
  { id: 'a', label: 'A' },
  { id: 'b', label: 'B' },
  { id: 'c', label: 'C' },
];

describe('validateAnswer: input', () => {
  it('obrigatório vazio falha e opcional vazio passa sem valor', () => {
    expect(validateAnswer(input('short_text'), '   ')).toEqual({ ok: false, message: 'Esta pergunta é obrigatória.' });
    expect(validateAnswer(input('short_text', false), '')).toEqual({ ok: true, value: undefined });
  });

  it('texto curto e longo respeitam os limites e são aparados', () => {
    expect(validateAnswer(input('short_text'), '  Ana  ')).toEqual({ ok: true, value: 'Ana' });
    expect(validateAnswer(input('short_text'), 'x'.repeat(LIMITS.shortText + 1)).ok).toBe(false);
    expect(validateAnswer(input('long_text'), 'x'.repeat(LIMITS.longText)).ok).toBe(true);
    expect(validateAnswer(input('long_text'), 'x'.repeat(LIMITS.longText + 1)).ok).toBe(false);
  });

  it('e-mail', () => {
    expect(validateAnswer(input('email'), ' Ana@Empresa.com ')).toEqual({ ok: true, value: 'ana@empresa.com' });
    expect(validateAnswer(input('email'), 'ana@').ok).toBe(false);
  });

  it('número aceita vírgula decimal e recusa texto', () => {
    expect(validateAnswer(input('number'), '12,5')).toEqual({ ok: true, value: 12.5 });
    expect(validateAnswer(input('number'), '120')).toEqual({ ok: true, value: 120 });
    expect(validateAnswer(input('number'), '12abc').ok).toBe(false);
  });

  it('data ISO válida', () => {
    expect(validateAnswer(input('date'), '2026-10-01')).toEqual({ ok: true, value: '2026-10-01' });
    expect(validateAnswer(input('date'), '2026-02-30').ok).toBe(false);
    expect(validateAnswer(input('date'), '01/10/2026').ok).toBe(false);
  });

  it('telefone normaliza para E.164', () => {
    expect(validateAnswer(input('phone'), '(11) 98765-4321')).toEqual({ ok: true, value: '+5511987654321' });
    expect(validateAnswer(input('phone'), '123').ok).toBe(false);
  });
});

describe('normalizePhoneBR', () => {
  it.each([
    ['(11) 98765-4321', '+5511987654321'],
    ['+55 11 98765 4321', '+5511987654321'],
    ['11987654321', '+5511987654321'],
    ['011 98765-4321', '+5511987654321'],
    ['(21) 3456-7890', '+552134567890'],
  ])('%s vira %s', (raw, expected) => {
    expect(normalizePhoneBR(raw)).toBe(expected);
  });

  it.each(['1198765432', '(11) 88765-4321', '(05) 98765-4321', '(11) 1234-5678', ''])('recusa %s', (raw) => {
    expect(normalizePhoneBR(raw)).toBeNull();
  });
});

describe('validateAnswer: escolhas', () => {
  const card: Question = { id: 'q', type: 'card', title: 't', required: true, options };
  const dropdown: Question = { id: 'q', type: 'dropdown', title: 't', required: false, options };

  it('card aceita só id existente', () => {
    expect(validateAnswer(card, 'b')).toEqual({ ok: true, value: 'b' });
    expect(validateAnswer(card, 'x')).toEqual({ ok: false, message: 'Escolha uma das opções.' });
    expect(validateAnswer(card, undefined)).toEqual({ ok: false, message: 'Esta pergunta é obrigatória.' });
  });

  it('dropdown opcional vazio passa', () => {
    expect(validateAnswer(dropdown, '')).toEqual({ ok: true, value: undefined });
  });

  it('checkbox deduplica, confere ids e limites', () => {
    const q: Question = { id: 'q', type: 'checkbox', title: 't', required: true, options, maxSelected: 2 };
    expect(validateAnswer(q, 'a')).toEqual({ ok: true, value: ['a'] });
    expect(validateAnswer(q, ['a', 'a', 'b'])).toEqual({ ok: true, value: ['a', 'b'] });
    expect(validateAnswer(q, ['a', 'b', 'c'])).toEqual({ ok: false, message: 'Escolha no máximo 2 opções.' });
    expect(validateAnswer(q, ['a', 'z']).ok).toBe(false);
    expect(validateAnswer(q, undefined)).toEqual({ ok: false, message: 'Escolha pelo menos 1 opção.' });
    const min2: Question = { ...q, minSelected: 2, maxSelected: undefined };
    expect(validateAnswer(min2, ['a'])).toEqual({ ok: false, message: 'Escolha pelo menos 2 opções.' });
    const optional: Question = { ...q, required: false, maxSelected: undefined };
    expect(validateAnswer(optional, undefined)).toEqual({ ok: true, value: undefined });
  });

  it('toggle', () => {
    const accept: Question = { id: 'q', type: 'toggle', title: 't', required: true, label: 'Aceito', mustBeTrue: true };
    expect(validateAnswer(accept, 'on')).toEqual({ ok: true, value: true });
    expect(validateAnswer(accept, undefined)).toEqual({ ok: false, message: 'É preciso aceitar para continuar.' });
    const free: Question = { id: 'q', type: 'toggle', title: 't', required: false, label: 'Quer?' };
    expect(validateAnswer(free, undefined)).toEqual({ ok: true, value: false });
  });
});

describe('toRawAnswer', () => {
  it('converte valores gravados de volta para o formato bruto', () => {
    expect(toRawAnswer('x')).toBe('x');
    expect(toRawAnswer(12.5)).toBe('12.5');
    expect(toRawAnswer(true)).toBe('on');
    expect(toRawAnswer(false)).toBe('');
    expect(toRawAnswer(['a'])).toEqual(['a']);
    expect(toRawAnswer(undefined)).toBeUndefined();
  });

  it('valor gravado revalida igual', () => {
    const phone = input('phone');
    const first = validateAnswer(phone, '(11) 98765-4321');
    expect(first.ok && validateAnswer(phone, toRawAnswer(first.value))).toEqual(first);
  });
});
```

Run: `npx vitest run src/api/domain/form/validation`
Expected: FAIL (módulo não existe).

- [ ] **Step 2: Implementação**

`src/api/domain/form/validation/validateAnswer.ts`:

```ts
import 'server-only';
import { z } from 'zod';
import type { AnswerValue, CheckboxQuestion, InputQuestion, Question } from '../Form';

export type RawAnswer = string | string[] | undefined;
export type AnswerResult = { ok: true; value: AnswerValue | undefined } | { ok: false; message: string };

export const LIMITS = { shortText: 200, longText: 1000 } as const;

const MSG = {
  required: 'Esta pergunta é obrigatória.',
  email: 'Digite um e-mail válido, como nome@empresa.com.',
  phone: 'Digite um telefone com DDD, como (11) 98765-4321.',
  number: 'Digite um número válido.',
  date: 'Digite uma data válida.',
  tooLong: (max: number) => `Use no máximo ${max} caracteres.`,
  option: 'Escolha uma das opções.',
  minSelected: (n: number) => `Escolha pelo menos ${n} ${n === 1 ? 'opção' : 'opções'}.`,
  maxSelected: (n: number) => `Escolha no máximo ${n} ${n === 1 ? 'opção' : 'opções'}.`,
  mustBeTrue: 'É preciso aceitar para continuar.',
};

const emailSchema = z.string().email();

function single(raw: RawAnswer): string {
  if (Array.isArray(raw)) return raw[0] ?? '';
  return raw ?? '';
}

function fail(message: string): AnswerResult {
  return { ok: false, message };
}

/** Normaliza telefone brasileiro (fixo ou celular, com DDD) para E.164. */
export function normalizePhoneBR(input: string): string | null {
  let digits = input.replace(/\D/g, '');
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) digits = digits.slice(2);
  else if ((digits.length === 11 || digits.length === 12) && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length !== 10 && digits.length !== 11) return null;
  const ddd = Number(digits.slice(0, 2));
  if (ddd < 11 || ddd > 99) return null;
  const number = digits.slice(2);
  if (number.length === 9 && number[0] !== '9') return null;
  if (number.length === 8 && !/[2-5]/.test(number[0])) return null;
  return `+55${digits}`;
}

function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function validateInput(q: InputQuestion, raw: RawAnswer): AnswerResult {
  const text = single(raw).trim();
  if (!text) return q.required ? fail(MSG.required) : { ok: true, value: undefined };
  switch (q.format) {
    case 'short_text':
      return text.length > LIMITS.shortText ? fail(MSG.tooLong(LIMITS.shortText)) : { ok: true, value: text };
    case 'long_text':
      return text.length > LIMITS.longText ? fail(MSG.tooLong(LIMITS.longText)) : { ok: true, value: text };
    case 'email': {
      const email = text.toLowerCase();
      return email.length <= LIMITS.shortText && emailSchema.safeParse(email).success
        ? { ok: true, value: email }
        : fail(MSG.email);
    }
    case 'phone': {
      const phone = normalizePhoneBR(text);
      return phone ? { ok: true, value: phone } : fail(MSG.phone);
    }
    case 'number': {
      const normalized = text.replace(',', '.');
      if (!/^-?\d+(\.\d+)?$/.test(normalized)) return fail(MSG.number);
      const value = Number(normalized);
      return Number.isFinite(value) ? { ok: true, value } : fail(MSG.number);
    }
    case 'date':
      return isValidIsoDate(text) ? { ok: true, value: text } : fail(MSG.date);
  }
}

function validateCheckbox(q: CheckboxQuestion, raw: RawAnswer): AnswerResult {
  const list = (Array.isArray(raw) ? raw : raw ? [raw] : []).map((v) => v.trim()).filter(Boolean);
  const unique = [...new Set(list)];
  const validIds = new Set(q.options.map((o) => o.id));
  if (unique.some((id) => !validIds.has(id))) return fail(MSG.option);
  const min = q.minSelected ?? (q.required ? 1 : 0);
  if (unique.length === 0 && min === 0) return { ok: true, value: undefined };
  if (unique.length < min) return fail(MSG.minSelected(min));
  if (q.maxSelected !== undefined && unique.length > q.maxSelected) return fail(MSG.maxSelected(q.maxSelected));
  return { ok: true, value: unique };
}

export function validateAnswer(question: Question, raw: RawAnswer): AnswerResult {
  switch (question.type) {
    case 'input':
      return validateInput(question, raw);
    case 'card':
    case 'dropdown': {
      const id = single(raw).trim();
      if (!id) return question.required ? fail(MSG.required) : { ok: true, value: undefined };
      return question.options.some((o) => o.id === id) ? { ok: true, value: id } : fail(MSG.option);
    }
    case 'checkbox':
      return validateCheckbox(question, raw);
    case 'toggle': {
      const value = single(raw) === 'on' || single(raw) === 'true';
      if (question.mustBeTrue && !value) return fail(MSG.mustBeTrue);
      return { ok: true, value };
    }
  }
}

/** Converte um valor gravado para o formato bruto, para revalidar no envio. */
export function toRawAnswer(value: AnswerValue | undefined): RawAnswer {
  if (value === undefined) return undefined;
  if (Array.isArray(value)) return value;
  if (typeof value === 'boolean') return value ? 'on' : '';
  return String(value);
}
```

- [ ] **Step 3: Verificação e commit**

Run: `npx vitest run src/api/domain/form/validation`
Expected: PASS.

```bash
git add src/api/domain/form/validation
git commit -m "feat(dominio): validacao das respostas por tipo e formato de pergunta"
```

---

### Task 4: Sessão cifrada e variáveis de ambiente

**Files:**

- Create: `src/config/env.server.ts`, `src/api/infrastructure/session/FormSessionCodec.ts`
- Test: `src/config/env.server.test.ts`, `src/api/infrastructure/session/FormSessionCodec.test.ts`

**Interfaces:**

- Consumes: `FormSession`, `SESSION_TTL_MS` (Task 2), `SessionTooLargeError` (Task 2).
- Produces:
  - `getEnv(): Env` (memoizado) e `parseEnv(source: Record<string, string | undefined>): Env`, com `Env = { NODE_ENV: 'development' | 'test' | 'production'; FORMS_SESSION_SECRET: string; FORMS_PLATFORM_HOSTS: string; FORMS_DATA_SOURCE: 'mock' | 'api' }`
  - `MAX_TOKEN_LENGTH = 3800`
  - `class FormSessionCodec { constructor(key: Buffer); encode(session: FormSession, now: number): string; decode(token: string | undefined, formId: string, now: number): FormSession | null; issueTicket(formId: string, now: number): string; readTicket(ticket: string | undefined, formId: string, now: number): number | null }`

O ticket é um valor cifrado emitido pela página a cada renderização, com o instante de renderização. Serve para o tempo mínimo de preenchimento contar desde que a página foi mostrada, sem confiar num horário vindo do cliente.

- [ ] **Step 1: Testes**

`src/config/env.server.test.ts`:

```ts
import { parseEnv } from './env.server';

const secret = Buffer.alloc(32, 7).toString('base64');

describe('parseEnv', () => {
  it('aceita segredo de 32 bytes e aplica padrões', () => {
    expect(parseEnv({ FORMS_SESSION_SECRET: secret })).toEqual({
      NODE_ENV: 'development',
      FORMS_SESSION_SECRET: secret,
      FORMS_PLATFORM_HOSTS: 'forms.presencia.com.br,localhost',
      FORMS_DATA_SOURCE: 'mock',
    });
  });

  it('recusa segredo ausente ou curto', () => {
    expect(() => parseEnv({})).toThrow();
    expect(() => parseEnv({ FORMS_SESSION_SECRET: Buffer.alloc(16).toString('base64') })).toThrow();
  });
});
```

`src/api/infrastructure/session/FormSessionCodec.test.ts`:

```ts
import { SESSION_TTL_MS, type FormSession } from '@/api/domain/form/FormSession';
import { SessionTooLargeError } from '@/api/domain/form/errors';
import { FormSessionCodec, MAX_TOKEN_LENGTH } from './FormSessionCodec';

const key = Buffer.alloc(32, 1);
const codec = new FormSessionCodec(key);
const now = 1_790_000_000_000;

const session: FormSession = {
  formId: 'diag2026',
  tenantId: 't1',
  formVersion: 1,
  currentIndex: 2,
  answers: { q_nome: 'Ana', q_canais: ['whatsapp'] },
  startedAt: now,
  submitAttempts: 0,
  nonce: 'n1',
};

describe('FormSessionCodec', () => {
  it('ida e volta', () => {
    expect(codec.decode(codec.encode(session, now), 'diag2026', now + 1000)).toEqual(session);
  });

  it('recusa token de outro formulário', () => {
    expect(codec.decode(codec.encode(session, now), 'outro123', now)).toBeNull();
  });

  it('recusa token expirado', () => {
    expect(codec.decode(codec.encode(session, now), 'diag2026', now + SESSION_TTL_MS + 1)).toBeNull();
  });

  it('recusa token adulterado, de outra chave ou lixo', () => {
    const token = codec.encode(session, now);
    const tampered = token.slice(0, 20) + (token[20] === 'A' ? 'B' : 'A') + token.slice(21);
    expect(codec.decode(tampered, 'diag2026', now)).toBeNull();
    expect(new FormSessionCodec(Buffer.alloc(32, 2)).decode(token, 'diag2026', now)).toBeNull();
    expect(codec.decode('lixo', 'diag2026', now)).toBeNull();
    expect(codec.decode(undefined, 'diag2026', now)).toBeNull();
  });

  it('lança SessionTooLargeError acima do limite', () => {
    const big = { ...session, answers: { q: 'x'.repeat(MAX_TOKEN_LENGTH) } };
    expect(() => codec.encode(big, now)).toThrow(SessionTooLargeError);
  });

  it('exige chave de 32 bytes', () => {
    expect(() => new FormSessionCodec(Buffer.alloc(16))).toThrow();
  });

  it('ticket guarda o instante de renderização e é preso ao formulário', () => {
    const ticket = codec.issueTicket('diag2026', now);
    expect(codec.readTicket(ticket, 'diag2026', now + 5000)).toBe(now);
    expect(codec.readTicket(ticket, 'outro123', now)).toBeNull();
    expect(codec.readTicket(ticket, 'diag2026', now + SESSION_TTL_MS + 1)).toBeNull();
    expect(codec.readTicket(undefined, 'diag2026', now)).toBeNull();
  });
});
```

Run: `npx vitest run src/config src/api/infrastructure/session`
Expected: FAIL.

- [ ] **Step 2: Implementação**

`src/config/env.server.ts`:

```ts
import 'server-only';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  FORMS_SESSION_SECRET: z
    .string({ required_error: 'FORMS_SESSION_SECRET é obrigatório' })
    .refine((v) => Buffer.from(v, 'base64').length === 32, 'FORMS_SESSION_SECRET deve ter 32 bytes em base64'),
  FORMS_PLATFORM_HOSTS: z.string().default('forms.presencia.com.br,localhost'),
  FORMS_DATA_SOURCE: z.enum(['mock', 'api']).default('mock'),
});

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  return schema.parse(source);
}

let cached: Env | undefined;

/** Lido sob demanda: o build não precisa das variáveis de execução. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
```

`src/api/infrastructure/session/FormSessionCodec.ts`:

```ts
import 'server-only';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { SESSION_TTL_MS, type FormSession } from '@/api/domain/form/FormSession';
import { SessionTooLargeError } from '@/api/domain/form/errors';

const IV_LENGTH = 12;
const TAG_LENGTH = 16;
export const MAX_TOKEN_LENGTH = 3800;

/**
 * Cifra e autentica com AES-256-GCM. O formId entra como dado associado, então um
 * token de um formulário não abre em outro. A validade é renovada a cada gravação.
 */
export class FormSessionCodec {
  constructor(private readonly key: Buffer) {
    if (key.length !== 32) throw new Error('A chave da sessão deve ter 32 bytes');
  }

  encode(session: FormSession, now: number): string {
    const token = this.seal(`session:${session.formId}`, { s: session, exp: now + SESSION_TTL_MS });
    if (token.length > MAX_TOKEN_LENGTH) throw new SessionTooLargeError();
    return token;
  }

  decode(token: string | undefined, formId: string, now: number): FormSession | null {
    const envelope = this.open<{ s: FormSession; exp: number }>(`session:${formId}`, token);
    if (!envelope || typeof envelope.exp !== 'number' || envelope.exp < now) return null;
    if (!envelope.s || envelope.s.formId !== formId) return null;
    return envelope.s;
  }

  issueTicket(formId: string, now: number): string {
    return this.seal(`ticket:${formId}`, { r: now, exp: now + SESSION_TTL_MS });
  }

  readTicket(ticket: string | undefined, formId: string, now: number): number | null {
    const envelope = this.open<{ r: number; exp: number }>(`ticket:${formId}`, ticket);
    if (!envelope || typeof envelope.r !== 'number' || typeof envelope.exp !== 'number' || envelope.exp < now) {
      return null;
    }
    return envelope.r;
  }

  private seal(aad: string, payload: unknown): string {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    cipher.setAAD(Buffer.from(aad));
    const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
    return Buffer.concat([iv, encrypted, cipher.getAuthTag()]).toString('base64url');
  }

  private open<T>(aad: string, token: string | undefined): T | null {
    if (!token) return null;
    try {
      const buffer = Buffer.from(token, 'base64url');
      if (buffer.length <= IV_LENGTH + TAG_LENGTH) return null;
      const iv = buffer.subarray(0, IV_LENGTH);
      const tag = buffer.subarray(buffer.length - TAG_LENGTH);
      const encrypted = buffer.subarray(IV_LENGTH, buffer.length - TAG_LENGTH);
      const decipher = createDecipheriv('aes-256-gcm', this.key, iv);
      decipher.setAAD(Buffer.from(aad));
      decipher.setAuthTag(tag);
      const plain = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
      return JSON.parse(plain) as T;
    } catch {
      return null;
    }
  }
}
```

- [ ] **Step 3: Verificação e commit**

Run: `npx vitest run src/config src/api/infrastructure/session`
Expected: PASS.

```bash
git add src/config src/api/infrastructure/session
git commit -m "feat(sessao): sessao de preenchimento cifrada com aes-256-gcm e env validado"
```

---

### Task 5: Resolução do tenant e repositório local

**Files:**

- Create: `src/api/infrastructure/tenant/HostTenantResolver.ts`, `src/api/infrastructure/repositories/mock/fixtures.ts`, `src/api/infrastructure/repositories/mock/MockFormRepository.ts`, `src/api/infrastructure/repositories/RepositoryFactory.ts`
- Test: `src/api/infrastructure/tenant/HostTenantResolver.test.ts`, `src/api/infrastructure/repositories/mock/MockFormRepository.test.ts`

**Interfaces:**

- Consumes: `HostScope`, `Form`, `Brand`, `FormRepository`, `FormSubmission` (Task 2); `getEnv` (Task 4); `FormSessionCodec` (Task 4).
- Produces:
  - `normalizeHost(host: string): string`; `class HostTenantResolver { constructor(platformHosts: string[], customDomains: Record<string, string>); resolve(host: string | null | undefined): HostScope }`
  - `mockBrands: Brand[]`, `mockForms: Form[]`, `mockCustomDomains: Record<string, string>` com os formulários `diag2026` (tenant `tenant-presencia`, published, todos os tipos), `demo2026` (tenant `tenant-demo`, published), `fech2026` (tenant `tenant-presencia`, closed)
  - `class MockFormRepository implements FormRepository`; `mockSubmissions(): Map<string, FormSubmission>` (para testes)
  - `RepositoryFactory = { forms(): FormRepository; tenantResolver(): HostTenantResolver; sessionCodec(): FormSessionCodec }`

- [ ] **Step 1: Testes**

`src/api/infrastructure/tenant/HostTenantResolver.test.ts`:

```ts
import { HostTenantResolver, normalizeHost } from './HostTenantResolver';

const resolver = new HostTenantResolver(['forms.presencia.com.br', 'localhost'], { 'demo.localhost': 'tenant-demo' });

describe('HostTenantResolver', () => {
  it.each(['forms.presencia.com.br', 'Forms.Presencia.com.br:443', 'forms.presencia.com.br.', 'localhost:3000'])(
    '%s é plataforma',
    (host) => {
      expect(resolver.resolve(host)).toEqual({ mode: 'platform' });
    },
  );

  it('domínio próprio resolve o tenant', () => {
    expect(resolver.resolve('demo.localhost:3000')).toEqual({ mode: 'tenant', tenantId: 'tenant-demo' });
  });

  it('host desconhecido ou ausente não serve nada', () => {
    expect(resolver.resolve('evil.com')).toEqual({ mode: 'unknown' });
    expect(resolver.resolve(undefined)).toEqual({ mode: 'unknown' });
    expect(resolver.resolve('')).toEqual({ mode: 'unknown' });
  });

  it('normalizeHost', () => {
    expect(normalizeHost(' A.B.com:8080 ')).toBe('a.b.com');
  });
});
```

`src/api/infrastructure/repositories/mock/MockFormRepository.test.ts`:

```ts
import type { FormSubmission } from '@/api/domain/form/Form';
import { MockFormRepository, mockSubmissions } from './MockFormRepository';
import { mockForms } from './fixtures';

const repo = new MockFormRepository();

const submission = (nonce: string): FormSubmission => ({
  formId: 'diag2026',
  tenantId: 'tenant-presencia',
  formVersion: 1,
  nonce,
  answers: {},
  submittedAt: '2026-09-28T12:00:00.000Z',
  meta: {},
});

describe('MockFormRepository', () => {
  beforeEach(() => mockSubmissions().clear());

  it('encontra formulário e brand, e devolve cópia', async () => {
    const form = await repo.findById('diag2026');
    expect(form?.tenantId).toBe('tenant-presencia');
    form!.questions.length = 0;
    expect((await repo.findById('diag2026'))!.questions.length).toBeGreaterThan(0);
    expect((await repo.findBrand('tenant-demo'))?.name).toBe('Clínica Demo');
    expect(await repo.findById('naoexis1')).toBeNull();
  });

  it('deduplica pelo nonce', async () => {
    expect(await repo.saveSubmission(submission('n1'))).toEqual({ duplicated: false });
    expect(await repo.saveSubmission(submission('n1'))).toEqual({ duplicated: true });
    expect(mockSubmissions().size).toBe(1);
  });

  it('fixtures cobrem todos os tipos de pergunta e formatos de input', () => {
    const diag = mockForms.find((f) => f.id === 'diag2026')!;
    const types = new Set(diag.questions.map((q) => q.type));
    expect([...types].sort()).toEqual(['card', 'checkbox', 'dropdown', 'input', 'toggle']);
    const formats = new Set(diag.questions.flatMap((q) => (q.type === 'input' ? [q.format] : [])));
    expect([...formats].sort()).toEqual(['date', 'email', 'long_text', 'number', 'phone', 'short_text']);
  });
});
```

Run: `npx vitest run src/api/infrastructure/tenant src/api/infrastructure/repositories`
Expected: FAIL.

- [ ] **Step 2: Implementação**

`src/api/infrastructure/tenant/HostTenantResolver.ts`:

```ts
import 'server-only';
import type { HostScope } from '@/api/domain/form/HostScope';

export function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
}

export class HostTenantResolver {
  private readonly platform: Set<string>;
  private readonly domains: Map<string, string>;

  constructor(platformHosts: string[], customDomains: Record<string, string>) {
    this.platform = new Set(platformHosts.map(normalizeHost).filter(Boolean));
    this.domains = new Map(Object.entries(customDomains).map(([host, tenantId]) => [normalizeHost(host), tenantId]));
  }

  resolve(host: string | null | undefined): HostScope {
    if (!host) return { mode: 'unknown' };
    const normalized = normalizeHost(host);
    if (this.platform.has(normalized)) return { mode: 'platform' };
    const tenantId = this.domains.get(normalized);
    return tenantId ? { mode: 'tenant', tenantId } : { mode: 'unknown' };
  }
}
```

`src/api/infrastructure/repositories/mock/fixtures.ts`:

```ts
import 'server-only';
import type { Brand } from '@/api/domain/form/Brand';
import type { Form } from '@/api/domain/form/Form';

export const mockBrands: Brand[] = [
  {
    tenantId: 'tenant-presencia',
    name: 'Presencia',
    domain: 'https://presencia.com.br',
    logo: { url: '/brand/presencia-logo.png', alt: 'Presencia' },
    theme: {
      colors: {
        primary: '#f26a10',
        primaryLight: '#fff5ed',
        primaryDark: '#c2410c',
        accent: '#f26a10',
        success: '#16a34a',
        successLight: '#dcfce7',
      },
    },
  },
  {
    tenantId: 'tenant-demo',
    name: 'Clínica Demo',
    domain: 'https://example.com',
    theme: {
      colors: {
        primary: '#0f766e',
        primaryLight: '#ccfbf1',
        primaryDark: '#115e59',
        accent: '#0d9488',
        success: '#16a34a',
        successLight: '#dcfce7',
      },
    },
  },
];

const lgpd = {
  id: 'q_lgpd',
  type: 'toggle' as const,
  title: 'Podemos falar com você?',
  required: true,
  label: 'Aceito receber contato sobre este pedido',
  mustBeTrue: true,
  policyUrl: 'https://presencia.com.br/privacidade',
};

export const mockForms: Form[] = [
  {
    id: 'diag2026',
    tenantId: 'tenant-presencia',
    version: 1,
    status: 'published',
    intro: {
      title: 'Diagnóstico do seu negócio',
      tagline: 'Em 3 minutos, descubra quanto tempo a sua agenda pode economizar.',
    },
    questions: [
      {
        id: 'q_nome',
        type: 'input',
        format: 'short_text',
        title: 'Qual é o seu nome?',
        required: true,
        contactField: 'name',
      },
      {
        id: 'q_email',
        type: 'input',
        format: 'email',
        title: 'Qual é o seu e-mail?',
        required: true,
        contactField: 'email',
      },
      {
        id: 'q_whats',
        type: 'input',
        format: 'phone',
        title: 'Qual é o seu WhatsApp?',
        description: 'É por lá que vamos mandar o resultado.',
        required: true,
        contactField: 'phone',
      },
      {
        id: 'q_segmento',
        type: 'card',
        title: 'Qual é o segmento do seu negócio?',
        required: true,
        options: [
          { id: 'salao', label: 'Salão de beleza' },
          { id: 'clinica', label: 'Clínica' },
          { id: 'estetica', label: 'Estética' },
          { id: 'outro', label: 'Outro' },
        ],
      },
      {
        id: 'q_canais',
        type: 'checkbox',
        title: 'Por onde seus clientes marcam hoje?',
        required: true,
        maxSelected: 3,
        options: [
          { id: 'whatsapp', label: 'WhatsApp' },
          { id: 'instagram', label: 'Instagram' },
          { id: 'telefone', label: 'Telefone' },
          { id: 'site', label: 'Site' },
        ],
      },
      {
        id: 'q_equipe',
        type: 'dropdown',
        title: 'Quantas pessoas atendem no seu negócio?',
        required: true,
        options: [
          { id: 'solo', label: 'Só eu' },
          { id: '2a5', label: '2 a 5' },
          { id: '6a15', label: '6 a 15' },
          { id: '16mais', label: 'Mais de 15' },
        ],
      },
      {
        id: 'q_volume',
        type: 'input',
        format: 'number',
        title: 'Quantos atendimentos por mês, em média?',
        required: false,
      },
      {
        id: 'q_inicio',
        type: 'input',
        format: 'date',
        title: 'Quando você gostaria de começar?',
        required: false,
      },
      {
        id: 'q_desafio',
        type: 'input',
        format: 'long_text',
        title: 'Qual é o maior desafio da sua agenda hoje?',
        required: false,
        placeholder: 'Conte com suas palavras',
      },
      lgpd,
    ],
    ending: {
      title: 'Recebemos suas respostas!',
      description: 'Nossa equipe vai falar com você pelo WhatsApp em até 1 dia útil.',
    },
  },
  {
    id: 'demo2026',
    tenantId: 'tenant-demo',
    version: 1,
    status: 'published',
    intro: { title: 'Agende sua avaliação', tagline: 'Deixe seu contato e retornamos ainda hoje.' },
    questions: [
      { id: 'q_nome', type: 'input', format: 'short_text', title: 'Como podemos te chamar?', required: true },
      { id: 'q_whats', type: 'input', format: 'phone', title: 'Qual é o seu WhatsApp?', required: true },
      lgpd,
    ],
    ending: { title: 'Obrigado!', description: 'Retornamos em breve.', redirectUrl: 'https://example.com' },
  },
  {
    id: 'fech2026',
    tenantId: 'tenant-presencia',
    version: 1,
    status: 'closed',
    intro: { title: 'Lista de espera', tagline: 'As vagas desta turma já foram preenchidas.' },
    questions: [{ id: 'q_nome', type: 'input', format: 'short_text', title: 'Qual é o seu nome?', required: true }],
    ending: { title: 'Obrigado!' },
  },
];

/** Simula domínio próprio: http://demo.localhost:3000/demo2026 */
export const mockCustomDomains: Record<string, string> = { 'demo.localhost': 'tenant-demo' };
```

`src/api/infrastructure/repositories/mock/MockFormRepository.ts`:

```ts
import 'server-only';
import type { Brand } from '@/api/domain/form/Brand';
import type { Form, FormId, FormSubmission } from '@/api/domain/form/Form';
import type { FormRepository } from '@/api/domain/form/FormRepository';
import { mockBrands, mockForms } from './fixtures';

const submissions = new Map<string, FormSubmission>();

export function mockSubmissions(): Map<string, FormSubmission> {
  return submissions;
}

/** Dados locais desta etapa; na integração, RepositoryFactory passa a usar a api-presencia. */
export class MockFormRepository implements FormRepository {
  async findById(id: FormId): Promise<Form | null> {
    const form = mockForms.find((f) => f.id === id);
    return form ? structuredClone(form) : null;
  }

  async findBrand(tenantId: string): Promise<Brand | null> {
    const brand = mockBrands.find((b) => b.tenantId === tenantId);
    return brand ? structuredClone(brand) : null;
  }

  async saveSubmission(submission: FormSubmission): Promise<{ duplicated: boolean }> {
    if (submissions.has(submission.nonce)) return { duplicated: true };
    submissions.set(submission.nonce, structuredClone(submission));
    if (process.env.NODE_ENV === 'development') {
      console.info('[forms] resposta recebida', JSON.stringify(submission));
    }
    return { duplicated: false };
  }
}
```

`src/api/infrastructure/repositories/RepositoryFactory.ts`:

```ts
import 'server-only';
import type { FormRepository } from '@/api/domain/form/FormRepository';
import { getEnv } from '@/config/env.server';
import { FormSessionCodec } from '../session/FormSessionCodec';
import { HostTenantResolver } from '../tenant/HostTenantResolver';
import { MockFormRepository } from './mock/MockFormRepository';
import { mockCustomDomains } from './mock/fixtures';

export const RepositoryFactory = {
  forms(): FormRepository {
    if (getEnv().FORMS_DATA_SOURCE === 'api') {
      throw new Error('FORMS_DATA_SOURCE=api depende da integração com a api-presencia');
    }
    return new MockFormRepository();
  },

  tenantResolver(): HostTenantResolver {
    const env = getEnv();
    const customDomains = env.FORMS_DATA_SOURCE === 'mock' ? mockCustomDomains : {};
    return new HostTenantResolver(env.FORMS_PLATFORM_HOSTS.split(','), customDomains);
  },

  sessionCodec(): FormSessionCodec {
    return new FormSessionCodec(Buffer.from(getEnv().FORMS_SESSION_SECRET, 'base64'));
  },
};
```

- [ ] **Step 3: Verificação e commit**

Run: `npx vitest run src/api/infrastructure`
Expected: PASS.

```bash
git add src/api/infrastructure/tenant src/api/infrastructure/repositories
git commit -m "feat(infra): resolucao do tenant pelo host e repositorio local de formularios"
```

---

### Task 6: View models de pergunta e brand

**Files:**

- Create: `src/api/presentation/form/QuestionViewModel.ts`, `src/api/presentation/brand/BrandViewModel.ts`
- Test: `src/api/presentation/form/QuestionViewModel.test.ts`, `src/api/presentation/brand/BrandViewModel.test.ts`

**Interfaces:**

- Consumes: `Question`, `AnswerValue`, `InputFormat` (Task 2); `toRawAnswer` (Task 3); `Brand` (Task 2).
- Produces:
  - `OptionViewModel = { id: string; label: string; description?: string }`
  - `QuestionViewModel = { id; type; title; description?; required; format?; placeholder?; options?; label?; policyUrl?; hint?; value?: string | string[]; error?: string; canGoBack: boolean; isLast: boolean }`
  - `toQuestionViewModel(question: Question, ctx: { index: number; total: number; value?: string | string[]; error?: string }): QuestionViewModel`
  - `displayValue(question: Question, stored: AnswerValue | undefined): string | string[] | undefined`
  - `formatPhoneDisplay(e164: string): string`
  - `BrandViewModel = { tenantId: string; name: string; domain: string; logo?: { url: string; alt: string }; cssVars: Record<string, string> }`
  - `toBrandViewModel(brand: Brand | null): BrandViewModel`, `isHexColor(v: string): boolean`, `contrastRatio(a: string, b: string): number`, `pickOnColor(background: string): '#000000' | '#ffffff'`, `DEFAULT_BRAND: Brand`

- [ ] **Step 1: Testes**

`src/api/presentation/form/QuestionViewModel.test.ts`:

```ts
import type { Question } from '@/api/domain/form/Form';
import { displayValue, formatPhoneDisplay, toQuestionViewModel } from './QuestionViewModel';

const checkbox: Question = {
  id: 'q_canais',
  type: 'checkbox',
  title: 'Canais',
  required: true,
  maxSelected: 3,
  contactField: undefined,
  options: [{ id: 'a', label: 'A' }],
};

describe('toQuestionViewModel', () => {
  it('não expõe regras nem contactField, só dica e navegação', () => {
    const vm = toQuestionViewModel(checkbox, { index: 0, total: 3 });
    expect(vm).toEqual({
      id: 'q_canais',
      type: 'checkbox',
      title: 'Canais',
      required: true,
      options: [{ id: 'a', label: 'A' }],
      hint: 'Escolha até 3.',
      canGoBack: false,
      isLast: false,
    });
    expect(vm).not.toHaveProperty('maxSelected');
    expect(vm).not.toHaveProperty('contactField');
  });

  it('dicas de seleção', () => {
    expect(
      toQuestionViewModel({ ...checkbox, minSelected: 2, maxSelected: undefined }, { index: 1, total: 2 }).hint,
    ).toBe('Escolha pelo menos 2.');
    expect(toQuestionViewModel({ ...checkbox, minSelected: 2, maxSelected: 3 }, { index: 1, total: 2 }).hint).toBe(
      'Escolha de 2 a 3.',
    );
  });

  it('última pergunta e voltar', () => {
    const vm = toQuestionViewModel(checkbox, { index: 2, total: 3, value: ['a'], error: 'Erro' });
    expect(vm).toMatchObject({ canGoBack: true, isLast: true, value: ['a'], error: 'Erro' });
  });

  it('input leva formato e placeholder; toggle leva rótulo e política', () => {
    expect(
      toQuestionViewModel(
        {
          id: 'q',
          type: 'input',
          format: 'email',
          title: 't',
          required: true,
          placeholder: 'p',
          contactField: 'email',
        },
        { index: 0, total: 1 },
      ),
    ).toMatchObject({ format: 'email', placeholder: 'p' });
    expect(
      toQuestionViewModel(
        {
          id: 'q',
          type: 'toggle',
          title: 't',
          required: true,
          label: 'Aceito',
          mustBeTrue: true,
          policyUrl: 'https://x',
        },
        { index: 0, total: 1 },
      ),
    ).toMatchObject({ label: 'Aceito', policyUrl: 'https://x' });
  });
});

describe('displayValue', () => {
  it('telefone gravado aparece formatado', () => {
    const phone: Question = { id: 'q', type: 'input', format: 'phone', title: 't', required: true };
    expect(displayValue(phone, '+5511987654321')).toBe('(11) 98765-4321');
    expect(formatPhoneDisplay('+552134567890')).toBe('(21) 3456-7890');
  });

  it('outros valores passam pelo formato bruto', () => {
    const q: Question = { id: 'q', type: 'input', format: 'number', title: 't', required: true };
    expect(displayValue(q, 12.5)).toBe('12.5');
    expect(displayValue(q, undefined)).toBeUndefined();
  });
});
```

`src/api/presentation/brand/BrandViewModel.test.ts`:

```ts
import type { Brand } from '@/api/domain/form/Brand';
import { DEFAULT_BRAND, contrastRatio, isHexColor, pickOnColor, toBrandViewModel } from './BrandViewModel';

describe('cores', () => {
  it('isHexColor', () => {
    expect(isHexColor('#0f766e')).toBe(true);
    expect(isHexColor('#FFF')).toBe(false);
    expect(isHexColor('red')).toBe(false);
  });

  it('contraste e cor sobre o primário', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(pickOnColor('#0f766e')).toBe('#ffffff');
    expect(pickOnColor('#fde047')).toBe('#000000');
  });
});

describe('toBrandViewModel', () => {
  const brand: Brand = {
    tenantId: 't',
    name: 'Clínica',
    domain: 'https://clinica.com',
    logo: { url: 'https://cdn.clinica.com/logo.png', alt: 'Clínica' },
    theme: {
      colors: {
        primary: '#0f766e',
        primaryLight: 'invalida',
        primaryDark: '#115e59',
        accent: '#0d9488',
        success: '#16a34a',
        successLight: '#dcfce7',
      },
    },
  };

  it('gera variáveis --brand-* com fallback por cor inválida', () => {
    const vm = toBrandViewModel(brand);
    expect(vm.cssVars).toEqual({
      '--brand-primary': '#0f766e',
      '--brand-primary-light': DEFAULT_BRAND.theme.colors.primaryLight,
      '--brand-primary-dark': '#115e59',
      '--brand-accent': '#0d9488',
      '--brand-success': '#16a34a',
      '--brand-success-light': '#dcfce7',
      '--brand-on-primary': '#ffffff',
    });
    expect(vm.logo).toEqual({ url: 'https://cdn.clinica.com/logo.png', alt: 'Clínica' });
  });

  it('descarta logo com URL insegura e usa o brand padrão quando não há brand', () => {
    expect(toBrandViewModel({ ...brand, logo: { url: 'javascript:alert(1)', alt: 'x' } }).logo).toBeUndefined();
    expect(toBrandViewModel({ ...brand, domain: 'javascript:x' }).domain).toBe(DEFAULT_BRAND.domain);
    expect(toBrandViewModel(null).name).toBe('Presencia');
  });
});
```

Run: `npx vitest run src/api/presentation`
Expected: FAIL.

- [ ] **Step 2: Implementação**

`src/api/presentation/form/QuestionViewModel.ts`:

```ts
import 'server-only';
import type { AnswerValue, InputFormat, Question } from '@/api/domain/form/Form';
import { toRawAnswer } from '@/api/domain/form/validation/validateAnswer';

export interface OptionViewModel {
  id: string;
  label: string;
  description?: string;
}

/** Tudo o que o navegador recebe de uma pergunta. Regras de validação nunca saem do servidor. */
export interface QuestionViewModel {
  id: string;
  type: Question['type'];
  title: string;
  description?: string;
  required: boolean;
  format?: InputFormat;
  placeholder?: string;
  options?: OptionViewModel[];
  label?: string;
  policyUrl?: string;
  hint?: string;
  value?: string | string[];
  error?: string;
  canGoBack: boolean;
  isLast: boolean;
}

export function formatPhoneDisplay(e164: string): string {
  const digits = e164.replace(/^\+55/, '');
  const ddd = digits.slice(0, 2);
  const number = digits.slice(2);
  const split = number.length === 9 ? 5 : 4;
  return `(${ddd}) ${number.slice(0, split)}-${number.slice(split)}`;
}

export function displayValue(question: Question, stored: AnswerValue | undefined): string | string[] | undefined {
  if (question.type === 'input' && question.format === 'phone' && typeof stored === 'string') {
    return formatPhoneDisplay(stored);
  }
  return toRawAnswer(stored);
}

function selectionHint(min?: number, max?: number): string | undefined {
  if (min && max) return `Escolha de ${min} a ${max}.`;
  if (max) return `Escolha até ${max}.`;
  if (min && min > 1) return `Escolha pelo menos ${min}.`;
  return undefined;
}

function strip<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}

export function toQuestionViewModel(
  question: Question,
  ctx: { index: number; total: number; value?: string | string[]; error?: string },
): QuestionViewModel {
  const base = {
    id: question.id,
    type: question.type,
    title: question.title,
    description: question.description,
    required: question.required,
    value: ctx.value,
    error: ctx.error,
    canGoBack: ctx.index > 0,
    isLast: ctx.index === ctx.total - 1,
  };
  const options = 'options' in question ? question.options.map((o) => strip({ ...o })) : undefined;
  switch (question.type) {
    case 'input':
      return strip({ ...base, format: question.format, placeholder: question.placeholder });
    case 'card':
    case 'dropdown':
      return strip({ ...base, options });
    case 'checkbox':
      return strip({ ...base, options, hint: selectionHint(question.minSelected, question.maxSelected) });
    case 'toggle':
      return strip({ ...base, label: question.label, policyUrl: question.policyUrl });
  }
}
```

`src/api/presentation/brand/BrandViewModel.ts`:

```ts
import 'server-only';
import type { Brand, BrandThemeColors } from '@/api/domain/form/Brand';

export interface BrandViewModel {
  tenantId: string;
  name: string;
  domain: string;
  logo?: { url: string; alt: string };
  cssVars: Record<string, string>;
}

export const DEFAULT_BRAND: Brand = {
  tenantId: 'tenant-presencia',
  name: 'Presencia',
  domain: 'https://presencia.com.br',
  logo: { url: '/brand/presencia-logo.png', alt: 'Presencia' },
  theme: {
    colors: {
      primary: '#f26a10',
      primaryLight: '#fff5ed',
      primaryDark: '#c2410c',
      accent: '#f26a10',
      success: '#16a34a',
      successLight: '#dcfce7',
    },
  },
};

export function isHexColor(value: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(value);
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Preto ou branco, o que tiver mais contraste sobre a cor de fundo. */
export function pickOnColor(background: string): '#000000' | '#ffffff' {
  return contrastRatio(background, '#000000') >= contrastRatio(background, '#ffffff') ? '#000000' : '#ffffff';
}

function safeUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('/') && !url.startsWith('//')) return url;
  return /^https:\/\//i.test(url) ? url : undefined;
}

export function toBrandViewModel(brand: Brand | null): BrandViewModel {
  const source = brand ?? DEFAULT_BRAND;
  const colors = {} as BrandThemeColors;
  for (const key of Object.keys(DEFAULT_BRAND.theme.colors) as (keyof BrandThemeColors)[]) {
    const value = source.theme.colors[key];
    colors[key] = isHexColor(value) ? value : DEFAULT_BRAND.theme.colors[key];
  }
  const logoUrl = safeUrl(source.logo?.url);
  return {
    tenantId: source.tenantId,
    name: source.name,
    domain: safeUrl(source.domain) ?? DEFAULT_BRAND.domain,
    logo: logoUrl ? { url: logoUrl, alt: source.logo?.alt || source.name } : undefined,
    cssVars: {
      '--brand-primary': colors.primary,
      '--brand-primary-light': colors.primaryLight,
      '--brand-primary-dark': colors.primaryDark,
      '--brand-accent': colors.accent,
      '--brand-success': colors.success,
      '--brand-success-light': colors.successLight,
      '--brand-on-primary': pickOnColor(colors.primary),
    },
  };
}
```

Remova a propriedade `logo: undefined` do objeto quando não houver logo (o teste usa `toBeUndefined`, então tanto ausente quanto `undefined` passam).

- [ ] **Step 3: Verificação e commit**

Run: `npx vitest run src/api/presentation`
Expected: PASS.

```bash
git add src/api/presentation
git commit -m "feat(apresentacao): view models de pergunta e brand com contraste"
```

---

### Task 7: Casos de uso

**Files:**

- Create: `src/api/application/form/common.ts`, `getFormPage.ts`, `answerQuestion.ts`, `goBack.ts`, `getEnding.ts`
- Test: `src/api/application/form/useCases.test.ts`

**Interfaces:**

- Consumes: tudo das Tasks 2 a 6.
- Produces:
  - `FormDeps = { repo: FormRepository; codec: FormSessionCodec }`
  - `StepOutcome = { kind: 'continue'; token: string } | { kind: 'done' }`
  - `RESTART_NOTICE`, `TOO_LONG_MESSAGE`, `TOO_MANY_ATTEMPTS_MESSAGE` (strings)
  - `loadForm(repo, formId, scope, allowClosed): Promise<Form>` (lança `FormNotFoundError`)
  - `getFormPage(deps, input: { formId: string; scope: HostScope; token?: string; now: number }): Promise<FormPage>`, com `FormPage = { status: 'open'; formId; brand: BrandViewModel; intro: FormIntro; question: QuestionViewModel; notice?: string; ticket: string } | { status: 'closed'; formId; brand: BrandViewModel; intro: FormIntro }`
  - `answerQuestion(deps, input: AnswerInput): Promise<StepOutcome>`, com `AnswerInput = { formId: string; scope: HostScope; token?: string; questionId: string; raw: RawAnswer; honeypot: string; ticket?: string; userAgent?: string; utm?: Record<string, string>; referrer?: string; now: number }`
  - `goBack(deps, input: { formId: string; scope: HostScope; token?: string; now: number }): Promise<StepOutcome>`
  - `getEnding(deps, input: { formId: string; scope: HostScope }): Promise<{ brand: BrandViewModel; intro: FormIntro; ending: FormEnding }>`

**Regras que os testes fixam:** a resposta só é aplicada se `questionId` for a pergunta atual segundo o token; token ausente cria sessão nova sem aviso, token inválido ou de versão antiga cria sessão nova com `RESTART_NOTICE` e não aplica a resposta; na última pergunta válida, o envio acontece no mesmo passo (revalida tudo, confere campo-armadilha, tempo mínimo contado do ticket e tentativas, grava com o nonce); campo-armadilha preenchido ou tempo menor que 3s finge sucesso sem gravar; estouro do cookie devolve `TOO_LONG_MESSAGE` na pergunta e mantém a sessão.

- [ ] **Step 1: Testes**

`src/api/application/form/useCases.test.ts`:

```ts
import type { Form } from '@/api/domain/form/Form';
import { FormNotFoundError } from '@/api/domain/form/errors';
import { MockFormRepository, mockSubmissions } from '@/api/infrastructure/repositories/mock/MockFormRepository';
import { FormSessionCodec } from '@/api/infrastructure/session/FormSessionCodec';
import { answerQuestion } from './answerQuestion';
import { RESTART_NOTICE, TOO_LONG_MESSAGE, TOO_MANY_ATTEMPTS_MESSAGE, type FormDeps } from './common';
import { getEnding } from './getEnding';
import { getFormPage } from './getFormPage';
import { goBack } from './goBack';

const codec = new FormSessionCodec(Buffer.alloc(32, 3));
const platform = { mode: 'platform' as const };
const T0 = 1_790_000_000_000;

class TestRepo extends MockFormRepository {
  constructor(private readonly override?: (form: Form) => Form) {
    super();
  }
  async findById(id: string) {
    const form = await super.findById(id);
    return form && this.override ? this.override(form) : form;
  }
}

function deps(override?: (form: Form) => Form): FormDeps {
  return { repo: new TestRepo(override), codec };
}

const oneQuestion = (form: Form): Form => ({ ...form, questions: [form.questions[0]] });

async function answer(
  d: FormDeps,
  token: string | undefined,
  questionId: string,
  raw: string | string[] | undefined,
  extra = {},
) {
  return answerQuestion(d, {
    formId: 'diag2026',
    scope: platform,
    token,
    questionId,
    raw,
    honeypot: '',
    ticket: codec.issueTicket('diag2026', T0),
    now: T0 + 60_000,
    ...extra,
  });
}

function session(token: string) {
  return codec.decode(token, 'diag2026', T0 + 60_000)!;
}

beforeEach(() => mockSubmissions().clear());

describe('getFormPage', () => {
  it('sem sessão mostra a primeira pergunta e emite ticket', async () => {
    const page = await getFormPage(deps(), { formId: 'diag2026', scope: platform, now: T0 });
    expect(page.status).toBe('open');
    if (page.status !== 'open') return;
    expect(page.question.id).toBe('q_nome');
    expect(page.brand.name).toBe('Presencia');
    expect(codec.readTicket(page.ticket, 'diag2026', T0)).toBe(T0);
    expect(page.notice).toBeUndefined();
  });

  it('retoma na pergunta da sessão e mostra erro e valor do flash', async () => {
    const d = deps();
    const first = await answer(d, undefined, 'q_nome', 'Ana');
    const second = await answer(d, first.kind === 'continue' ? first.token : '', 'q_email', 'ana@');
    const token = second.kind === 'continue' ? second.token : '';
    const page = await getFormPage(d, { formId: 'diag2026', scope: platform, token, now: T0 + 60_000 });
    expect(page.status === 'open' && page.question).toMatchObject({ id: 'q_email', value: 'ana@', canGoBack: true });
    expect(page.status === 'open' && page.question.error).toContain('e-mail');
  });

  it('token inválido recomeça com aviso', async () => {
    const page = await getFormPage(deps(), { formId: 'diag2026', scope: platform, token: 'lixo', now: T0 });
    expect(page.status === 'open' && page.notice).toBe(RESTART_NOTICE);
  });

  it('closed mostra aviso; draft, outro tenant e host desconhecido dão not-found', async () => {
    expect((await getFormPage(deps(), { formId: 'fech2026', scope: platform, now: T0 })).status).toBe('closed');
    await expect(
      getFormPage(
        deps((f) => ({ ...f, status: 'draft' })),
        { formId: 'diag2026', scope: platform, now: T0 },
      ),
    ).rejects.toBeInstanceOf(FormNotFoundError);
    await expect(
      getFormPage(deps(), { formId: 'diag2026', scope: { mode: 'tenant', tenantId: 'tenant-demo' }, now: T0 }),
    ).rejects.toBeInstanceOf(FormNotFoundError);
    await expect(
      getFormPage(deps(), { formId: 'diag2026', scope: { mode: 'unknown' }, now: T0 }),
    ).rejects.toBeInstanceOf(FormNotFoundError);
    await expect(getFormPage(deps(), { formId: 'naoexis1', scope: platform, now: T0 })).rejects.toBeInstanceOf(
      FormNotFoundError,
    );
  });
});

describe('answerQuestion', () => {
  it('valida no servidor e avança', async () => {
    const out = await answer(deps(), undefined, 'q_nome', '  Ana ');
    expect(out.kind).toBe('continue');
    const s = session(out.kind === 'continue' ? out.token : '');
    expect(s).toMatchObject({ currentIndex: 1, answers: { q_nome: 'Ana' } });
  });

  it('resposta inválida não avança e grava o erro no flash', async () => {
    const out = await answer(deps(), undefined, 'q_nome', '');
    const s = session(out.kind === 'continue' ? out.token : '');
    expect(s.currentIndex).toBe(0);
    expect(s.flash).toEqual({ questionId: 'q_nome', value: '', error: 'Esta pergunta é obrigatória.' });
  });

  it('id de pergunta que não é a atual (clique duplo ou duas abas) não aplica nem avança', async () => {
    const d = deps();
    const first = await answer(d, undefined, 'q_nome', 'Ana');
    const token = first.kind === 'continue' ? first.token : '';
    const repeat = await answer(d, token, 'q_nome', 'Outra');
    const s = session(repeat.kind === 'continue' ? repeat.token : '');
    expect(s).toMatchObject({ currentIndex: 1, answers: { q_nome: 'Ana' } });
    expect(s.flash).toBeUndefined();
  });

  it('não dá para pular pergunta obrigatória mandando o id de uma pergunta à frente', async () => {
    const out = await answer(deps(), undefined, 'q_lgpd', 'on');
    const s = session(out.kind === 'continue' ? out.token : '');
    expect(s).toMatchObject({ currentIndex: 0, answers: {} });
  });

  it('token adulterado ou de versão antiga recomeça com aviso e não aplica a resposta', async () => {
    const out = await answer(deps(), 'lixo', 'q_nome', 'Ana');
    expect(session(out.kind === 'continue' ? out.token : '')).toMatchObject({
      currentIndex: 0,
      answers: {},
      flash: { questionId: 'q_nome', notice: RESTART_NOTICE },
    });
    const v1 = await answer(deps(), undefined, 'q_nome', 'Ana');
    const bumped = deps((f) => ({ ...f, version: 2 }));
    const out2 = await answer(bumped, v1.kind === 'continue' ? v1.token : '', 'q_email', 'ana@empresa.com');
    expect(session(out2.kind === 'continue' ? out2.token : '')).toMatchObject({ formVersion: 2, currentIndex: 0 });
  });

  it('estouro do cookie mantém a sessão com mensagem de resposta longa', async () => {
    const d = deps((f) => ({
      ...f,
      questions: Array.from({ length: 5 }, (_, i) => ({
        id: `q${i}`,
        type: 'input' as const,
        format: 'long_text' as const,
        title: 't',
        required: true,
      })),
    }));
    let token: string | undefined;
    let s = undefined as ReturnType<typeof session> | undefined;
    for (let i = 0; i < 4; i++) {
      const out = await answer(d, token, `q${i}`, 'ç'.repeat(1000));
      token = out.kind === 'continue' ? out.token : token;
      s = session(token!);
      if (s.flash?.error) break;
    }
    expect(s!.flash?.error).toBe(TOO_LONG_MESSAGE);
    expect(Object.keys(s!.answers).length).toBe(s!.currentIndex);
  });

  it('última pergunta envia, revalidando tudo, com nonce', async () => {
    const d = deps(oneQuestion);
    const out = await answer(d, undefined, 'q_nome', 'Ana', {
      userAgent: 'UA',
      utm: { utm_source: 'ig' },
      referrer: 'https://ig.com',
    });
    expect(out).toEqual({ kind: 'done' });
    const [saved] = [...mockSubmissions().values()];
    expect(saved).toMatchObject({
      formId: 'diag2026',
      tenantId: 'tenant-presencia',
      formVersion: 1,
      answers: { q_nome: 'Ana' },
      meta: { userAgent: 'UA', utm: { utm_source: 'ig' }, referrer: 'https://ig.com' },
    });
    expect(saved.nonce).toBeTruthy();
  });

  it('formulário de uma pergunta conta o tempo mínimo desde a renderização (ticket)', async () => {
    const d = deps(oneQuestion);
    const quick = await answer(d, undefined, 'q_nome', 'Ana', { ticket: codec.issueTicket('diag2026', T0 + 59_000) });
    expect(quick).toEqual({ kind: 'done' });
    expect(mockSubmissions().size).toBe(0);
    const fine = await answer(d, undefined, 'q_nome', 'Ana', { ticket: codec.issueTicket('diag2026', T0 + 50_000) });
    expect(fine).toEqual({ kind: 'done' });
    expect(mockSubmissions().size).toBe(1);
  });

  it('campo-armadilha preenchido finge sucesso e não grava', async () => {
    const out = await answer(deps(oneQuestion), undefined, 'q_nome', 'Ana', { honeypot: 'http://spam' });
    expect(out).toEqual({ kind: 'done' });
    expect(mockSubmissions().size).toBe(0);
  });

  it('reenvio com o mesmo token não duplica', async () => {
    const d = deps((f) => ({ ...f, questions: [f.questions[0], f.questions[f.questions.length - 1]] }));
    const first = await answer(d, undefined, 'q_nome', 'Ana');
    const token = first.kind === 'continue' ? first.token : '';
    await answer(d, token, 'q_lgpd', 'on');
    await answer(d, token, 'q_lgpd', 'on');
    expect(mockSubmissions().size).toBe(1);
  });

  it('mais de 5 tentativas de envio bloqueia', async () => {
    const d = deps((f) => ({ ...f, questions: [f.questions[0], f.questions[f.questions.length - 1]] }));
    const first = await answer(d, undefined, 'q_nome', 'Ana');
    let token = first.kind === 'continue' ? first.token : '';
    for (let i = 0; i < 5; i++) {
      const out = await answer(d, token, 'q_lgpd', '');
      token = out.kind === 'continue' ? out.token : token;
    }
    const out = await answer(d, token, 'q_lgpd', 'on');
    expect(session(out.kind === 'continue' ? out.token : '').flash?.error).toBe(TOO_MANY_ATTEMPTS_MESSAGE);
    expect(mockSubmissions().size).toBe(0);
  });
});

describe('goBack e getEnding', () => {
  it('voltar preserva a resposta anterior', async () => {
    const d = deps();
    const first = await answer(d, undefined, 'q_nome', 'Ana');
    const back = await goBack(d, {
      formId: 'diag2026',
      scope: platform,
      token: first.kind === 'continue' ? first.token : '',
      now: T0 + 60_000,
    });
    const token = back.kind === 'continue' ? back.token : '';
    const page = await getFormPage(d, { formId: 'diag2026', scope: platform, token, now: T0 + 60_000 });
    expect(page.status === 'open' && page.question).toMatchObject({ id: 'q_nome', value: 'Ana' });
  });

  it('getEnding devolve a tela final', async () => {
    const out = await getEnding(deps(), { formId: 'diag2026', scope: platform });
    expect(out.ending.title).toBe('Recebemos suas respostas!');
  });
});
```

Run: `npx vitest run src/api/application`
Expected: FAIL.

- [ ] **Step 2: Implementação**

`src/api/application/form/common.ts`:

```ts
import 'server-only';
import { randomUUID } from 'node:crypto';
import type { Form } from '@/api/domain/form/Form';
import { isValidFormId } from '@/api/domain/form/Form';
import type { FormRepository } from '@/api/domain/form/FormRepository';
import type { FormSession } from '@/api/domain/form/FormSession';
import type { HostScope } from '@/api/domain/form/HostScope';
import { FormNotFoundError, SessionTooLargeError } from '@/api/domain/form/errors';
import type { FormSessionCodec } from '@/api/infrastructure/session/FormSessionCodec';

export interface FormDeps {
  repo: FormRepository;
  codec: FormSessionCodec;
}

export type StepOutcome = { kind: 'continue'; token: string } | { kind: 'done' };

export const RESTART_NOTICE = 'Sua sessão expirou ou o formulário foi atualizado. Vamos recomeçar.';
export const TOO_LONG_MESSAGE = 'Suas respostas ficaram longas demais. Tente resumir esta.';
export const TOO_MANY_ATTEMPTS_MESSAGE = 'Muitas tentativas de envio. Recarregue a página e tente de novo mais tarde.';

export async function loadForm(
  repo: FormRepository,
  formId: string,
  scope: HostScope,
  allowClosed: boolean,
): Promise<Form> {
  if (!isValidFormId(formId) || scope.mode === 'unknown') throw new FormNotFoundError();
  const form = await repo.findById(formId);
  if (!form || form.questions.length === 0) throw new FormNotFoundError();
  if (scope.mode === 'tenant' && form.tenantId !== scope.tenantId) throw new FormNotFoundError();
  if (form.status === 'draft') throw new FormNotFoundError();
  if (form.status === 'closed' && !allowClosed) throw new FormNotFoundError();
  return form;
}

export function newSession(
  form: Form,
  startedAt: number,
  extra: { utm?: Record<string, string>; referrer?: string } = {},
): FormSession {
  return {
    formId: form.id,
    tenantId: form.tenantId,
    formVersion: form.version,
    currentIndex: 0,
    answers: {},
    startedAt,
    submitAttempts: 0,
    nonce: randomUUID(),
    ...(extra.utm && Object.keys(extra.utm).length ? { utm: extra.utm } : {}),
    ...(extra.referrer ? { referrer: extra.referrer } : {}),
  };
}

/** Sessão válida e da versão atual, ou null. */
export function readSession(deps: FormDeps, form: Form, token: string | undefined, now: number): FormSession | null {
  const session = deps.codec.decode(token, form.id, now);
  return session && session.formVersion === form.version ? session : null;
}

/** Grava a sessão; se o flash estourar o cookie, tenta de novo sem o valor digitado. */
export function encodeSession(deps: FormDeps, session: FormSession, now: number): string {
  try {
    return deps.codec.encode(session, now);
  } catch (error) {
    if (!(error instanceof SessionTooLargeError) || !session.flash?.value) throw error;
    const { value: _value, ...flash } = session.flash;
    return deps.codec.encode({ ...session, flash }, now);
  }
}
```

`src/api/application/form/getFormPage.ts`:

```ts
import 'server-only';
import type { FormIntro } from '@/api/domain/form/Form';
import type { HostScope } from '@/api/domain/form/HostScope';
import { toBrandViewModel, type BrandViewModel } from '@/api/presentation/brand/BrandViewModel';
import { displayValue, toQuestionViewModel, type QuestionViewModel } from '@/api/presentation/form/QuestionViewModel';
import { RESTART_NOTICE, loadForm, readSession, type FormDeps } from './common';

export type FormPage =
  | {
      status: 'open';
      formId: string;
      brand: BrandViewModel;
      intro: FormIntro;
      question: QuestionViewModel;
      notice?: string;
      ticket: string;
    }
  | { status: 'closed'; formId: string; brand: BrandViewModel; intro: FormIntro };

export async function getFormPage(
  deps: FormDeps,
  input: { formId: string; scope: HostScope; token?: string; now: number },
): Promise<FormPage> {
  const form = await loadForm(deps.repo, input.formId, input.scope, true);
  const brand = toBrandViewModel(await deps.repo.findBrand(form.tenantId));
  if (form.status === 'closed') return { status: 'closed', formId: form.id, brand, intro: form.intro };

  const session = readSession(deps, form, input.token, input.now);
  const index = session ? Math.min(session.currentIndex, form.questions.length - 1) : 0;
  const question = form.questions[index];
  const flash = session?.flash?.questionId === question.id ? session.flash : undefined;
  const value = flash?.value ?? displayValue(question, session?.answers[question.id]);
  const notice = !session && input.token ? RESTART_NOTICE : flash?.notice;

  return {
    status: 'open',
    formId: form.id,
    brand,
    intro: form.intro,
    question: toQuestionViewModel(question, { index, total: form.questions.length, value, error: flash?.error }),
    ...(notice ? { notice } : {}),
    ticket: deps.codec.issueTicket(form.id, input.now),
  };
}
```

`src/api/application/form/answerQuestion.ts`:

```ts
import 'server-only';
import type { Form } from '@/api/domain/form/Form';
import { MAX_SUBMIT_ATTEMPTS, MIN_FILL_TIME_MS, type FormSession } from '@/api/domain/form/FormSession';
import type { HostScope } from '@/api/domain/form/HostScope';
import { SessionTooLargeError } from '@/api/domain/form/errors';
import { toRawAnswer, validateAnswer, type RawAnswer } from '@/api/domain/form/validation/validateAnswer';
import {
  RESTART_NOTICE,
  TOO_LONG_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
  encodeSession,
  loadForm,
  newSession,
  readSession,
  type FormDeps,
  type StepOutcome,
} from './common';

export interface AnswerInput {
  formId: string;
  scope: HostScope;
  token?: string;
  questionId: string;
  raw: RawAnswer;
  honeypot: string;
  ticket?: string;
  userAgent?: string;
  utm?: Record<string, string>;
  referrer?: string;
  now: number;
}

function flashValue(raw: RawAnswer): string | string[] | undefined {
  return raw;
}

export async function answerQuestion(deps: FormDeps, input: AnswerInput): Promise<StepOutcome> {
  const form = await loadForm(deps.repo, input.formId, input.scope, false);
  let session = readSession(deps, form, input.token, input.now);

  if (!session) {
    const startedAt = deps.codec.readTicket(input.ticket, form.id, input.now) ?? input.now;
    session = newSession(form, startedAt, { utm: input.utm, referrer: input.referrer });
    if (input.token) {
      session.flash = { questionId: form.questions[0].id, notice: RESTART_NOTICE };
      return { kind: 'continue', token: encodeSession(deps, session, input.now) };
    }
  }

  const current = form.questions[session.currentIndex];
  if (!current || current.id !== input.questionId) {
    // Dessincronia (clique duplo, outra aba, pergunta forjada): não aplica, só reexibe a atual.
    session.flash = undefined;
    return { kind: 'continue', token: encodeSession(deps, session, input.now) };
  }

  const result = validateAnswer(current, input.raw);
  if (!result.ok) {
    session.flash = { questionId: current.id, value: flashValue(input.raw) ?? '', error: result.message };
    return { kind: 'continue', token: encodeSession(deps, session, input.now) };
  }

  const previous = session.answers[current.id];
  if (result.value === undefined) delete session.answers[current.id];
  else session.answers[current.id] = result.value;
  session.flash = undefined;

  if (session.currentIndex === form.questions.length - 1) {
    return submit(deps, form, session, input);
  }

  session.currentIndex += 1;
  try {
    return { kind: 'continue', token: deps.codec.encode(session, input.now) };
  } catch (error) {
    if (!(error instanceof SessionTooLargeError)) throw error;
    session.currentIndex -= 1;
    if (previous === undefined) delete session.answers[current.id];
    else session.answers[current.id] = previous;
    session.flash = { questionId: current.id, error: TOO_LONG_MESSAGE };
    return { kind: 'continue', token: encodeSession(deps, session, input.now) };
  }
}

async function submit(deps: FormDeps, form: Form, session: FormSession, input: AnswerInput): Promise<StepOutcome> {
  session.submitAttempts += 1;
  if (session.submitAttempts > MAX_SUBMIT_ATTEMPTS) {
    session.flash = { questionId: form.questions[session.currentIndex].id, error: TOO_MANY_ATTEMPTS_MESSAGE };
    return { kind: 'continue', token: encodeSession(deps, session, input.now) };
  }

  // Robôs: finge sucesso para não ensinar o que foi detectado.
  if (input.honeypot.trim() !== '' || input.now - session.startedAt < MIN_FILL_TIME_MS) return { kind: 'done' };

  for (let i = 0; i < form.questions.length; i++) {
    const question = form.questions[i];
    const check = validateAnswer(question, toRawAnswer(session.answers[question.id]));
    if (!check.ok) {
      session.currentIndex = i;
      session.flash = { questionId: question.id, error: check.message };
      return { kind: 'continue', token: encodeSession(deps, session, input.now) };
    }
  }

  await deps.repo.saveSubmission({
    formId: form.id,
    tenantId: form.tenantId,
    formVersion: form.version,
    nonce: session.nonce,
    answers: session.answers,
    submittedAt: new Date(input.now).toISOString(),
    meta: {
      ...(input.userAgent ? { userAgent: input.userAgent.slice(0, 300) } : {}),
      ...(session.referrer ? { referrer: session.referrer } : {}),
      ...(session.utm ? { utm: session.utm } : {}),
    },
  });
  return { kind: 'done' };
}
```

Na tentativa em que o limite é ultrapassado, `submitAttempts` passa de 5 e a sessão é regravada com o erro; a resposta da tentativa não é gravada. No teste de "mais de 5 tentativas", as 5 primeiras chegam com a resposta inválida (o toggle vazio falha na validação antes do `submit`), então incremente `submitAttempts` também quando a última pergunta falha na validação: no ramo `if (!result.ok)`, antes de montar o flash, acrescente:

```ts
if (session.currentIndex === form.questions.length - 1) session.submitAttempts += 1;
```

`src/api/application/form/goBack.ts`:

```ts
import 'server-only';
import type { HostScope } from '@/api/domain/form/HostScope';
import {
  RESTART_NOTICE,
  encodeSession,
  loadForm,
  newSession,
  readSession,
  type FormDeps,
  type StepOutcome,
} from './common';

export async function goBack(
  deps: FormDeps,
  input: { formId: string; scope: HostScope; token?: string; now: number },
): Promise<StepOutcome> {
  const form = await loadForm(deps.repo, input.formId, input.scope, false);
  let session = readSession(deps, form, input.token, input.now);
  if (!session) {
    session = newSession(form, input.now);
    if (input.token) session.flash = { questionId: form.questions[0].id, notice: RESTART_NOTICE };
  } else {
    session.currentIndex = Math.max(0, session.currentIndex - 1);
    session.flash = undefined;
  }
  return { kind: 'continue', token: encodeSession(deps, session, input.now) };
}
```

`src/api/application/form/getEnding.ts`:

```ts
import 'server-only';
import type { FormEnding, FormIntro } from '@/api/domain/form/Form';
import type { HostScope } from '@/api/domain/form/HostScope';
import { toBrandViewModel, type BrandViewModel } from '@/api/presentation/brand/BrandViewModel';
import { loadForm, type FormDeps } from './common';

export async function getEnding(
  deps: FormDeps,
  input: { formId: string; scope: HostScope },
): Promise<{ brand: BrandViewModel; intro: FormIntro; ending: FormEnding }> {
  const form = await loadForm(deps.repo, input.formId, input.scope, true);
  const brand = toBrandViewModel(await deps.repo.findBrand(form.tenantId));
  const redirectUrl =
    form.ending.redirectUrl && /^https:\/\//i.test(form.ending.redirectUrl) ? form.ending.redirectUrl : undefined;
  return { brand, intro: form.intro, ending: { ...form.ending, redirectUrl } };
}
```

- [ ] **Step 3: Verificação e commit**

Run: `npx vitest run src/api/application`
Expected: PASS. Se o teste de estouro do cookie terminar sem `TOO_LONG_MESSAGE`, aumente a repetição do caractere no teste (o limite real é `MAX_TOKEN_LENGTH`), sem mudar o código.

Run: `npm test`
Expected: toda a suíte passa.

```bash
git add src/api/application
git commit -m "feat(aplicacao): casos de uso de pagina, resposta, envio e voltar"
```

---

### Task 8: Server Actions

**Files:**

- Create: `src/actions/_lib/request.ts`, `src/actions/forms.ts`
- Test: `src/actions/_lib/request.test.ts`, `src/actions/forms.test.ts`

**Interfaces:**

- Consumes: `answerQuestion`, `goBack` (Task 7); `RepositoryFactory` (Task 5); `sessionCookieName`, `SESSION_TTL_MS` (Task 2); `FormNotFoundError`; `isValidFormId`.
- Produces:
  - `readRawAnswer(formData: FormData): RawAnswer`; `readUtm(formData: FormData): Record<string, string>`; `readText(formData: FormData, key: string, max: number): string | undefined`; `UTM_KEYS`
  - Server Actions (`'use server'`): `answerQuestionAction(formId: string, formData: FormData): Promise<void>` e `goBackAction(formId: string): Promise<void>`. Ambas terminam em `redirect`: `/{formId}` para continuar, `/{formId}/obrigado` quando enviado, `/{formId}?erro=1` em falha inesperada; `notFound()` para formulário inexistente.
  - Campos esperados no `FormData`: `questionId`, `value` (um ou vários), `website` (campo-armadilha), `ticket`, `referrer`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`.

- [ ] **Step 1: Testes**

`src/actions/_lib/request.test.ts`:

```ts
import { readRawAnswer, readText, readUtm } from './request';

function fd(entries: [string, string][]): FormData {
  const data = new FormData();
  for (const [k, v] of entries) data.append(k, v);
  return data;
}

describe('request helpers', () => {
  it('readRawAnswer: nenhum, um ou vários valores', () => {
    expect(readRawAnswer(fd([]))).toBeUndefined();
    expect(readRawAnswer(fd([['value', 'a']]))).toBe('a');
    expect(
      readRawAnswer(
        fd([
          ['value', 'a'],
          ['value', 'b'],
        ]),
      ),
    ).toEqual(['a', 'b']);
  });

  it('readUtm aceita só chaves conhecidas e corta o tamanho', () => {
    expect(
      readUtm(
        fd([
          ['utm_source', 'x'.repeat(200)],
          ['utm_evil', 'y'],
          ['utm_medium', ''],
        ]),
      ),
    ).toEqual({
      utm_source: 'x'.repeat(100),
    });
  });

  it('readText corta e ignora vazio', () => {
    expect(readText(fd([['referrer', 'abc']]), 'referrer', 2)).toBe('ab');
    expect(readText(fd([['referrer', '  ']]), 'referrer', 10)).toBeUndefined();
  });
});
```

`src/actions/forms.test.ts`:

```ts
const { cookieStore, headerStore, answerMock } = vi.hoisted(() => ({
  cookieStore: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
  headerStore: new Map<string, string>([
    ['host', 'localhost:3000'],
    ['user-agent', 'UA'],
  ]),
  answerMock: vi.fn(),
}));

vi.mock('next/headers', () => ({
  cookies: async () => cookieStore,
  headers: async () => ({ get: (k: string) => headerStore.get(k) ?? null }),
}));

vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw Object.assign(new Error('NEXT_REDIRECT'), { url });
  },
  notFound: () => {
    throw Object.assign(new Error('NEXT_NOT_FOUND'), { notFound: true });
  },
  unstable_rethrow: (error: unknown) => {
    if (error instanceof Error && (error.message === 'NEXT_REDIRECT' || error.message === 'NEXT_NOT_FOUND'))
      throw error;
  },
}));

vi.mock('@/api/application/form/answerQuestion', () => ({ answerQuestion: (...a: unknown[]) => answerMock(...a) }));
vi.mock('@/api/application/form/goBack', () => ({ goBack: vi.fn(async () => ({ kind: 'continue', token: 'tk' })) }));

import { FormNotFoundError } from '@/api/domain/form/errors';
import { answerQuestionAction, goBackAction } from './forms';

process.env.FORMS_SESSION_SECRET = Buffer.alloc(32, 9).toString('base64');

function form(entries: [string, string][]): FormData {
  const data = new FormData();
  for (const [k, v] of entries) data.append(k, v);
  return data;
}

async function run(fn: () => Promise<void>) {
  try {
    await fn();
  } catch (error) {
    return error as Error & { url?: string; notFound?: boolean };
  }
  throw new Error('a action deveria redirecionar');
}

beforeEach(() => {
  vi.clearAllMocks();
  cookieStore.get.mockReturnValue({ value: 'old' });
});

describe('answerQuestionAction', () => {
  it('continua: grava o cookie restrito ao formulário e volta para a página', async () => {
    answerMock.mockResolvedValue({ kind: 'continue', token: 'novo' });
    const error = await run(() =>
      answerQuestionAction(
        'diag2026',
        form([
          ['questionId', 'q_nome'],
          ['value', 'Ana'],
        ]),
      ),
    );
    expect(error.url).toBe('/diag2026');
    expect(cookieStore.set).toHaveBeenCalledWith(
      'fs_diag2026',
      'novo',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/diag2026', maxAge: 7200 }),
    );
    expect(answerMock.mock.calls[0][1]).toMatchObject({
      formId: 'diag2026',
      scope: { mode: 'platform' },
      token: 'old',
      questionId: 'q_nome',
      raw: 'Ana',
      honeypot: '',
      userAgent: 'UA',
    });
  });

  it('enviado: apaga o cookie e vai para obrigado', async () => {
    answerMock.mockResolvedValue({ kind: 'done' });
    const error = await run(() => answerQuestionAction('diag2026', form([['questionId', 'q_nome']])));
    expect(error.url).toBe('/diag2026/obrigado');
    expect(cookieStore.delete).toHaveBeenCalledWith({ name: 'fs_diag2026', path: '/diag2026' });
  });

  it('formulário inexistente ou id inválido dá not-found', async () => {
    answerMock.mockRejectedValue(new FormNotFoundError());
    expect((await run(() => answerQuestionAction('diag2026', form([])))).notFound).toBe(true);
    expect((await run(() => answerQuestionAction('../x', form([])))).notFound).toBe(true);
  });

  it('falha inesperada: mensagem genérica, detalhe só no log', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    answerMock.mockRejectedValue(new Error('segredo interno'));
    const error = await run(() => answerQuestionAction('diag2026', form([['questionId', 'q']])));
    expect(error.url).toBe('/diag2026?erro=1');
    expect(error.url).not.toContain('segredo');
    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/^\[forms\] falha na action [0-9a-f-]{36}$/),
      expect.any(Error),
    );
    log.mockRestore();
  });
});

describe('goBackAction', () => {
  it('grava o cookie e volta para a página', async () => {
    const error = await run(() => goBackAction('diag2026'));
    expect(error.url).toBe('/diag2026');
    expect(cookieStore.set).toHaveBeenCalledWith('fs_diag2026', 'tk', expect.objectContaining({ path: '/diag2026' }));
  });
});
```

Run: `npx vitest run src/actions`
Expected: FAIL.

- [ ] **Step 2: Implementação**

`src/actions/_lib/request.ts`:

```ts
import 'server-only';
import type { RawAnswer } from '@/api/domain/form/validation/validateAnswer';

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

export function readRawAnswer(formData: FormData): RawAnswer {
  const values = formData.getAll('value').filter((v): v is string => typeof v === 'string');
  if (values.length === 0) return undefined;
  return values.length === 1 ? values[0] : values;
}

export function readText(formData: FormData, key: string, max: number): string | undefined {
  const value = formData.get(key);
  if (typeof value !== 'string' || value.trim() === '') return undefined;
  return value.trim().slice(0, max);
}

/** UTMs são metadados não confiáveis: só chaves conhecidas e valores curtos. */
export function readUtm(formData: FormData): Record<string, string> {
  const utm: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const value = readText(formData, key, 100);
    if (value) utm[key] = value;
  }
  return utm;
}
```

`src/actions/forms.ts`:

```ts
'use server';

import { randomUUID } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { notFound, redirect, unstable_rethrow } from 'next/navigation';
import { answerQuestion } from '@/api/application/form/answerQuestion';
import type { FormDeps, StepOutcome } from '@/api/application/form/common';
import { goBack } from '@/api/application/form/goBack';
import { isValidFormId } from '@/api/domain/form/Form';
import { SESSION_TTL_MS, sessionCookieName } from '@/api/domain/form/FormSession';
import type { HostScope } from '@/api/domain/form/HostScope';
import { FormNotFoundError } from '@/api/domain/form/errors';
import { RepositoryFactory } from '@/api/infrastructure/repositories/RepositoryFactory';
import { readRawAnswer, readText, readUtm } from './_lib/request';

interface StepContext {
  deps: FormDeps;
  scope: HostScope;
  token?: string;
  userAgent?: string;
}

async function runStep(formId: string, step: (ctx: StepContext) => Promise<StepOutcome>): Promise<void> {
  if (!isValidFormId(formId)) notFound();
  try {
    const headerStore = await headers();
    const cookieStore = await cookies();
    const cookieName = sessionCookieName(formId);
    const outcome = await step({
      deps: { repo: RepositoryFactory.forms(), codec: RepositoryFactory.sessionCodec() },
      scope: RepositoryFactory.tenantResolver().resolve(headerStore.get('host')),
      token: cookieStore.get(cookieName)?.value,
      userAgent: headerStore.get('user-agent') ?? undefined,
    });
    if (outcome.kind === 'done') {
      cookieStore.delete({ name: cookieName, path: `/${formId}` });
      redirect(`/${formId}/obrigado`);
    }
    cookieStore.set(cookieName, outcome.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: `/${formId}`,
      maxAge: SESSION_TTL_MS / 1000,
    });
    redirect(`/${formId}`);
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof FormNotFoundError) notFound();
    console.error(`[forms] falha na action ${randomUUID()}`, error);
    redirect(`/${formId}?erro=1`);
  }
}

export async function answerQuestionAction(formId: string, formData: FormData): Promise<void> {
  await runStep(formId, (ctx) =>
    answerQuestion(ctx.deps, {
      formId,
      scope: ctx.scope,
      token: ctx.token,
      questionId: readText(formData, 'questionId', 100) ?? '',
      raw: readRawAnswer(formData),
      honeypot: typeof formData.get('website') === 'string' ? String(formData.get('website')) : '',
      ticket: readText(formData, 'ticket', 500),
      userAgent: ctx.userAgent,
      utm: readUtm(formData),
      referrer: readText(formData, 'referrer', 300),
      now: Date.now(),
    }),
  );
}

export async function goBackAction(formId: string): Promise<void> {
  await runStep(formId, (ctx) => goBack(ctx.deps, { formId, scope: ctx.scope, token: ctx.token, now: Date.now() }));
}
```

- [ ] **Step 3: Verificação e commit**

Run: `npx vitest run src/actions && npm run lint`
Expected: PASS.

```bash
git add src/actions
git commit -m "feat(actions): server actions de resposta e voltar com cookie e redirecionamento"
```

---

### Task 9: Interface

**Files:**

- Create: `src/lib/_components/BrandTheme.tsx`, `BrandLogo.tsx`, `FormShell.tsx`
- Create: `src/app/[formId]/page.tsx`, `src/app/[formId]/_components/FormRunner.tsx`, `QuestionField.tsx`, `SubmitButton.tsx`, `ClosedNotice.tsx`, `fields/InputField.tsx`, `fields/CardField.tsx`, `fields/CheckboxField.tsx`, `fields/DropdownField.tsx`, `fields/ToggleField.tsx`
- Create: `src/app/[formId]/_utils/phoneMask.ts`
- Create: `src/app/[formId]/obrigado/page.tsx`, `src/app/[formId]/obrigado/_components/AutoRedirect.tsx`
- Test: `src/app/[formId]/_utils/phoneMask.test.ts`, `src/app/[formId]/_components/FormRunner.test.tsx`

**Interfaces:**

- Consumes: `getFormPage`, `getEnding` (Task 7); `answerQuestionAction`, `goBackAction` (Task 8); `RepositoryFactory` (Task 5); `sessionCookieName` (Task 2); `FormNotFoundError`; `QuestionViewModel`, `BrandViewModel` (Task 6); `cn` (Task 1).
- Produces: `formatPhoneInput(value: string): string`; componentes `BrandTheme({ brand, children })`, `BrandLogo({ name, logo, domain, size })`, `FormShell({ brand, intro, children })`, `FormRunner({ formId, question, notice, genericError, ticket, referrer, utm })`.

O `FormRunner` usa `<form action={answerQuestionAction.bind(null, formId)}>`. Como as actions sempre redirecionam para a página, o mesmo `<form>` funciona sem JavaScript (envio normal) e com JavaScript (navegação sem recarregar). A animação troca pela chave `question.id`.

- [ ] **Step 1: Testes**

`src/app/[formId]/_utils/phoneMask.test.ts`:

```ts
import { formatPhoneInput } from './phoneMask';

describe('formatPhoneInput', () => {
  it.each([
    ['11', '(11'],
    ['119876', '(11) 9876'],
    ['11987654321', '(11) 98765-4321'],
    ['1134567890', '(11) 3456-7890'],
    ['(11) 98765-43219', '(11) 98765-4321'],
    ['', ''],
  ])('%s vira %s', (raw, expected) => {
    expect(formatPhoneInput(raw)).toBe(expected);
  });
});
```

`src/app/[formId]/_components/FormRunner.test.tsx`:

```tsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/actions/forms', () => ({ answerQuestionAction: vi.fn(), goBackAction: vi.fn() }));
vi.mock('framer-motion', () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
  motion: { div: ({ children, ...props }: React.ComponentProps<'div'>) => <div {...props}>{children}</div> },
}));

import { FormRunner } from './FormRunner';

const base = { formId: 'diag2026', ticket: 'tk', referrer: 'https://ig.com', utm: { utm_source: 'ig' } };

describe('FormRunner', () => {
  beforeAll(() => {
    HTMLFormElement.prototype.requestSubmit = vi.fn();
  });

  it('input: foco no campo, campos ocultos e erro anunciado', () => {
    render(
      <FormRunner
        {...base}
        question={{
          id: 'q_email',
          type: 'input',
          format: 'email',
          title: 'Qual é o seu e-mail?',
          required: true,
          value: 'ana@',
          error: 'Digite um e-mail válido.',
          canGoBack: true,
          isLast: false,
        }}
      />,
    );
    const input = screen.getByLabelText('Qual é o seu e-mail?');
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveValue('ana@');
    expect(screen.getByRole('alert')).toHaveTextContent('Digite um e-mail válido.');
    const container = document.querySelector('form')!;
    expect(container.querySelector('input[name="questionId"]')).toHaveValue('q_email');
    expect(container.querySelector('input[name="ticket"]')).toHaveValue('tk');
    expect(container.querySelector('input[name="utm_source"]')).toHaveValue('ig');
    expect(container.querySelector('input[name="website"]')).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('button', { name: /voltar/i })).toBeInTheDocument();
    expect(screen.queryByText(/de \d+/)).not.toBeInTheDocument();
  });

  it('telefone aplica máscara', async () => {
    render(
      <FormRunner
        {...base}
        question={{
          id: 'q',
          type: 'input',
          format: 'phone',
          title: 'WhatsApp',
          required: true,
          canGoBack: false,
          isLast: false,
        }}
      />,
    );
    const input = screen.getByLabelText('WhatsApp');
    await userEvent.type(input, '11987654321');
    expect(input).toHaveValue('(11) 98765-4321');
    expect(screen.queryByRole('button', { name: /voltar/i })).not.toBeInTheDocument();
  });

  it('card: tecla B escolhe a segunda opção e envia', async () => {
    render(
      <FormRunner
        {...base}
        question={{
          id: 'q',
          type: 'card',
          title: 'Segmento',
          required: true,
          options: [
            { id: 'salao', label: 'Salão' },
            { id: 'clinica', label: 'Clínica' },
          ],
          canGoBack: false,
          isLast: false,
        }}
      />,
    );
    await userEvent.keyboard('b');
    expect(screen.getByRole('radio', { name: /clínica/i })).toBeChecked();
    expect(HTMLFormElement.prototype.requestSubmit).toHaveBeenCalled();
  });

  it('última pergunta mostra Enviar e o aviso aparece', () => {
    render(
      <FormRunner
        {...base}
        notice="Vamos recomeçar."
        question={{
          id: 'q',
          type: 'toggle',
          title: 'Aceite',
          label: 'Aceito',
          required: true,
          canGoBack: false,
          isLast: true,
        }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Aceito' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Vamos recomeçar.');
  });
});
```

Run: `npx vitest run src/app`
Expected: FAIL.

- [ ] **Step 2: Componentes compartilhados**

`src/lib/_components/BrandTheme.tsx`:

```tsx
import type { BrandViewModel } from '@/api/presentation/brand/BrandViewModel';

/** Aplica as cores do brand do tenant, no padrão do payments-agendaflow. */
export function BrandTheme({ brand, children }: { brand: BrandViewModel; children: React.ReactNode }) {
  return (
    <div data-brand={brand.tenantId} style={brand.cssVars as React.CSSProperties} className="min-h-dvh">
      {children}
    </div>
  );
}
```

`src/lib/_components/BrandLogo.tsx`:

```tsx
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
```

`src/lib/_components/FormShell.tsx` (layout de duas colunas do login do `web-presencia`):

```tsx
import type { FormIntro } from '@/api/domain/form/Form';
import type { BrandViewModel } from '@/api/presentation/brand/BrandViewModel';
import { BrandLogo } from './BrandLogo';
import { BrandTheme } from './BrandTheme';

export function FormShell({
  brand,
  intro,
  children,
}: {
  brand: BrandViewModel;
  intro: FormIntro;
  children: React.ReactNode;
}) {
  const year = new Date().getFullYear();
  return (
    <BrandTheme brand={brand}>
      <div className="flex min-h-dvh flex-col md:flex-row">
        <aside className="bg-background hidden w-full flex-col justify-center p-8 md:sticky md:top-0 md:flex md:h-dvh md:w-1/2 md:p-12 lg:p-16">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
            <div className="mb-12">
              <BrandLogo name={brand.name} domain={brand.domain} logo={brand.logo} size="md" />
            </div>
            <h1 className="text-foreground text-3xl font-bold tracking-tight">{intro.title}</h1>
            <p className="text-muted-foreground mt-4 text-lg">{intro.tagline}</p>
            <div className="text-muted-foreground mt-auto flex flex-col gap-1 pt-12 text-sm">
              <span>
                © {year} {brand.name}
              </span>
              <span>Feito com Presencia</span>
            </div>
          </div>
        </aside>
        <main className="shadow-card bg-card flex w-full flex-1 items-center justify-center rounded-t-2xl p-8 md:w-1/2 md:rounded-t-none md:rounded-l-2xl md:p-12 lg:p-16">
          <div className="w-full max-w-md">
            <div className="mb-8 flex flex-col items-center gap-2 text-center md:hidden">
              <BrandLogo name={brand.name} domain={brand.domain} logo={brand.logo} size="sm" />
              <p className="text-foreground font-semibold">{intro.title}</p>
            </div>
            {children}
          </div>
        </main>
      </div>
    </BrandTheme>
  );
}
```

- [ ] **Step 3: Campos e runner**

`src/app/[formId]/_utils/phoneMask.ts`:

```ts
/** Máscara visual de telefone brasileiro; a normalização de verdade é feita no servidor. */
export function formatPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2);
  if (rest.length <= 4) return `(${ddd}) ${rest}`;
  const split = digits.length === 11 ? 5 : 4;
  return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
}
```

`src/app/[formId]/_components/SubmitButton.tsx`:

```tsx
'use client';

import { useFormStatus } from 'react-dom';

export function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="bg-brand text-on-brand hover:bg-brand-dark focus-visible:ring-brand rounded-card px-6 py-3 font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
    >
      {pending ? 'Enviando...' : label}
    </button>
  );
}
```

`src/app/[formId]/_components/fields/InputField.tsx`:

```tsx
'use client';

import { useState } from 'react';
import type { InputFormat } from '@/api/domain/form/Form';
import { formatPhoneInput } from '../../_utils/phoneMask';

const TYPES: Record<
  InputFormat,
  { type: string; inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']; autoComplete?: string }
> = {
  short_text: { type: 'text' },
  long_text: { type: 'text' },
  email: { type: 'email', inputMode: 'email', autoComplete: 'email' },
  phone: { type: 'tel', inputMode: 'tel', autoComplete: 'tel' },
  number: { type: 'text', inputMode: 'decimal' },
  date: { type: 'date' },
};

const fieldClass =
  'border-border focus:border-brand focus:ring-brand/30 w-full rounded-card border bg-transparent px-4 py-3 text-lg outline-none focus:ring-2';

export function InputField({
  id,
  format,
  placeholder,
  defaultValue,
  describedBy,
}: {
  id: string;
  format: InputFormat;
  placeholder?: string;
  defaultValue?: string;
  describedBy?: string;
}) {
  const [value, setValue] = useState(format === 'phone' ? formatPhoneInput(defaultValue ?? '') : (defaultValue ?? ''));

  if (format === 'long_text') {
    return (
      <textarea
        id={id}
        name="value"
        rows={4}
        autoFocus
        maxLength={1000}
        placeholder={placeholder}
        defaultValue={defaultValue}
        aria-describedby={describedBy}
        className={fieldClass}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
      />
    );
  }

  const config = TYPES[format];
  return (
    <input
      id={id}
      name="value"
      autoFocus
      type={config.type}
      inputMode={config.inputMode}
      autoComplete={config.autoComplete}
      placeholder={placeholder}
      aria-describedby={describedBy}
      className={fieldClass}
      value={value}
      onChange={(event) => setValue(format === 'phone' ? formatPhoneInput(event.target.value) : event.target.value)}
    />
  );
}
```

`src/app/[formId]/_components/fields/CardField.tsx`:

```tsx
'use client';

import { useEffect, useRef } from 'react';
import type { OptionViewModel } from '@/api/presentation/form/QuestionViewModel';
import { cn } from '@/lib/_utils/cn';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function CardField({ options, defaultValue }: { options: OptionViewModel[]; defaultValue?: string }) {
  const groupRef = useRef<HTMLDivElement>(null);

  function choose(index: number) {
    const radio = groupRef.current?.querySelectorAll<HTMLInputElement>('input[type="radio"]')[index];
    if (!radio) return;
    radio.checked = true;
    radio.form?.requestSubmit();
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement && event.target.type !== 'radio') return;
      const index = LETTERS.indexOf(event.key.toUpperCase());
      if (index >= 0 && index < options.length) choose(index);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div ref={groupRef} role="radiogroup" className="flex flex-col gap-3">
      {options.map((option, index) => (
        <label
          key={option.id}
          className={cn(
            'border-border hover:border-brand has-[:checked]:border-brand has-[:checked]:bg-brand-light rounded-card flex cursor-pointer items-center gap-3 border px-4 py-3 transition-colors',
          )}
        >
          <input
            type="radio"
            name="value"
            value={option.id}
            defaultChecked={defaultValue === option.id}
            autoFocus={index === 0}
            className="sr-only"
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
          />
          <span className="border-border text-muted-foreground flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-sm font-semibold">
            {LETTERS[index]}
          </span>
          <span>
            <span className="block font-medium">{option.label}</span>
            {option.description ? (
              <span className="text-muted-foreground block text-sm">{option.description}</span>
            ) : null}
          </span>
        </label>
      ))}
    </div>
  );
}
```

`src/app/[formId]/_components/fields/CheckboxField.tsx`:

```tsx
import type { OptionViewModel } from '@/api/presentation/form/QuestionViewModel';

export function CheckboxField({ options, defaultValue }: { options: OptionViewModel[]; defaultValue?: string[] }) {
  return (
    <div className="flex flex-col gap-3">
      {options.map((option, index) => (
        <label
          key={option.id}
          className="border-border hover:border-brand has-[:checked]:border-brand has-[:checked]:bg-brand-light rounded-card flex cursor-pointer items-center gap-3 border px-4 py-3 transition-colors"
        >
          <input
            type="checkbox"
            name="value"
            value={option.id}
            autoFocus={index === 0}
            defaultChecked={defaultValue?.includes(option.id)}
            className="accent-brand h-5 w-5"
          />
          <span>
            <span className="block font-medium">{option.label}</span>
            {option.description ? (
              <span className="text-muted-foreground block text-sm">{option.description}</span>
            ) : null}
          </span>
        </label>
      ))}
    </div>
  );
}
```

`src/app/[formId]/_components/fields/DropdownField.tsx`:

```tsx
'use client';

import { useEffect, useState } from 'react';
import type { OptionViewModel } from '@/api/presentation/form/QuestionViewModel';

export function DropdownField({
  id,
  options,
  defaultValue,
  describedBy,
}: {
  id: string;
  options: OptionViewModel[];
  defaultValue?: string;
  describedBy?: string;
}) {
  const [filter, setFilter] = useState('');
  const [enhanced, setEnhanced] = useState(false);
  useEffect(() => setEnhanced(true), []);
  const visible = options.filter(
    (o) => o.id === defaultValue || o.label.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  return (
    <div className="flex flex-col gap-3">
      {enhanced && options.length > 6 ? (
        <input
          type="search"
          aria-label="Buscar opção"
          placeholder="Buscar..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="border-border rounded-card border px-4 py-2"
        />
      ) : null}
      <select
        id={id}
        name="value"
        autoFocus
        defaultValue={defaultValue ?? ''}
        aria-describedby={describedBy}
        className="border-border focus:border-brand rounded-card w-full border bg-transparent px-4 py-3 text-lg"
      >
        <option value="">Selecione</option>
        {visible.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
```

`src/app/[formId]/_components/fields/ToggleField.tsx`:

```tsx
'use client';

import { useState } from 'react';

export function ToggleField({
  label,
  policyUrl,
  defaultValue,
}: {
  label: string;
  policyUrl?: string;
  defaultValue?: string;
}) {
  const [on, setOn] = useState(defaultValue === 'on');
  return (
    <div className="flex flex-col gap-3">
      <label className="flex cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          role="switch"
          name="value"
          value="on"
          autoFocus
          checked={on}
          aria-checked={on}
          onChange={(e) => setOn(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="peer-checked:bg-brand bg-border peer-focus-visible:ring-brand relative h-7 w-12 rounded-full transition-colors peer-focus-visible:ring-2 after:absolute after:top-1 after:left-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5"
        />
        <span className="font-medium">{label}</span>
      </label>
      {policyUrl ? (
        <a href={policyUrl} target="_blank" rel="noopener noreferrer" className="text-brand-dark text-sm underline">
          Ler a política de privacidade
        </a>
      ) : null}
    </div>
  );
}
```

`src/app/[formId]/_components/QuestionField.tsx`:

```tsx
import type { QuestionViewModel } from '@/api/presentation/form/QuestionViewModel';
import { CardField } from './fields/CardField';
import { CheckboxField } from './fields/CheckboxField';
import { DropdownField } from './fields/DropdownField';
import { InputField } from './fields/InputField';
import { ToggleField } from './fields/ToggleField';

const single = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const multiple = (value: string | string[] | undefined) => (Array.isArray(value) ? value : value ? [value] : []);

export function QuestionField({
  question,
  fieldId,
  describedBy,
}: {
  question: QuestionViewModel;
  fieldId: string;
  describedBy?: string;
}) {
  switch (question.type) {
    case 'input':
      return (
        <InputField
          id={fieldId}
          format={question.format ?? 'short_text'}
          placeholder={question.placeholder}
          defaultValue={single(question.value)}
          describedBy={describedBy}
        />
      );
    case 'card':
      return <CardField options={question.options ?? []} defaultValue={single(question.value)} />;
    case 'checkbox':
      return <CheckboxField options={question.options ?? []} defaultValue={multiple(question.value)} />;
    case 'dropdown':
      return (
        <DropdownField
          id={fieldId}
          options={question.options ?? []}
          defaultValue={single(question.value)}
          describedBy={describedBy}
        />
      );
    case 'toggle':
      return (
        <ToggleField
          label={question.label ?? ''}
          policyUrl={question.policyUrl}
          defaultValue={single(question.value)}
        />
      );
  }
}
```

`src/app/[formId]/_components/FormRunner.tsx`:

```tsx
'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { answerQuestionAction, goBackAction } from '@/actions/forms';
import type { QuestionViewModel } from '@/api/presentation/form/QuestionViewModel';
import { QuestionField } from './QuestionField';
import { SubmitButton } from './SubmitButton';

interface FormRunnerProps {
  formId: string;
  question: QuestionViewModel;
  notice?: string;
  genericError?: boolean;
  ticket: string;
  referrer?: string;
  utm: Record<string, string>;
}

export function FormRunner({ formId, question, notice, genericError, ticket, referrer, utm }: FormRunnerProps) {
  const fieldId = `field-${question.id}`;
  const errorId = `error-${question.id}`;
  const hintId = `hint-${question.id}`;
  const describedBy =
    [question.error ? errorId : null, question.hint ? hintId : null].filter(Boolean).join(' ') || undefined;
  const labelledByTitle = question.type === 'input' || question.type === 'dropdown';

  return (
    <div className="flex flex-col gap-6">
      {notice ? (
        <p role="status" className="bg-brand-light text-foreground rounded-card px-4 py-3 text-sm">
          {notice}
        </p>
      ) : null}
      {genericError ? (
        <p role="alert" className="text-destructive text-sm">
          Não foi possível continuar. Tente de novo.
        </p>
      ) : null}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={question.id}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -24 }}
          transition={{ duration: 0.25 }}
        >
          <form action={answerQuestionAction.bind(null, formId)} className="flex flex-col gap-5" noValidate>
            <input type="hidden" name="questionId" value={question.id} />
            <input type="hidden" name="ticket" value={ticket} />
            {referrer ? <input type="hidden" name="referrer" value={referrer} /> : null}
            {Object.entries(utm).map(([key, value]) => (
              <input key={key} type="hidden" name={key} value={value} />
            ))}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="website">Não preencha este campo</label>
              <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
            </div>

            <div>
              {labelledByTitle ? (
                <label htmlFor={fieldId} className="text-foreground block text-2xl font-semibold">
                  {question.title}
                </label>
              ) : (
                <h2 className="text-foreground text-2xl font-semibold">{question.title}</h2>
              )}
              {question.description ? <p className="text-muted-foreground mt-2">{question.description}</p> : null}
              {question.hint ? (
                <p id={hintId} className="text-muted-foreground mt-1 text-sm">
                  {question.hint}
                </p>
              ) : null}
            </div>

            <QuestionField question={question} fieldId={fieldId} describedBy={describedBy} />

            <p id={errorId} role="alert" aria-live="assertive" className="text-destructive min-h-5 text-sm">
              {question.error ?? ''}
            </p>

            <div className="flex items-center gap-4">
              <SubmitButton label={question.isLast ? 'Enviar' : 'OK'} />
              {question.type === 'input' && question.format !== 'long_text' ? (
                <span className="text-muted-foreground hidden text-sm md:inline">pressione Enter</span>
              ) : null}
            </div>
          </form>

          {question.canGoBack ? (
            <form action={goBackAction.bind(null, formId)} className="mt-4">
              <button type="submit" className="text-muted-foreground hover:text-foreground text-sm underline">
                Voltar
              </button>
            </form>
          ) : null}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
```

O `<p role="alert">` fica sempre no DOM (vazio quando não há erro), para o leitor de tela anunciar a mensagem quando ela aparece. No teste de "última pergunta", o `getByRole('status')` pega o aviso.

`src/app/[formId]/_components/ClosedNotice.tsx`:

```tsx
export function ClosedNotice() {
  return (
    <div className="text-center">
      <h2 className="text-foreground text-2xl font-semibold">Este formulário não está mais recebendo respostas</h2>
      <p className="text-muted-foreground mt-2">Obrigado pelo interesse.</p>
    </div>
  );
}
```

- [ ] **Step 4: Páginas**

`src/app/[formId]/page.tsx`:

```tsx
import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getFormPage, type FormPage } from '@/api/application/form/getFormPage';
import { isValidFormId } from '@/api/domain/form/Form';
import { sessionCookieName } from '@/api/domain/form/FormSession';
import { FormNotFoundError } from '@/api/domain/form/errors';
import { RepositoryFactory } from '@/api/infrastructure/repositories/RepositoryFactory';
import { FormShell } from '@/lib/_components/FormShell';
import { ClosedNotice } from './_components/ClosedNotice';
import { FormRunner } from './_components/FormRunner';

export const dynamic = 'force-dynamic';

type Params = Promise<{ formId: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

async function load(formId: string): Promise<FormPage> {
  if (!isValidFormId(formId)) notFound();
  const headerStore = await headers();
  const cookieStore = await cookies();
  try {
    return await getFormPage(
      { repo: RepositoryFactory.forms(), codec: RepositoryFactory.sessionCodec() },
      {
        formId,
        scope: RepositoryFactory.tenantResolver().resolve(headerStore.get('host')),
        token: cookieStore.get(sessionCookieName(formId))?.value,
        now: Date.now(),
      },
    );
  } catch (error) {
    if (error instanceof FormNotFoundError) notFound();
    throw error;
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { formId } = await params;
  const page = await load(formId);
  return { title: `${page.intro.title} | ${page.brand.name}`, description: page.intro.tagline };
}

export default async function FormPageRoute({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { formId } = await params;
  const query = await searchParams;
  const page = await load(formId);
  const referrer = (await headers()).get('referer')?.slice(0, 300) ?? undefined;
  const utm = Object.fromEntries(
    UTM_KEYS.flatMap((key) => {
      const value = query[key];
      return typeof value === 'string' && value.trim() ? [[key, value.trim().slice(0, 100)]] : [];
    }),
  );

  return (
    <FormShell brand={page.brand} intro={page.intro}>
      {page.status === 'closed' ? (
        <ClosedNotice />
      ) : (
        <FormRunner
          formId={page.formId}
          question={page.question}
          notice={page.notice}
          genericError={query.erro === '1'}
          ticket={page.ticket}
          referrer={referrer}
          utm={utm}
        />
      )}
    </FormShell>
  );
}
```

`src/app/[formId]/obrigado/_components/AutoRedirect.tsx`:

```tsx
'use client';

import { useEffect } from 'react';

export function AutoRedirect({ url }: { url: string }) {
  useEffect(() => {
    const timer = setTimeout(() => window.location.assign(url), 5000);
    return () => clearTimeout(timer);
  }, [url]);
  return (
    <p className="text-muted-foreground mt-6 text-sm">
      Você será redirecionado em instantes.{' '}
      <a href={url} className="text-brand-dark underline">
        Ir agora
      </a>
    </p>
  );
}
```

`src/app/[formId]/obrigado/page.tsx`:

```tsx
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getEnding } from '@/api/application/form/getEnding';
import { isValidFormId } from '@/api/domain/form/Form';
import { FormNotFoundError } from '@/api/domain/form/errors';
import { RepositoryFactory } from '@/api/infrastructure/repositories/RepositoryFactory';
import { FormShell } from '@/lib/_components/FormShell';
import { AutoRedirect } from './_components/AutoRedirect';

export const dynamic = 'force-dynamic';

export default async function ThankYouPage({ params }: { params: Promise<{ formId: string }> }) {
  const { formId } = await params;
  if (!isValidFormId(formId)) notFound();
  const scope = RepositoryFactory.tenantResolver().resolve((await headers()).get('host'));
  let data;
  try {
    data = await getEnding(
      { repo: RepositoryFactory.forms(), codec: RepositoryFactory.sessionCodec() },
      { formId, scope },
    );
  } catch (error) {
    if (error instanceof FormNotFoundError) notFound();
    throw error;
  }
  return (
    <FormShell brand={data.brand} intro={data.intro}>
      <div className="text-center">
        <h2 className="text-foreground text-2xl font-semibold">{data.ending.title}</h2>
        {data.ending.description ? <p className="text-muted-foreground mt-2">{data.ending.description}</p> : null}
        {data.ending.redirectUrl ? <AutoRedirect url={data.ending.redirectUrl} /> : null}
      </div>
    </FormShell>
  );
}
```

- [ ] **Step 5: Verificação e commit**

Run: `npx vitest run src/app`
Expected: PASS.

Run: `npm test && npm run lint && npm run format:check && FORMS_SESSION_SECRET=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY= npm run build`
Expected: tudo passa. Não suba o servidor de desenvolvimento para validar visualmente; a validação visual é feita pelo usuário.

```bash
git add src/lib/_components src/app
git commit -m "feat(ui): layout de duas colunas com brand e runner de uma pergunta por tela"
```
