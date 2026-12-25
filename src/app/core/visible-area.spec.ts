import { followVisibleArea } from './visible-area';

describe('the part of the page that a keyboard leaves', () => {
  const root = document.documentElement;
  const covered = () => [
    root.style.getPropertyValue('--covered-top'),
    root.style.getPropertyValue('--covered-bottom'),
    root.hasAttribute('data-short'),
  ];
  let area: EventTarget & { height: number; offsetTop: number; scale: number };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(root, 'clientHeight', 'get').mockReturnValue(800);
    area = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 });
    vi.stubGlobal('visualViewport', area);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('is all of it without a keyboard', () => {
    followVisibleArea();
    expect(covered()).toEqual(['0px', '0px', false]);
  });

  it('follows the keyboard, even if the phone only tells its first size', () => {
    followVisibleArea();
    document.dispatchEvent(new Event('focusin'));
    Object.assign(area, { height: 450, offsetTop: 20 });
    vi.advanceTimersByTime(500);
    expect(covered()).toEqual(['20px', '330px', true]);
    // After a while it is still, and nobody looks at it for nothing
    vi.advanceTimersByTime(2000);
    expect(vi.getTimerCount()).toBe(0);
    Object.assign(area, { height: 800, offsetTop: 0 });
    area.dispatchEvent(new Event('resize'));
    expect(covered()).toEqual(['0px', '0px', false]);
  });

  it('is not made smaller by zooming in', () => {
    Object.assign(area, { height: 400, offsetTop: 100, scale: 2 });
    followVisibleArea();
    expect(covered()).toEqual(['0px', '0px', false]);
  });

  it('does nothing in a browser that does not tell it', () => {
    vi.stubGlobal('visualViewport', undefined);
    expect(followVisibleArea).not.toThrow();
  });
});
