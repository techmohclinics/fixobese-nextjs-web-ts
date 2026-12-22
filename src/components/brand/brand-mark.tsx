import Image from "next/image";

/**
 * MOH Clinics logo (public/brand, 1200 x 634). `light` is the white-lettered
 * version for the navy top bar; the default suits light backgrounds.
 */
export default function BrandMark({
  className = "h-14 w-auto",
  light = false,
}: {
  className?: string;
  light?: boolean;
}) {
  return (
    <Image
      alt=""
      aria-hidden="true"
      className={className}
      height={634}
      priority
      src={
        light
          ? "/brand/moh-clinics-logo-light.png"
          : "/brand/moh-clinics-logo.png"
      }
      width={1200}
    />
  );
}
