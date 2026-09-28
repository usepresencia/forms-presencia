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
