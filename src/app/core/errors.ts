import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';

import { TextKey } from '../i18n/languages';

/** The API answers in English, as other programs use it too */
const answers: Record<string, TextKey> = {
  'Email already in use.': 'errors.emailInUse',
  'Account number already in use.': 'errors.numberInUse',
  'Authentication required.': 'errors.expired',
  'You logged in somewhere else.': 'errors.replaced',
  'Invalid authentication input.': 'errors.wrongLogin',
  'The current password is wrong.': 'errors.wrongPassword',
  'The email address is invalid.': 'errors.email',
  'The password is too long.': 'errors.passwordTooLong',
  'Financial Transaction not found.': 'errors.transactionGone',
};

/** What to tell the person about something that failed */
export const describeError = (error: unknown): TextKey => {
  if (error instanceof TimeoutError || (error instanceof HttpErrorResponse && error.status === 0))
    return 'errors.offline';
  if (!(error instanceof HttpErrorResponse)) return 'errors.unknown';
  const body = error.error as { detail?: string | string[] } | null;
  const details = [body?.detail ?? []].flat();
  if (error.status === 429)
    return details[0]?.startsWith('Too many failed login')
      ? 'errors.tooManyLogins'
      : 'errors.tooMany';
  if (details[0]?.startsWith('You reached the limit')) return 'errors.limit';
  return details.map((detail) => answers[detail]).find(Boolean) ?? 'errors.unknown';
};
