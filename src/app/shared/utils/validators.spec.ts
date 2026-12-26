import { FormControl } from '@angular/forms';
import { imagePathValidator, moneyValidator } from './validators';

describe('moneyValidator', () => {
  const positive = moneyValidator(false);
  const signed = moneyValidator(true);

  it('acepta dos decimales', () => {
    expect(positive(new FormControl(19.9))).toBeNull();
    expect(positive(new FormControl(99_999_999.99))).toBeNull();
  });

  it('rechaza más de dos decimales, negativos y valores sobre el máximo', () => {
    expect(positive(new FormControl(1.234))).toEqual({ decimals: true });
    expect(positive(new FormControl(-1))).toEqual({ min: true });
    expect(positive(new FormControl(100_000_000))).toEqual({ max: true });
  });

  it('permite negativos en el ajuste de precio', () => {
    expect(signed(new FormControl(-5.5))).toBeNull();
  });
});

describe('imagePathValidator', () => {
  it.each(['/images/a.jpg', 'https://cdn.pe/a.jpg'])('acepta %s', (value) => {
    expect(imagePathValidator(new FormControl(value))).toBeNull();
  });

  it.each(['//evil.com/a.jpg', 'http://a.pe/a.jpg', 'images/a.jpg', '/con espacio.jpg', ''])(
    'rechaza "%s"',
    (value) => {
      expect(imagePathValidator(new FormControl(value))).toEqual({ imagePath: true });
    },
  );
});
