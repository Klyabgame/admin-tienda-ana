import { evaluatePassword } from './password-strength';

describe('evaluatePassword', () => {
  it('puntúa según las reglas cumplidas', () => {
    expect(evaluatePassword('').score).toBe(0);
    expect(evaluatePassword('abcdefghij').score).toBe(2);
    expect(evaluatePassword('Abcdefgh1!').label).toBe('Excelente');
  });

  it('exige longitud entre 10 y 72', () => {
    expect(evaluatePassword('Ab1!').rules[0].met).toBe(false);
    expect(evaluatePassword('a'.repeat(73)).rules[0].met).toBe(false);
  });
});
