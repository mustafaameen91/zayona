"use client";

import { startTransition, useActionState, useState } from "react";
import { Banknote, CalendarClock, Plus, Trash2 } from "lucide-react";
import { createSale, type CartLine, type SalePayload } from "./actions";
import { Field, FormMessage, Panel, type FormState } from "@/components/ui";
import { InstallmentChain } from "@/components/InstallmentChain";
import { formatMoney, parseAmount } from "@/lib/money";
import { count, formatDate } from "@/lib/dates";
import { dueDates, quote, schedule, type Adjust, type Frequency } from "@/lib/installments";
import { frequencyLabel } from "@/lib/plans";
import { allowsInstallments, type Category } from "@/lib/catalog";

type Product = { id: string; name: string; brand: string | null; model: string | null; category: Category; cash_price: number; qty: number };
type Unit = { id: string; product_id: string; serial: string };
type Markup = { product_id: string; term_id: string; markup_type: "percent" | "fixed"; markup_value: number };
type Term = { id: string; months: number; plan: string; frequency: Frequency };
type Customer = { id: string; name: string; phone: string | null; rep_id: string | null };
type Rep = { id: string; name: string };

type Props = {
  products: Product[];
  units: Unit[];
  markups: Markup[];
  terms: Term[];
  customers: Customer[];
  reps: Rep[];
  roundingUnit: number;
  defaultRate: number;
  today: string;
};

const productLabel = (p: Product) => `${p.name}${p.model ? ` · ${p.model}` : ""} (${p.qty} بالمخزن)`;

function AdjustInput({ label, name, value, onChange, allowNone = true }: { label: string; name: string; value: { type: "none" | Adjust["type"]; raw: string }; onChange: (v: { type: "none" | Adjust["type"]; raw: string }) => void; allowNone?: boolean }) {
  return (
    <Field label={label} name={name}>
      <div className="flex gap-2">
        <select aria-label={`نوع ${label}`} className="field w-32 shrink-0" value={value.type} onChange={(e) => onChange({ ...value, type: e.target.value as "none" | Adjust["type"] })}>
          {allowNone && <option value="none">بدون</option>}
          <option value="percent">نسبة %</option>
          <option value="fixed">مبلغ</option>
        </select>
        <input id={name} disabled={value.type === "none"} inputMode="decimal" dir="ltr" className="field text-start" value={value.raw} onChange={(e) => onChange({ ...value, raw: e.target.value })} />
      </div>
    </Field>
  );
}

const toAdjust = (v: { type: "none" | Adjust["type"]; raw: string }): Adjust | null | "invalid" => {
  if (v.type === "none") return null;
  const n = parseAmount(v.raw);
  if (n === null) return v.raw.trim() ? "invalid" : null;
  return { type: v.type, value: n };
};

export function Pos(props: Props) {
  const [mode, setMode] = useState<"installment" | "cash">("installment");
  const [state, action, pending] = useActionState<FormState, FormData>(createSale, {});
  const submit = (payload: SalePayload) => {
    const fd = new FormData();
    fd.set("payload", JSON.stringify(payload));
    startTransition(() => action(fd));
  };

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label="نوع البيع" className="inline-flex self-start rounded-[var(--radius-control)] border border-line bg-panel p-1">
        {(
          [
            ["installment", "بالأقساط", CalendarClock],
            ["cash", "نقدي", Banknote],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            role="tab"
            aria-selected={mode === key}
            onClick={() => setMode(key)}
            className={`inline-flex items-center gap-2 h-10 px-5 rounded-[8px] text-[15px] transition-colors ${mode === key ? "bg-velvet-900 text-white" : "text-ink-soft hover:bg-ground"}`}
          >
            <Icon size={18} aria-hidden /> {label}
          </button>
        ))}
      </div>
      {mode === "installment" ? <InstallmentSale {...props} submit={submit} pending={pending} state={state} /> : <CashSale {...props} submit={submit} pending={pending} state={state} />}
    </div>
  );
}

