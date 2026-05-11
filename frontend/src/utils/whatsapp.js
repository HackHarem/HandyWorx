/** Build WhatsApp chat URL. Pass phone as entered (e.g. 082 123 4567 or +27821234567). */
export function whatsAppUrl(phone) {
  if (!phone || typeof phone !== 'string') return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 9) return null;
  const withCode = digits.startsWith('27') ? digits : '27' + digits.replace(/^0/, '');
  return `https://wa.me/${withCode}`;
}
