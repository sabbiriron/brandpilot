import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getConfig, resolveHeadlessSite } from "@/lib/store";
import { checkConnection } from "@/lib/headless";

export const runtime = "nodejs";

/** Read-only reachability probe — writes nothing to the target. */
export async function POST(request: Request) {
  const { siteId } = (await request.json()) as { siteId?: string };
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const config = await getConfig(user.id);
  const site = resolveHeadlessSite(config, siteId);

  if (!site) {
    return NextResponse.json(
      { ok: false, message: "No headless site configured." },
      { status: 400 },
    );
  }

  return NextResponse.json(await checkConnection(site));
}
