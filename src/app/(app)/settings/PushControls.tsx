"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Bell, BellRing } from "lucide-react";
import { saveSubscription, sendTestPush } from "./actions";
import { Panel, FormMessage, type FormState } from "@/components/ui";

const toKey = (b64: string) => {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

export function PushControls({ devices }: { devices: number }) {
  const [state, setState] = useState<FormState>({});
  // null on the server, real answer in the browser
  const supported = useSyncExternalStore(
    () => () => {},
    () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window,
    () => null,
  );
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (supported) navigator.serviceWorker.ready.then((r) => r.pushManager.getSubscription()).then((s) => setSubscribed(!!s));
  }, [supported]);

  const enable = async () => {
    setBusy(true);
    setState({});
    try {
      if ((await Notification.requestPermission()) !== "granted") throw new Error("الإذن مرفوض. فعّل الإشعارات من إعدادات المتصفح.");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!) });
      const r = await saveSubscription(sub.toJSON() as never);
      if (r.error) throw new Error(r.error);
      setSubscribed(true);
      setState({ ok: "تفعّلت الإشعارات على هذا الجهاز." });
    } catch (e) {
      setState({ error: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel className="p-5">
      <h2 className="text-[16px] font-semibold">الإشعارات</h2>
      <p className="mt-1 mb-4 text-[13.5px] text-ink-soft">
        توصل لكل جهاز مفعّل: المتأخرين بعد عدد الأيام المحدد، وتنبيه السيولة. الأجهزة المشتركة: {devices}. على الآيفون لازم تضيف التطبيق للشاشة الرئيسية أول.
      </p>
      {supported === false ? (
        <p className="text-[14px] text-due">هذا المتصفح ما يدعم الإشعارات.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={enable} disabled={busy || subscribed} className="btn-primary">
            <Bell size={18} aria-hidden /> {subscribed ? "مفعّلة على هذا الجهاز" : busy ? "جارِ التفعيل…" : "تفعيل على هذا الجهاز"}
          </button>
          <button
            type="button"
            className="btn-quiet"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setState(await sendTestPush());
              setBusy(false);
            }}
          >
            <BellRing size={18} aria-hidden /> إشعار تجريبي
          </button>
        </div>
      )}
      <div className="mt-3">
        <FormMessage state={state} />
      </div>
    </Panel>
  );
}
