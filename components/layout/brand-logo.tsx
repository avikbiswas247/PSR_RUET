import Image from "next/image";

interface BrandLogoProps {
  height?: number;
  className?: string;
  preload?: boolean;
}

export function BrandLogo({ height = 40, className = "", preload = false }: BrandLogoProps) {
  const width = (height * 2444) / 1005;

  return (
    <span
      className={`psr-brand-logo ${className}`}
      style={{ height, width }}
      role="img"
      aria-label="PSR Photographic Society logo"
    >
      <Image
        src="/psr-logo-dark.png"
        alt=""
        aria-hidden="true"
        fill
        sizes={`${Math.ceil(width)}px`}
        preload={preload}
        className="psr-brand-logo-image psr-brand-logo-dark"
      />
      <Image
        src="/psr-logo-light.png"
        alt=""
        aria-hidden="true"
        fill
        sizes={`${Math.ceil(width)}px`}
        className="psr-brand-logo-image psr-brand-logo-light"
      />
    </span>
  );
}

interface BrandSymbolProps {
  size: number;
  className?: string;
}

export function BrandSymbol({ size, className = "" }: BrandSymbolProps) {
  return (
    <span className={`psr-brand-symbol ${className}`} style={{ width: size, height: size }}>
      <Image src="/psr-icon.png" alt="" aria-hidden="true" fill sizes={`${size}px`} />
      <span className="psr-brand-symbol-ink" aria-hidden="true" />
    </span>
  );
}
