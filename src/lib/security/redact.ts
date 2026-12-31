const SENSITIVE_KEY =
  /password|otp|token|secret|authorization|cookie|api[_-]?key|file[_-]?content|content[_-]?base64|base64|attachment[_-]?(data|content)/i;
// Keys that hold one-time codes: only a bare 6-digit value is treated as a secret,
// so error `code` strings such as "invalid_credentials" stay readable.
const CODE_KEY = /^(otp|code|pin)$/i;
const OTP_VALUE = /^\d{6}$/;
// JWT-like strings and long base64 blobs (file contents) are never logged.
const JWT_VALUE = /^eyJ[\w-]+\.[\w-]+\.[\w-]*$/;
const BASE64_BLOB = /^[A-Za-z0-9+/_-]{200,}={0,2}$/;

function secretValue(key: string, value: unknown) {
  if (typeof value !== "string") return false;
  if (CODE_KEY.test(key) && OTP_VALUE.test(value)) return true;
  return JWT_VALUE.test(value) || BASE64_BLOB.test(value);
}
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
          SENSITIVE_KEY.test(key) || secretValue(key, v) ? REDACTED : walk(v),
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
