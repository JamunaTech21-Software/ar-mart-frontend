"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { en } from "@/i18n/en";
import { cn } from "@/lib/cn";

/** Large photo with its thumbnails (PDF 03). Thumbnails show only when there is more than one photo. */
export function ProductGallery({ images, name, badges }: { images: string[]; name: string; badges: ReactNode }) {
  const [index, setIndex] = useState(0);
  const current = images[index] ?? images[0];

  return (
    <div className="min-w-0">
      <div className="relative aspect-square overflow-hidden rounded-card border border-border bg-sand">
        {current ? (
          <Image
            src={current}
            alt={name}
            fill
            preload={index === 0}
            sizes="(min-width: 1280px) 576px, (min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        ) : null}
        <div className="absolute top-3.5 left-3.5 flex gap-2">{badges}</div>
      </div>
      {images.length > 1 ? (
        <ul className="mt-3 flex flex-wrap gap-2.5">
          {images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                aria-label={en.productPage.showPhoto(i + 1, images.length)}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
                className={cn(
                  "relative block size-[72px] overflow-hidden rounded-lg border-2 bg-sand",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  i === index ? "border-primary" : "border-border hover:border-border-strong",
                )}
              >
                <Image src={src} alt="" fill sizes="72px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
