import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getConfig } from "@/lib/store";
import { sendDigest } from "@/lib/email-digest";
import { logActivity } from "@/lib/activity";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Sends yesterday's report right now, marked [Test], to the configured
 * recipients. Does not count as the day's scheduled send.
 */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const config = await getConfig(user.id);
  try {
    const sent = await sendDigest(user.id, config, { test: true });
    await logActivity({
      ownerId: user.id,
      level: "info",
      category: "email",
      message: `Test daily report sent to ${sent.recipients.join(", ")} (${sent.count} blog${sent.count === 1 ? "" : "s"} from yesterday).`,
    });
    return NextResponse.json({
      ok: true,
      message: `Test email sent to ${sent.recipients.join(", ")} — ${sent.count} blog${sent.count === 1 ? "" : "s"} from yesterday.`,
    });
  } catch (error) {
    return NextResponse.json({
      ok: false,
      message: error instanceof Error ? error.message : "Could not send the test email.",
    });
  }
}
