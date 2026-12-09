const SENSITIVE_KEY =
  /password|otp|token|secret|authorization|cookie|api[_-]?key/i;
export const REDACTED = "[redacted]";

/** Deep-copy `value`, replacing the value of any sensitive-looking key. */
export function redact<T>(value: T): T {
  const seen = new WeakSet<object>();
  const walk = (input: unknown): unknown => {
    if (Array.isArray(input)) return input.map(walk);
    if (input instanceof Error) {
      return { name: input.name, message: input.message };
    }
    if (typeof input === "object" && input !== null) {
      if (seen.has(input)) return "[circular]";
      seen.add(input);
      return Object.fromEntries(
        Object.entries(input).map(([key, v]) => [
          key,
          SENSITIVE_KEY.test(key) ? REDACTED : walk(v),
        ]),
      );
    }
    return input;
  };
  return walk(value) as T;
}

/** Server logger that always redacts structured fields. */
export const safeLog = {
  info: (message: string, fields?: unknown) =>
    console.info(message, fields === undefined ? "" : redact(fields)),
  warn: (message: string, fields?: unknown) =>
    console.warn(message, fields === undefined ? "" : redact(fields)),
  error: (message: string, fields?: unknown) =>
    console.error(message, fields === undefined ? "" : redact(fields)),
};
