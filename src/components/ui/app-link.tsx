import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * The portal's link. It is `next/link` with prefetching OFF by default, so a page full of links
 * does not fetch every target in the background. Ask for it where it helps by passing
 * `prefetch` (`true` or `"auto"`) on that link. Use this instead of importing `next/link`.
 */
export default function Link({
  prefetch = false,
  ...props
}: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
