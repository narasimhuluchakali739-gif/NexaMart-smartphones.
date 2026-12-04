import { describe, expect, it } from 'vitest';
import { couponDiscount, makeQuote, paymentOffer } from '../src/services/discounts';

describe('payment offers and checkout totals', () => {
  it('applies HDFC and ICICI credit card offers with the cap', () => {
    expect(paymentOffer(1_000_000, 'CREDIT_CARD', 'HDFC').discountCents).toBe(100_000);
    expect(paymentOffer(3_000_000, 'CREDIT_CARD', 'ICICI').discountCents).toBe(250_000);
  });
  it('uses the non-bank credit offer once and respects its threshold', () => {
    expect(paymentOffer(499_999, 'CREDIT_CARD', 'STANDARD').discountCents).toBe(0);
    expect(paymentOffer(1_000_000, 'CREDIT_CARD', 'STANDARD').discountCents).toBe(50_000);
    expect(paymentOffer(3_000_000, 'CREDIT_CARD', 'AXIS_AMEX').discountCents).toBe(150_000);
  });
  it('applies debit and UPI offers at their minimums and caps', () => {
    expect(paymentOffer(399_999, 'DEBIT_CARD', 'VISA').discountCents).toBe(0);
    expect(paymentOffer(4_000_000, 'DEBIT_CARD', 'RUPAY').discountCents).toBe(100_000);
    expect(paymentOffer(299_999, 'UPI_GPAY').discountCents).toBe(0);
    expect(paymentOffer(300_000, 'UPI_PAYTM').discountCents).toBe(30_000);
  });
  it('applies coupon minimums, caps, stacking and free-shipping threshold', () => {
    const welcome = { type: 'PERCENTAGE' as const, value: 10, minOrderCents: 200_000, maxDiscountCents: 250_000 };
    expect(couponDiscount(199_999, welcome)).toBe(0);
    expect(couponDiscount(1_000_000, welcome)).toBe(100_000);
    expect(couponDiscount(3_000_000, welcome)).toBe(250_000);
    const quote = makeQuote(1_200_000, 'UPI_GPAY', null, welcome);
    expect(quote.couponDiscountCents).toBe(120_000);
    expect(quote.paymentDiscountCents).toBe(30_000);
    expect(quote.shippingCents).toBe(0);
    expect(quote.totalCents).toBe(1_050_000);
    expect(makeQuote(1_000, 'COD').totalCents).toBe(6_900);
  });
  it('never produces a negative amount payable', () => {
    expect(makeQuote(500_000, 'COD', null, { type: 'FIXED', value: 50_000_000, minOrderCents: 0, maxDiscountCents: 50_000_000 }).totalCents).toBe(0);
  });
});

