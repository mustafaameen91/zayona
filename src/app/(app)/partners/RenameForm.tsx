"use client";

import { useActionState, useState } from "react";
import { Pencil } from "lucide-react";
import { renamePartner } from "./actions";
import { ActionForm, FormMessage, SubmitButton, type FormState } from "@/components/ui";

export function PartnerName({ id, name }: { id: string; name: string }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev: FormState, fd: FormData) => {
    const r = await renamePartner(prev, fd);
    if (r.ok) setEditing(false);
    return r;
  }, {});
  if (!editing)
    return (
      <div className="flex items-center gap-2">
        <p className="text-[16px] font-semibold">{name}</p>
        <button type="button" onClick={() => setEditing(true)} aria-label={`تعديل اسم ${name}`} className="grid place-items-center h-8 w-8 rounded-full text-ink-soft hover:bg-ground hover:text-ink">
          <Pencil size={15} aria-hidden />
        </button>
      </div>
    );
  return (
    <ActionForm action={action} state={state} pending={pending} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex gap-2">
        <input name="name" defaultValue={name} aria-label="اسم الشريك" autoFocus className="field h-9 text-[14.5px]" />
        <SubmitButton className="btn-primary h-9 text-[14px] shrink-0" pendingText="…">
          حفظ
        </SubmitButton>
        <button type="button" onClick={() => setEditing(false)} className="btn-quiet h-9 text-[14px] shrink-0">
          إلغاء
        </button>
      </div>
      <FormMessage state={state} />
    </ActionForm>
  );
}
