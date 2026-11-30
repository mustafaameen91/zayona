import { MessageCircle } from "lucide-react";
import { reminderText, waLink } from "@/lib/whatsapp";

export function WhatsAppButton({ phone, name, amount, overdue }: { phone: string | null; name: string; amount: number; overdue: boolean }) {
  const href = waLink(phone, reminderText(name, amount, overdue));
  if (!href) return <span className="text-[12.5px] text-ink-faint">ماكو رقم موبايل</span>;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[var(--radius-control)] border border-paid/30 bg-paid-soft text-paid text-[13.5px] font-medium hover:bg-paid hover:text-white transition-colors">
      <MessageCircle size={16} aria-hidden /> واتساب
    </a>
  );
}
