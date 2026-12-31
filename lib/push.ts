import "server-only";
import { generateVAPIDKeys, sendNotification } from "web-push";
import { supabaseService } from "@/lib/supabase/server";

type Keys = { publicKey: string; privateKey: string };

/** VAPID-Schlüssel aus der Datenbank holen – beim ersten Mal erzeugen. */
export async function vapidKeys(): Promise<Keys> {
  const sb = supabaseService();
  const { data } = await sb.from("app_secrets").select("vapid_public, vapid_private").eq("id", 1).maybeSingle();
  if (data) return { publicKey: data.vapid_public, privateKey: data.vapid_private };

  const fresh = generateVAPIDKeys();
  await sb
    .from("app_secrets")
    .upsert({ id: 1, vapid_public: fresh.publicKey, vapid_private: fresh.privateKey }, { onConflict: "id", ignoreDuplicates: true });
  // Falls gleichzeitig jemand anderes Schlüssel angelegt hat: die gespeicherten nehmen
  const { data: stored } = await sb.from("app_secrets").select("vapid_public, vapid_private").eq("id", 1).single();
  return { publicKey: stored!.vapid_public, privateKey: stored!.vapid_private };
}

export type PushMessage = { title: string; body: string; url?: string; tag?: string };

/** Schickt eine Mitteilung an alle Geräte der Admins. Abgelaufene Geräte werden entfernt. */
export async function notifyAdmins(msg: PushMessage): Promise<number> {
  const sb = supabaseService();
  const { data: admins } = await sb.from("profiles").select("id").eq("role", "admin").eq("active", true);
  const ids = (admins ?? []).map((a) => a.id);
  if (!ids.length) return 0;
  const { data: subs } = await sb.from("push_subscriptions").select("*").in("user_id", ids);
  if (!subs?.length) return 0;

  const keys = await vapidKeys();
  const payload = JSON.stringify(msg);
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          payload,
          {
            TTL: 60 * 60 * 24,
            urgency: "high",
            vapidDetails: { subject: "https://manon-beritt.vercel.app", publicKey: keys.publicKey, privateKey: keys.privateKey },
          },
        );
        sent++;
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await sb.from("push_subscriptions").delete().eq("id", s.id);
      }
    }),
  );
  return sent;
}
