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
