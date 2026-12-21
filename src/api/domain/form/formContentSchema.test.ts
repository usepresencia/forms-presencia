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

  it('fixtures com os ids no formato novo estão na versão 2 (sessões dos ids antigos recomeçam com aviso)', () => {
    for (const form of mockForms) expect(form.version, form.id).toBe(2);
  });

  it('message: aparada, vazia some e acima do limite some sem derrubar o formulário', () => {
    const parse = (message: string) => formContentSchema.safeParse(content({ ending: { title: 'Fim', message } }));
    const ok = parse('  Oi, {{saudacao}}  ');
    expect(ok.success && ok.data.ending.message).toBe('Oi, {{saudacao}}');
    const empty = parse('');
    expect(empty.success && empty.data.ending.message).toBeUndefined();
    const long = parse('x'.repeat(501));
    expect(long.success && long.data.ending.message).toBeUndefined();
  });

  it('redirectLabel: aparado, vazio some e passa do limite recusa', () => {
    const parse = (redirectLabel: string) =>
      formContentSchema.safeParse(content({ ending: { title: 'Fim', redirectLabel } }));
    const ok = parse('  Falar com a clínica ');
    expect(ok.success && ok.data.ending.redirectLabel).toBe('Falar com a clínica');
    const empty = parse('');
    expect(empty.success && empty.data.ending.redirectLabel).toBeUndefined();
    expect(parse('x'.repeat(41)).success).toBe(false);
  });

  describe('PDF da tela final', () => {
    const pdf = 'https://res.cloudinary.com/presencia/image/upload/v1/presencia/forms/tenant-soila/guia.pdf';
    const withDownload = (download: unknown) =>
      formContentSchema.parse(content({ ending: { title: 'Fim', download: download as never } }));

    it('aceita PDF do Cloudinary com o texto do botão', () => {
      expect(withDownload({ url: pdf, label: ' Baixar guia ' }).ending.download).toEqual({
        url: pdf,
        label: 'Baixar guia',
      });
    });

    it('sem download o campo não existe', () => {
      expect(withDownload(undefined).ending.download).toBeUndefined();
    });

    it.each([
      ['url de outro site', { url: 'https://evil.com/a.pdf', label: 'Baixar' }],
      ['sem texto do botão', { url: pdf, label: '  ' }],
      ['texto longo demais', { url: pdf, label: 'x'.repeat(41) }],
      ['formato inesperado', 'guia.pdf'],
    ])('%s: o PDF some, mas o formulário continua válido', (_nome, download) => {
      expect(withDownload(download).ending.download).toBeUndefined();
    });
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
