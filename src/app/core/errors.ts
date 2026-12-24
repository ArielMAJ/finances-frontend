import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';

export const SESSION_EXPIRED = 'Sua sessão expirou. Entre novamente.';

const translations: Record<string, string> = {
  'Email already in use.': 'Este e-mail já está em uso.',
  'Account number already in use.': 'Este número de conta já está em uso.',
  'Authentication required.': SESSION_EXPIRED,
  'Invalid authentication input.': 'E-mail ou senha incorretos.',
  'The email address is invalid.': 'O e-mail é inválido.',
  'The password is too long.': 'A senha é longa demais.',
  'Financial Transaction not found.': 'Esta transação não existe mais.',
};

/** What to tell the person about something that failed */
export const describeError = (error: unknown): string => {
  if (error instanceof TimeoutError || (error instanceof HttpErrorResponse && error.status === 0))
    return 'Não foi possível falar com o servidor. Tente novamente em alguns minutos.';
  if (!(error instanceof HttpErrorResponse)) return 'Algo deu errado. Tente novamente.';
  if (error.status === 429)
    return 'Muitas tentativas de entrar. Espere 15 minutos e tente novamente.';

  const body = error.error as { detail?: string | string[] } | null;
  const details = [body?.detail ?? []].flat();
  const known = details.flatMap((detail) => translations[detail] ?? []);
  return known.length ? known.join(' ') : 'Algo deu errado. Tente novamente.';
};
