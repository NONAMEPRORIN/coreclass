import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Award, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getSharedPortfolio } from "@/lib/queries/portfolio";
import { formatDate } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getSharedPortfolio(slug);
  return { title: data?.profile.full_name ? `พอร์ตโฟลิโอ ${data.profile.full_name}` : "พอร์ตโฟลิโอ" };
}

export default async function SharedPortfolioPage({ params }: { params: Params }) {
  const { slug } = await params;
  const data = await getSharedPortfolio(slug);
  if (!data) notFound();
  const { profile, portfolio, items } = data;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <header className="border-b-2 border-ink/15 pb-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Student portfolio</p>
        <h1 className="mt-1 text-3xl font-bold tracking-[-0.035em] text-ink">{profile.full_name}</h1>
        <p className="mt-1 text-sm text-muted">{profile.class_name ?? "นักเรียน"}</p>
        {portfolio.headline ? <p className="mt-3 text-base font-semibold text-ink">{portfolio.headline}</p> : null}
        {portfolio.bio ? <p className="mt-2 whitespace-pre-line text-[14px] leading-7 text-ink-soft">{portfolio.bio}</p> : null}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(portfolio.skills ?? []).map((skill) => (
            <Badge key={skill} tone="brand">
              {skill}
            </Badge>
          ))}
          {(portfolio.interests ?? []).map((interest) => (
            <Badge key={interest} tone="neutral">
              {interest}
            </Badge>
          ))}
        </div>
      </header>

      <section className="mt-8">
        <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
          <Award className="size-5" /> ผลงาน ({items.length})
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <article key={item.id} className="rounded-lg border-[3px] border-ink bg-surface p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{item.item_type}</p>
              <h3 className="mt-1 text-base font-bold text-ink">{item.title}</h3>
              {item.description ? <p className="mt-1 text-[13px] leading-6 text-ink-soft">{item.description}</p> : null}
              {item.issued_on ? <p className="mt-2 text-[11px] text-muted">{formatDate(item.issued_on)}</p> : null}
              {item.external_url ? (
                <a href={item.external_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-ink underline underline-offset-4">
                  <ExternalLink className="size-3.5" /> เปิดผลงาน
                </a>
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <footer className="mt-10 border-t border-line pt-4 text-xs text-muted">
        แชร์จาก CoreClass ·{" "}
        <Link href="/" className="font-semibold text-ink underline underline-offset-4">
          กลับหน้าแรก
        </Link>
      </footer>
    </main>
  );
}