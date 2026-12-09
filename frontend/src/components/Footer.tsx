import Link from 'next/link';
import { ArrowUpRight, Instagram, Sparkles } from 'lucide-react';

export function Footer(){
  return <footer className="footer">
    <div className="wrap footer-top">
      <div className="footer-brand"><Link href="/" className="brand brand-light"><span className="brand-mark"><Sparkles size={20}/></span><span>Nexa<span>Mart</span><small>GOOD FINDS, EVERY DAY</small></span></Link><p>Little upgrades. Big everyday joy.<br/>Thoughtful tech for every day.</p><Link href="/categories">Explore every department <ArrowUpRight size={14}/></Link></div>
      <div><h4>Explore</h4><Link href="/products">All electronics</Link><Link href="/categories/electronics-audio">Audio &amp; headphones</Link><Link href="/categories/gaming-accessories">Gaming &amp; controllers</Link><Link href="/categories/home-desk-tech">Computers &amp; desk tech</Link><Link href="/categories">All tech departments</Link></div>
      <div><h4>Here to help</h4><Link href="/orders">Your orders</Link><Link href="/account">Your account</Link><Link href="/privacy">Privacy notice</Link><Link href="/terms">Terms of use</Link></div>
      <div className="newsletter"><span className="eyebrow">THE NICE LIST</span><h3>A good thing,<br/>once in a while.</h3><p>New finds and little perks. No noise.</p><form action="mailto:hello@nexamart.dev?subject=NexaMart%20Nice%20List" method="post" encType="text/plain"><input type="email" name="email" aria-label="Email for newsletter" placeholder="Your email address" required/><button aria-label="Join newsletter"><ArrowUpRight size={18}/></button></form><a className="insta" href="https://instagram.com" aria-label="Instagram"><Instagram size={17}/> @nexamart</a></div>
    </div>
    <div className="wrap footer-bottom"><span>© 2026 NexaMart Studio. Curated with care.</span><div><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><span>Visa · Mastercard · UPI · COD</span></div></div>
  </footer>;
}
