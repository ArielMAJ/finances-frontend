/** Below these heights, in pixels, the dialogs get more compact. See `short` and `tiny` in styles.css */
const SHORT = 520;
const TINY = 340;
/** How long a keyboard may take to open or close */
const SETTLE_MS = 1000;

/**
 * The keyboard of a phone covers the page without telling the CSS, so what is fixed stays behind it.
 * This tells the CSS which part is really visible.
 */
export const followVisibleArea = (): void => {
  const area = window.visualViewport;
  if (!area) return;

  const root = document.documentElement;
  const update = () => {
    // With zoom, the visible part is small because the person wants it to be
    const isZoomed = area.scale > 1.01;
    const top = isZoomed ? 0 : Math.max(0, area.offsetTop);
    const height = area.height * area.scale;
    const bottom = isZoomed ? 0 : Math.max(0, root.clientHeight - top - height);
    root.style.setProperty('--covered-top', `${top}px`);
    root.style.setProperty('--covered-bottom', `${bottom}px`);
    root.toggleAttribute('data-short', height < SHORT);
    root.toggleAttribute('data-tiny', height < TINY);
  };

  // Some phones only tell the final size after the next touch, so it looks at it until the keyboard is still
  let until = 0;
  let frame = 0;
  const look = () => {
    update();
    frame = performance.now() < until ? requestAnimationFrame(look) : 0;
  };
  const follow = () => {
    until = performance.now() + SETTLE_MS;
    if (!frame) look();
  };

  area.addEventListener('resize', follow);
  area.addEventListener('scroll', follow);
  document.addEventListener('focusin', follow);
  document.addEventListener('focusout', follow);
  update();
};
