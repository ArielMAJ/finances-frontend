import { HttpErrorResponse } from '@angular/common/http';

import { describeError } from './errors';

const answer = (status: number, detail?: unknown) =>
  new HttpErrorResponse({ status, error: { detail } });

describe('describeError', () => {
  it('knows what the API says', () => {
    expect(describeError(answer(409, 'Email already in use.'))).toBe('errors.emailInUse');
    expect(describeError(answer(400, ['Other', 'The email address is invalid.']))).toBe(
      'errors.email',
    );
  });

  it('explains the block and the server that does not answer', () => {
    expect(describeError(answer(429, 'Too many failed login attempts. Try again later.'))).toBe(
      'errors.tooManyLogins',
    );
    expect(describeError(answer(429))).toBe('errors.tooMany');
    expect(describeError(answer(409, 'You reached the limit of 5 transactions.'))).toBe(
      'errors.limit',
    );
    expect(describeError(answer(0))).toBe('errors.offline');
  });

  it('never shows what it does not know', () => {
    expect(describeError(answer(500, 'java.lang.Exception'))).toBe('errors.unknown');
    expect(describeError(new Error('x'))).toBe('errors.unknown');
  });
});
