import { CopPipe } from './cop.pipe';

describe('CopPipe', () => {
  const pipe = new CopPipe();
  const plain = (s: string) => s.replace(/\s/g, ' ');

  it('formatea pesos colombianos sin decimales', () => {
    expect(plain(pipe.transform(280000))).toBe('$ 280.000');
  });

  it('devuelve vacío si no hay valor', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });
});
