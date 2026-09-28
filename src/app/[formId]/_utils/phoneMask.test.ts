import { formatPhoneInput } from './phoneMask';

describe('formatPhoneInput', () => {
  it.each([
    ['11', '(11'],
    ['119876', '(11) 9876'],
    ['11987654321', '(11) 98765-4321'],
    ['1134567890', '(11) 3456-7890'],
    ['(11) 98765-43219', '(11) 98765-4321'],
    ['', ''],
  ])('%s vira %s', (raw, expected) => {
    expect(formatPhoneInput(raw)).toBe(expected);
  });
});