type Sub = Props & { submit: (p: SalePayload) => void; pending: boolean; state: FormState };

function InstallmentSale({ products, units, markups, terms, customers, reps, roundingUnit, today, submit, pending, state }: Sub) {
  const devices = products.filter((p) => allowsInstallments(p.category));
  const [customerId, setCustomerId] = useState("");
  const [repId, setRepId] = useState("");
  const [productId, setProductId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [termId, setTermId] = useState("");
  const [markup, setMarkup] = useState<{ type: "none" | Adjust["type"]; raw: string }>({ type: "percent", raw: "" });
  const [discount, setDiscount] = useState<{ type: "none" | Adjust["type"]; raw: string }>({ type: "none", raw: "" });
  const [down, setDown] = useState("");
  const [notes, setNotes] = useState("");
  const [localError, setLocalError] = useState("");

  const product = devices.find((p) => p.id === productId);
  const term = terms.find((t) => t.id === termId);
  const productUnits = units.filter((u) => u.product_id === productId);

  // Prefill the product's default markup for this term; the seller may still change it.
  const applyDefault = (pid: string, tid: string) => {
    const m = markups.find((x) => x.product_id === pid && x.term_id === tid);
    setMarkup(m ? { type: m.markup_type, raw: String(m.markup_value) } : { type: "percent", raw: "" });
  };

  const preview = (() => {
    if (!product || !term) return null;
    const mk = toAdjust(markup);
    const dc = toAdjust(discount);
    const dp = down.trim() ? parseAmount(down) : 0;
    if (mk === "invalid" || mk === null) return { error: "اكتب التحميل." };
    if (dc === "invalid") return { error: "الخصم غير صحيح." };
    if (dp === null) return { error: "المقدمة غير صحيحة." };
    try {
      const q = quote(product.cash_price, mk, dc, dp);
      const s = schedule(q.remaining, dueDates(today, term.frequency, term.months), roundingUnit);
      return { q, s, mk, dc };
    } catch (e) {
      return { error: (e as Error).message };
    }
  })();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError("");
    if (!customerId) return setLocalError("اختر العميل.");
    if (!product) return setLocalError("اختر الجهاز.");
    if (!term) return setLocalError("اختر الخطة والمدة.");
    if (!preview || "error" in preview) return setLocalError(preview?.error ?? "");
    submit({ kind: "installment", customer_id: customerId, rep_id: repId || null, term_id: term.id, product_id: product.id, stock_unit_id: unitId || null, markup: preview.mk, discount: preview.dc, down_payment: preview.q.downPayment, notes });
  };

  const s = preview && !("error" in preview) ? preview.s : null;
  const q = preview && !("error" in preview) ? preview.q : null;

  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_24rem] items-start">
      <div className="flex flex-col gap-5">
        <Panel className="p-5 grid gap-4 md:grid-cols-2">
          <Field label="العميل" name="customer">
            <select
              id="customer"
              className="field"
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                setRepId(customers.find((c) => c.id === e.target.value)?.rep_id ?? "");
              }}
            >
              <option value="">اختر العميل…</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.phone ? ` · ${c.phone}` : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="المندوب" name="rep" hint="يتعبى من العميل، وتقدر تغيّره.">
            <select id="rep" className="field" value={repId} onChange={(e) => setRepId(e.target.value)}>
              <option value="">بدون مندوب</option>
              {reps.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="الجهاز" name="product">
            <select
              id="product"
              className="field"
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value);
                setUnitId("");
                if (termId) applyDefault(e.target.value, termId);
              }}
            >
              <option value="">اختر الجهاز…</option>
              {devices.map((p) => (
                <option key={p.id} value={p.id}>
                  {productLabel(p)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="IMEI أو الرقم التسلسلي" name="unit" hint={productUnits.length ? undefined : "ماكو أرقام مسجلة لهذا الجهاز."}>
            <select id="unit" className="field" value={unitId} onChange={(e) => setUnitId(e.target.value)} disabled={!productUnits.length}>
              <option value="">بدون</option>
              {productUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.serial}
                </option>
              ))}
            </select>
          </Field>
          <div className="md:col-span-2">
            <Field label="الخطة والمدة" name="term">
              <select
                id="term"
                className="field"
                value={termId}
                onChange={(e) => {
                  setTermId(e.target.value);
                  if (productId) applyDefault(productId, e.target.value);
                }}
              >
                <option value="">اختر…</option>
                {Object.entries(Object.groupBy(terms, (t) => t.plan)).map(([plan, ts]) => (
                  <optgroup key={plan} label={`${plan} (${frequencyLabel(ts![0].frequency)})`}>
                    {ts!.map((t) => (
                      <option key={t.id} value={t.id}>
                        {count(t.months, "شهر", "أشهر")}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
          </div>
        </Panel>

        <Panel className="p-5 grid gap-4 md:grid-cols-3">
          <AdjustInput label="التحميل" name="markup" value={markup} onChange={setMarkup} allowNone={false} />
          <AdjustInput label="الخصم" name="discount" value={discount} onChange={setDiscount} />
          <Field label="المقدمة (دينار)" name="down" hint="فارغ = بدون مقدمة">
            <input id="down" inputMode="numeric" dir="ltr" className="field text-start" value={down} onChange={(e) => setDown(e.target.value)} />
          </Field>
          <div className="md:col-span-3">
            <Field label="ملاحظات" name="notes">
              <input id="notes" className="field" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
          </div>
        </Panel>
      </div>

      <Panel className="p-5 lg:sticky lg:top-6">
        <h2 className="text-[16px] font-semibold mb-4">ملخص العقد</h2>
        {!q ? (
          <p className="text-[14.5px] text-ink-soft">{preview && "error" in preview ? preview.error : "اختر الجهاز والخطة حتى يطلع الحساب."}</p>
        ) : (
          <>
            <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-[14.5px]">
              <dt className="text-ink-soft">السعر النقدي</dt>
              <dd>{formatMoney(q.cashPrice)}</dd>
              <dt className="text-ink-soft">التحميل</dt>
              <dd>+ {formatMoney(q.markupAmount)}</dd>
              {q.discountAmount > 0 && (
                <>
                  <dt className="text-ink-soft">الخصم</dt>
                  <dd>− {formatMoney(q.discountAmount)}</dd>
                </>
              )}
              <dt className="font-semibold border-t border-line pt-2">المبلغ الكلي</dt>
              <dd className="font-semibold border-t border-line pt-2">{formatMoney(q.total)}</dd>
              <dt className="text-ink-soft">المقدمة</dt>
              <dd>{q.downPayment ? formatMoney(q.downPayment) : "بدون مقدمة"}</dd>
              <dt className="text-ink-soft">المتبقي بالأقساط</dt>
              <dd>{formatMoney(q.remaining)}</dd>
            </dl>
            {s && s.length > 0 && term && (
              <div className="mt-4 rounded-[var(--radius-control)] bg-gold-100/60 p-4">
                <p className="text-[15px]">
                  <strong className="font-semibold">{count(s.length, "قسط", "أقساط")}</strong> {frequencyLabel(term.frequency)}، كل قسط <strong className="font-semibold">{formatMoney(s[0].amount)}</strong>
                </p>
                {s.at(-1)!.amount !== s[0].amount && <p className="mt-1 text-[13px] text-ink-soft">القسط الأخير {formatMoney(s.at(-1)!.amount)} (فرق التقريب)</p>}
                <p className="mt-1 mb-3 text-[13px] text-ink-soft">
                  من {formatDate(s[0].dueDate)} إلى {formatDate(s.at(-1)!.dueDate)}
                </p>
                <InstallmentChain links={s.map((i) => ({ seq: i.seq, status: "due" as const, label: `${formatDate(i.dueDate)} · ${formatMoney(i.amount)}` }))} />
              </div>
            )}
          </>
        )}
        <div className="mt-5 flex flex-col gap-3">
          <FormMessage state={localError ? { error: localError } : state} />
          <button type="submit" disabled={pending || !q} className="btn-primary w-full">
            {pending ? "جارِ الحفظ…" : "تأكيد البيع بالأقساط"}
          </button>
        </div>
      </Panel>
    </form>
  );
}

function CashSale({ products, units, customers, reps, defaultRate, submit, pending, state }: Sub) {
  const [lines, setLines] = useState<(CartLine & { key: number })[]>([]);
  const [pick, setPick] = useState("");
  const [currency, setCurrency] = useState<"IQD" | "USD">("IQD");
  const [rate, setRate] = useState(String(defaultRate));
  const [discount, setDiscount] = useState<{ type: "none" | Adjust["type"]; raw: string }>({ type: "none", raw: "" });
  const [customerId, setCustomerId] = useState("");
  const [repId, setRepId] = useState("");
  const [localError, setLocalError] = useState("");

  const fx = currency === "USD" ? parseAmount(rate) : 1;
  const priceOf = (p: Product) => (fx ? (currency === "USD" ? Math.round((p.cash_price / fx) * 100) / 100 : p.cash_price) : 0);
  const subtotal = lines.reduce((s, l) => s + priceOf(products.find((p) => p.id === l.product_id)!) * l.qty, 0);
  const dc = toAdjust(discount);
  const discAmount = dc && dc !== "invalid" ? (dc.type === "percent" ? (currency === "USD" ? Math.round(subtotal * dc.value) / 100 : Math.round((subtotal * dc.value) / 100)) : dc.value) : 0;
  const total = subtotal - discAmount;

  const add = () => {
    if (!pick) return;
    const tracked = units.some((u) => u.product_id === pick);
    setLines((ls) =>
      !tracked && ls.some((l) => l.product_id === pick)
        ? ls.map((l) => (l.product_id === pick ? { ...l, qty: l.qty + 1 } : l))
        : [...ls, { key: Date.now(), product_id: pick, qty: 1 }], // IMEI-tracked: one line per piece
    );
    setPick("");
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError("");
    if (!lines.length) return setLocalError("السلة فارغة.");
    if (currency === "USD" && (!fx || fx < 100)) return setLocalError("اكتب سعر الصرف.");
    if (dc === "invalid") return setLocalError("الخصم غير صحيح.");
    if (discAmount > subtotal) return setLocalError("الخصم أكبر من المجموع.");
    const over = lines.find((l) => l.qty > (products.find((p) => p.id === l.product_id)?.qty ?? 0));
    if (over) return setLocalError("الكمية أكثر من الموجود بالمخزن.");
    submit({ kind: "cash", customer_id: customerId || null, rep_id: repId || null, currency, fx_rate: fx ?? 1, discount: dc, notes: "", items: lines.map(({ product_id, qty, stock_unit_id }) => ({ product_id, qty, stock_unit_id })) });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_24rem] items-start">
      <div className="flex flex-col gap-5">
        <Panel className="p-5">
          <div className="flex gap-2">
            <label htmlFor="pick" className="sr-only">
              إضافة منتج
            </label>
            <select id="pick" className="field" value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">اختر منتج للإضافة…</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {productLabel(p)}
                </option>
              ))}
            </select>
            <button type="button" onClick={add} disabled={!pick} className="btn-quiet shrink-0">
              <Plus size={18} aria-hidden /> إضافة
            </button>
          </div>
          {!lines.length ? (
            <p className="mt-5 text-[14.5px] text-ink-soft">السلة فارغة. اختر منتج وأضفه.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {lines.map((l) => {
                const p = products.find((x) => x.id === l.product_id)!;
                const pu = units.filter((u) => u.product_id === p.id);
                return (
                  <li key={l.key} className="grid gap-2 py-3 sm:grid-cols-[1fr_6rem_9rem_auto] sm:items-center">
                    <div>
                      <p className="font-medium">{p.name}</p>
                      {l.qty === 1 && pu.length > 0 && (
                        <select aria-label="IMEI" className="field mt-2 h-9 text-[13.5px]" value={l.stock_unit_id ?? ""} onChange={(e) => setLines((ls) => ls.map((x) => (x.key === l.key ? { ...x, stock_unit_id: e.target.value || null } : x)))}>
                          <option value="">بدون IMEI</option>
                          {pu.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.serial}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <input aria-label="الكمية" inputMode="numeric" dir="ltr" disabled={!!l.stock_unit_id} title={l.stock_unit_id ? "قطعة وحدة لكل IMEI" : undefined} className="field text-start" value={l.qty} onChange={(e) => setLines((ls) => ls.map((x) => (x.key === l.key ? { ...x, qty: Math.max(1, Math.floor(Number(e.target.value) || 1)), stock_unit_id: null } : x)))} />
                    <span className="whitespace-nowrap">{formatMoney(priceOf(p) * l.qty, currency)}</span>
                    <button type="button" aria-label={`حذف ${p.name}`} onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} className="grid place-items-center h-10 w-10 rounded-[var(--radius-control)] text-ink-soft hover:bg-overdue-soft hover:text-overdue">
                      <Trash2 size={18} aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
        <Panel className="p-5 grid gap-4 md:grid-cols-2">
          <Field label="العملة" name="currency">
            <select id="currency" className="field" value={currency} onChange={(e) => setCurrency(e.target.value as "IQD" | "USD")}>
              <option value="IQD">دينار عراقي</option>
              <option value="USD">دولار أمريكي</option>
            </select>
          </Field>
          {currency === "USD" ? (
            <Field label="سعر الصرف (دينار لكل دولار)" name="fx">
              <input id="fx" inputMode="decimal" dir="ltr" className="field text-start" value={rate} onChange={(e) => setRate(e.target.value)} />
            </Field>
          ) : (
            <AdjustInput label="الخصم" name="discount" value={discount} onChange={setDiscount} />
          )}
          {currency === "USD" && <AdjustInput label="الخصم" name="discount" value={discount} onChange={setDiscount} />}
          <Field label="العميل (اختياري)" name="customer">
            <select id="customer" className="field" value={customerId} onChange={(e) => { setCustomerId(e.target.value); setRepId(customers.find((c) => c.id === e.target.value)?.rep_id ?? ""); }}>
              <option value="">زبون نقدي</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="المندوب" name="rep">
            <select id="rep" className="field" value={repId} onChange={(e) => setRepId(e.target.value)}>
              <option value="">بدون مندوب</option>
              {reps.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </Field>
        </Panel>
      </div>
      <Panel className="p-5 lg:sticky lg:top-6">
        <h2 className="text-[16px] font-semibold mb-4">الحساب</h2>
        <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-[14.5px]">
          <dt className="text-ink-soft">المجموع</dt>
          <dd>{formatMoney(subtotal, currency)}</dd>
          {discAmount > 0 && (
            <>
              <dt className="text-ink-soft">الخصم</dt>
              <dd>− {formatMoney(discAmount, currency)}</dd>
            </>
          )}
          <dt className="font-semibold border-t border-line pt-2">المطلوب</dt>
          <dd className="font-semibold border-t border-line pt-2 text-[18px]">{formatMoney(total, currency)}</dd>
        </dl>
        <div className="mt-5 flex flex-col gap-3">
          <FormMessage state={localError ? { error: localError } : state} />
          <button type="submit" disabled={pending || !lines.length} className="btn-primary w-full">
            {pending ? "جارِ الحفظ…" : "تأكيد البيع النقدي"}
          </button>
        </div>
      </Panel>
    </form>
  );
}
