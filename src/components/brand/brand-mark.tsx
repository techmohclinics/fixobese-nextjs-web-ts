import Image from "next/image";

/** MOH Clinics logo (public/brand/moh-clinics-logo.png, 1200 x 634). */
export default function BrandMark({
  className = "h-14 w-auto",
}: {
  className?: string;
}) {
  return (
    <Image
      alt=""
      aria-hidden="true"
      className={className}
      height={634}
      priority
      src="/brand/moh-clinics-logo.png"
      width={1200}
    />
  );
}
