import { getCountryCallingCode, type CountryCode } from 'libphonenumber-js/max';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Select } from '../../components/Select';
import { validMobileNumber } from './auth-phone';
import { api } from './http';
import isoCountryCodes from './iso-country-codes.json';

const regions = new Intl.DisplayNames(['en'], { type: 'region' });
const alpha3Codes: Partial<Record<CountryCode, string>> = isoCountryCodes;
const countryFlag = (region: CountryCode) =>
  String.fromCodePoint(
    ...Array.from(region, (letter) => 0x1f1e6 + letter.charCodeAt(0) - 65),
  );

export function AuthPhoneField({
  busy,
  mobile,
  registered,
  validAction,
  label = 'Mobile number',
  onChange,
}: {
  busy: boolean;
  mobile: string;
  registered?: { value: string | null };
  validAction?: ReactNode;
  label?: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const [country, setCountry] = useState<CountryCode>('IN');
  const [countries, setCountries] = useState<CountryCode[]>([]);
  const [countryLoadFailed, setCountryLoadFailed] = useState(false);
  const [countryLoadAttempt, setCountryLoadAttempt] = useState(0);
  const locked = registered !== undefined;
  useEffect(() => {
    if (locked) return;
    const controller = new AbortController();
    api<{ smsCountries: CountryCode[] }>('/auth/config', {
      signal: controller.signal,
    })
      .then(({ smsCountries }) => {
        if (!smsCountries?.length)
          throw new Error('No supported SMS countries were returned.');
        setCountries(smsCountries);
        if (smsCountries[0]) setCountry(smsCountries[0]);
      })
      .catch(() => {
        if (!controller.signal.aborted) setCountryLoadFailed(true);
      });
    return () => controller.abort();
  }, [countryLoadAttempt, locked]);
  return (
    <div className="auth-phone">
      <label className="auth-phone-label" htmlFor={id}>
        {label}
      </label>
      <div className={locked ? undefined : 'auth-phone-fields'}>
        {!locked && (
          <Select
            className="auth-country-code"
            aria-label="Country code"
            autoComplete="tel-country-code"
            name="country"
            value={countries.length ? country : ''}
            onChange={(event) => setCountry(event.target.value as CountryCode)}
            disabled={busy || !countries.length}
          >
            {!countries.length && <option value="">—</option>}
            {countries.map((region) => {
              const dialingCode = `+${getCountryCallingCode(region)}`;
              const compact = `${countryFlag(region)} ${dialingCode}`;
              return (
                <option
                  key={region}
                  value={region}
                  aria-label={`${regions.of(region)} ${dialingCode}`}
                  data-selected-label={compact}
                >
                  {compact} ({alpha3Codes[region] ?? region})
                </option>
              );
            })}
          </Select>
        )}
        <input
          id={id}
          name="mobile"
          type="tel"
          autoComplete="tel-national"
          inputMode="tel"
          maxLength={24}
          disabled={locked || !countries.length}
          value={locked ? (registered.value ?? '') : mobile}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      {validAction &&
        !locked &&
        countries.includes(country) &&
        validMobileNumber(mobile, country) &&
        validAction}
      {!locked && countryLoadFailed && (
        <div className="auth-country-status">
          <small role="status">Country codes couldn’t load.</small>
          <button
            className="text-button"
            type="button"
            disabled={busy}
            onClick={() => {
              setCountryLoadFailed(false);
              setCountryLoadAttempt((attempt) => attempt + 1);
            }}
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
