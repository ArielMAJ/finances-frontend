import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Option, Options } from './options';

type Letter = 'a' | 'b' | 'c';

@Component({
  imports: [Options],
  template: `<app-options label="Letters" [options]="options()" [(value)]="value" />`,
})
class Host {
  readonly options = signal<Option<Letter>[]>([]);
  readonly value = signal<Letter>('a');
}

/** Each option is this wide */
const WIDTH = 100;

describe('options', () => {
  const setUp = (letters: Letter[], value: Letter = 'a') => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    host.options.set(letters.map((letter) => ({ value: letter, label: letter })));
    host.value.set(value);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const slide = element.querySelector('.slide') as HTMLElement;
    slide.setPointerCapture = () => undefined;
    vi.spyOn(slide, 'clientWidth', 'get').mockReturnValue(WIDTH * letters.length);

    let time = 0;
    /** Goes to a place in pixels, that long after the last one */
    const pointer = (type: string, x: number, elapsed = 100, more = {}) => {
      time += elapsed;
      vi.advanceTimersByTime(elapsed);
      const event = new PointerEvent(`pointer${type}`, {
        clientX: x,
        clientY: 0,
        pointerId: 1,
        isPrimary: true,
        bubbles: true,
        ...more,
      });
      Object.defineProperty(event, 'timeStamp', { value: time });
      slide.dispatchEvent(event);
      fixture.detectChanges();
    };
    const radios = [...element.querySelectorAll<HTMLElement>('[role=radio]')];
    const press = (index: number) => {
      radios[index].click();
      fixture.detectChanges();
    };
    const key = (name: string) => {
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
      radios[0].dispatchEvent(event);
      fixture.detectChanges();
      return event;
    };
    return { value: host.value, slide, pointer, radios, press, key };
  };

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.replaceChildren();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('with two, a press anywhere changes to the other', () => {
    const { value, press, radios } = setUp(['a', 'b']);
    press(0);
    expect(value()).toBe('b');
    press(0);
    expect(value()).toBe('a');
    expect(radios.map((radio) => radio.ariaChecked)).toEqual(['true', 'false']);
  });

  it('with three, a press chooses the one under it', () => {
    const { value, press } = setUp(['a', 'b', 'c']);
    press(2);
    expect(value()).toBe('c');
    press(2);
    expect(value()).toBe('c');
  });

  it('goes around with the arrows, and leaves the other keys alone', () => {
    const { value, key, radios } = setUp(['a', 'b', 'c']);
    key('ArrowLeft');
    expect(value()).toBe('c');
    expect(radios.map((radio) => radio.tabIndex)).toEqual([-1, -1, 0]);
    key('ArrowDown');
    expect(value()).toBe('a');
    expect(key('Tab').defaultPrevented).toBe(false);
    expect(value()).toBe('a');
  });

  it('chooses while it is dragged, and letting go is not also a press', () => {
    const { value, pointer, press } = setUp(['a', 'b']);
    pointer('down', 0);
    pointer('move', 50);
    expect(value()).toBe('a');
    pointer('move', 65);
    // Not at once, as it can be only passing by
    expect(value()).toBe('a');
    pointer('move', 66, 130);
    expect(value()).toBe('b');
    pointer('up', 66, 200);
    press(1);
    expect(value()).toBe('b');
    vi.runAllTimers();
    press(1);
    expect(value()).toBe('a');
  });

  it('goes back when the drag is short, and when it changes its mind', () => {
    const { value, pointer, slide } = setUp(['a', 'b']);
    pointer('down', 0);
    pointer('move', 55);
    expect(Number(slide.style.getPropertyValue('--place'))).toBeCloseTo(0.55);
    pointer('up', 55, 200);
    expect(value()).toBe('a');
    expect(slide.style.getPropertyValue('--place')).toBe('0');

    pointer('down', 0);
    pointer('move', 90, 300);
    pointer('move', 91, 200);
    expect(value()).toBe('b');
    pointer('move', 10, 300);
    pointer('move', 11, 200);
    expect(value()).toBe('a');
    pointer('cancel', 11);
    expect(value()).toBe('a');
  });

  it('a quick flick is enough, but only one option and never past the ends', () => {
    const { value, pointer } = setUp(['a', 'b', 'c'], 'b');
    const flick = (distance: number) => {
      pointer('down', 200);
      pointer('move', 200 + distance, 40);
      pointer('up', 200 + distance, 10);
      vi.runAllTimers();
    };
    flick(30);
    expect(value()).toBe('c');
    flick(30);
    expect(value()).toBe('c');
    flick(-30);
    expect(value()).toBe('b');
  });

  it('is not dragged by a shaky press, by scrolling, or by another finger', () => {
    const { value, pointer, slide } = setUp(['a', 'b']);
    pointer('down', 0);
    pointer('move', 5);
    expect(slide.dataset['dragging']).toBeUndefined();
    pointer('move', 90, 100, { clientY: 200 });
    pointer('move', 90, 200, { pointerId: 2 });
    pointer('up', 90, 200, { pointerId: 2 });
    expect(slide.dataset['dragging']).toBeUndefined();
    pointer('up', 0);

    pointer('down', 0, 100, { button: 2 });
    pointer('move', 90);
    pointer('move', 91, 200);
    expect(value()).toBe('a');
  });
});
