import 'server-only';

/** "+5511987654321" para "(11) 98765-4321"; fixo de 8 dígitos para "(11) 3333-4444". */
export function formatPhoneBR(e164: string): string {
  const digits = e164.replace(/^\+55/, '');
  const ddd = digits.slice(0, 2);
  const number = digits.slice(2);
  const split = number.length === 9 ? 5 : 4;
  return `(${ddd}) ${number.slice(0, split)}-${number.slice(split)}`;
}
