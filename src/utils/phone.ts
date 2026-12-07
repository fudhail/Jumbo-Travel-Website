export function combineDialCode(code: string, number: string): string {
  const phone = number.trim();
  if (!phone) return "";
  // A pasted international number already includes its country code.
  if (phone.startsWith("+")) return phone;
  return `${code.trim()} ${phone}`;
}
