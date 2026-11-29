"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, ChevronRight, Megaphone } from "lucide-react";
import { AnnouncementDetailContent } from "@/components/announcements/announcement-detail";
import { Avatar } from "@/components/ui/avatar";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import {
  ANNOUNCEMENT_CATEGORY_META,
  ANNOUNCEMENT_PRIORITY_META,
  announcementSummary,
  cn,
  formatDateTime,
  ROLE_META,
} from "@/lib/utils";
import type { Announcement, UserRole } from "@/types";

const AUTO_SLIDE_MS = 7000;

export function AnnouncementShowcase({
  announcements,
  role,
}: {
  announcements: Announcement[];
  role: UserRole;
}) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Announcement | null>(null);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const dragStart = useRef<number | null>(null);

  const count = announcements.length;
  const safeIndex = count ? index % count : 0;
  const isStaff = role === "admin" || role === "teacher";

  const go = useCallback(
    (delta: number) => {
      if (!count) return;
      setIndex((value) => (value + delta + count) % count);
      setStopped(true);
    },
    [count],
  );

  useEffect(() => {
    if (count <= 1 || hovering || focused || stopped) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % count);
    }, AUTO_SLIDE_MS);

    return () => window.clearInterval(timer);
  }, [count, hovering, focused, stopped]);

  const openDetail = (announcement: Announcement) => {
    setSelected(announcement);
    setStopped(true);
  };

  return (
    <>
      <section className="overflow-hidden rounded-lg border-[3px] border-ink bg-surface shadow-[4px_4px_0_#111111]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b-2 border-ink bg-brand-soft px-4 py-3 sm:px-5">
          <span aria-hidden className="size-2 border border-ink bg-brand" />
          <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink">Announcements</p>
          <p className="text-[11px] font-semibold text-ink-soft">
            ประกาศล่าสุด{count ? ` · ${count} รายการ` : ""}
          </p>

          <div className="ml-auto flex items-center gap-2">
            {count > 1 ? (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="size-8"
                  aria-label="ประกาศก่อนหน้า"
                  onClick={() => go(-1)}
                >
                  <ArrowLeft className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="size-8"
                  aria-label="ประกาศถัดไป"
                  onClick={() => go(1)}
                >
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            ) : null}
            <Link
              href="/announcements"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-ink underline-offset-4 hover:underline"
            >
              {isStaff ? "จัดการประกาศ" : "ดูทั้งหมด"} <ChevronRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {count === 0 ? (
          <EmptyState
            icon={<Megaphone className="size-5" />}
            title="ยังไม่มีประกาศ"
            description={
              isStaff
                ? "สร้างประกาศแรกเพื่อแจ้งข่าวสารให้สมาชิกในสถานศึกษาเห็นบนแดชบอร์ด"
                : "เมื่อครูหรือผู้ดูแลระบบเผยแพร่ประกาศ ประกาศจะแสดงที่นี่"
            }
            action={
              <ButtonLink href="/announcements" size="sm" variant={isStaff ? "primary" : "secondary"}>
                {isStaff ? "สร้างประกาศ" : "ดูหน้าประกาศ"}
              </ButtonLink>
            }
          />
        ) : (
          <>
            <div
              role="region"
              aria-roledescription="carousel"
              aria-label="ประกาศจากสถานศึกษา"
              className="relative touch-pan-y overflow-hidden"
              onMouseEnter={() => setHovering(true)}
              onMouseLeave={() => setHovering(false)}
              onFocusCapture={() => setFocused(true)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
              }}
              onPointerDown={(event) => {
                dragStart.current = event.clientX;
              }}
              onPointerUp={(event) => {
                if (dragStart.current === null) return;
                const delta = event.clientX - dragStart.current;
                dragStart.current = null;
                if (Math.abs(delta) > 44) go(delta < 0 ? 1 : -1);
              }}
              onPointerCancel={() => {
                dragStart.current = null;
              }}
            >
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${safeIndex * 100}%)` }}
              >
                {announcements.map((announcement, slideIndex) => {
                  const active = slideIndex === safeIndex;
                  const roleLabel = announcement.author?.role
                    ? ROLE_META[announcement.author.role].label
                    : "สถานศึกษา";

                  return (
                    <article
                      key={announcement.id}
                      role="group"
                      className="w-full shrink-0"
                      aria-hidden={!active}
                      inert={!active}
                      aria-roledescription="slide"
                      aria-label={`${slideIndex + 1} จาก ${count}`}
                    >
                      <div
                        className={cn(
                          "grid min-h-[260px]",
                          announcement.cover_url && "md:grid-cols-[1.12fr_0.88fr]",
                        )}
                      >
                        <div
                          className={cn(
                            "flex min-w-0 flex-col justify-between p-5 sm:p-7",
                            announcement.cover_url ? "bg-surface" : "bg-brand",
                          )}
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-ink/65">
                              <span>{ANNOUNCEMENT_CATEGORY_META[announcement.category].label}</span>
                              <span className="normal-case tracking-normal">
                                {announcement.class?.name ?? "ทั้งสถานศึกษา"}
                              </span>
                              {announcement.priority !== "normal" ? (
                                <span className="inline-flex items-center gap-1.5 normal-case tracking-normal text-ink">
                                  <span
                                    className={cn(
                                      "size-1.5 border border-ink",
                                      announcement.priority === "urgent" ? "bg-coral" : "bg-brand",
                                    )}
                                  />
                                  {ANNOUNCEMENT_PRIORITY_META[announcement.priority].label}
                                </span>
                              ) : null}
                            </div>

                            <h2 className="mt-3 text-[25px] font-bold leading-[1.16] tracking-[-0.045em] text-ink sm:text-[32px]">
                              {announcement.title}
                            </h2>
                            <p className="mt-2.5 line-clamp-3 max-w-2xl text-[13px] leading-6 text-ink/75">
                              {announcementSummary(announcement)}
                            </p>
                          </div>


                          <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-ink/15 pt-4">
                            <div className="flex min-w-0 items-center gap-2">
                              <Avatar
                                name={announcement.author?.full_name ?? "สถานศึกษา"}
                                src={announcement.author?.avatar_url}
                                size="xs"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-[12px] font-semibold text-ink">
                                  {announcement.author?.full_name ?? "สถานศึกษา"}
                                </p>
                                <p className="text-[10.5px] text-ink/60">{roleLabel}</p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 text-[10.5px] text-ink/60">
                                <CalendarDays className="size-3.5" />
                                {formatDateTime(announcement.publish_at)}
                              </span>
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => openDetail(announcement)}
                              >
                                อ่านรายละเอียด <ArrowRight className="size-3.5" />
                              </Button>
                            </div>
                          </div>
                        </div>

                        {announcement.cover_url ? (
                          <div className="relative order-first min-h-44 border-b-2 border-ink md:order-last md:min-h-full md:border-b-0 md:border-l-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={announcement.cover_url}
                              alt={announcement.title}
                              className="absolute inset-0 h-full w-full object-cover"
                            />
                          </div>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
              <p className="sr-only">
                ประกาศที่ {safeIndex + 1} จาก {count}
              </p>
            </div>

            {count > 1 ? (
              <div className="flex items-center justify-between gap-3 border-t-2 border-ink bg-surface-muted px-4 py-2.5 sm:px-5">
                <div className="flex items-center gap-1.5">
                  {announcements.map((announcement, dotIndex) => (
                    <button
                      key={announcement.id}
                      type="button"
                      aria-label={`ไปยังประกาศที่ ${dotIndex + 1}`}
                      aria-current={dotIndex === safeIndex}
                      onClick={() => {
                        setIndex(dotIndex);
                        setStopped(true);
                      }}
                      className="flex size-5 items-center justify-center"
                    >
                      <span
                        className={cn(
                          "block h-1.5 border border-ink transition-all",
                          dotIndex === safeIndex ? "w-5 bg-brand" : "w-1.5 bg-white",
                        )}
                      />
                    </button>
                  ))}
                </div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted tabular-nums">
                  {safeIndex + 1} / {count}
                </p>
              </div>
            ) : null}
          </>
        )}
      </section>

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title="รายละเอียดประกาศ"
        description={selected ? ANNOUNCEMENT_CATEGORY_META[selected.category].label : undefined}
        size="lg"
      >
        {selected ? (
          <>
            <AnnouncementDetailContent announcement={selected} />
            <div className="mt-6 flex justify-end border-t border-line pt-4">
              <Button type="button" variant="secondary" onClick={() => setSelected(null)}>
                ปิด
              </Button>
            </div>
          </>
        ) : null}
      </Modal>
    </>
  );
}
