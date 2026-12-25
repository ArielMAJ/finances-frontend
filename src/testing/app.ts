import { HttpRequest, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { App } from '../app/app';
import { appConfig } from '../app/app.config';
import { apiInterceptor } from '../app/core/api.interceptor';
import { Transaction, User } from '../app/core/models';
import { environment } from '../environments/environment';

/**
 * Opens the whole app and uses it like a person: by what is written on the screen. Only the API is replaced, by
 * answers written in each test.
 */

/** What the pages use and the browser of these tests doesn't have */
const fillBrowser = (): void => {
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      this.open = true;
    },
    close(this: HTMLDialogElement) {
      this.open = false;
    },
  });
  Object.assign(HTMLElement.prototype, {
    showPopover: () => undefined,
    hidePopover: () => undefined,
    setPointerCapture: () => undefined,
    animate: () => ({ finished: Promise.resolve() }),
    getAnimations: () => [],
  });
  vi.stubGlobal('scrollTo', vi.fn());
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = () => undefined;
      disconnect = () => undefined;
    },
  );
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: device.isDark && query.includes('dark'),
    addEventListener: (_: string, listener: Listener) => device.listeners.push(listener),
  }));
  vi.spyOn(navigator, 'languages', 'get').mockImplementation(() => device.languages);
};

type Listener = (event: { matches: boolean }) => void;

/** How the device of the person is */
export const device = {
  isDark: false,
  languages: ['en'],
  listeners: [] as Listener[],
};

export const ana: User = {
  id: 1,
  name: 'Ana Souza',
  email: 'ana@example.com',
  age: 30,
  accountNumber: 123,
  createdAt: '2026-12-01T10:00:00Z',
};

export const transaction = (id: number, value: number, description = ''): Transaction => ({
  id,
  value,
  description,
  createdAt: '2026-12-24T12:00:00Z',
  updatedAt: '2026-12-24T12:00:00Z',
});

let fixture: ComponentFixture<App>;
let server: HttpTestingController;

export const screen = (): HTMLElement => fixture.nativeElement as HTMLElement;

/** Lets the page finish what it is doing. It can't wait for the API, which only answers when told. */
export const settle = async (): Promise<void> => {
  const router = TestBed.inject(Router);
  // The first time that a page opens, its code still has to load
  for (let i = 0; i < 4 || router.currentNavigation(); i++) {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  }
};

export const openApp = async (path: string, { isLoggedIn = true } = {}): Promise<void> => {
  if (isLoggedIn) localStorage.setItem('sessionExpiresAt', String(Date.now() + 1_800_000));
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      provideHttpClient(withInterceptors([apiInterceptor])),
      provideHttpClientTesting(),
    ],
  });
  fixture = TestBed.createComponent(App);
  server = TestBed.inject(HttpTestingController);
  await TestBed.inject(Router).navigateByUrl(path);
  await settle();
};

/** With somebody logged in, and what they have */
export const openLoggedIn = async (
  path: string,
  transactions: Transaction[] = [],
): Promise<void> => {
  await openApp(path);
  await answer('GET /user/me', ana);
  if (path === '/dashboard') await answer('GET /user/me/transactions', transactions);
};

export const page = (): string => TestBed.inject(Router).url;

const isAsking = (request: HttpRequest<unknown>, route: string) =>
  route === `${request.method} ${request.url.replace(environment.apiUrl, '')}`;

/** Answers what the page asked to the API, and returns what it sent. */
export const answer = async (route: string, body: unknown = null): Promise<unknown> => {
  const { request, flush } = take(route);
  flush(body);
  await settle();
  return request.body;
};

/** The API refuses it. With 0, it didn't even answer. */
export const refuse = async (route: string, status: number, detail?: unknown): Promise<unknown> => {
  const { request, fail } = take(route);
  fail(status, detail);
  await settle();
  return request.body;
};

const take = (route: string) => {
  const found = server.expectOne((request) => isAsking(request, route), route);
  return {
    request: found.request as HttpRequest<unknown>,
    flush: (body: unknown) => found.flush(body as object),
    fail: (status: number, detail?: unknown) =>
      status
        ? found.flush({ detail }, { status, statusText: 'Refused' })
        : found.error(new ProgressEvent('error')),
  };
};

/** How many times the page is asking for it now */
export const asking = (route: string): number =>
  server.match((request) => isAsking(request, route)).length;

const isVisible = (element: Element) => !element.closest('dialog:not([open]), [inert]');
const nameOf = (element: Element) =>
  (element.getAttribute('aria-label') ?? element.textContent).replace(/\s+/g, ' ').trim();

const find = <T extends HTMLElement>(selector: string, name: string): T => {
  const all = [...screen().querySelectorAll<T>(selector)].filter(isVisible);
  const found = all.find((element) => nameOf(element) === name);
  if (!found) throw new Error(`No "${name}". There are: ${all.map(nameOf).join(' | ')}`);
  return found;
};

export const button = (name: string): HTMLButtonElement => find('button', name);

export const press = async (name: string): Promise<void> => {
  button(name).click();
  await settle();
};

export const field = (label: string): HTMLInputElement => {
  const named = screen().querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
  return named ?? (find<HTMLLabelElement>('label', label).control as HTMLInputElement);
};

export const type = async (label: string, text: string): Promise<void> => {
  const input = field(label);
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('blur'));
  await settle();
};

export const fill = async (values: Record<string, string>): Promise<void> => {
  for (const [label, text] of Object.entries(values)) await type(label, text);
};

/** What is written below a field, which is also what screen readers say about it */
export const hint = (label: string): string => {
  const id = field(label).getAttribute('aria-describedby') ?? '';
  return document.getElementById(id)?.textContent.trim() ?? '';
};

/** The text of the page, without what is closed */
export const text = (): string => {
  const copy = screen().cloneNode(true) as HTMLElement;
  copy.querySelectorAll('dialog:not([open]), [inert]').forEach((closed) => closed.remove());
  // The money has spaces that don't break
  return copy.textContent.replace(/\s+/g, ' ').trim();
};

/** The short messages on the corner */
export const notice = (): string =>
  [...screen().querySelectorAll('app-toasts p')].map((it) => it.textContent).join(' | ');

export const openDialog = (): string | undefined =>
  screen().querySelector('dialog[open] h2')?.textContent.trim();

/** To call once in each file */
export const useApp = (): void => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset['mode'];
    Object.assign(device, { isDark: false, languages: ['en'], listeners: [] });
    fillBrowser();
  });
  afterEach(() => {
    // Nothing was asked to the API without the test knowing
    server.verify();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
};
