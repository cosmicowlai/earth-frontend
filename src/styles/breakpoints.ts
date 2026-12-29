import breakpoints from './tokens/breakpoints.css?raw';

const mobile = breakpoints.match(/@custom-media\s+--mobile\s+([^;]+);/);
if (!mobile?.[1]) throw new Error('Missing --mobile media query token.');

export const mobileQuery = mobile[1];
