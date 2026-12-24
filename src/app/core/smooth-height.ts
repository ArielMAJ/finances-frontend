import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';

/** Goes smoothly to the new height of the only element inside, so that what is below it doesn't jump */
@Directive({ selector: '[appSmoothHeight]', host: { class: 'smooth-height' } })
export class SmoothHeight {
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const content = element.firstElementChild as HTMLElement;
      const observer = new ResizeObserver(() => {
        element.style.height = `${content.offsetHeight}px`;
      });
      observer.observe(content);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
