import type { Offer } from '../src/features/community/use-payment';

export const checkoutRequired = {
  status: 402,
  body: { message: 'Purchase access to continue.' },
};

export const boostOffer = {
  paymentRequired: true,
  usdAmount: 50,
  inrAmount: 4250,
  pendingCurrency: null,
} satisfies Offer;

export const magnetOffer = {
  ...boostOffer,
  usdAmount: 400,
  inrAmount: 34000,
} satisfies Offer;

export function billingStoryUrl(id: string) {
  return `iframe.html?id=community-${id}&viewMode=story`;
}

export const hostedCheckoutRoutes = {
  'POST /billing/checkout/boost/USD': {
    body: { checkoutUrl: billingStoryUrl('hostedcheckout--boost-card') },
  },
  'POST /billing/checkout/boost/INR': {
    body: { checkoutUrl: billingStoryUrl('hostedcheckout--boost-upi') },
  },
  'POST /billing/checkout/magnet/USD': {
    body: { checkoutUrl: billingStoryUrl('hostedcheckout--magnet-card') },
  },
  'POST /billing/checkout/magnet/INR': {
    body: { checkoutUrl: billingStoryUrl('hostedcheckout--magnet-upi') },
  },
};
