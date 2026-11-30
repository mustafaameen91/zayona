/** Iraqi mobile → international digits for wa.me: "0770 123 4567" → "9647701234567". Null if it is not a mobile number. */
export function waNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const d = phone.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/\D/g, "");
  if (/^9647\d{9}$/.test(d)) return d;
  if (/^07\d{9}$/.test(d)) return "964" + d.slice(1);
  if (/^7\d{9}$/.test(d)) return "964" + d;
  return null;
}

export function waLink(phone: string | null | undefined, text: string): string | null {
  const n = waNumber(phone);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : null;
}

const iqd = (n: number) => Math.round(n).toLocaleString("en-US");

export const reminderText = (name: string, amount: number, overdue: boolean) =>
  overdue
    ? `مرحباً ${name}، نذكّرك بوجود أقساط متأخرة بمبلغ ${iqd(amount)} دينار لدى بورصة زيونة. نرجو التسديد بأقرب وقت. شكراً لك.`
    : `مرحباً ${name}، نذكّرك بأن قسطك المستحق اليوم ${iqd(amount)} دينار لدى بورصة زيونة. شكراً لك.`;
