/** Máscara visual de telefone brasileiro; a normalização de verdade é feita no servidor. */
export function formatPhoneInput(value: string): string {
  let digits = value.replace(/\D/g, '');
  // DDD nunca começa com 0; e com mais de 11 dígitos o 55 inicial é o código do país (autofill "+55 ...").
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length > 11 && digits.startsWith('55')) digits = digits.slice(2);
  digits = digits.slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2);
  if (rest.length <= 4) return `(${ddd}) ${rest}`;
  const split = digits.length === 11 ? 5 : 4;
  return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
}
