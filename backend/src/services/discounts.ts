export type PaymentMethod = 'UPI_PAYTM'|'UPI_PHONEPE'|'UPI_GPAY'|'CREDIT_CARD'|'DEBIT_CARD'|'NET_BANKING'|'COD';
export type CardNetwork = 'HDFC'|'ICICI'|'AXIS_AMEX'|'STANDARD'|'VISA'|'MASTERCARD'|'RUPAY';

export function paymentOffer(subtotalCents: number, method: PaymentMethod, network?: CardNetwork | null) {
  let discountCents = 0;
  let label: string | null = null;
  if (method === 'CREDIT_CARD' && subtotalCents >= 5000) {
    if (network === 'HDFC' || network === 'ICICI') {
      discountCents = Math.min(Math.floor(subtotalCents * 0.1), 2500);
      label = `${network} Credit Card · 10% off up to $25`;
    } else {
      discountCents = Math.min(Math.floor(subtotalCents * 0.05), 1500);
      label = 'Credit card offer · 5% off up to $15';
    }
  } else if (method === 'DEBIT_CARD' && subtotalCents >= 4000) {
    discountCents = Math.min(Math.floor(subtotalCents * 0.05), 1000);
    label = 'Debit card offer · 5% off up to $10';
  } else if (method.startsWith('UPI_') && subtotalCents >= 3000) {
    discountCents = 300;
    label = 'UPI offer · $3 off';
  }
  return { discountCents, label };
}

export function couponDiscount(subtotalCents: number, coupon: { type: 'PERCENTAGE'|'FIXED'; value: number; minOrderCents: number; maxDiscountCents: number | null }) {
  if (subtotalCents < coupon.minOrderCents) return 0;
  const raw = coupon.type === 'PERCENTAGE' ? Math.floor(subtotalCents * coupon.value / 100) : coupon.value;
  return Math.min(raw, coupon.maxDiscountCents ?? Number.MAX_SAFE_INTEGER, subtotalCents);
}

export function makeQuote(subtotalCents: number, method: PaymentMethod = 'COD', network?: CardNetwork | null, coupon?: { type:'PERCENTAGE'|'FIXED'; value:number; minOrderCents:number; maxDiscountCents:number|null } | null) {
  const couponCents = coupon ? couponDiscount(subtotalCents, coupon) : 0;
  const offer = paymentOffer(subtotalCents, method, network);
  const shippingCents = subtotalCents === 0 || subtotalCents >= 5000 ? 0 : 599;
  const totalCents = Math.max(0, subtotalCents - couponCents - offer.discountCents + shippingCents);
  return { subtotalCents, couponDiscountCents: couponCents, paymentDiscountCents: offer.discountCents, shippingCents, totalCents, paymentOfferLabel: offer.label, savingsCents: couponCents + offer.discountCents };
}

