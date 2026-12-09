'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight, Banknote, Check, ChevronDown, Clock3, CreditCard, Landmark,
  LoaderCircle, LockKeyhole, MapPin, PackageCheck, QrCode, ShieldCheck, Tag,
  Truck, Wallet,
} from 'lucide-react';
import { AddressAutocomplete, type AddressSuggestion } from '@/components/AddressAutocomplete';
import { api, ApiError } from '@/lib/api';
import { useCart } from '@/store/cart';
import { formatINR } from '@/lib/catalog';

type Method = 'UPI_PAYTM' | 'UPI_PHONEPE' | 'UPI_GPAY' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'NET_BANKING' | 'COD';
type Quote = {
  subtotalCents: number;
  couponDiscountCents: number;
  paymentDiscountCents: number;
  shippingCents: number;
  totalCents: number;
  paymentOfferLabel: string | null;
  savingsCents: number;
};
type User = { id: string; email: string; name: string; phone?: string; role: string };
type SavedAddress = {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
};
type Shipping = { name: string; email: string; phone: string; address: string; city: string; postalCode: string; country: string };
type PaymentTab = 'upi' | 'cards' | 'netbanking' | 'cod';

const qrSize = 29;
const demoQrModules = (() => {
  const dark: Array<{ x: number; y: number }> = [];
  const finder = (x: number, y: number, left: number, top: number) => {
    const dx = x - left;
    const dy = y - top;
    if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return null;
    return dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
  };
  for (let y = 0; y < qrSize; y += 1) {
    for (let x = 0; x < qrSize; x += 1) {
      const fixed = finder(x, y, 0, 0) ?? finder(x, y, qrSize - 7, 0) ?? finder(x, y, 0, qrSize - 7);
      if (fixed ?? ((x * 17 + y * 31 + x * y * 3) % 9 < 4)) dark.push({ x: x + 2, y: y + 2 });
    }
  }
  return dark;
})();

function PaymentLogo({ brand }: { brand: 'paytm' | 'phonepe' | 'gpay' | 'upi' | 'visa' | 'mastercard' | 'rupay' | 'amex' }) {
  if (brand === 'mastercard') {
    return <span className="payment-logo payment-logo-mastercard" aria-label="Mastercard"><i /><i /><b>mastercard</b></span>;
  }
  if (brand === 'paytm') {
    return <span className="payment-logo payment-logo-paytm" aria-label="Paytm"><b>pay</b><i>tm</i></span>;
  }
  if (brand === 'phonepe') {
    return <span className="payment-logo payment-logo-phonepe" aria-label="PhonePe"><i>P</i></span>;
  }
  if (brand === 'gpay') {
    return <span className="payment-logo payment-logo-gpay" aria-label="Google Pay"><b>G</b><span>Pay</span></span>;
  }
  if (brand === 'upi') {
    return <span className="payment-logo payment-logo-upi" aria-label="UPI"><i /><i /><b>UPI</b></span>;
  }
  const labels = { paytm: 'paytm', phonepe: 'PhonePe', visa: 'VISA', rupay: 'RuPay', amex: 'AMEX' };
  return <span className={'payment-logo payment-logo-' + brand} aria-label={labels[brand]}>{labels[brand]}</span>;
}

function DemoQr() {
  return (
    <svg className="demo-qr" viewBox="0 0 33 33" role="img" aria-label="Decorative, non-scannable demo payment code">
      <rect width="33" height="33" rx="2" fill="white" />
      {demoQrModules.map(({ x, y }) => <rect key={x + '-' + y} x={x} y={y} width="1" height="1" rx=".12" fill="#213a30" />)}
    </svg>
  );
}

function FormField({
  id, label, value, onChange, placeholder, type = 'text', full = false, autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: string;
  full?: boolean;
  autoComplete?: string;
}) {
  return (
    <div className={'form-field ' + (full ? 'full' : '')}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        required
        className="form-input"
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
    </div>
  );
}

