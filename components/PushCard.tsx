"use client";
import { useEffect, useState } from "react";
import { ErrorBox, InfoBox } from "./ui";
import { useProfile } from "./ProfileContext";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

type State = "laden" | "nicht-moeglich" | "ios-installieren" | "blockiert" | "aus" | "an";

function toKey(base64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function registration() {
  const existing = await navigator.serviceWorker.getRegistration();
  if (existing) return existing;
  await navigator.serviceWorker.register("/sw.js");
  return navigator.serviceWorker.ready;
}

/** Mitteilungen bei neuen Buchungen auf diesem Gerät an- und ausschalten. */
export function PushCard() {
  const me = useProfile();
  const [state, setState] = useState<State>("laden");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!supported) {
        const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
        const standalone = window.matchMedia("(display-mode: standalone)").matches;
        return setState(ios && !standalone ? "ios-installieren" : "nicht-moeglich");
      }
      if (Notification.permission === "denied") return setState("blockiert");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      setState(sub ? "an" : "aus");
    })().catch(() => setState("nicht-moeglich"));
  }, []);

  async function enable() {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState(perm === "denied" ? "blockiert" : "aus");
        return;
      }
      const res = await fetch("/api/push/key");
      if (!res.ok) throw new Error("Schlüssel konnte nicht geladen werden.");
      const { publicKey } = (await res.json()) as { publicKey: string };
      const reg = await registration();
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(publicKey) }));
      const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
      const sb = supabaseBrowser();
      await sb.from("push_subscriptions").delete().eq("endpoint", json.endpoint);
      const { error } = await sb.from("push_subscriptions").insert({
        user_id: me.id, endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth,
      });
      if (error) throw error;
      setState("an");
      setInfo("Aktiviert. Du bekommst jetzt auf diesem Gerät eine Mitteilung, sobald jemand bucht.");
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await supabaseBrowser().from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
        await sub.unsubscribe();
      }
      setState("aus");
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    setError(null);
    setInfo(null);
    const res = await fetch("/api/push/test", { method: "POST" });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { sent?: number };
    if (!res.ok) return setError("Test-Mitteilung konnte nicht gesendet werden.");
    setInfo(data.sent ? "Test-Mitteilung gesendet – sie sollte gleich erscheinen." : "Kein Gerät gefunden. Bitte erst aktivieren.");
  }

  return (
    <div className="card mt-6 space-y-4 p-5">
      <div>
        <p className="font-semibold">Mitteilung bei neuen Buchungen</p>
        <p className="text-sm text-muted">
          Sobald ein Besitzer einen Termin bucht, bekommst du eine Mitteilung auf dieses Gerät – auch wenn die App geschlossen ist. Nur bei neuen Buchungen, keine E-Mails.
        </p>
      </div>

      {state === "laden" && <p className="text-sm text-muted">Wird geprüft …</p>}
      {state === "ios-installieren" && (
        <InfoBox tone="warn">
          Auf dem iPhone gehen Mitteilungen nur, wenn die App auf dem Home-Bildschirm liegt: in Safari auf <strong>Teilen → Zum Home-Bildschirm</strong>, dann die App von dort öffnen und hier aktivieren.
        </InfoBox>
      )}
      {state === "nicht-moeglich" && (
        <InfoBox tone="warn">Dieser Browser unterstützt keine Mitteilungen. Öffne die App am besten auf dem Handy (vom Startbildschirm aus).</InfoBox>
      )}
      {state === "blockiert" && (
        <InfoBox tone="warn">
          Mitteilungen sind für diese Seite blockiert. Erlaube sie in den Einstellungen deines Handys bzw. Browsers für „Manon Theobald Beritt“ und lade die Seite neu.
        </InfoBox>
      )}
      {state === "an" && <p className="rounded-xl bg-free-soft p-3 text-sm font-semibold text-free">Auf diesem Gerät aktiviert ✓</p>}

      <ErrorBox>{error}</ErrorBox>
      {info && <p className="text-sm text-muted">{info}</p>}

      <div className="flex flex-wrap gap-2">
        {state === "aus" && (
          <button className="btn-primary flex-1" onClick={enable} disabled={busy}>
            {busy ? "…" : "Auf diesem Gerät aktivieren"}
          </button>
        )}
        {state === "an" && (
          <>
            <button className="btn-secondary flex-1" onClick={test} disabled={busy}>Test-Mitteilung</button>
            <button className="btn-ghost flex-1 text-danger" onClick={disable} disabled={busy}>Ausschalten</button>
          </>
        )}
      </div>
    </div>
  );
}
