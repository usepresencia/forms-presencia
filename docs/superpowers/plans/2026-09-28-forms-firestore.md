# Formulários no Firestore (forms-presencia) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O forms-presencia passa a servir os formulários cadastrados no admin (Firestore `forms/{id}`), grava cada resposta em `forms/{id}/responses/{nonce}` com um retrato legível, e guarda a sessão em até 3 cookies para comportar 50 perguntas.

**Architecture:** O domínio ganha o schema do conteúdo (o mesmo do admin, com os mesmos casos de teste) e a montagem do retrato da resposta. A infraestrutura ganha o `FirestoreFormRepository`, que valida o documento ao ler e converte o prazo vencido em `closed`, e é escolhido por `FORMS_DATA_SOURCE=firestore`. A camada de actions passa a ler e gravar a sessão em pedaços de cookie; o codec continua gerando um token único.

**Tech Stack:** Next.js 16.3.6, React 19, zod 3, firebase-admin (novo), Vitest 4, tsx (novo, só para o seed).

**Spec:** `web-admin-console/docs/superpowers/specs/2026-09-28-forms-admin-firestore-design.md` (a spec cobre os dois repos e fica no admin). O plano do admin está em `web-admin-console/docs/superpowers/plans/2026-09-28-forms-admin-firestore.md`.

## Global Constraints

- Branch nova `feat/forms-firestore`, criada a partir de `feat/seo` (que já contém o PR #1 e o PR #2).
- Coleções: `forms` e `forms/{id}/responses`. O id do documento de resposta é o nonce.
- Status: `draft`, `published`, `closed`. `published` com `closesAt` vencido é tratado como `closed`.
- Ids: formulário `[a-z0-9]{8}`; pergunta `q_` + 6 `[a-z0-9]`; opção `o_` + 6 `[a-z0-9]`.
- Limites: 1 a 50 perguntas; 1 a 20 opções; título até 200; frase e descrição até 500; rótulo de opção e placeholder até 120.
- Marca: sempre a Presencia padrão (`findBrand` devolve `null`, e o `toBrandViewModel` já cai no `DEFAULT_BRAND`).
- Sessão: pedaços de até 3.800 caracteres em `fs_{id}`, `fs_{id}_1` e `fs_{id}_2`; teto do token 11.400.
- Estilo do repo: 2 espaços, aspas simples, largura 120. Commits só com cabeçalho conventional commits, até 100 caracteres, sem assinatura de IA. Nenhum caractere travessão em código, textos ou commits.
- A tela nunca mostra o erro real do servidor; falhas passam pelo handler genérico que já existe.
- Verificação de cada tarefa: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run format:check`. A última roda também `FORMS_SESSION_SECRET=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY= npm run build` e `npm audit --audit-level=high` (o CI roda os dois).

## Review Focus

- Documento do Firestore editado à mão ou gravado por outra versão do admin (campo faltando, tipo errado, pergunta sem opções): not-found com log, nunca uma página quebrada. Testado na Task 1.
- Prazo vencendo enquanto a pessoa responde: o envio cai no desfecho `closed` (aviso de encerrado), sem gravar a resposta. Testado na Task 1 pela conversão e coberto pelo caso de uso que já trata `closed`.
- Reenvio do mesmo envio (clique duplo, voltar do navegador, ticket reaproveitado): o `create()` com o nonce descarta o segundo, e a pessoa vê o obrigado. Testado na Task 3.
- Um dos cookies da sessão sumindo (limite do navegador, limpeza parcial) ou sobrando de uma gravação maior anterior: sessão inválida recomeça com o aviso; pedaço sobrando é apagado ao gravar. Testado na Task 4.
- Resposta com opção que não existe mais no formulário: o retrato mostra o id bruto em vez de quebrar. Testado na Task 2.

---

## File Structure

- `src/api/domain/form/formContentSchema.ts` (novo): schema zod do conteúdo, igual ao do admin.
- `src/api/domain/form/formatPhone.ts` (novo): `formatPhoneBR`, usado pelo retrato e pela apresentação.
- `src/api/domain/form/submissionSnapshot.ts` (novo): `buildSubmissionSnapshot`.
- `src/api/domain/form/Form.ts`: `FormSubmission` ganha `items` e `contact`.
- `src/api/application/form/answerQuestion.ts`: monta o retrato antes de gravar.
- `src/api/presentation/form/QuestionViewModel.ts`: `formatPhoneDisplay` passa a usar `formatPhoneBR`.
- `src/api/infrastructure/repositories/firestore/storedForm.ts` (novo): documento do Firestore para `Form`, com status efetivo.
- `src/api/infrastructure/repositories/firestore/FirestoreFormRepository.ts` (novo).
- `src/api/infrastructure/firebase/firestore.ts` (novo): inicialização do firebase-admin.
- `src/api/infrastructure/repositories/RepositoryFactory.ts`: escolhe o Firestore com `FORMS_DATA_SOURCE=firestore`.
- `src/api/infrastructure/repositories/mock/fixtures.ts`: ids no formato novo.
- `src/api/infrastructure/session/FormSessionCodec.ts`: teto do token em 11.400.
- `src/config/env.server.ts`: `firestore` como fonte e variáveis do Firebase.
- `src/actions/_lib/sessionCookies.ts` (novo): ler, gravar e apagar a sessão em pedaços.
- `src/actions/forms.ts`, `src/app/[formId]/page.tsx`: usam os pedaços.
- `scripts/seed-firestore.ts` (novo) e `package.json` (script `seed:firestore`, dependências).
- `.env.example`: variáveis novas.

---

### Task 1: Schema do conteúdo, ids das fixtures e leitura do documento

**Files:**

- Create: `src/api/domain/form/formContentSchema.ts`, `src/api/infrastructure/repositories/firestore/storedForm.ts`
- Modify: `src/api/infrastructure/repositories/mock/fixtures.ts`, `src/api/application/form/useCases.test.ts` (ids)
- Test: `src/api/domain/form/formContentSchema.test.ts`, `src/api/infrastructure/repositories/firestore/storedForm.test.ts`

**Interfaces:**

- Produces:
  - `formContentSchema`, `FORM_LIMITS`, tipos `FormContentInput`, `FormContent` (mesmo contrato do admin)
  - `toDomainForm(id: string, data: unknown, now: number): Form | null`

Os casos de teste do schema são os mesmos do admin (`web-admin-console/src/api/domain/form/formContent.test.ts`). Caso novo num repo entra no outro.

- [ ] **Step 1: Migrar os ids das fixtures para o formato da spec**

As fixtures usam ids como `q_nome` e `salao`, que o schema recusa. Rode, a partir da raiz do repo:

```bash
perl -0pi -e '
  my %q = (q_nome=>"q_nome01", q_email=>"q_email1", q_whats=>"q_whats1", q_segmento=>"q_segm01",
           q_canais=>"q_cana01", q_equipe=>"q_equi01", q_volume=>"q_volu01", q_inicio=>"q_inic01",
           q_desafio=>"q_desa01", q_lgpd=>"q_lgpd01");
  my %o = (clinica=>"o_clinic", estetica=>"o_estet1", salao=>"o_salao1", outro=>"o_outro1",
           instagram=>"o_insta1", whatsapp=>"o_whats1", site=>"o_site01", telefone=>"o_telef1",
           solo=>"o_solo01", "2a5"=>"o_2a5001", "6a15"=>"o_6a1501", "16mais"=>"o_16mai1");
  s/\b(q_(?:nome|email|whats|segmento|canais|equipe|volume|inicio|desafio|lgpd))\b/$q{$1}/g;
  s/\x27(clinica|estetica|salao|outro|instagram|whatsapp|site|telefone|solo|2a5|6a15|16mais)\x27/"\x27$o{$1}\x27"/ge;
' src/api/infrastructure/repositories/mock/fixtures.ts src/api/application/form/useCases.test.ts
```

Run: `npm test`
Expected: PASS, o mesmo total de antes. Se algum teste de `useCases.test.ts` falhar por um id escrito de outro jeito (por exemplo dentro de um texto), ajuste esse id à mão para o novo valor da tabela acima.

- [ ] **Step 2: Write the failing tests**

`src/api/domain/form/formContentSchema.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { mockForms } from '@/api/infrastructure/repositories/mock/fixtures';
import { formContentSchema, type FormContentInput } from './formContentSchema';

const opts = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `o_op${String(i).padStart(4, '0')}`, label: `Opção ${i + 1}` }));

