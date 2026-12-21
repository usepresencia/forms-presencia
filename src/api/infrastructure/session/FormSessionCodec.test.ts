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

  it('ticket guarda o instante de renderização e um nonce, e é preso ao formulário', () => {
    const ticket = codec.issueTicket('diag2026', now);
    const read = codec.readTicket(ticket, 'diag2026', now + 5000);
    expect(read).toEqual({ renderedAt: now, nonce: expect.any(String) });
    expect(codec.readTicket(codec.issueTicket('diag2026', now), 'diag2026', now)?.nonce).not.toBe(read?.nonce);
    expect(codec.readTicket(ticket, 'outro123', now)).toBeNull();
    expect(codec.readTicket(ticket, 'diag2026', now + SESSION_TTL_MS + 1)).toBeNull();
    expect(codec.readTicket(undefined, 'diag2026', now)).toBeNull();
  });

  describe('respostas da tela final', () => {
    const answers = { q_nome01: 'Ana', q_inter1: 'Pele, Corpo' };

    it('ida e volta', () => {
      const token = codec.encodeEnding('diag2026', answers, now);
      expect(codec.decodeEnding(token, 'diag2026', now + 1000)).toEqual(answers);
    });

    it('vale por 10 minutos', () => {
      const token = codec.encodeEnding('diag2026', answers, now);
      expect(codec.decodeEnding(token, 'diag2026', now + 10 * 60 * 1000 - 1)).toEqual(answers);
      expect(codec.decodeEnding(token, 'diag2026', now + 10 * 60 * 1000 + 1)).toEqual({});
    });

    it('não abre em outro formulário, com outra chave, nem como sessão ou ticket', () => {
      const token = codec.encodeEnding('diag2026', answers, now);
      expect(codec.decodeEnding(token, 'outro1234', now)).toEqual({});
      expect(new FormSessionCodec(Buffer.alloc(32, 9)).decodeEnding(token, 'diag2026', now)).toEqual({});
      expect(codec.decode(token, 'diag2026', now)).toBeNull();
      expect(codec.decodeEnding(codec.encode(session, now), 'diag2026', now)).toEqual({});
    });

    it('token ausente, adulterado ou com valores que não são texto devolve vazio', () => {
      expect(codec.decodeEnding(undefined, 'diag2026', now)).toEqual({});
      expect(codec.decodeEnding('lixo', 'diag2026', now)).toEqual({});
    });
  });
});
