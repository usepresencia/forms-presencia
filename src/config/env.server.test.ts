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

  it('variável do Firebase malformada não derruba o modo mock', () => {
    expect(parseEnv({ FORMS_SESSION_SECRET: secret, FIREBASE_CLIENT_EMAIL: 'xxx' })).toMatchObject({
      FORMS_DATA_SOURCE: 'mock',
    });
    expect(() =>
      parseEnv({
        FORMS_SESSION_SECRET: secret,
        FORMS_DATA_SOURCE: 'firestore',
        FIREBASE_PROJECT_ID: 'p',
        FIREBASE_CLIENT_EMAIL: 'xxx',
        FIREBASE_PRIVATE_KEY: 'chave',
      }),
    ).toThrow(/FIREBASE_CLIENT_EMAIL/);
  });
});
