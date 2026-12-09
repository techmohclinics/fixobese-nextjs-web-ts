// In-memory replacement for `next/navigation` in component tests:
//   vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
import { useSyncExternalStore } from "react";

let url = "/list";
const history: string[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const navigation = {
  reset(initial = "/list") {
    url = initial;
    history.length = 0;
    emit();
  },
  get url() {
    return url;
  },
  back() {
    const previous = history.pop();
    if (previous !== undefined) {
      url = previous;
      emit();
    }
  },
};

export function useSearchParams() {
  const current = useSyncExternalStore(
    subscribe,
    () => url,
    () => url,
  );
  return new URLSearchParams(current.split("?")[1] ?? "");
}
export function usePathname() {
  const current = useSyncExternalStore(
    subscribe,
    () => url,
    () => url,
  );
  return current.split("?")[0];
}
export function useRouter() {
  return {
    push(next: string) {
      history.push(url);
      url = next;
      emit();
    },
    replace(next: string) {
      url = next;
      emit();
    },
    back: () => navigation.back(),
    refresh() {},
    prefetch() {},
  };
}
