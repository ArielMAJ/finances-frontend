import {
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

/** Less than this is a press of someone whose hand moved a little */
const DRAG_PX = 5;
/** Pixels per millisecond: a quick flick is enough, without going far */
const FLICK = 0.3;
/** How much of the way to the next option has to be passed. More than half, so a shaky hand doesn't change it back */
const THRESHOLD = 0.6;
/** Who only goes past an option on the way to another doesn't choose it */
const STAY_MS = 120;

/**
 * Options side by side with the same width, where the thumb behind the chosen one can also be dragged. It chooses while
 * it is dragged, and not only at the end. The movement itself is in styles.css, with `slide` and `slide-thumb`.
 */
@Directive({
  selector: '[appSlide]',
  exportAs: 'slide',
  host: {
    class: 'slide',
    '[style.--count]': 'count()',
    '(pointerdown)': 'down($event)',
    '(pointermove)': 'move($event)',
    '(pointerup)': 'up($event)',
    '(pointercancel)': 'cancel()',
  },
})
export class Slide {
  /** The one that is chosen */
  readonly index = input.required<number>({ alias: 'appSlide' });
  readonly count = input.required<number>();
  readonly chosen = output<number>();

  private readonly over = signal<number | null>(null);
  /** The one that looks chosen now, which changes a bit before while it is dragged */
  readonly shown = computed(() => this.over() ?? this.index());

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private start: { id: number; x: number; y: number } | null = null;
  private last = { x: 0, time: 0, speed: 0 };
  private isDragging = false;
  /** Letting go is also a click, which must not count */
  private wasDragged = false;
  private from = 0;
  private near = 0;
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => {
      const index = this.index();
      if (!this.isDragging) this.place(index);
    });
    const skipClick = (event: Event) => {
      if (!this.wasDragged) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    this.element.addEventListener('click', skipClick, { capture: true });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected down({
    button,
    isPrimary,
    pointerId,
    clientX,
    clientY,
    timeStamp,
  }: PointerEvent): void {
    if (button !== 0 || !isPrimary) return;
    this.start = { id: pointerId, x: clientX, y: clientY };
    this.last = { x: clientX, time: timeStamp, speed: 0 };
  }

  protected move({ pointerId, clientX, clientY, timeStamp }: PointerEvent): void {
    if (this.start?.id !== pointerId) return;
    const across = clientX - this.start.x;
    if (!this.isDragging) {
      const down = clientY - this.start.y;
      if (Math.abs(across) <= DRAG_PX || Math.abs(across) <= Math.abs(down)) return;
      this.isDragging = this.wasDragged = true;
      this.from = this.near = this.index();
      this.element.setPointerCapture(pointerId);
      this.element.dataset['dragging'] = '';
    }
    const elapsed = timeStamp - this.last.time;
    if (elapsed > 0)
      this.last = { x: clientX, time: timeStamp, speed: (clientX - this.last.x) / elapsed };

    const place = this.inside(this.from + across / (this.element.clientWidth / this.count() || 1));
    this.place(place);
    if (Math.abs(place - this.near) < THRESHOLD) return;
    this.near = Math.round(place);
    this.over.set(this.near);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.choose(this.near), STAY_MS);
  }

  protected up({ pointerId, timeStamp }: PointerEvent): void {
    if (this.start?.id !== pointerId) return;
    const { speed, time } = this.last;
    // Who stops before letting go is not flicking
    const isFlick =
      Math.abs(speed) > FLICK && timeStamp - time < STAY_MS && this.near === this.from;
    this.letGo(isFlick ? this.inside(this.from + Math.sign(speed)) : this.near);
  }

  protected cancel(): void {
    this.letGo(this.near);
  }

  private letGo(index: number): void {
    this.start = null;
    if (!this.isDragging) return;
    this.isDragging = false;
    delete this.element.dataset['dragging'];
    this.over.set(null);
    this.choose(index);
    this.place(index);
    setTimeout(() => (this.wasDragged = false));
  }

  private choose(index: number): void {
    clearTimeout(this.timer);
    if (index !== this.index()) this.chosen.emit(index);
  }

  private inside(place: number): number {
    return Math.min(this.count() - 1, Math.max(0, place));
  }

  private place(place: number): void {
    this.element.style.setProperty('--place', String(place));
  }
}
