import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import AppLink from "@/components/ui/app-link";

const seen: Record<string, unknown>[] = [];
vi.mock("next/link", () => ({
  default: ({ children, ...props }: Record<string, unknown>) => {
    seen.push(props);
    return <a href={String(props.href)}>{children as never}</a>;
  },
}));

describe("TC-HRD-004-20 links do not prefetch unless a page asks", () => {
  it("TC-HRD-004-20 prefetch is off by default and a page can switch it on", () => {
    seen.length = 0;
    render(
      <>
        <AppLink href="/a">A</AppLink>
        <AppLink href="/b" prefetch>
          B
        </AppLink>
        <AppLink href="/c" prefetch="auto">
          C
        </AppLink>
      </>,
    );
    expect(seen.map((p) => p.prefetch)).toEqual([false, true, "auto"]);
  });

  it("TC-HRD-004-20 no source file imports next/link directly except the wrapper", async () => {
    const { readdirSync, readFileSync, statSync } = await import("node:fs");
    const { join } = await import("node:path");
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (
          /\.(ts|tsx)$/.test(name) &&
          !/\.test\./.test(name) &&
          !full.endsWith("app-link.tsx") &&
          /from "next\/link"/.test(readFileSync(full, "utf8"))
        )
          offenders.push(full);
      }
    };
    walk(join(process.cwd(), "src"));
    expect(offenders).toEqual([]);
  });
});
