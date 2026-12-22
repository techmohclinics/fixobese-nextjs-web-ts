import Image from "next/image";

/** MOH Clinics logo (public/brand/moh-clinics-logo.png, 600 x 317). */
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
      height={317}
      priority
      src="/brand/moh-clinics-logo.png"
      width={600}
    />
  );
}
