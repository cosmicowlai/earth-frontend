export { communityRulesVersion } from './policy-version';
export const supportEmail =
  import.meta.env.VITE_SUPPORT_EMAIL || 'support@earth.com';

export const childSafetyEmail =
  import.meta.env.VITE_CHILD_SAFETY_EMAIL || 'grievances@cosmicowl.in';

export const policyLinks = [
  { title: 'About', path: '/about' },
  { title: 'Privacy', path: '/privacy' },
  { title: 'Community Rules', path: '/community-rules' },
  { title: 'Child Safety', path: '/child-safety' },
  { title: 'Delete Account', path: '/delete-account' },
];

export function clearSavedLocation() {
  for (const key of [
    'earth.deviceLocation',
    'earth.nearbyCity',
    'earth.nearbyCityCountry',
  ]) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Browser storage can be disabled.
    }
  }
}