const allTypes: FormContentInput['questions'] = [
  { id: 'q_nome01', type: 'input', format: 'short_text', title: 'Seu nome?', required: true, contactField: 'name' },
  { id: 'q_email1', type: 'input', format: 'email', title: 'Seu e-mail?', required: true, contactField: 'email' },
  { id: 'q_segm01', type: 'card', title: 'Segmento', required: true, options: opts(3) },
  {
    id: 'q_cana01',
    type: 'checkbox',
    title: 'Canais',
    required: true,
    options: opts(4),
    minSelected: 1,
    maxSelected: 3,
  },
  { id: 'q_equi01', type: 'dropdown', title: 'Equipe', required: false, options: opts(2) },
  {
    id: 'q_lgpd01',
    type: 'toggle',
    title: 'Podemos falar com você?',
    required: true,
    label: 'Aceito receber contato',
    mustBeTrue: true,
    policyUrl: 'https://presencia.com.br/privacidade',
  },
];

function content(overrides: Partial<FormContentInput> = {}): FormContentInput {
  return {
    intro: { title: 'Diagnóstico', tagline: 'Descubra em 3 minutos.' },
    questions: [allTypes[0]],
    ending: { title: 'Recebemos suas respostas!' },
    ...overrides,
  };
}

function firstIssue(input: unknown): string {
  const result = formContentSchema.safeParse(input);
  if (result.success) throw new Error('deveria ser inválido');
  return result.error.issues[0].message;
}

const withQuestion = (question: Record<string, unknown>) =>
  content({ questions: [question as FormContentInput['questions'][number]] });

describe('formContentSchema', () => {
  it('aceita um formulário mínimo e um com os cinco tipos', () => {
    expect(formContentSchema.safeParse(content()).success).toBe(true);
    expect(formContentSchema.safeParse(content({ questions: allTypes })).success).toBe(true);
  });

  it('as fixtures locais seguem o mesmo contrato (o seed grava elas no emulador)', () => {
    for (const form of mockForms) {
      const result = formContentSchema.safeParse(form);
      expect(result.success, `${form.id}: ${result.success ? '' : result.error.issues[0].message}`).toBe(true);
    }
  });

  it('campos opcionais vazios somem do resultado', () => {
    const parsed = formContentSchema.parse(
      content({
        questions: [{ ...allTypes[0], description: '   ' }],
        ending: { title: 'Fim', description: '', redirectUrl: '' },
      }),
    );
    expect(parsed.questions[0].description).toBeUndefined();
    expect(parsed.ending.description).toBeUndefined();
    expect(parsed.ending.redirectUrl).toBeUndefined();
  });

  it.each([
    ['sem perguntas', content({ questions: [] }), 'Adicione pelo menos uma pergunta.'],
    [
      '51 perguntas',
      content({
        questions: Array.from({ length: 51 }, (_, i) => ({
          id: `q_${String(i).padStart(6, '0')}`,
          type: 'input' as const,
          format: 'short_text' as const,
          title: 'P',
          required: false,
        })),
      }),
      'Use no máximo 50 perguntas.',
    ],
    [
      'card sem opções',
      withQuestion({ id: 'q_card01', type: 'card', title: 'C', required: true, options: [] }),
      'Adicione pelo menos uma opção.',
    ],
    [
      '21 opções',
      withQuestion({ id: 'q_card01', type: 'card', title: 'C', required: true, options: opts(21) }),
      'Use no máximo 20 opções.',
    ],
    ['título vazio', withQuestion({ ...allTypes[0], title: '  ' }), 'Preencha o título da pergunta.'],
    ['id de pergunta fora do formato', withQuestion({ ...allTypes[0], id: 'nome' }), 'Id de pergunta inválido.'],
    [
      'id de pergunta repetido',
      content({ questions: [allTypes[0], { ...allTypes[1], id: 'q_nome01' }] }),
      'Id de pergunta repetido.',
    ],
    [
      'id de opção repetido',
      withQuestion({ id: 'q_card01', type: 'card', title: 'C', required: true, options: [opts(1)[0], opts(1)[0]] }),
      'Id de opção repetido.',
    ],
    [
      'mínimo maior que o máximo',
      withQuestion({ ...allTypes[3], minSelected: 3, maxSelected: 2 }),
      'O mínimo não pode passar do máximo.',
    ],
    [
      'máximo maior que o número de opções',
      withQuestion({ ...allTypes[3], minSelected: undefined, maxSelected: 5 }),
      'O máximo não pode passar do número de opções.',
    ],
    [
      'campo de contato em formato errado',
      withQuestion({ ...allTypes[0], contactField: 'email' }),
      'Esse campo de contato não combina com o formato da pergunta.',
    ],
    [
      'campo de contato repetido',
      content({ questions: [allTypes[1], { ...allTypes[1], id: 'q_email2' }] }),
      'Esse campo de contato já está em outra pergunta.',
    ],
    [
      'política sem https',
      withQuestion({ ...allTypes[5], policyUrl: 'http://x.com' }),
      'Use um link que comece com https://.',
    ],
    [
      'redirecionamento sem https',
      content({ ending: { title: 'Fim', redirectUrl: 'javascript:alert(1)' } }),
      'Use um link que comece com https://.',
    ],
    ['abertura sem título', content({ intro: { title: '', tagline: 'Frase' } }), 'Preencha o título do formulário.'],
  ])('recusa %s', (_, input, message) => {
    expect(firstIssue(input)).toBe(message);
  });
});
```

`src/api/infrastructure/repositories/firestore/storedForm.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { toDomainForm } from './storedForm';

const NOW = Date.parse('2026-09-28T15:00:00.000Z');
const ts = (iso: string) => ({ toDate: () => new Date(iso) });

const doc = (overrides: Record<string, unknown> = {}) => ({
  intro: { title: 'Diagnóstico', tagline: 'Frase' },
  questions: [{ id: 'q_nome01', type: 'input', format: 'short_text', title: 'Nome', required: true }],
  ending: { title: 'Fim' },
  status: 'published',
  version: 3,
  closesAt: null,
  tenantId: 'tenant-presencia',
  tenantName: 'Presencia',
  authorUid: 'u1',
  createdAt: ts('2026-09-01T10:00:00.000Z'),
  ...overrides,
});

