"use client";

import { useState } from "react";
import { ProductImage } from "./ProductImage";

export function Gallery({ urls, alt }: { urls: string[]; alt: string }) {
  const [index, setIndex] = useState(0);
  const current = urls[index];

  return (
    <div className="space-y-3">
      <ProductImage
        key={current}
        src={current}
        alt={alt}
        className="aspect-square w-full rounded-xl"
      />

      {urls.length > 1 && (
        <ul aria-label="Product images" className="flex gap-2 overflow-x-auto pb-1">
          {urls.map((url, i) => (
            <li key={url} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show image ${i + 1} of ${urls.length}`}
                aria-pressed={i === index}
                className={`overflow-hidden rounded-lg border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  i === index ? "border-blue-600" : "border-transparent"
                }`}
              >
                <ProductImage src={url} alt="" className="h-16 w-16" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
