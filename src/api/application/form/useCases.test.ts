import type { Form } from '@/api/domain/form/Form';
import { FormNotFoundError } from '@/api/domain/form/errors';
import { MockFormRepository, mockSubmissions } from '@/api/infrastructure/repositories/mock/MockFormRepository';
import { FormSessionCodec } from '@/api/infrastructure/session/FormSessionCodec';
import { answerQuestion } from './answerQuestion';
import { CONFIRM_NOTICE, RESTART_NOTICE, TOO_LONG_MESSAGE, TOO_MANY_ATTEMPTS_MESSAGE, type FormDeps } from './common';
import { getEnding } from './getEnding';
import { getFormPage } from './getFormPage';
import { getFormShare } from './getFormShare';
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

// Perguntas de texto longo o bastante para estourar os 3 cookies da sessão (11.400 caracteres).
const LONG_QUESTIONS = 10;
const longText = (id: string) => ({
  id,
  type: 'input' as const,
  format: 'long_text' as const,
  title: 't',
  required: true,
});

/** Índice da primeira resposta longa que não cabe mais na sessão. */
async function overflowIndex(): Promise<number> {
  const d = deps((f) => ({ ...f, questions: Array.from({ length: LONG_QUESTIONS }, (_, i) => longText(`q${i}`)) }));
  let token: string | undefined;
  for (let i = 0; i < LONG_QUESTIONS - 1; i++) {
    const out = await answer(d, token, `q${i}`, 'ç'.repeat(1000));
    token = out.kind === 'continue' ? out.token : token;
    if (session(token!).flash?.error) return i;
  }
  throw new Error('a sessão não estourou; aumente LONG_QUESTIONS');
}

