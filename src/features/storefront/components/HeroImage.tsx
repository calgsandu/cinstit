"use client";

import Image from "next/image";

const heroImageCache = new Map<string, Promise<void> | true>();

function readImage(src: string) {
  if (typeof window === "undefined") {
    return;
  }

  const cached = heroImageCache.get(src);
  if (cached === true) {
    return;
  }

  if (cached) {
    throw cached;
  }

  const promise = new Promise<void>((resolve, reject) => {
    const image = new window.Image();
    image.src = src;
    image.onload = () => {
      heroImageCache.set(src, true);
      resolve();
    };
    image.onerror = () => {
      heroImageCache.delete(src);
      reject(new Error(`Failed to preload image: ${src}`));
    };
  });

  heroImageCache.set(src, promise);
  throw promise;
}

type HeroImageProps = {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  priority?: boolean;
  sizes?: string;
};

export default function HeroImage({
  src,
  alt,
  width,
  height,
  className,
  priority,
  sizes,
}: HeroImageProps) {
  readImage(src);

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
      priority={priority}
      sizes={sizes}
    />
  );
}
