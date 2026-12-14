"use client";

import { useState } from "react";

type Props = { src?: string; alt: string; className?: string };

export function ProductImage({ src, alt, className = "" }: Props) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label="No image available"
        className={`flex items-center justify-center bg-neutral-100 text-sm text-neutral-400 dark:bg-neutral-800 ${className}`}
      >
        No image
      </div>
    );
  }

  return (
    // Product images come from arbitrary hosts, so next/image's remotePatterns can't be used.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
