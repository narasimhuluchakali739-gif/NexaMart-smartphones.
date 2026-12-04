import { describe, expect, it } from 'vitest';
import { couponDiscount, makeQuote, paymentOffer } from '../src/services/discounts';

describe('payment offers and checkout totals', () => {
  it('applies HDFC and ICICI credit card offers with the cap', () => {
    expect(paymentOffer(10_000, 'CREDIT_CARD', 'HDFC').discountCents).toBe(1_000);
    expect(paymentOffer(100_000, 'CREDIT_CARD', 'ICICI').discountCents).toBe(2_500);
  });
  it('uses the non-bank credit offer once and respects its threshold', () => {
    expect(paymentOffer(4_999, 'CREDIT_CARD', 'STANDARD').discountCents).toBe(0);
    expect(paymentOffer(10_000, 'CREDIT_CARD', 'STANDARD').discountCents).toBe(500);
    expect(paymentOffer(100_000, 'CREDIT_CARD', 'AXIS_AMEX').discountCents).toBe(1_500);
  });
  it('applies debit and UPI offers at their minimums and caps', () => {
    expect(paymentOffer(3_999, 'DEBIT_CARD', 'VISA').discountCents).toBe(0);
    expect(paymentOffer(40_000, 'DEBIT_CARD', 'RUPAY').discountCents).toBe(1_000);
    expect(paymentOffer(2_999, 'UPI_GPAY').discountCents).toBe(0);
    expect(paymentOffer(3_000, 'UPI_PAYTM').discountCents).toBe(300);
  });
  it('applies coupon minimums, caps, stacking and free-shipping threshold', () => {
    const welcome = { type: 'PERCENTAGE' as const, value: 10, minOrderCents: 2_000, maxDiscountCents: 2_500 };
    expect(couponDiscount(1_999, welcome)).toBe(0);
    expect(couponDiscount(10_000, welcome)).toBe(1_000);
    expect(couponDiscount(100_000, welcome)).toBe(2_500);
    const quote = makeQuote(12_000, 'UPI_GPAY', null, welcome);
    expect(quote.couponDiscountCents).toBe(1_200);
    expect(quote.paymentDiscountCents).toBe(300);
    expect(quote.shippingCents).toBe(0);
    expect(quote.totalCents).toBe(10_500);
    expect(makeQuote(1_000, 'COD').totalCents).toBe(1_599);
  });
  it('never produces a negative amount payable', () => {
    expect(makeQuote(5_000, 'COD', null, { type: 'FIXED', value: 50_000, minOrderCents: 0, maxDiscountCents: 50_000 }).totalCents).toBe(0);
  });
});