export default function CheckoutPage() {
  const items = useCart((state) => state.items);
  const coupon = useCart((state) => state.coupon);
  const setCoupon = useCart((state) => state.setCoupon);
  const clearCoupon = useCart((state) => state.clearCoupon);
  const clear = useCart((state) => state.clear);
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [authChecked, setAuthChecked] = useState(false);
  const [cartSyncState, setCartSyncState] = useState<'syncing' | 'ready' | 'failed'>('syncing');
  const [method, setMethod] = useState<Method>('UPI_GPAY');
  const [cardNetwork, setCardNetwork] = useState('HDFC');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [qrLoading, setQrLoading] = useState(false);
  const [couponEntry, setCouponEntry] = useState(coupon);
  const [couponNote, setCouponNote] = useState('');
  const [shipping, setShipping] = useState<Shipping>({
    name: '', email: '', phone: '', address: '', city: '', postalCode: '', country: 'India',
  });
  const idempotency = useRef('nexa-' + (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now()));

  const syncCart = useCallback(() => api('/cart/merge', {
    method: 'POST',
    body: JSON.stringify({ items: useCart.getState().items.map((line) => ({ variantId: line.variant.sku, quantity: line.quantity })) }),
  }), []);

  useEffect(() => {
    let active = true;
    api<{ user: User }>('/auth/me')
      .then(async ({ user: profile }) => {
        if (!active) return;
        setShipping((current) => ({ ...current, name: profile.name, email: profile.email, phone: profile.phone || current.phone }));
        try {
          const response = await api<{ addresses: SavedAddress[] }>('/account/addresses');
          if (!active) return;
          setSavedAddresses(response.addresses);
          const preferred = response.addresses.find((address) => address.isDefault) || response.addresses[0];
          if (preferred) {
            setShipping((current) => ({
              ...current,
              name: preferred.recipientName || current.name,
              phone: preferred.phone || current.phone,
              address: preferred.address,
              city: preferred.city,
              postalCode: preferred.postalCode,
              country: preferred.country,
            }));
          }
        } catch {
          // Saved addresses are optional. The delivery form remains editable.
        }
        try {
          await syncCart();
          if (active) setCartSyncState('ready');
        } catch (cause) {
          if (active) {
            setCartSyncState('failed');
            setError(cause instanceof Error ? cause.message : 'We could not sync your bag. Please try again.');
          }
        }
        if (active) setUser(profile);
      })
      .catch(() => {})
      .finally(() => { if (active) setAuthChecked(true); });
    return () => { active = false; };
  }, [syncCart]);

  const activeTab: PaymentTab = method.startsWith('UPI_')
    ? 'upi'
    : method === 'CREDIT_CARD' || method === 'DEBIT_CARD'
      ? 'cards'
      : method === 'NET_BANKING' ? 'netbanking' : 'cod';
  const isCard = activeTab === 'cards';

  useEffect(() => {
    if (!user || cartSyncState !== 'ready' || items.length === 0) {
      setQuote(null);
      return;
    }
    let active = true;
    api<Quote>('/checkout/quote', {
      method: 'POST',
      body: JSON.stringify({ couponCode: coupon || null, paymentMethod: method, cardNetwork: isCard ? cardNetwork : null }),
    })
      .then((value) => { if (active) { setQuote(value); setError(''); } })
      .catch((cause) => { if (active) { setQuote(null); setError(cause instanceof Error ? cause.message : 'We could not refresh your order total.'); } });
    return () => { active = false; };
  }, [user, cartSyncState, method, cardNetwork, isCard, coupon, items]);

  const retryCartSync = async () => {
    setCartSyncState('syncing');
    setError('');
    try {
      await syncCart();
      setCartSyncState('ready');
    } catch (cause) {
      setCartSyncState('failed');
      setError(cause instanceof Error ? cause.message : 'We could not sync your bag. Please try again.');
    }
  };

  const updateShipping = (key: keyof Shipping, value: string) => {
    setShipping((current) => ({ ...current, [key]: value }));
  };

  const applySuggestion = (suggestion: AddressSuggestion) => {
    setShipping((current) => ({
      ...current,
      address: suggestion.streetLine,
      city: suggestion.city || current.city,
      postalCode: suggestion.postalCode || current.postalCode,
      country: suggestion.country || current.country,
    }));
  };

  const applySavedAddress = (id: string) => {
    const address = savedAddresses.find((item) => item.id === id);
    if (!address) return;
    setShipping((current) => ({
      ...current,
      name: address.recipientName || current.name,
      phone: address.phone || current.phone,
      address: address.address,
      city: address.city,
      postalCode: address.postalCode,
      country: address.country,
    }));
    setMessage('Saved delivery details added.');
  };

  const quoteForCoupon = async (code: string) => api<Quote>('/checkout/quote', {
    method: 'POST',
    body: JSON.stringify({
      couponCode: code,
      paymentMethod: method,
      cardNetwork: isCard ? cardNetwork : null,
    }),
  });

  const applyCoupon = async () => {
    const code = couponEntry.trim().toUpperCase();
    if (!code) { setCouponNote('Enter a code to check it.'); return; }
    try {
      const nextQuote = await quoteForCoupon(code);
      setCoupon(code);
      setQuote(nextQuote);
      setCouponNote('Code applied. You saved ' + formatINR(nextQuote.couponDiscountCents) + '.');
      setError('');
    } catch (cause) {
      setCouponNote(cause instanceof Error ? cause.message : 'That code is not available.');
    }
  };

  const selectTab = (tab: PaymentTab) => {
    setMessage('');
    if (tab === 'upi') { setMethod('UPI_GPAY'); setCardNetwork(''); }
    if (tab === 'cards') { setMethod('CREDIT_CARD'); setCardNetwork('HDFC'); }
    if (tab === 'netbanking') { setMethod('NET_BANKING'); setCardNetwork(''); }
    if (tab === 'cod') { setMethod('COD'); setCardNetwork(''); }
  };

  const simulateScan = async () => {
    setQrLoading(true);
    setMessage('Demo scan complete. No payment was started.');
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    setQrLoading(false);
  };

  const placeOrder = async () => {
    setError('');
    setMessage('');
    if (!shipping.name.trim() || !shipping.email.trim() || !shipping.phone.trim() || !shipping.address.trim() || !shipping.city.trim() || !shipping.postalCode.trim() || !shipping.country.trim()) {
      setError('Complete the required delivery details to continue.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shipping.email)) {
      setError('Enter a valid email address for delivery updates.');
      return;
    }
    if (shipping.phone.replace(/\D/g, '').length < 7) {
      setError('Enter a valid phone number for the delivery team.');
      return;
    }
    setLoading(true);
    try {
      const result = await api<{ order: { id: string } }>('/orders/checkout', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotency.current },
        body: JSON.stringify({
          couponCode: coupon || null,
          paymentMethod: method,
          cardNetwork: isCard ? cardNetwork || null : null,
          paymentOutcome: 'SUCCESS',
          shipping,
        }),
      });
      clear();
      router.push('/orders/' + result.order.id + '?placed=1');
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 402) setError('The demo payment was declined. Your bag is unchanged.');
      else setError(cause instanceof Error ? cause.message : 'We could not place the demo order. Your bag is unchanged.');
    } finally {
      setLoading(false);
    }
  };

  if (!authChecked) return <div className="wrap loading-page"><LoaderCircle className="spin" /> Preparing secure checkout...</div>;
  if (!user) {
    return (
      <div className="wrap empty-state checkout-login">
        <span className="empty-icon"><CreditCard /></span>
        <h2>Sign in to finish your order.</h2>
        <p>Your bag is saved. Sign in to choose delivery and demo payment options.</p>
        <Link className="button button-coral" href="/login?next=/checkout">Sign in to continue <ArrowRight size={15} /></Link>
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <div className="wrap empty-state checkout-login">
        <span className="empty-icon"><PackageCheck /></span>
        <h2>Your bag is ready for a good find.</h2>
        <p>Add an item before starting checkout.</p>
        <Link className="button button-coral" href="/products">Browse the collection <ArrowRight size={15} /></Link>
      </div>
    );
  }

  return (
    <>
      <div className="page-top checkout-page-top">
        <div className="wrap">
          <div className="breadcrumbs"><Link href="/">Home</Link> / <Link href="/cart">Your bag</Link> / <span>Checkout</span></div>
          <div className="checkout-heading">
            <div><span className="eyebrow">A CALM, SECURE CHECKOUT</span><h1 className="page-title">A few details, then it is yours.</h1><p className="page-subtitle">Choose delivery and a payment option that suits you.</p></div>
            <div className="checkout-lock"><LockKeyhole size={16} /><span>Private and secure</span></div>
          </div>
          <div className="checkout-progress"><span className="complete"><i><Check size={12} /></i> Bag</span><b /><span className="active"><i>2</i> Delivery & payment</span><b /><span><i>3</i> Confirmation</span></div>
        </div>
      </div>

      <div className="wrap checkout-layout checkout-layout-pro">
        <div className="checkout-main">
          <section className="checkout-section checkout-card">
            <div className="checkout-section-title"><span className="checkout-step">01</span><div><h2>Delivery address</h2><p>Where should we send your order?</p></div><MapPin className="checkout-title-icon" /></div>
            {savedAddresses.length > 0 && (
              <label className="saved-address-select">
                <span>Use an address from your account</span>
                <span className="select-wrap"><select defaultValue="" onChange={(event) => applySavedAddress(event.target.value)}><option value="">Choose a saved address</option>{savedAddresses.map((address) => <option key={address.id} value={address.id}>{address.label} - {address.address}, {address.city}</option>)}</select><ChevronDown size={15} /></span>
              </label>
            )}
            <div className="form-grid checkout-form-grid">
              <FormField id="shipping-name" label="Full name" autoComplete="name" value={shipping.name} onChange={(value) => updateShipping('name', value)} placeholder="Name for the delivery" />
              <FormField id="shipping-email" label="Email for order updates" autoComplete="email" type="email" value={shipping.email} onChange={(value) => updateShipping('email', value)} placeholder="you@example.com" />
              <FormField id="shipping-phone" label="Mobile number" autoComplete="tel" type="tel" value={shipping.phone} onChange={(value) => updateShipping('phone', value)} placeholder="+91 98765 43210" full />
              <div className="form-field full">
                <label htmlFor="shipping-address-search">Street address</label>
                <AddressAutocomplete
                  id="shipping-address-search"
                  value={shipping.address}
                  country={shipping.country}
                  onChange={(value) => updateShipping('address', value)}
                  onSelect={applySuggestion}
                />
              </div>
              <FormField id="shipping-city" label="City / town" autoComplete="address-level2" value={shipping.city} onChange={(value) => updateShipping('city', value)} placeholder="City" />
              <FormField id="shipping-postal" label="Postal code" autoComplete="postal-code" value={shipping.postalCode} onChange={(value) => updateShipping('postalCode', value)} placeholder="PIN code" />
              <FormField id="shipping-country" label="Country" autoComplete="country-name" value={shipping.country} onChange={(value) => updateShipping('country', value)} placeholder="Country" full />
            </div>
            {message === 'Saved delivery details added.' && <p className="checkout-inline-success"><Check size={14} /> {message}</p>}
          </section>

          <section className="checkout-section checkout-card payment-card">
            <div className="checkout-section-title"><span className="checkout-step">02</span><div><h2>Payment method</h2><p>Choose how you would like to complete this demo order.</p></div><Wallet className="checkout-title-icon" /></div>
            <div className="demo-payment-banner"><span className="demo-lock"><ShieldCheck size={17} /></span><div><b>Demo checkout - no money will be charged</b><small>This preview does not collect card details or send a real payment. The QR below is decorative and cannot be scanned to pay.</small></div><span className="demo-badge">DEMO</span></div>
            <div className="payment-tabs" role="tablist" aria-label="Payment methods">
              <button type="button" role="tab" className={activeTab === 'upi' ? 'active' : ''} aria-selected={activeTab === 'upi'} onClick={() => selectTab('upi')}><Wallet size={17} /><span>UPI</span><small>Apps and QR</small></button>
              <button type="button" role="tab" className={activeTab === 'cards' ? 'active' : ''} aria-selected={activeTab === 'cards'} onClick={() => selectTab('cards')}><CreditCard size={17} /><span>Cards</span><small>Credit or debit</small></button>
              <button type="button" role="tab" className={activeTab === 'netbanking' ? 'active' : ''} aria-selected={activeTab === 'netbanking'} onClick={() => selectTab('netbanking')}><Landmark size={17} /><span>Net banking</span><small>Choose your bank</small></button>
              <button type="button" role="tab" className={activeTab === 'cod' ? 'active' : ''} aria-selected={activeTab === 'cod'} onClick={() => selectTab('cod')}><Banknote size={17} /><span>Pay on delivery</span><small>Cash to courier</small></button>
            </div>

            {activeTab === 'upi' && (
              <div className="payment-panel upi-panel">
                <div className="upi-apps">
                  <div className="payment-panel-heading"><h3>Choose a UPI app</h3><p>Use a familiar app in the demo preview.</p></div>
                  <div className="upi-app-grid">
                    <button type="button" className={method === 'UPI_GPAY' ? 'selected' : ''} onClick={() => setMethod('UPI_GPAY')}><PaymentLogo brand="gpay" /><span>Google Pay</span></button>
                    <button type="button" className={method === 'UPI_PHONEPE' ? 'selected' : ''} onClick={() => setMethod('UPI_PHONEPE')}><PaymentLogo brand="phonepe" /><span>PhonePe</span></button>
                    <button type="button" className={method === 'UPI_PAYTM' ? 'selected' : ''} onClick={() => setMethod('UPI_PAYTM')}><PaymentLogo brand="paytm" /><span>Paytm</span></button>
                  </div>
                  <div className="upi-note"><ShieldCheck size={15} /><span>No UPI ID is needed. Nothing is sent to an app; Place demo order only previews confirmation.</span></div>
                </div>
                <div className="demo-qr-card">
                  <span className="qr-kicker"><QrCode size={14} /> SAMPLE CODE</span>
                  <div className="demo-qr-frame"><DemoQr /><span>DEMO</span></div>
                  <b>Scan preview</b>
                  <small>Not a valid payment QR</small>
                  <button type="button" className="button button-soft qr-simulate" disabled={qrLoading} onClick={simulateScan}>{qrLoading ? <LoaderCircle size={15} className="spin" /> : <Check size={15} />} {qrLoading ? 'Checking...' : 'Preview scan'}</button>
                </div>
              </div>
            )}

            {activeTab === 'cards' && (
              <div className="payment-panel card-panel">
                <div className="payment-panel-heading"><h3>Card options</h3><p>Choose an eligible demo offer. No card number or CVV is needed.</p></div>
                <div className="accepted-card-brands" aria-label="Accepted card networks"><PaymentLogo brand="visa" /><PaymentLogo brand="mastercard" /><PaymentLogo brand="rupay" /><PaymentLogo brand="amex" /></div>
                <label className="form-field card-offer-select"><span>{method === 'CREDIT_CARD' ? 'Card offer' : 'Card network'}</span><span className="select-wrap"><select value={cardNetwork} onChange={(event) => setCardNetwork(event.target.value)}>{method === 'CREDIT_CARD' ? <><option value="HDFC">HDFC Bank - eligible offer</option><option value="ICICI">ICICI Bank - eligible offer</option><option value="STANDARD">Other eligible credit card</option><option value="AXIS_AMEX">Axis / Amex card</option></> : <><option value="VISA">Visa</option><option value="MASTERCARD">Mastercard</option><option value="RUPAY">RuPay</option></>}</select><ChevronDown size={15} /></span></label>
                <div className="card-kind-toggle" aria-label="Card type">
                  <button type="button" className={method === 'CREDIT_CARD' ? 'selected' : ''} onClick={() => { setMethod('CREDIT_CARD'); if (!['HDFC', 'ICICI', 'STANDARD', 'AXIS_AMEX'].includes(cardNetwork)) setCardNetwork('HDFC'); }}>Credit card</button>
                  <button type="button" className={method === 'DEBIT_CARD' ? 'selected' : ''} onClick={() => { setMethod('DEBIT_CARD'); if (!['VISA', 'MASTERCARD', 'RUPAY'].includes(cardNetwork)) setCardNetwork('VISA'); }}>Debit card</button>
                </div>
                <p className="payment-helper"><LockKeyhole size={14} /> This is a visual demo. Do not enter actual card details; this checkout never asks for them.</p>
              </div>
            )}

            {activeTab === 'netbanking' && (
              <div className="payment-panel bank-panel">
                <div className="payment-panel-heading"><h3>Select your bank</h3><p>Choose a bank to preview the net banking step.</p></div>
                <div className="bank-grid">
                  {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra', 'Other banks'].map((bank) => (
                    <button type="button" key={bank} className={selectedBank === bank ? 'selected' : ''} onClick={() => setSelectedBank(bank)}><Landmark size={17} /><span>{bank}</span>{selectedBank === bank && <Check size={14} />}</button>
                  ))}
                </div>
                <p className="payment-helper"><ShieldCheck size={14} /> Bank sign-in is not opened in this demo.</p>
              </div>
            )}

            {activeTab === 'cod' && (
              <div className="payment-panel cod-panel"><span className="cod-icon"><PackageCheck size={20} /></span><div><h3>Cash on delivery</h3><p>Pay the delivery partner when your order arrives. Your order will be marked as payment due.</p></div></div>
            )}
            {message && message !== 'Saved delivery details added.' && <p className="checkout-inline-success" role="status"><Check size={14} /> {message}</p>}
            {error && <p className="error-text checkout-error" role="alert">{error}</p>}
          </section>

          <section className="checkout-section checkout-card coupon-card">
            <div className="checkout-section-title"><span className="checkout-step">03</span><div><h2>Offers and savings</h2><p>Apply a code or review your payment offer.</p></div><Tag className="checkout-title-icon" /></div>
            {coupon && <p className="checkout-inline-success"><Check size={14} /> {coupon} applied. <button type="button" className="plain-action" onClick={() => { clearCoupon(); setCouponEntry(''); setCouponNote(''); }}>Remove</button></p>}
            <div className="coupon-box"><input value={couponEntry} onChange={(event) => setCouponEntry(event.target.value.toUpperCase())} placeholder="Enter a promo code" aria-label="Promo code" /><button type="button" onClick={() => void applyCoupon()}>Apply code</button></div>
            {couponNote && <p className={couponNote.includes('saved') ? 'success-text' : 'error-text'}>{couponNote}</p>}
            <div className="coupon-ideas"><span>TRY A CODE</span>{['WELCOME10', 'MEGA20', 'FLAT15'].map((code) => <button type="button" key={code} onClick={() => setCouponEntry(code)}>{code}</button>)}</div>
          </section>
        </div>

        <aside className="summary-card checkout-summary checkout-summary-pro">
          <div className="checkout-summary-heading"><div><span className="eyebrow">ORDER SUMMARY</span><h2>Your bag, beautifully sorted.</h2></div><span className="checkout-count">{items.length}</span></div>
          <div className="checkout-items">{items.map((line) => (
            <div className="checkout-item" key={line.variantId}>
              <div className="checkout-item-image"><Image src={line.product.imageUrl} alt="" width={58} height={58} /></div>
              <div className="checkout-item-copy"><b>{line.product.name}</b><small>{line.variant.name} · Qty {line.quantity}</small><strong>{formatINR(line.variant.priceCents * line.quantity)}</strong></div>
            </div>
          ))}</div>
          {quote ? (
            <>
              <div className="summary-row"><span>Items subtotal</span><b>{formatINR(quote.subtotalCents)}</b></div>
              {quote.couponDiscountCents > 0 && <div className="summary-row discount"><span>Promo savings</span><b>-{formatINR(quote.couponDiscountCents)}</b></div>}
              {quote.paymentDiscountCents > 0 && <div className="summary-row discount"><span>{quote.paymentOfferLabel || 'Payment offer'}</span><b>-{formatINR(quote.paymentDiscountCents)}</b></div>}
              <div className="summary-row"><span>Delivery</span><b>{quote.shippingCents ? formatINR(quote.shippingCents) : 'Free'}</b></div>
              <div className="summary-total"><span>Total due</span><b>{formatINR(quote.totalCents)}</b></div>
              {quote.savingsCents > 0 && <p className="savings-note"><Tag size={14} /> You save {formatINR(quote.savingsCents)} today</p>}
            </>
          ) : cartSyncState === 'failed' ? (
            <div className="summary-note"><p>We could not sync your bag to checkout.</p><button type="button" className="plain-action" onClick={() => void retryCartSync()}>Retry bag sync</button></div>
          ) : <p className="summary-note">{cartSyncState === 'syncing' ? 'Syncing your bag...' : 'Refreshing your secure total...'}</p>}
          <button type="button" className="button button-coral place-order place-order-pro" disabled={loading || items.length === 0 || !quote} onClick={() => void placeOrder()}>
            {loading ? <><LoaderCircle size={16} className="spin" /> Preparing order...</> : <>Place demo order <ArrowRight size={16} /></>}
          </button>
          <p className="demo-total-note">Demo only. No payment will be collected.</p>
          <div className="secure-note"><ShieldCheck size={17} /> <span>Secure details <i /> Easy 10-day returns</span></div>
          <div className="checkout-delivery-note"><Truck size={16} /><span>Free delivery on orders over INR 5,000</span></div>
          <Link className="checkout-back-to-bag" href="/cart"><Clock3 size={14} /> Need a moment? Return to your bag</Link>
        </aside>
      </div>
    </>
  );
}
