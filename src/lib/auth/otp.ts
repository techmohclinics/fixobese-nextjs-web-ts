/** Digits only, at most 6 (paste of "123 456" or "123-456" works). */
export const otpDigits = (value: string) =>
  value.replace(/\D/g, "").slice(0, 6);

/** Fill boxes from `start` with the digits of `pasted`; extra digits are ignored. */
export function fillBoxes(boxes: string[], start: number, pasted: string) {
  const next = [...boxes];
  const digits = otpDigits(pasted);
  for (let i = 0; i < digits.length && start + i < next.length; i += 1)
    next[start + i] = digits[i];
  return {
    boxes: next,
    focus: Math.min(start + digits.length, next.length - 1),
    full: next.every(Boolean),
  };
}

/** "+91 98••• ••657" style mask comes from the server; never rebuild it from a number. */
export const parseMask = (
  cookie: string | undefined,
  now: number = Date.now(),
) => {
  const [mask = "", resend = "30", sentAt = ""] = (cookie ?? "").split("|");
  const wait = Number(resend);
  const total = Number.isFinite(wait) && wait > 0 ? wait : 30;
  const sent = Number(sentAt);
  // A page reload counts from when the code was sent, not from 30 again.
  const resendIn =
    sentAt && Number.isFinite(sent)
      ? Math.max(0, Math.ceil(total - (now - sent) / 1000))
      : total;
  return { mask, resendIn };
};
