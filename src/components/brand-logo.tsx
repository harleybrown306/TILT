import Image from "next/image";
import Link from "next/link";

/** Original owner-supplied SVGs; never recolor, redraw or crop their paths. */
export function BrandLogo({ inverse = false }: { inverse?: boolean }) {
  return <Image src={inverse ? "/brand/v2/dark-tilt.svg" : "/brand/v2/tilt.svg"}
    alt="TILT" width={inverse ? 1044 : 1072} height={inverse ? 343 : 376}
    className="tilt-brand-logo" />;
}

export function BrandMasthead() {
  return <div className="tilt-brand-masthead"><Link href="/" aria-label="TILT dashboard"><BrandLogo /></Link></div>;
}
