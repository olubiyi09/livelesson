export function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

/**
 * Turns a Nigerian mobile number typed in any common way
 * ("0803 123 4567", "803-123-4567", "+234 803 123 4567") into "+2348031234567".
 * Returns null if it is not a valid Nigerian mobile number.
 */
export function normalizeNigerianPhone(input: string): string | null {
  let digits = input.replace(/[^\d]/g, "");
  if (digits.startsWith("234")) digits = digits.slice(3);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return /^[789]\d{9}$/.test(digits) ? `+234${digits}` : null;
}

/** "+2348031234567" -> "+234 803 123 4567" */
export function formatNigerianPhone(e164: string): string {
  const d = e164.replace(/^\+234/, "");
  return `+234 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
}

export function isSixDigitCode(code: string): boolean {
  return /^\d{6}$/.test(code);
}
