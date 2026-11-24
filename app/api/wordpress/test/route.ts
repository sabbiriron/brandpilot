import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getConfig, resolveWordPressSite } from "@/lib/store";
import { checkConnection } from "@/lib/wordpress";

export const runtime = "nodejs";

/** Read-only connection probe — writes nothing to WordPress. */
export async function POST(request: Request) {
  const { siteId } = (await request.json()) as { siteId?: string };
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const config = await getConfig(user.id);
  const site = resolveWordPressSite(config, siteId);

  if (!site) {
    return NextResponse.json(
      { ok: false, message: "No WordPress site configured." },
      { status: 400 },
    );
  }

  return NextResponse.json(await checkConnection(site));
}
