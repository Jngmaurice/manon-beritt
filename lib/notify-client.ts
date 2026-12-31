"use client";

/** Meldet ein Ereignis an den Server, der dann Manon benachrichtigt. Fehler stören nie. */
export function notifyManon(kind: "booked" | "cancelled" | "changed", bookingId: unknown) {
  if (typeof bookingId !== "string") return;
  fetch(`/api/push/${kind}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bookingId }),
    keepalive: true,
  }).catch(() => {});
}
