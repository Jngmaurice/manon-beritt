import { iconResponse } from "@/lib/icon";

export async function GET(req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const n = Math.min(1024, Math.max(16, Number(size) || 192));
  const maskable = new URL(req.url).searchParams.has("maskable");
  return iconResponse(n, maskable);
}
