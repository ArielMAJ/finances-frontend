/** Below these heights, in pixels, the dialogs get more compact. See `short` and `tiny` in styles.css */
const SHORT = 520;
const TINY = 340;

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

  area.addEventListener('resize', update);
  area.addEventListener('scroll', update);
  update();
};
