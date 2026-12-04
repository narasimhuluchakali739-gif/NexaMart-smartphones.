'use client';

import Image from 'next/image';
import { useState } from 'react';

export function ProductPhoto({ src, alt, className = '', priority = false, sizes = '(max-width: 700px) 70vw, 360px' }: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  return <span className={`photo-frame ${loaded ? 'photo-loaded' : 'photo-loading'} ${className}`}>
    <Image
      src={failed ? '/images/products/headphones.svg' : src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      onLoad={() => setLoaded(true)}
      onError={() => { setFailed(true); setLoaded(true); }}
    />
  </span>;
}
