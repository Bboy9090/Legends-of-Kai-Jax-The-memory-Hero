/**
 * Enter/Space start from the background, but must not override native controls.
 * The title's focused Settings/Profile/Begin controls own their browser click.
 */
const INTERACTIVE =
  'button, a[href], input, select, textarea, summary, ' +
  '[contenteditable]:not([contenteditable="false"]), [role="button"], ' +
  '[role="switch"], [role="checkbox"], [role="slider"], [role="link"]';

export function bindTitleStartKeyboard(target: Window, start: () => void): () => void {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (event.defaultPrevented || event.repeat || event.isComposing ||
        event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    const element = event.target as Element | null;
    if (element && typeof element.closest === 'function' && element.closest(INTERACTIVE)) return;
    event.preventDefault();
    start();
  };
  target.addEventListener('keydown', onKeyDown);
  return () => target.removeEventListener('keydown', onKeyDown);
}
