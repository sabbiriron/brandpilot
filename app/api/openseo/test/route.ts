import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getConfig } from "@/lib/store";
import { fetchOpenSeoKeywords } from "@/lib/openseo";

export const runtime = "nodejs";

/** Diagnoses the OpenSEO MCP connection with a sample keyword lookup. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const config = await getConfig(user.id);
  if (!config.openseoApiKey) {
    return NextResponse.json({ ok: false, message: "No OpenSEO API key set." });
  }
  const body = (await request.json().catch(() => ({}))) as { seed?: string; country?: string };
  const seed = body.seed?.trim() || "seo tools";
  try {
    const data = await fetchOpenSeoKeywords({
      apiKey: config.openseoApiKey,
      seedKeyword: seed,
      country: body.country || "bd",
    });
    const ok = data.keywords.length > 0 || Boolean(data.raw.trim());
    return NextResponse.json({
      ok,
      message: ok
        ? `Connected — got ${data.keywords.length} keyword rows for "${seed}".`
        : `Connected to OpenSEO but no keyword data came back.${data.errors.length ? " " + data.errors.join("; ") : ""}`,
      keywordCount: data.keywords.length,
      sample: data.keywords.slice(0, 5),
      rawExcerpt: data.raw.slice(0, 500),
      errors: data.errors,
    });
  } catch (error) {
    return NextResponse.json({
      ok: false,
      message: `OpenSEO failed: ${error instanceof Error ? error.message : "unknown error"}`,
    });
  }
}
