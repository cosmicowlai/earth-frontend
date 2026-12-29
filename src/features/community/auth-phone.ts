import {
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js/max';

export function validMobileNumber(value: string, country: CountryCode | null) {
  if (!country || !value.trim()) return null;
  const phone = parsePhoneNumberFromString(value.trim(), {
    defaultCountry: country,
    extract: false,
  });
  if (!phone || phone.country !== country || !phone.isValid()) return null;
  const type = phone.getType();
  return type === 'MOBILE' || type === 'FIXED_LINE_OR_MOBILE'
    ? phone.number
    : null;
}

export function readPhone(fields: FormData) {
  const number = validMobileNumber(
    String(fields.get('mobile') ?? ''),
    fields.get('country') as CountryCode | null,
  );
  if (!number)
    throw new Error('Enter a valid mobile number for the selected country.');
  return number;
}
