import Link from "next/link";
import { redirect } from "next/navigation";
import { ActivityFeed } from "@/components/ActivityFeed";
import { activityCounts, countPublishedPosts, listActivity, listPublishedPosts } from "@/lib/activity";
import { getCurrentUser } from "@/lib/auth";
import { getConfigCached } from "@/lib/store";
import { addDays, dayRange, localYmd } from "@/lib/timezone";

export const dynamic = "force-dynamic";

const RANGES = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "all", label: "All" },
] as const;

type RangeId = (typeof RANGES)[number]["id"];

export default async function LogsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { range: rawRange } = await searchParams;
  const range: RangeId = RANGES.some((r) => r.id === rawRange) ? (rawRange as RangeId) : "7d";

  const config = await getConfigCached(user.id);
  const tz = config.emailDigest?.timezone || "Asia/Dhaka";
  const today = localYmd(new Date(), tz);
  const todayRange = dayRange(today, tz);

  const rangeBounds = (): { from?: Date; to?: Date } => {
    switch (range) {
      case "today":
        return todayRange;
      case "yesterday":
        return dayRange(addDays(today, -1), tz);
      case "7d":
        return { from: dayRange(addDays(today, -6), tz).from };
      case "30d":
        return { from: dayRange(addDays(today, -29), tz).from };
      default:
        return {};
    }
  };

  const [posts, postsToday, posts7d, counts, feed] = await Promise.all([
    listPublishedPosts(user.id, { ...rangeBounds(), limit: 300 }),
    countPublishedPosts(user.id, todayRange),
    countPublishedPosts(user.id, { from: dayRange(addDays(today, -6), tz).from }),
    activityCounts(user.id, new Date(Date.now() - 24 * 3600_000)),
    listActivity(user.id, { limit: 100 }),
  ]);

  const tiles = [
    { label: "Published today", value: postsToday, color: "var(--color-jade)" },
    { label: "Published · 7 days", value: posts7d, color: "var(--color-t1)" },
    {
      label: "Actions · 24h",
      value: counts.info + counts.success + counts.warn + counts.error,
      color: "var(--color-t1)",
    },
    {
      label: "Errors · 24h",
      value: counts.error,
      color: counts.error ? "var(--color-coral)" : "var(--color-t3)",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="eyebrow">Operations</p>
        <h1 className="mt-1 text-[24px] font-medium tracking-[-0.02em]">Logs</h1>
        <p className="mt-1 text-[12.5px] text-[var(--color-t2)]">
          Everything BrandPilot is doing and has done — agent steps, schedules,
          publishing, links, syncs and email reports — plus every live blog link.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="glass edge-lit px-5 py-4">
            <p className="eyebrow">{t.label}</p>
            <p className="tnum mt-2 text-[28px] font-medium leading-none" style={{ color: t.color }}>
              {t.value}
            </p>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-medium tracking-[-0.01em]">Published blogs</h2>
            <p className="mt-0.5 text-[11.5px] text-[var(--color-t3)]">
              Live links for every post BrandPilot published · times in {tz}
            </p>
          </div>
          <nav className="flex flex-wrap gap-1.5">
            {RANGES.map((r) => (
              <Link
                key={r.id}
                href={`/logs?range=${r.id}`}
                scroll={false}
                className="rounded-[6px] border px-2.5 py-1 text-[11.5px] transition-colors"
                style={{
                  borderColor: r.id === range ? "var(--color-brass-dim)" : "var(--color-line)",
                  color: r.id === range ? "var(--color-brass)" : "var(--color-t2)",
                  background:
                    r.id === range
                      ? "color-mix(in srgb, var(--color-brass) 8%, transparent)"
                      : "transparent",
                }}
              >
                {r.label}
              </Link>
            ))}
          </nav>
        </div>

        {posts.length === 0 ? (
          <div className="glass edge-lit px-6 py-10 text-center text-[12.5px] text-[var(--color-t3)]">
            No blogs published in this range.
          </div>
        ) : (
          <div className="scroll-thin max-h-[460px] overflow-auto glass edge-lit">
            <table className="w-full min-w-[860px] border-collapse text-[12.5px]">
              <thead className="sticky top-0 z-10 bg-[var(--color-s1)]">
                <tr>
                  {["Blog", "Website", "Keyword", "Published", "Live link"].map((h) => (
                    <th
                      key={h}
                      className="eyebrow whitespace-nowrap border-b border-[var(--color-line)] px-4 py-3 text-left"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {posts.map((p) => (
                  <tr
                    key={p.runId}
                    className="border-b border-[var(--color-line)] last:border-0 hover:bg-[var(--color-s2)]"
                  >
                    <td className="max-w-[340px] px-4 py-3">
                      <Link
                        href={`/history/${p.runId}`}
                        className="line-clamp-2 font-medium text-[var(--color-t1)] hover:text-[var(--color-brass)]"
                      >
                        {p.title}
                      </Link>
                      {p.brandName && (
                        <p className="mt-0.5 text-[11px] text-[var(--color-t3)]">{p.brandName}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[var(--color-t2)]">{p.siteLabel}</td>
                    <td className="max-w-[200px] truncate px-4 py-3 text-[var(--color-t2)]">
                      {p.keyword ?? "—"}
                    </td>
                    <td className="tnum whitespace-nowrap px-4 py-3 text-[var(--color-t3)]">
                      {new Date(p.publishedAt).toLocaleString("en-GB", {
                        timeZone: tz,
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="max-w-[300px] px-4 py-3">
                      <a
                        href={p.link}
                        target="_blank"
                        rel="noreferrer"
                        className="block truncate text-[var(--color-jade)] underline-offset-[3px] hover:underline"
                        title={p.link}
                      >
                        {p.link.replace(/^https?:\/\//, "")} ↗
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ActivityFeed initialEntries={feed.entries} initialNextBefore={feed.nextBefore} />
    </div>
  );
}
