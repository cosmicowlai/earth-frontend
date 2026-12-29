export function displayCityName(name: string, countryCode: string | null) {
  if (countryCode !== 'IN') return name;
  // GeoNames applies scholarly transliteration to some Indian English names.
  // Keep native scripts intact and remove marks only from Latin letters.
  return name
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC');
}
