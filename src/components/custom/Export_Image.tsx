"use client";

import { type ReactNode, useState } from "react";
import { get_web_address } from "@/lib/given_text";

/**
 * An image from the export, loaded straight from TikTok. Its links stop working after a while, and then `fallback` takes its
 * place.
 */
export default function Export_Image({
  src,
  alt,
  fallback = null,
  className,
}: {
  src: string;
  alt: string;
  fallback?: ReactNode;
  className?: string;
}) {
  const [failed_address, set_failed_address] = useState<string | null>(null);
  const address = get_web_address(src);
  if (!address || address === failed_address) return fallback;

  return (
    <img
      src={address}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => set_failed_address(address)}
      className={className}
    />
  );
}
