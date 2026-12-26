import { SLUG_PATTERN, slugify } from './slug';

describe('slugify', () => {
  it('quita tildes, pasa a minúsculas y une con guiones', () => {
    expect(slugify('Colonia Cítrica Ñandú 100 ml')).toBe('colonia-citrica-nandu-100-ml');
  });

  it('no deja guiones al inicio ni al final', () => {
    expect(slugify('  ¡Oferta!  ')).toBe('oferta');
  });

  it('genera valores que cumplen el patrón del backend', () => {
    expect(SLUG_PATTERN.test(slugify('Crema --- Facial & Corporal'))).toBe(true);
  });
});
