import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getConfig } from "@/lib/store";
import { testMagnific } from "@/lib/magnific";

export const runtime = "nodejs";

/** Validates the Magnific key (lists tasks — no image generation, no credits). */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const config = await getConfig(user.id);
  const result = await testMagnific(config.magnificApiKey);
  return NextResponse.json(result);
}