describe('toDomainForm', () => {
  it('documento válido vira Form, sem os campos do admin', () => {
    expect(toDomainForm('diag2026', doc(), NOW)).toEqual({
      id: 'diag2026',
      tenantId: 'tenant-presencia',
      version: 3,
      status: 'published',
      intro: { title: 'Diagnóstico', tagline: 'Frase' },
      questions: [{ id: 'q_nome01', type: 'input', format: 'short_text', title: 'Nome', required: true }],
      ending: { title: 'Fim' },
    });
  });

  it('prazo vencido vira closed; prazo futuro continua published', () => {
    expect(toDomainForm('diag2026', doc({ closesAt: ts('2026-09-28T02:59:59.999Z') }), NOW)?.status).toBe('closed');
    expect(toDomainForm('diag2026', doc({ closesAt: ts('2026-10-01T02:59:59.999Z') }), NOW)?.status).toBe('published');
  });

  it('rascunho e encerrado mantêm o status', () => {
    expect(toDomainForm('diag2026', doc({ status: 'draft' }), NOW)?.status).toBe('draft');
    expect(toDomainForm('diag2026', doc({ status: 'closed' }), NOW)?.status).toBe('closed');
  });

  it.each([
    ['sem status', { status: undefined }],
    ['status desconhecido', { status: 'archived' }],
    ['versão inválida', { version: 0 }],
    ['sem tenant', { tenantId: '' }],
    ['prazo que não é Timestamp', { closesAt: '2026-10-01' }],
    ['conteúdo fora do schema', { questions: [] }],
  ])('documento inválido (%s) vira null', (_, overrides) => {
    expect(toDomainForm('diag2026', doc(overrides), NOW)).toBeNull();
  });

  it('dado que não é objeto vira null', () => {
    expect(toDomainForm('diag2026', undefined, NOW)).toBeNull();
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run src/api/domain/form/formContentSchema.test.ts src/api/infrastructure/repositories/firestore/storedForm.test.ts`
Expected: FAIL, `./formContentSchema` e `./storedForm` inexistentes.

- [ ] **Step 4: Write the implementation**

`src/api/domain/form/formContentSchema.ts` (mesmo contrato do admin, no estilo deste repo):

```ts
import 'server-only';
import { z } from 'zod';

export const FORM_LIMITS = { questions: 50, options: 20, title: 200, text: 500, label: 120 } as const;

const INPUT_FORMATS = ['short_text', 'long_text', 'email', 'phone', 'number', 'date'] as const;
const CONTACT_FIELDS = ['name', 'email', 'phone'] as const;

/** Formato de pergunta que cada campo de contato exige. */
const CONTACT_FIELD_FORMAT = { name: 'short_text', email: 'email', phone: 'phone' } as const;

const QUESTION_ID_PATTERN = /^q_[a-z0-9]{6}$/;
const OPTION_ID_PATTERN = /^o_[a-z0-9]{6}$/;

const tooLong = (max: number) => `Use no máximo ${max} caracteres.`;

const requiredText = (max: number, message: string) => z.string().trim().min(1, message).max(max, tooLong(max));

// O admin grava sem os opcionais vazios; o '' aqui só aparece em documento editado à mão.
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, tooLong(max))
    .optional()
    .transform((value) => value || undefined);

const optionalHttpsUrl = z
  .string()
  .trim()
  .max(500, tooLong(500))
  .optional()
  .transform((value) => value || undefined)
  .refine((value) => value === undefined || /^https:\/\//i.test(value), 'Use um link que comece com https://.');

const optionSchema = z.object({
  id: z.string().regex(OPTION_ID_PATTERN, 'Id de opção inválido.'),
  label: requiredText(FORM_LIMITS.label, 'Preencha o texto da opção.'),
  description: optionalText(FORM_LIMITS.text),
});

const optionsSchema = z
  .array(optionSchema)
  .min(1, 'Adicione pelo menos uma opção.')
  .max(FORM_LIMITS.options, `Use no máximo ${FORM_LIMITS.options} opções.`);

const questionBase = {
  id: z.string().regex(QUESTION_ID_PATTERN, 'Id de pergunta inválido.'),
  title: requiredText(FORM_LIMITS.title, 'Preencha o título da pergunta.'),
  description: optionalText(FORM_LIMITS.text),
  required: z.boolean(),
};

const questionSchema = z.discriminatedUnion('type', [
  z.object({
    ...questionBase,
    type: z.literal('input'),
    format: z.enum(INPUT_FORMATS),
    placeholder: optionalText(FORM_LIMITS.label),
    contactField: z.enum(CONTACT_FIELDS).optional(),
  }),
  z.object({ ...questionBase, type: z.literal('card'), options: optionsSchema }),
  z.object({ ...questionBase, type: z.literal('dropdown'), options: optionsSchema }),
  z.object({
    ...questionBase,
    type: z.literal('checkbox'),
    options: optionsSchema,
    minSelected: z.number().int().min(1).optional(),
    maxSelected: z.number().int().min(1).optional(),
  }),
  z.object({
    ...questionBase,
    type: z.literal('toggle'),
    label: requiredText(FORM_LIMITS.title, 'Preencha o texto do aceite.'),
    mustBeTrue: z.boolean().optional(),
    policyUrl: optionalHttpsUrl,
  }),
]);

export const formContentSchema = z
  .object({
    intro: z.object({
      title: requiredText(FORM_LIMITS.title, 'Preencha o título do formulário.'),
      tagline: requiredText(FORM_LIMITS.text, 'Preencha a frase de abertura.'),
    }),
    questions: z
      .array(questionSchema)
      .min(1, 'Adicione pelo menos uma pergunta.')
      .max(FORM_LIMITS.questions, `Use no máximo ${FORM_LIMITS.questions} perguntas.`),
    ending: z.object({
      title: requiredText(FORM_LIMITS.title, 'Preencha o título da tela final.'),
      description: optionalText(FORM_LIMITS.text),
      redirectUrl: optionalHttpsUrl,
    }),
  })
  .superRefine((content, ctx) => {
    const questionIds = new Set<string>();
    const contactFields = new Set<string>();
    content.questions.forEach((question, index) => {
      const issue = (path: (string | number)[], message: string) =>
        ctx.addIssue({ code: 'custom', path: ['questions', index, ...path], message });

      if (questionIds.has(question.id)) issue(['id'], 'Id de pergunta repetido.');
      questionIds.add(question.id);

      if ('options' in question) {
        const optionIds = new Set<string>();
        question.options.forEach((option, optionIndex) => {
          if (optionIds.has(option.id)) issue(['options', optionIndex, 'id'], 'Id de opção repetido.');
          optionIds.add(option.id);
        });
      }

      if (question.type === 'checkbox') {
        const max = question.maxSelected ?? question.options.length;
        if (question.minSelected !== undefined && question.minSelected > max) {
          issue(['minSelected'], 'O mínimo não pode passar do máximo.');
        }
        if (question.maxSelected !== undefined && question.maxSelected > question.options.length) {
          issue(['maxSelected'], 'O máximo não pode passar do número de opções.');
        }
      }

      if (question.type === 'input' && question.contactField) {
        if (question.format !== CONTACT_FIELD_FORMAT[question.contactField]) {
          issue(['contactField'], 'Esse campo de contato não combina com o formato da pergunta.');
        }
        if (contactFields.has(question.contactField)) {
          issue(['contactField'], 'Esse campo de contato já está em outra pergunta.');
        }
        contactFields.add(question.contactField);
      }
    });
  });

export type FormContentInput = z.input<typeof formContentSchema>;
export type FormContent = z.output<typeof formContentSchema>;
```

`src/api/infrastructure/repositories/firestore/storedForm.ts`:

```ts
import 'server-only';
import { z } from 'zod';
import type { Form } from '@/api/domain/form/Form';
import { formContentSchema } from '@/api/domain/form/formContentSchema';

const timestamp = z.custom<{ toDate(): Date }>(
  (value) =>
    typeof value === 'object' && value !== null && typeof (value as { toDate?: unknown }).toDate === 'function',
);

const metaSchema = z.object({
  status: z.enum(['draft', 'published', 'closed']),
  version: z.number().int().min(1),
  tenantId: z.string().min(1),
  closesAt: timestamp.nullable().optional(),
});

/**
 * Documento `forms/{id}` como o domínio entende. O prazo vencido vira `closed` aqui, na leitura:
 * não há rotina agendada. Documento fora do contrato devolve null (vira not-found).
 */
export function toDomainForm(id: string, data: unknown, now: number): Form | null {
  const meta = metaSchema.safeParse(data);
  const content = formContentSchema.safeParse(data);
  if (!meta.success || !content.success) return null;
  const closesAt = meta.data.closesAt?.toDate().getTime();
  const expired = meta.data.status === 'published' && closesAt !== undefined && now > closesAt;
  return {
    id,
    tenantId: meta.data.tenantId,
    version: meta.data.version,
    status: expired ? 'closed' : meta.data.status,
    intro: content.data.intro,
    questions: content.data.questions,
    ending: content.data.ending,
  };
}
```

O `toEqual` do primeiro teste de `storedForm` compara com o objeto sem as chaves opcionais. Como o schema devolve `description: undefined` e o `toEqual` ignora chaves com `undefined`, o teste passa sem limpeza extra.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/api/domain/form src/api/infrastructure/repositories/firestore && npx tsc --noEmit`
Expected: PASS; tsc limpo. Se o tsc apontar incompatibilidade entre `content.data.questions` e `Question[]` do domínio, ajuste o tipo do domínio (`src/api/domain/form/Form.ts`) para aceitar `description?: string | undefined` nos campos opcionais, sem usar `as`.

- [ ] **Step 6: Commit**

```bash
git add src/api/domain/form src/api/infrastructure/repositories src/api/application/form/useCases.test.ts
git commit -m "feat(forms): form content schema and firestore document reader"
```

---

### Task 2: Retrato legível da resposta

**Files:**

- Create: `src/api/domain/form/formatPhone.ts`, `src/api/domain/form/submissionSnapshot.ts`
- Modify: `src/api/domain/form/Form.ts` (`FormSubmission`), `src/api/application/form/answerQuestion.ts` (função `submit`), `src/api/presentation/form/QuestionViewModel.ts` (`formatPhoneDisplay`)
- Test: `src/api/domain/form/submissionSnapshot.test.ts`, `src/api/application/form/useCases.test.ts` (um caso novo)

**Interfaces:**

- Consumes: `Question`, `AnswerValue` do domínio atual.
- Produces:
  - `formatPhoneBR(e164: string): string`
  - `SubmissionItem { questionId: string; title: string; type: Question['type']; display: string }`, `SubmissionContact { name?: string; email?: string; phone?: string }`
  - `buildSubmissionSnapshot(questions: Question[], answers: Record<string, AnswerValue>): { items: SubmissionItem[]; contact: SubmissionContact }`
  - `FormSubmission` com `items: SubmissionItem[]` e `contact: SubmissionContact`

Regras do `display`: texto como veio; telefone formatado `(11) 98765-4321`; data `dd/mm/aaaa`; número com vírgula decimal; card e lista mostram o rótulo da opção; múltipla escolha junta os rótulos com `, `; aceite vira `Sim` ou `Não` (sem resposta também é `Não`); sem resposta nas demais é `''`. Opção que não existe mais no formulário mostra o id bruto. O `contact` recebe o valor bruto das perguntas marcadas com `contactField` (o telefone fica em E.164).

- [ ] **Step 1: Write the failing tests**

`src/api/domain/form/submissionSnapshot.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import type { Question } from './Form';
import { buildSubmissionSnapshot } from './submissionSnapshot';

const questions: Question[] = [
  { id: 'q_nome01', type: 'input', format: 'short_text', title: 'Nome', required: true, contactField: 'name' },
  { id: 'q_email1', type: 'input', format: 'email', title: 'E-mail', required: true, contactField: 'email' },
  { id: 'q_whats1', type: 'input', format: 'phone', title: 'WhatsApp', required: true, contactField: 'phone' },
  { id: 'q_data01', type: 'input', format: 'date', title: 'Quando', required: false },
  { id: 'q_nume01', type: 'input', format: 'number', title: 'Quantos', required: false },
  {
    id: 'q_segm01',
    type: 'card',
    title: 'Segmento',
    required: true,
    options: [
      { id: 'o_saude1', label: 'Saúde' },
      { id: 'o_estet1', label: 'Estética' },
    ],
  },
  {
    id: 'q_cana01',
    type: 'checkbox',
    title: 'Canais',
    required: true,
    options: [
      { id: 'o_insta1', label: 'Instagram' },
      { id: 'o_whats1', label: 'WhatsApp' },
    ],
  },
  {
    id: 'q_equi01',
    type: 'dropdown',
    title: 'Equipe',
    required: false,
    options: [{ id: 'o_solo01', label: 'Só eu' }],
  },
  { id: 'q_lgpd01', type: 'toggle', title: 'Contato', required: true, label: 'Aceito' },
];

describe('buildSubmissionSnapshot', () => {
  it('monta o texto legível de cada tipo, na ordem das perguntas', () => {
    const { items, contact } = buildSubmissionSnapshot(questions, {
      q_nome01: 'Ana Souza',
      q_email1: 'ana@x.com',
      q_whats1: '+5511987654321',
      q_data01: '2026-10-05',
      q_nume01: 12.5,
      q_segm01: 'o_estet1',
      q_cana01: ['o_insta1', 'o_whats1'],
      q_equi01: 'o_solo01',
      q_lgpd01: true,
    });
    expect(items.map((item) => item.display)).toEqual([
      'Ana Souza',
      'ana@x.com',
      '(11) 98765-4321',
      '05/10/2026',
      '12,5',
      'Estética',
      'Instagram, WhatsApp',
      'Só eu',
      'Sim',
    ]);
    expect(items[0]).toEqual({ questionId: 'q_nome01', title: 'Nome', type: 'input', display: 'Ana Souza' });
    expect(contact).toEqual({ name: 'Ana Souza', email: 'ana@x.com', phone: '+5511987654321' });
  });

  it('pergunta sem resposta fica em branco; aceite sem resposta é Não', () => {
    const { items, contact } = buildSubmissionSnapshot(questions, {});
    expect(items.map((item) => item.display)).toEqual(['', '', '', '', '', '', '', '', 'Não']);
    expect(contact).toEqual({});
  });

  it('opção que não existe mais no formulário aparece pelo id', () => {
    const { items } = buildSubmissionSnapshot([questions[5]], { q_segm01: 'o_sumiu1' });
    expect(items[0].display).toBe('o_sumiu1');
  });
});
```

Em `src/api/application/form/useCases.test.ts`, adicione dentro do `describe('answerQuestion', ...)`:

```ts
it('grava o retrato legível e o contato junto com a resposta', async () => {
  const d = deps(oneQuestion);
  const out = await answer(d, undefined, 'q_nome01', 'Ana');
  expect(out.kind).toBe('done');
  const saved = [...mockSubmissions().values()].find((s) => s.answers.q_nome01 === 'Ana');
  expect(saved?.items).toEqual([
    { questionId: 'q_nome01', title: 'Qual é o seu nome?', type: 'input', display: 'Ana' },
  ]);
  expect(saved?.contact).toEqual({ name: 'Ana' });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/api/domain/form/submissionSnapshot.test.ts src/api/application/form/useCases.test.ts`
Expected: FAIL, `./submissionSnapshot` inexistente e `saved.items` indefinido.

- [ ] **Step 3: Write the implementation**

`src/api/domain/form/formatPhone.ts`:

```ts
import 'server-only';

/** "+5511987654321" para "(11) 98765-4321"; fixo de 8 dígitos para "(11) 3333-4444". */
export function formatPhoneBR(e164: string): string {
  const digits = e164.replace(/^\+55/, '');
  const ddd = digits.slice(0, 2);
  const number = digits.slice(2);
  const split = number.length === 9 ? 5 : 4;
  return `(${ddd}) ${number.slice(0, split)}-${number.slice(split)}`;
}
```

`src/api/presentation/form/QuestionViewModel.ts`: troque o corpo de `formatPhoneDisplay` por uma reexportação, mantendo o nome que os testes e a página usam:

```ts
import { formatPhoneBR } from '@/api/domain/form/formatPhone';

export const formatPhoneDisplay = formatPhoneBR;
```

(Remova a função `formatPhoneDisplay` antiga do arquivo.)

`src/api/domain/form/submissionSnapshot.ts`:

```ts
import 'server-only';
import type { AnswerValue, ChoiceOption, Question } from './Form';
import { formatPhoneBR } from './formatPhone';

export interface SubmissionItem {
  questionId: string;
  title: string;
  type: Question['type'];
  display: string;
}

export interface SubmissionContact {
  name?: string;
  email?: string;
  phone?: string;
}

const labelOf = (options: ChoiceOption[], id: string) => options.find((option) => option.id === id)?.label ?? id;

function displayOf(question: Question, value: AnswerValue | undefined): string {
  if (question.type === 'toggle') return value === true ? 'Sim' : 'Não';
  if (value === undefined) return '';
  switch (question.type) {
    case 'input':
      if (question.format === 'phone' && typeof value === 'string') return formatPhoneBR(value);
      if (question.format === 'date' && typeof value === 'string') {
        const [year, month, day] = value.split('-');
        return `${day}/${month}/${year}`;
      }
      if (question.format === 'number' && typeof value === 'number') return String(value).replace('.', ',');
      return String(value);
    case 'card':
    case 'dropdown':
      return labelOf(question.options, String(value));
    case 'checkbox':
      return (Array.isArray(value) ? value : [String(value)]).map((id) => labelOf(question.options, id)).join(', ');
  }
}

/**
 * Cópia legível do que a pessoa respondeu, com os textos da versão que ela viu. A lista de
 * respostas do admin e o PDF usam isto, e continuam fiéis mesmo que o formulário mude depois.
 */
export function buildSubmissionSnapshot(
  questions: Question[],
  answers: Record<string, AnswerValue>,
): { items: SubmissionItem[]; contact: SubmissionContact } {
  const contact: SubmissionContact = {};
  const items = questions.map((question) => {
    const value = answers[question.id];
    if (question.type === 'input' && question.contactField && typeof value === 'string') {
      contact[question.contactField] = value;
    }
    return { questionId: question.id, title: question.title, type: question.type, display: displayOf(question, value) };
  });
  return { items, contact };
}
```

`src/api/domain/form/Form.ts`: importe os tipos e adicione os dois campos em `FormSubmission`:

```ts
import type { SubmissionContact, SubmissionItem } from './submissionSnapshot';
```

```ts
export interface FormSubmission {
  formId: FormId;
  tenantId: string;
  formVersion: number;
  /** Chave de idempotência: reenvio com o mesmo nonce é ignorado. */
  nonce: string;
  answers: Record<string, AnswerValue>;
  /** Retrato legível na ordem das perguntas, para a lista e o PDF do admin. */
  items: SubmissionItem[];
  contact: SubmissionContact;
  submittedAt: string;
  meta: SubmissionMeta;
}
```

`src/api/application/form/answerQuestion.ts`: importe `buildSubmissionSnapshot` e use-o na gravação da função `submit`:

```ts
import { buildSubmissionSnapshot } from '@/api/domain/form/submissionSnapshot';
```

```ts
await deps.repo.saveSubmission({
  formId: form.id,
  tenantId: form.tenantId,
  formVersion: form.version,
  nonce: session.nonce,
  answers: session.answers,
  ...buildSubmissionSnapshot(form.questions, session.answers),
  submittedAt: new Date(input.now).toISOString(),
  meta: {
    ...(input.userAgent ? { userAgent: input.userAgent.slice(0, 300) } : {}),
    ...(session.referrer ? { referrer: session.referrer } : {}),
    ...(session.utm ? { utm: session.utm } : {}),
  },
});
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test && npx tsc --noEmit`
Expected: PASS; tsc limpo.

- [ ] **Step 5: Commit**

```bash
git add src/api/domain/form src/api/application/form src/api/presentation/form
git commit -m "feat(forms): readable response snapshot and contact on submission"
```

---

### Task 3: Env, Firebase e o repositório Firestore

**Files:**

- Modify: `src/config/env.server.ts`, `src/config/env.server.test.ts`, `src/api/infrastructure/repositories/RepositoryFactory.ts`, `.env.example`, `package.json` (dependência)
- Create: `src/api/infrastructure/firebase/firestore.ts`, `src/api/infrastructure/repositories/firestore/FirestoreFormRepository.ts`
- Test: `src/api/infrastructure/repositories/firestore/FirestoreFormRepository.test.ts`

**Interfaces:**

- Consumes: `toDomainForm` (Task 1); `FormSubmission` com `items` e `contact` (Task 2).
- Produces:
  - Env: `FORMS_DATA_SOURCE: 'mock' | 'firestore' | 'api'`, `FIREBASE_PROJECT_ID?`, `FIREBASE_CLIENT_EMAIL?`, `FIREBASE_PRIVATE_KEY?`, `FIRESTORE_EMULATOR_HOST?`
  - `getFormsFirestore(): Firestore`
  - `FORMS_COLLECTION = 'forms'`, `RESPONSES_COLLECTION = 'responses'`, `isAlreadyExists(error: unknown): boolean`
  - `new FirestoreFormRepository(db: Firestore, now?: () => number)` implementando `FormRepository`

- [ ] **Step 1: Instalar o firebase-admin**

Run: `npm install firebase-admin && npm audit --audit-level=high`
Expected: instalação ok e nenhuma vulnerabilidade high ou critical (o CI barra nesse nível). Se o audit apontar algo, pare e reporte antes de seguir.

- [ ] **Step 2: Write the failing tests**

Em `src/config/env.server.test.ts`, adicione dentro do `describe('parseEnv', ...)`:

```ts
it('firestore exige projeto e, fora do emulador, as credenciais', () => {
  const base = { FORMS_SESSION_SECRET: secret, FORMS_DATA_SOURCE: 'firestore' };
  expect(() => parseEnv(base)).toThrow(/FIREBASE_PROJECT_ID/);
  expect(() => parseEnv({ ...base, FIREBASE_PROJECT_ID: 'p' })).toThrow(/FIREBASE_CLIENT_EMAIL/);
  expect(parseEnv({ ...base, FIREBASE_PROJECT_ID: 'p', FIRESTORE_EMULATOR_HOST: 'localhost:8080' })).toMatchObject({
    FORMS_DATA_SOURCE: 'firestore',
  });
  expect(
    parseEnv({
      ...base,
      FIREBASE_PROJECT_ID: 'p',
      FIREBASE_CLIENT_EMAIL: 'sa@p.iam.gserviceaccount.com',
      FIREBASE_PRIVATE_KEY: 'chave',
    }),
  ).toMatchObject({ FIREBASE_PROJECT_ID: 'p' });
});

it('variáveis do Firebase vazias no .env contam como ausentes', () => {
  const env = parseEnv({
    FORMS_SESSION_SECRET: secret,
    FIREBASE_PROJECT_ID: '',
    FIREBASE_CLIENT_EMAIL: '',
    FIREBASE_PRIVATE_KEY: '',
    FIRESTORE_EMULATOR_HOST: '',
  });
  expect(env.FIREBASE_CLIENT_EMAIL).toBeUndefined();
  expect(env.FIRESTORE_EMULATOR_HOST).toBeUndefined();
});
```

`src/api/infrastructure/repositories/firestore/FirestoreFormRepository.test.ts`:

```ts
import type { Firestore } from 'firebase-admin/firestore';
import { describe, expect, it, vi } from 'vitest';
import type { FormSubmission } from '@/api/domain/form/Form';
import { FirestoreFormRepository, isAlreadyExists } from './FirestoreFormRepository';

const NOW = Date.parse('2026-09-28T15:00:00.000Z');

const storedDoc = {
  intro: { title: 'Diagnóstico', tagline: 'Frase' },
  questions: [{ id: 'q_nome01', type: 'input', format: 'short_text', title: 'Nome', required: true }],
  ending: { title: 'Fim' },
  status: 'published',
  version: 2,
  closesAt: null,
  tenantId: 'tenant-presencia',
};

function fakeDb(options: { data?: unknown; createError?: unknown } = {}) {
  const create = vi.fn(async () => {
    if (options.createError) throw options.createError;
  });
  const responseDoc = vi.fn(() => ({ create }));
  const formDoc = vi.fn(() => ({
    get: async () => ({ exists: options.data !== undefined, data: () => options.data }),
    collection: vi.fn(() => ({ doc: responseDoc })),
  }));
  const collection = vi.fn(() => ({ doc: formDoc }));
  return { db: { collection } as unknown as Firestore, collection, formDoc, responseDoc, create };
}

const submission: FormSubmission = {
  formId: 'diag2026',
  tenantId: 'tenant-presencia',
  formVersion: 2,
  nonce: 'nonce-1',
  answers: { q_nome01: 'Ana' },
  items: [{ questionId: 'q_nome01', title: 'Nome', type: 'input', display: 'Ana' }],
  contact: { name: 'Ana' },
  submittedAt: '2026-09-28T15:00:00.000Z',
  meta: { utm: { utm_source: 'ig' } },
};

describe('FirestoreFormRepository', () => {
  it('lê forms/{id} e devolve o formulário do domínio', async () => {
    const { db, collection, formDoc } = fakeDb({ data: storedDoc });
    const form = await new FirestoreFormRepository(db, () => NOW).findById('diag2026');
    expect(collection).toHaveBeenCalledWith('forms');
    expect(formDoc).toHaveBeenCalledWith('diag2026');
    expect(form).toMatchObject({ id: 'diag2026', version: 2, status: 'published' });
  });

  it('documento inexistente é null; inválido é null com log', async () => {
    expect(await new FirestoreFormRepository(fakeDb().db, () => NOW).findById('diag2026')).toBeNull();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const invalid = fakeDb({ data: { ...storedDoc, questions: [] } });
    expect(await new FirestoreFormRepository(invalid.db, () => NOW).findById('diag2026')).toBeNull();
    expect(log).toHaveBeenCalledWith('[forms] documento de formulário inválido: diag2026');
    log.mockRestore();
  });

  it('marca sempre a padrão da Presencia', async () => {
    expect(await new FirestoreFormRepository(fakeDb().db).findBrand()).toBeNull();
  });

  it('grava a resposta em forms/{id}/responses/{nonce} com create', async () => {
    const { db, responseDoc, create } = fakeDb();
    const result = await new FirestoreFormRepository(db).saveSubmission(submission);
    expect(result).toEqual({ duplicated: false });
    expect(responseDoc).toHaveBeenCalledWith('nonce-1');
    const written = (create.mock.calls[0] as unknown as [Record<string, unknown>])[0];
    expect(written).toMatchObject({
      formVersion: 2,
      answers: { q_nome01: 'Ana' },
      items: submission.items,
      contact: { name: 'Ana' },
      meta: { utm: { utm_source: 'ig' } },
    });
    expect((written.submittedAt as { toDate(): Date }).toDate().toISOString()).toBe('2026-09-28T15:00:00.000Z');
  });

  it('reenvio com o mesmo nonce é descartado; outro erro sobe', async () => {
    const duplicated = fakeDb({ createError: Object.assign(new Error('6 ALREADY_EXISTS'), { code: 6 }) });
    expect(await new FirestoreFormRepository(duplicated.db).saveSubmission(submission)).toEqual({ duplicated: true });
    const broken = fakeDb({ createError: new Error('UNAVAILABLE') });
    await expect(new FirestoreFormRepository(broken.db).saveSubmission(submission)).rejects.toThrow('UNAVAILABLE');
  });

  it('reconhece o erro de documento já existente', () => {
    expect(isAlreadyExists({ code: 6 })).toBe(true);
    expect(isAlreadyExists({ code: 'already-exists' })).toBe(true);
    expect(isAlreadyExists(new Error('outra'))).toBe(false);
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run src/config/env.server.test.ts src/api/infrastructure/repositories/firestore/FirestoreFormRepository.test.ts`
Expected: FAIL (env não conhece `firestore`; repositório inexistente).

- [ ] **Step 4: Write the implementation**

`src/config/env.server.ts`: troque o schema por este (o resto do arquivo não muda):

```ts
// Variável presente mas vazia (FIREBASE_PROJECT_ID= no .env) conta como ausente.
const optionalVar = <T extends z.ZodTypeAny>(type: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), type.optional());

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    FORMS_SESSION_SECRET: z
      .string({ required_error: 'FORMS_SESSION_SECRET é obrigatório' })
      .refine((v) => Buffer.from(v, 'base64').length === 32, 'FORMS_SESSION_SECRET deve ter 32 bytes em base64'),
    FORMS_PLATFORM_HOSTS: z.string().default('forms.presencia.com.br,localhost'),
    FORMS_DATA_SOURCE: z.enum(['mock', 'firestore', 'api']).default('mock'),
    FIREBASE_PROJECT_ID: optionalVar(z.string().min(1)),
    FIREBASE_CLIENT_EMAIL: optionalVar(z.string().email()),
    FIREBASE_PRIVATE_KEY: optionalVar(z.string().min(1)),
    FIRESTORE_EMULATOR_HOST: optionalVar(z.string().min(1)),
  })
  .superRefine((env, ctx) => {
    if (env.FORMS_DATA_SOURCE !== 'firestore') return;
    if (!env.FIREBASE_PROJECT_ID) {
      ctx.addIssue({
        code: 'custom',
        path: ['FIREBASE_PROJECT_ID'],
        message: 'FIREBASE_PROJECT_ID é obrigatório com FORMS_DATA_SOURCE=firestore',
      });
    }
    // No emulador as credenciais são ignoradas; fora dele, sem elas nada funciona.
    if (!env.FIRESTORE_EMULATOR_HOST && (!env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY)) {
      ctx.addIssue({
        code: 'custom',
        path: ['FIREBASE_CLIENT_EMAIL'],
        message: 'FIREBASE_CLIENT_EMAIL e FIREBASE_PRIVATE_KEY são obrigatórios fora do emulador',
      });
    }
  });
```

O primeiro teste do arquivo (`aceita segredo de 32 bytes e aplica padrões`) continua passando: as variáveis novas são opcionais e não aparecem no resultado quando ausentes.

`src/api/infrastructure/firebase/firestore.ts`:

```ts
import 'server-only';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getEnv } from '@/config/env.server';

function app(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  const env = getEnv();
  // O SDK lê FIRESTORE_EMULATOR_HOST sozinho; no emulador basta o projectId.
  if (env.FIRESTORE_EMULATOR_HOST) return initializeApp({ projectId: env.FIREBASE_PROJECT_ID });
  return initializeApp({
    credential: cert({
      projectId: env.FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      privateKey: env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

export function getFormsFirestore(): Firestore {
  return getFirestore(app());
}
```

`src/api/infrastructure/repositories/firestore/FirestoreFormRepository.ts`:

```ts
import 'server-only';
import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import type { Brand } from '@/api/domain/form/Brand';
import type { Form, FormId, FormSubmission } from '@/api/domain/form/Form';
import type { FormRepository } from '@/api/domain/form/FormRepository';
import { toDomainForm } from './storedForm';

export const FORMS_COLLECTION = 'forms';
export const RESPONSES_COLLECTION = 'responses';

export function isAlreadyExists(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  if (code === 6 || code === 'already-exists') return true;
  return error instanceof Error && error.message.includes('ALREADY_EXISTS');
}

/** Formulários cadastrados no web-admin-console; respostas gravadas ao lado de cada um. */
export class FirestoreFormRepository implements FormRepository {
  constructor(
    private readonly db: Firestore,
    private readonly now: () => number = Date.now,
  ) {}

  async findById(id: FormId): Promise<Form | null> {
    const snap = await this.db.collection(FORMS_COLLECTION).doc(id).get();
    if (!snap.exists) return null;
    const form = toDomainForm(id, snap.data(), this.now());
    if (!form) console.error(`[forms] documento de formulário inválido: ${id}`);
    return form;
  }

  /** Marca por tenant fica para a API; null faz o toBrandViewModel usar a da Presencia. */
  async findBrand(): Promise<Brand | null> {
    return null;
  }

  async saveSubmission(submission: FormSubmission): Promise<{ duplicated: boolean }> {
    const ref = this.db
      .collection(FORMS_COLLECTION)
      .doc(submission.formId)
      .collection(RESPONSES_COLLECTION)
      .doc(submission.nonce);
    try {
      // create() falha se o nonce já existe: é o que descarta o reenvio.
      await ref.create({
        formVersion: submission.formVersion,
        submittedAt: Timestamp.fromDate(new Date(submission.submittedAt)),
        answers: submission.answers,
        items: submission.items,
        contact: submission.contact,
        meta: submission.meta,
      });
      return { duplicated: false };
    } catch (error) {
      if (isAlreadyExists(error)) return { duplicated: true };
      throw error;
    }
  }
}
```

`src/api/infrastructure/repositories/RepositoryFactory.ts`: importe o repositório e a inicialização, e troque `forms()`:

```ts
import { getFormsFirestore } from '../firebase/firestore';
import { FirestoreFormRepository } from './firestore/FirestoreFormRepository';
```

```ts
  forms(): FormRepository {
    const source = getEnv().FORMS_DATA_SOURCE;
    if (source === 'api') {
      throw new Error('FORMS_DATA_SOURCE=api depende da integração com a api-presencia');
    }
    if (source === 'firestore') return new FirestoreFormRepository(getFormsFirestore());
    return new MockFormRepository();
  },
```

`.env.example`: troque a linha do comentário de `FORMS_DATA_SOURCE` e acrescente as variáveis do Firebase:

```
# mock (dados locais), firestore (formulários do admin) ou api (integração futura)
FORMS_DATA_SOURCE=mock
# Com firestore: mesma conta de serviço do web-admin-console
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
# Em dev, com o emulador do news-presencia rodando: localhost:8080 (dispensa email e chave)
FIRESTORE_EMULATOR_HOST=
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test && npx tsc --noEmit && npm run lint`
Expected: PASS; tsc e lint limpos.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json .env.example src/config src/api/infrastructure
git commit -m "feat(forms): read forms and write responses in firestore"
```

---

### Task 4: Sessão em até 3 cookies

**Files:**

- Create: `src/actions/_lib/sessionCookies.ts`, `src/actions/_lib/sessionCookies.test.ts`
- Modify: `src/api/infrastructure/session/FormSessionCodec.ts` (`MAX_TOKEN_LENGTH`), `src/actions/forms.ts`, `src/actions/forms.test.ts`, `src/app/[formId]/page.tsx`

**Interfaces:**

- Consumes: `sessionCookieName`, `SESSION_TTL_MS` (`src/api/domain/form/FormSession.ts`), `SessionTooLargeError`, `MAX_TOKEN_LENGTH` do codec.
- Produces:
  - `COOKIE_CHUNK_SIZE = 3800`, `MAX_COOKIE_CHUNKS = 3`
  - `chunkCookieNames(formId: string): string[]`
  - `splitToken(token: string): string[]` (lança `SessionTooLargeError` acima de 3 pedaços)
  - `readSessionToken(store: CookieReader, formId: string): string | undefined`
  - `writeSessionToken(store: CookieWriter, formId: string, token: string): void`
  - `clearSessionToken(store: CookieWriter, formId: string): void`

O codec continua produzindo um token único e só sobe o teto para 11.400 (3 x 3.800). Juntar os pedaços na ordem errada ou com um faltando gera um token que o AES-GCM recusa, e a sessão recomeça com o aviso que já existe.

- [ ] **Step 1: Write the failing tests**

`src/actions/_lib/sessionCookies.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionTooLargeError } from '@/api/domain/form/errors';
import { MAX_TOKEN_LENGTH } from '@/api/infrastructure/session/FormSessionCodec';
import {
  chunkCookieNames,
  clearSessionToken,
  COOKIE_CHUNK_SIZE,
  MAX_COOKIE_CHUNKS,
  readSessionToken,
  splitToken,
  writeSessionToken,
} from './sessionCookies';

function fakeStore(initial: Record<string, string> = {}) {
  const jar = new Map(Object.entries(initial));
  return {
    jar,
    get: vi.fn((name: string) => (jar.has(name) ? { value: jar.get(name)! } : undefined)),
    set: vi.fn((name: string, value: string) => void jar.set(name, value)),
    delete: vi.fn(({ name }: { name: string; path: string }) => void jar.delete(name)),
  };
}

afterEach(() => vi.unstubAllEnvs());

describe('sessionCookies', () => {
  it('teto do codec é exatamente 3 pedaços de 3.800', () => {
    expect(COOKIE_CHUNK_SIZE * MAX_COOKIE_CHUNKS).toBe(MAX_TOKEN_LENGTH);
    expect(chunkCookieNames('diag2026')).toEqual(['fs_diag2026', 'fs_diag2026_1', 'fs_diag2026_2']);
  });

  it('divide em pedaços e recusa mais de 3', () => {
    expect(splitToken('a'.repeat(3800))).toHaveLength(1);
    expect(splitToken('a'.repeat(3801))).toEqual(['a'.repeat(3800), 'a']);
    expect(() => splitToken('a'.repeat(11_401))).toThrow(SessionTooLargeError);
  });

  it('grava e lê de volta o mesmo token, com os atributos de hoje', () => {
    const store = fakeStore();
    const token = 'x'.repeat(5000);
    writeSessionToken(store, 'diag2026', token);
    expect(store.set).toHaveBeenCalledWith(
      'fs_diag2026_1',
      'x'.repeat(1200),
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/diag2026', maxAge: 7200, secure: false }),
    );
    expect(readSessionToken(store, 'diag2026')).toBe(token);
  });

  it('em produção os pedaços saem com secure', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const store = fakeStore();
    writeSessionToken(store, 'diag2026', 'curto');
    expect(store.set).toHaveBeenCalledWith('fs_diag2026', 'curto', expect.objectContaining({ secure: true }));
  });

  it('gravação menor apaga os pedaços que sobraram da anterior', () => {
    const store = fakeStore({ fs_diag2026: 'a', fs_diag2026_1: 'b', fs_diag2026_2: 'c' });
    writeSessionToken(store, 'diag2026', 'novo');
    expect(store.delete).toHaveBeenCalledWith({ name: 'fs_diag2026_1', path: '/diag2026' });
    expect(store.delete).toHaveBeenCalledWith({ name: 'fs_diag2026_2', path: '/diag2026' });
    expect(readSessionToken(store, 'diag2026')).toBe('novo');
  });

  it('só apaga pedaço que existe, para não mandar cabeçalho à toa', () => {
    const store = fakeStore();
    writeSessionToken(store, 'diag2026', 'novo');
    expect(store.delete).not.toHaveBeenCalled();
  });

  it('pedaço do meio faltando: lê só até onde há sequência (o codec recusa o resto)', () => {
    const store = fakeStore({ fs_diag2026: 'a', fs_diag2026_2: 'c' });
    expect(readSessionToken(store, 'diag2026')).toBe('a');
    expect(readSessionToken(fakeStore(), 'diag2026')).toBeUndefined();
  });

  it('limpar apaga os três', () => {
    const store = fakeStore({ fs_diag2026: 'a', fs_diag2026_1: 'b' });
    clearSessionToken(store, 'diag2026');
    for (const name of ['fs_diag2026', 'fs_diag2026_1', 'fs_diag2026_2']) {
      expect(store.delete).toHaveBeenCalledWith({ name, path: '/diag2026' });
    }
  });
});
```

Em `src/actions/forms.test.ts`, o `cookieStore.get` hoje devolve `{ value: 'old' }` para qualquer nome. Com a leitura em pedaços isso viraria `'oldoldold'`. No `beforeEach`, troque:

```ts
cookieStore.get.mockReturnValue({ value: 'old' });
```

por:

```ts
cookieStore.get.mockImplementation((name: string) => (name === 'fs_diag2026' ? { value: 'old' } : undefined));
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/actions`
Expected: FAIL, `./sessionCookies` inexistente. Os testes de `forms.test.ts` continuam passando neste ponto.

- [ ] **Step 3: Write the implementation**

`src/api/infrastructure/session/FormSessionCodec.ts`: troque a constante:

```ts
/** 3 cookies de 3.800 caracteres (ver src/actions/_lib/sessionCookies.ts). */
export const MAX_TOKEN_LENGTH = 11_400;
```

`src/actions/_lib/sessionCookies.ts`:

```ts
import 'server-only';
import { SESSION_TTL_MS, sessionCookieName } from '@/api/domain/form/FormSession';
import { SessionTooLargeError } from '@/api/domain/form/errors';

/** Cada cookie fica abaixo dos ~4 KB que o navegador aceita, contando nome e atributos. */
export const COOKIE_CHUNK_SIZE = 3800;
export const MAX_COOKIE_CHUNKS = 3;

interface CookieReader {
  get(name: string): { value: string } | undefined;
}

interface CookieWriter extends CookieReader {
  set(
    name: string,
    value: string,
    options: { httpOnly: boolean; secure: boolean; sameSite: 'lax'; path: string; maxAge: number },
  ): unknown;
  delete(options: { name: string; path: string }): unknown;
}

export function chunkCookieNames(formId: string): string[] {
  const base = sessionCookieName(formId);
  return Array.from({ length: MAX_COOKIE_CHUNKS }, (_, index) => (index === 0 ? base : `${base}_${index}`));
}

export function splitToken(token: string): string[] {
  const chunks: string[] = [];
  for (let start = 0; start < token.length; start += COOKIE_CHUNK_SIZE) {
    chunks.push(token.slice(start, start + COOKIE_CHUNK_SIZE));
  }
  if (chunks.length > MAX_COOKIE_CHUNKS) throw new SessionTooLargeError();
  return chunks;
}

/** Junta os pedaços em sequência; um buraco no meio encerra a leitura e o codec recusa o token. */
export function readSessionToken(store: CookieReader, formId: string): string | undefined {
  let token = '';
  for (const name of chunkCookieNames(formId)) {
    const value = store.get(name)?.value;
    if (!value) break;
    token += value;
  }
  return token || undefined;
}

export function writeSessionToken(store: CookieWriter, formId: string, token: string): void {
  const chunks = splitToken(token);
  const path = `/${formId}`;
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path,
    maxAge: SESSION_TTL_MS / 1000,
  };
  chunkCookieNames(formId).forEach((name, index) => {
    if (index < chunks.length) store.set(name, chunks[index], options);
    else if (store.get(name)) store.delete({ name, path });
  });
}

export function clearSessionToken(store: CookieWriter, formId: string): void {
  for (const name of chunkCookieNames(formId)) store.delete({ name, path: `/${formId}` });
}
```

`src/actions/forms.ts`: troque as importações e o uso do cookie. Remova `SESSION_TTL_MS` e `sessionCookieName` do import de `FormSession` (continuam sendo usados só dentro de `sessionCookies.ts`) e importe:

```ts
import { clearSessionToken, readSessionToken, writeSessionToken } from './_lib/sessionCookies';
```

Dentro de `runStep`, substitua a leitura, a limpeza e a gravação:

```ts
const outcome = await step({
  deps: RepositoryFactory.formDeps(),
  scope: RepositoryFactory.tenantResolver().resolve(headerStore.get('host')),
  token: readSessionToken(cookieStore, formId),
  userAgent: headerStore.get('user-agent') ?? undefined,
});
if (outcome.kind === 'done' || outcome.kind === 'closed') {
  clearSessionToken(cookieStore, formId);
  // Fechado no meio do preenchimento: a página mostra o aviso de formulário fechado.
  redirect(outcome.kind === 'done' ? `/${formId}/obrigado` : `/${formId}`);
}
writeSessionToken(cookieStore, formId, outcome.token);
redirect(`/${formId}`);
```

(a variável `cookieName` e o bloco `cookieStore.set(...)` antigo saem). Em `restartFormAction`, troque o `delete` por:

```ts
clearSessionToken(await cookies(), formId);
```

`src/app/[formId]/page.tsx`: troque o import de `sessionCookieName` por `readSessionToken` e a leitura do token:

```ts
import { readSessionToken } from '@/actions/_lib/sessionCookies';
```

```ts
        token: readSessionToken(cookieStore, formId),
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test && npx tsc --noEmit && npm run lint`
Expected: PASS. Os testes existentes de `forms.test.ts` continuam valendo: `set('fs_diag2026', 'novo', ...)`, `delete({ name: 'fs_diag2026', path: '/diag2026' })` e "fechado não grava cookie".

- [ ] **Step 5: Commit**

```bash
git add src/actions src/app src/api/infrastructure/session
git commit -m "feat(forms): split the session into up to three cookies"
```

---

### Task 5: Seed do emulador e teste de integração

**Files:**

- Create: `scripts/seed-firestore.ts`, `src/api/infrastructure/repositories/firestore/FirestoreFormRepository.integration.test.ts`
- Modify: `package.json` (script `seed:firestore` e `tsx` em devDependencies)

**Interfaces:**

- Consumes: `mockForms`, `mockBrands` (fixtures, Task 1); `FirestoreFormRepository`, `getFormsFirestore` (Task 3); `buildSubmissionSnapshot` (Task 2).
- Produces: `npm run seed:firestore`; um teste que só roda com `FIRESTORE_EMULATOR_HOST` definido.

O emulador é o do news-presencia (`npm run dev` lá sobe o Firestore em `localhost:8080`). O `FIREBASE_PROJECT_ID` precisa ser o mesmo do admin para os dois apps enxergarem os mesmos dados.

- [ ] **Step 1: Write the integration test (fica pulado sem emulador)**

`src/api/infrastructure/repositories/firestore/FirestoreFormRepository.integration.test.ts`:

```ts
import { Timestamp } from 'firebase-admin/firestore';
import { describe, expect, it } from 'vitest';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

describe.skipIf(!emulator)('FirestoreFormRepository no emulador', () => {
  it('lê o formulário, grava a resposta uma vez e descarta o reenvio', async () => {
    process.env.FORMS_DATA_SOURCE = 'firestore';
    process.env.FIREBASE_PROJECT_ID ??= 'demo-forms';
    process.env.FORMS_SESSION_SECRET ??= Buffer.alloc(32, 1).toString('base64');
    const { getFormsFirestore } = await import('@/api/infrastructure/firebase/firestore');
    const { FirestoreFormRepository } = await import('./FirestoreFormRepository');
    const db = getFormsFirestore();
    const id = `it${Date.now().toString(36).slice(-6)}`;

    await db
      .collection('forms')
      .doc(id)
      .set({
        intro: { title: 'Integração', tagline: 'Frase' },
        questions: [{ id: 'q_nome01', type: 'input', format: 'short_text', title: 'Nome', required: true }],
        ending: { title: 'Fim' },
        status: 'published',
        version: 1,
        closesAt: null,
        tenantId: 'tenant-presencia',
        tenantName: 'Presencia',
        authorUid: 'it',
        authorName: 'Integração',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

    const repo = new FirestoreFormRepository(db);
    expect(await repo.findById(id)).toMatchObject({ id, status: 'published', version: 1 });

    const submission = {
      formId: id,
      tenantId: 'tenant-presencia',
      formVersion: 1,
      nonce: 'nonce-integracao',
      answers: { q_nome01: 'Ana' },
      items: [{ questionId: 'q_nome01', title: 'Nome', type: 'input' as const, display: 'Ana' }],
      contact: { name: 'Ana' },
      submittedAt: new Date().toISOString(),
      meta: {},
    };
    expect(await repo.saveSubmission(submission)).toEqual({ duplicated: false });
    expect(await repo.saveSubmission(submission)).toEqual({ duplicated: true });

    const saved = await db.collection('forms').doc(id).collection('responses').doc('nonce-integracao').get();
    expect(saved.data()).toMatchObject({ formVersion: 1, contact: { name: 'Ana' } });
    await db.recursiveDelete(db.collection('forms').doc(id));
  });
});
```

Run: `npx vitest run src/api/infrastructure/repositories/firestore/FirestoreFormRepository.integration.test.ts`
Expected: 1 teste pulado (sem emulador). Com o emulador ligado, rode `FIRESTORE_EMULATOR_HOST=localhost:8080 FIREBASE_PROJECT_ID=<id do projeto> npx vitest run src/api/infrastructure/repositories/firestore/FirestoreFormRepository.integration.test.ts` e espere PASS.

- [ ] **Step 2: Write the seed script**

Run: `npm install -D tsx`

`scripts/seed-firestore.ts`:

```ts
/**
 * Grava os formulários de exemplo (fixtures) no emulador do Firestore.
 * Uso: FIRESTORE_EMULATOR_HOST=localhost:8080 FIREBASE_PROJECT_ID=<projeto> npm run seed:firestore
 */
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { mockBrands, mockForms } from '../src/api/infrastructure/repositories/mock/fixtures';

async function main() {
  if (!process.env.FIRESTORE_EMULATOR_HOST) {
    console.error('Defina FIRESTORE_EMULATOR_HOST: o seed só roda no emulador.');
    process.exit(1);
  }
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) {
    console.error('Defina FIREBASE_PROJECT_ID com o mesmo projeto do web-admin-console.');
    process.exit(1);
  }
  const db = getFirestore(initializeApp({ projectId }));
  const now = Timestamp.now();
  for (const { id, tenantId, version, status, intro, questions, ending } of mockForms) {
    const tenantName = mockBrands.find((brand) => brand.tenantId === tenantId)?.name ?? tenantId;
    // JSON remove as chaves undefined, que o Firestore recusa; os Timestamps entram depois.
    const content = JSON.parse(JSON.stringify({ intro, questions, ending }));
    await db
      .collection('forms')
      .doc(id)
      .set({
        ...content,
        status,
        version,
        closesAt: null,
        tenantId,
        tenantName,
        authorUid: 'seed',
        authorName: 'Seed',
        createdAt: now,
        updatedAt: now,
      });
    console.info(`forms/${id} (${status})`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

Em `package.json`, dentro de `scripts`:

```json
    "seed:firestore": "tsx --conditions=react-server scripts/seed-firestore.ts",
```

O `--conditions=react-server` faz o `import 'server-only'` das fixtures resolver para o módulo vazio, como no servidor do Next.

- [ ] **Step 3: Verify the seed loads**

Run: `npm run seed:firestore`
Expected: sem emulador, a mensagem "Defina FIRESTORE_EMULATOR_HOST: o seed só roda no emulador." e código de saída 1. Isso confirma que o script compila e resolve os imports; com o emulador ligado ele grava `forms/diag2026`, `forms/demo2026` e `forms/fech2026`.

- [ ] **Step 4: Commit**

```bash
git add scripts package.json package-lock.json src/api/infrastructure/repositories/firestore
git commit -m "chore(forms): firestore emulator seed and integration test"
```

---

### Task 6: Verificação final

**Files:** nenhum arquivo novo.

- [ ] **Step 1: Suíte completa, tipos, lint, formato, build e audit**

Run: `npm test && npx tsc --noEmit && npm run lint && npm run format:check && FORMS_SESSION_SECRET=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY= npm run build && npm audit --audit-level=high`
Expected: tudo passa; o teste de integração aparece como pulado.

- [ ] **Step 2: Conferir que nada ficou com travessão**

Run: `git diff feat/seo --name-only | xargs perl -CSD -ne 'print "$ARGV\n" if /\x{2014}/' | sort -u`
Expected: nenhuma linha de saída.

- [ ] **Step 3: Entregar para a validação do usuário**

Não suba servidor de desenvolvimento para validar por conta própria. Informe ao usuário:

- com `FORMS_DATA_SOURCE=mock` nada muda para quem usa o app hoje;
- para testar ponta a ponta: emulador do news-presencia ligado, `npm run seed:firestore`, e o forms com `FORMS_DATA_SOURCE=firestore`, `FIRESTORE_EMULATOR_HOST=localhost:8080` e o `FIREBASE_PROJECT_ID` do admin; um formulário publicado no admin aparece em `localhost:3000/{id}` e a resposta aparece em `/forms/{id}/respostas` no admin;
- no deploy: secrets `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` e `FIREBASE_PRIVATE_KEY` no forms-presencia e `FORMS_DATA_SOURCE=firestore`.
