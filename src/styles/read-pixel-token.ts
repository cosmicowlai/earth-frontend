// Positioning code needs the same pixel values as the stylesheets.
export function readPixelToken(element: Element, token: `--${string}`) {
  return Number.parseFloat(getComputedStyle(element).getPropertyValue(token));
}