describe('getFormPage', () => {
  it('sem sessão mostra a primeira pergunta e emite ticket', async () => {
    const page = await getFormPage(deps(), { formId: 'diag2026', scope: platform, now: T0 });
    expect(page.status).toBe('open');
    if (page.status !== 'open') return;
    expect(page.question.id).toBe('q_nome01');
    expect(page.brand.name).toBe('Presencia');
    expect(codec.readTicket(page.ticket, 'diag2026', T0)?.renderedAt).toBe(T0);
    expect(page.notice).toBeUndefined();
  });

  it('retoma na pergunta da sessão e mostra erro e valor do flash', async () => {
    const d = deps();
    const first = await answer(d, undefined, 'q_nome01', 'Ana');
    const second = await answer(d, first.kind === 'continue' ? first.token : '', 'q_email1', 'ana@');
    const token = second.kind === 'continue' ? second.token : '';
    const page = await getFormPage(d, { formId: 'diag2026', scope: platform, token, now: T0 + 60_000 });
    expect(page.status === 'open' && page.question).toMatchObject({ id: 'q_email1', value: 'ana@', canGoBack: true });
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

  it('valida no servidor e avança', async () => {
    const out = await answer(deps(), undefined, 'q_nome01', '  Ana ');
    expect(out.kind).toBe('continue');
    const s = session(out.kind === 'continue' ? out.token : '');
    expect(s).toMatchObject({ currentIndex: 1, answers: { q_nome01: 'Ana' } });
  });

  it('resposta inválida não avança e grava o erro no flash', async () => {
    const out = await answer(deps(), undefined, 'q_nome01', '');
    const s = session(out.kind === 'continue' ? out.token : '');
    expect(s.currentIndex).toBe(0);
    expect(s.flash).toEqual({ questionId: 'q_nome01', value: '', error: 'Esta pergunta é obrigatória.' });
  });

  it('id de pergunta que não é a atual (clique duplo ou duas abas) não aplica nem avança', async () => {
    const d = deps();
    const first = await answer(d, undefined, 'q_nome01', 'Ana');
    const token = first.kind === 'continue' ? first.token : '';
    const repeat = await answer(d, token, 'q_nome01', 'Outra');
    const s = session(repeat.kind === 'continue' ? repeat.token : '');
    expect(s).toMatchObject({ currentIndex: 1, answers: { q_nome01: 'Ana' } });
    expect(s.flash).toBeUndefined();
  });

  it('não dá para pular pergunta obrigatória mandando o id de uma pergunta à frente', async () => {
    const out = await answer(deps(), undefined, 'q_lgpd01', 'on');
    const s = session(out.kind === 'continue' ? out.token : '');
    expect(s).toMatchObject({ currentIndex: 0, answers: {} });
  });

  it('token adulterado ou de versão antiga recomeça com aviso e não aplica a resposta', async () => {
    const out = await answer(deps(), 'lixo', 'q_nome01', 'Ana');
    expect(session(out.kind === 'continue' ? out.token : '')).toMatchObject({
      currentIndex: 0,
      answers: {},
      flash: { questionId: 'q_nome01', notice: RESTART_NOTICE },
    });
    const v1 = await answer(deps(), undefined, 'q_nome01', 'Ana');
    const bumped = deps((f) => ({ ...f, version: 3 }));
    const out2 = await answer(bumped, v1.kind === 'continue' ? v1.token : '', 'q_email1', 'ana@empresa.com');
    expect(session(out2.kind === 'continue' ? out2.token : '')).toMatchObject({ formVersion: 3, currentIndex: 0 });
  });

  it('estouro do cookie mantém a sessão com mensagem de resposta longa', async () => {
    const d = deps((f) => ({
      ...f,
      questions: Array.from({ length: LONG_QUESTIONS }, (_, i) => longText(`q${i}`)),
    }));
    let token: string | undefined;
    let s = undefined as ReturnType<typeof session> | undefined;
    for (let i = 0; i < LONG_QUESTIONS - 1; i++) {
      const out = await answer(d, token, `q${i}`, 'ç'.repeat(1000));
      token = out.kind === 'continue' ? out.token : token;
      s = session(token!);
      if (s.flash?.error) break;
    }
    expect(s!.flash?.error).toBe(TOO_LONG_MESSAGE);
    expect(Object.keys(s!.answers).length).toBe(s!.currentIndex);
  });

  it('ao enviar, devolve só as respostas citadas na mensagem da tela final', async () => {
    const withMessage = (form: Form): Form => ({
      ...oneQuestion(form),
      ending: { ...form.ending, message: '{{saudacao}}, sou {{q_nome01}} e minha agenda é {{q_naoexi}}' },
    });
    const out = await answer(deps(withMessage), undefined, 'q_nome01', 'Ana');
    expect(out).toEqual({ kind: 'done', endingAnswers: { q_nome01: 'Ana' } });
    // Sem mensagem no formulário, nada extra sai do envio.
    expect(await answer(deps(oneQuestion), undefined, 'q_nome01', 'Ana')).toEqual({ kind: 'done' });
  });

  it('última pergunta envia, revalidando tudo, com nonce', async () => {
    const d = deps(oneQuestion);
    const out = await answer(d, undefined, 'q_nome01', 'Ana', {
      userAgent: 'UA',
      utm: { utm_source: 'ig' },
      referrer: 'https://ig.com',
    });
    expect(out).toEqual({ kind: 'done' });
    const [saved] = [...mockSubmissions().values()];
    expect(saved).toMatchObject({
      formId: 'diag2026',
      tenantId: 'tenant-presencia',
      formVersion: 2,
      answers: { q_nome01: 'Ana' },
      meta: { userAgent: 'UA', utm: { utm_source: 'ig' }, referrer: 'https://ig.com' },
    });
    expect(saved.nonce).toBeTruthy();
  });

  it('formulário de uma pergunta conta o tempo mínimo desde a renderização (ticket)', async () => {
    const d = deps(oneQuestion);
    const quick = await answer(d, undefined, 'q_nome01', 'Ana', { ticket: codec.issueTicket('diag2026', T0 + 59_000) });
    expect(quick).toEqual({ kind: 'done' });
    expect(mockSubmissions().size).toBe(0);
    const fine = await answer(d, undefined, 'q_nome01', 'Ana', { ticket: codec.issueTicket('diag2026', T0 + 50_000) });
    expect(fine).toEqual({ kind: 'done' });
    expect(mockSubmissions().size).toBe(1);
  });

  it('o mesmo ticket reaproveitado em sessões novas não gera envio duplicado', async () => {
    const d = deps(oneQuestion);
    const ticket = codec.issueTicket('diag2026', T0);
    expect(await answer(d, undefined, 'q_nome01', 'Ana', { ticket })).toEqual({ kind: 'done' });
    expect(await answer(d, undefined, 'q_nome01', 'Bia', { ticket })).toEqual({ kind: 'done' });
    expect(mockSubmissions().size).toBe(1);
  });

  it('campo-armadilha preenchido finge sucesso e não grava', async () => {
    const out = await answer(deps(oneQuestion), undefined, 'q_nome01', 'Ana', { honeypot: 'http://spam' });
    expect(out).toEqual({ kind: 'done' });
    expect(mockSubmissions().size).toBe(0);
  });

  it('reenvio com o mesmo token não duplica', async () => {
    const d = deps((f) => ({ ...f, questions: [f.questions[0], f.questions[f.questions.length - 1]] }));
    const first = await answer(d, undefined, 'q_nome01', 'Ana');
    const token = first.kind === 'continue' ? first.token : '';
    await answer(d, token, 'q_lgpd01', 'on');
    await answer(d, token, 'q_lgpd01', 'on');
    expect(mockSubmissions().size).toBe(1);
  });

  it('erros de validação na última pergunta não travam o envio', async () => {
    const d = deps((f) => ({ ...f, questions: [f.questions[0], f.questions[f.questions.length - 1]] }));
    const first = await answer(d, undefined, 'q_nome01', 'Ana');
    let token = first.kind === 'continue' ? first.token : '';
    for (let i = 0; i < 6; i++) {
      const out = await answer(d, token, 'q_lgpd01', '');
      token = out.kind === 'continue' ? out.token : token;
    }
    expect(await answer(d, token, 'q_lgpd01', 'on')).toEqual({ kind: 'done' });
    expect(mockSubmissions().size).toBe(1);
  });

  it('sem ticket válido não finge sucesso: pede confirmação e grava no reenvio', async () => {
    const d = deps(oneQuestion);
    const out = await answer(d, undefined, 'q_nome01', 'Ana', { ticket: undefined });
    expect(out.kind).toBe('continue');
    const token = out.kind === 'continue' ? out.token : '';
    expect(session(token)).toMatchObject({
      answers: { q_nome01: 'Ana' },
      flash: { questionId: 'q_nome01', notice: CONFIRM_NOTICE },
    });
    expect(mockSubmissions().size).toBe(0);
    const again = await answer(d, token, 'q_nome01', 'Ana', { now: T0 + 65_000 });
    expect(again).toEqual({ kind: 'done' });
    expect(mockSubmissions().size).toBe(1);
  });

  it('TOO_MANY_ATTEMPTS_MESSAGE continua exportada para o limite de envios reais', () => {
    expect(TOO_MANY_ATTEMPTS_MESSAGE).toContain('tentativas');
  });
});

describe('bordas do envio', () => {
  it('cookie estourado num caminho de falha do envio vira mensagem de resposta longa', async () => {
    // A resposta que estoura o cookie vira a última pergunta, e o envio falha na revalidação.
    const last = await overflowIndex();
    let format: 'long_text' | 'email' = 'long_text';
    const d = deps((f) => ({
      ...f,
      questions: Array.from({ length: last + 1 }, (_, i) =>
        i === 0 ? { ...longText('q0'), format } : longText(`q${i}`),
      ),
    }));
    let token: string | undefined;
    for (let i = 0; i < last; i++) {
      const step = await answer(d, token, `q${i}`, 'ç'.repeat(1000));
      token = step.kind === 'continue' ? step.token : token;
    }
    format = 'email';
    const out = await answer(d, token, `q${last}`, 'ç'.repeat(1000));
    expect(out.kind).toBe('continue');
    const s = session(out.kind === 'continue' ? out.token : '');
    expect(s.flash?.error).toBe(TOO_LONG_MESSAGE);
    expect(s.answers).not.toHaveProperty(`q${last}`);
    expect(mockSubmissions().size).toBe(0);
  });

  it('formulário fechado durante o preenchimento devolve closed em vez de não encontrado', async () => {
    const d = deps((f) => ({ ...f, status: 'closed' }));
    expect(await answer(d, undefined, 'q_nome01', 'Ana')).toEqual({ kind: 'closed' });
    expect(await goBack(d, { formId: 'diag2026', scope: platform, now: T0 })).toEqual({ kind: 'closed' });
  });

  it('voltar na primeira pergunta fica nela; com token inválido recomeça com aviso', async () => {
    const d = deps();
    const first = await goBack(d, { formId: 'diag2026', scope: platform, now: T0 });
    const s = session(first.kind === 'continue' ? first.token : '');
    expect(s.currentIndex).toBe(0);
    const invalid = await goBack(d, { formId: 'diag2026', scope: platform, token: 'lixo', now: T0 });
    expect(session(invalid.kind === 'continue' ? invalid.token : '').flash?.notice).toBe(RESTART_NOTICE);
  });
});

describe('goBack e getEnding', () => {
  it('voltar preserva a resposta anterior', async () => {
    const d = deps();
    const first = await answer(d, undefined, 'q_nome01', 'Ana');
    const back = await goBack(d, {
      formId: 'diag2026',
      scope: platform,
      token: first.kind === 'continue' ? first.token : '',
      now: T0 + 60_000,
    });
    const token = back.kind === 'continue' ? back.token : '';
    const page = await getFormPage(d, { formId: 'diag2026', scope: platform, token, now: T0 + 60_000 });
    expect(page.status === 'open' && page.question).toMatchObject({ id: 'q_nome01', value: 'Ana' });
  });

  it('getEnding devolve a tela final', async () => {
    const out = await getEnding(deps(), { formId: 'diag2026', scope: platform });
    expect(out.ending.title).toBe('Recebemos suas respostas!');
  });
});

describe('getFormShare', () => {
  it('marca e textos de abertura para a prévia de compartilhamento', async () => {
    const out = await getFormShare(deps(), { formId: 'diag2026', scope: platform });
    expect(out.brand.name).toBe('Presencia');
    expect(out.brand.logoOnDark?.url).toBe('/brand/presencia-logo-white.png');
    expect(out.intro.title).toBeTruthy();
  });

  it('formulário de outro tenant ou inexistente: not-found', async () => {
    await expect(
      getFormShare(deps(), { formId: 'diag2026', scope: { mode: 'tenant', tenantId: 'tenant-demo' } }),
    ).rejects.toBeInstanceOf(FormNotFoundError);
    await expect(getFormShare(deps(), { formId: 'zzzz9999', scope: platform })).rejects.toBeInstanceOf(
      FormNotFoundError,
    );
  });
});
