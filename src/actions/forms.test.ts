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
import { FormSessionCodec } from '@/api/infrastructure/session/FormSessionCodec';
import { answerQuestionAction, goBackAction, restartFormAction } from './forms';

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
  cookieStore.get.mockImplementation((name: string) => (name === 'fs_diag2026' ? { value: 'old' } : undefined));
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

  it('enviado com mensagem na tela final: grava as respostas citadas num cookie cifrado de 10 minutos', async () => {
    answerMock.mockResolvedValue({ kind: 'done', endingAnswers: { q_nome01: 'Ana' } });
    const error = await run(() => answerQuestionAction('diag2026', form([['questionId', 'q_nome']])));
    expect(error.url).toBe('/diag2026/obrigado');
    const [name, token, options] = cookieStore.set.mock.calls[0];
    expect(name).toBe('fe_diag2026');
    expect(options).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/diag2026', maxAge: 600 });
    // O valor não aparece em texto puro e só abre com a chave do servidor.
    expect(token).not.toContain('Ana');
    const codec = new FormSessionCodec(Buffer.alloc(32, 9));
    expect(codec.decodeEnding(token, 'diag2026', Date.now())).toEqual({ q_nome01: 'Ana' });
    expect(cookieStore.delete).toHaveBeenCalledWith({ name: 'fs_diag2026', path: '/diag2026' });
  });

  it('enviado sem mensagem: limpa qualquer cookie de tela final de um envio anterior', async () => {
    answerMock.mockResolvedValue({ kind: 'done' });
    await run(() => answerQuestionAction('diag2026', form([['questionId', 'q_nome']])));
    expect(cookieStore.delete).toHaveBeenCalledWith({ name: 'fe_diag2026', path: '/diag2026' });
    expect(cookieStore.set).not.toHaveBeenCalled();
  });

  it('formulário fechado no meio: apaga o cookie e volta para a página, que mostra o aviso', async () => {
    answerMock.mockResolvedValue({ kind: 'closed' });
    const error = await run(() => answerQuestionAction('diag2026', form([['questionId', 'q_nome']])));
    expect(error.url).toBe('/diag2026');
    expect(cookieStore.delete).toHaveBeenCalledWith({ name: 'fs_diag2026', path: '/diag2026' });
    expect(cookieStore.set).not.toHaveBeenCalled();
  });

  it('em produção o cookie sai com secure', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    answerMock.mockResolvedValue({ kind: 'continue', token: 'novo' });
    await run(() => answerQuestionAction('diag2026', form([['questionId', 'q_nome']])));
    expect(cookieStore.set).toHaveBeenCalledWith('fs_diag2026', 'novo', expect.objectContaining({ secure: true }));
    vi.unstubAllEnvs();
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

describe('host público atrás do proxy', () => {
  it('redirect da server action remontado em localhost: o tenant vem do x-forwarded-host', async () => {
    headerStore.set('host', '0.0.0.0:3000');
    headerStore.set('x-forwarded-host', 'forms.presencia.com.br');
    answerMock.mockResolvedValue({ kind: 'continue', token: 'novo' });
    await run(() => answerQuestionAction('diag2026', form([['questionId', 'q_nome01']])));
    expect(answerMock.mock.calls[0][1]).toMatchObject({ scope: { mode: 'platform' } });
    headerStore.set('host', 'localhost:3000');
    headerStore.delete('x-forwarded-host');
  });
});

describe('goBackAction', () => {
  it('grava o cookie e volta para a página', async () => {
    const error = await run(() => goBackAction('diag2026'));
    expect(error.url).toBe('/diag2026');
    expect(cookieStore.set).toHaveBeenCalledWith('fs_diag2026', 'tk', expect.objectContaining({ path: '/diag2026' }));
  });
});

describe('restartFormAction', () => {
  it('apaga o cookie da sessão e volta para a primeira pergunta', async () => {
    const error = await run(() => restartFormAction('diag2026'));
    expect(cookieStore.delete).toHaveBeenCalledWith({ name: 'fs_diag2026', path: '/diag2026' });
    expect(cookieStore.delete).toHaveBeenCalledWith({ name: 'fe_diag2026', path: '/diag2026' });
    expect(cookieStore.set).not.toHaveBeenCalled();
    expect(error.url).toBe('/diag2026');
  });

  it('id inválido dá not-found sem mexer em cookie', async () => {
    const error = await run(() => restartFormAction('../x'));
    expect(error.notFound).toBe(true);
    expect(cookieStore.delete).not.toHaveBeenCalled();
  });
});
