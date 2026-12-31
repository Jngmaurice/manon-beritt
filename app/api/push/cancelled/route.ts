import { handlePushEvent } from "@/lib/push-events";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return handlePushEvent(req, "cancelled");
}
