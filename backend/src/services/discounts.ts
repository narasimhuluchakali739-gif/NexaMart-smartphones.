export type PaymentMethod = 'UPI_PAYTM'|'UPI_PHONEPE'|'UPI_GPAY'|'CREDIT_CARD'|'DEBIT_CARD'|'NET_BANKING'|'COD';
export type CardNetwork = 'HDFC'|'ICICI'|'AXIS_AMEX'|'STANDARD'|'VISA'|'MASTERCARD'|'RUPAY';

export function paymentOffer(subtotalCents: number, method: PaymentMethod, network?: CardNetwork | null) {
  let discountCents = 0;
  let label: string | null = null;
  if (method === 'CREDIT_CARD' && subtotalCents >= 500_000) {
    if (network === 'HDFC' || network === 'ICICI') {
      discountCents = Math.min(Math.floor(subtotalCents * 0.1), 250_000);
      label = `${network} Credit Card · 10% off up to ₹2,500`;
    } else {
      discountCents = Math.min(Math.floor(subtotalCents * 0.05), 150_000);
      label = 'Credit card offer · 5% off up to ₹1,500';
    }
  } else if (method === 'DEBIT_CARD' && subtotalCents >= 400_000) {
    discountCents = Math.min(Math.floor(subtotalCents * 0.05), 100_000);
    label = 'Debit card offer · 5% off up to ₹1,000';
  } else if (method.startsWith('UPI_') && subtotalCents >= 300_000) {
    discountCents = 30_000;
    label = 'UPI offer · ₹300 off';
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
  const shippingCents = subtotalCents === 0 || subtotalCents >= 500_000 ? 0 : 5_900;
  const totalCents = Math.max(0, subtotalCents - couponCents - offer.discountCents + shippingCents);
  return { subtotalCents, couponDiscountCents: couponCents, paymentDiscountCents: offer.discountCents, shippingCents, totalCents, paymentOfferLabel: offer.label, savingsCents: couponCents + offer.discountCents };
}

