import { HttpErrorResponse } from '@angular/common/http';

import { describeError } from './errors';

const answer = (status: number, detail?: unknown) =>
  new HttpErrorResponse({ status, error: { detail } });

describe('describeError', () => {
  it('translates what the API says', () => {
    expect(describeError(answer(409, 'Email already in use.'))).toBe('Este e-mail já está em uso.');
    expect(describeError(answer(400, ['The email address is invalid.', 'Other']))).toBe(
      'O e-mail é inválido.',
    );
  });

  it('explains the block and the server that does not answer', () => {
    expect(describeError(answer(429))).toContain('15 minutos');
    expect(describeError(answer(0))).toContain('servidor');
  });

  it('never shows what it does not know', () => {
    expect(describeError(answer(500, 'java.lang.Exception'))).toBe(
      'Algo deu errado. Tente novamente.',
    );
    expect(describeError(new Error('x'))).toBe('Algo deu errado. Tente novamente.');
  });
});
