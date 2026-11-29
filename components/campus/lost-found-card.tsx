import { CalendarDays, MapPin, MessageSquare, PackageSearch } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/campus/action-form";
import { MediaImage } from "@/components/campus/media-image";
import { Field, Textarea } from "@/components/ui/input";
import type { SessionUser } from "@/lib/auth";
import { createLostFoundClaim, reviewLostFoundClaim, updateLostFoundStatus } from "@/lib/actions/lost-found";
import { formatDateTime } from "@/lib/utils";
import type { LostFoundPost, LostFoundStatus } from "@/types";

const STATUS_LABEL: Record<LostFoundStatus, string> = {
  open: "เปิดอยู่",
  found: "พบแล้ว",
  claim_pending: "รอตรวจสอบ",
  verified: "ยืนยันแล้ว",
  returned: "คืนแล้ว",
  expired: "หมดอายุ",
  rejected: "ปฏิเสธ",
};

const STATUS_TONE: Record<LostFoundStatus, BadgeTone> = {
  open: "success",
  found: "info",
  claim_pending: "warning",
  verified: "brand",
  returned: "neutral",
  expired: "neutral",
  rejected: "danger",
};

export function LostFoundCard({
  post,
  user,
  canReview,
}: {
  post: LostFoundPost;
  user: SessionUser;
  canReview: boolean;
}) {
  const isOwner = post.reporter_id === user.id;
  const canSeeClaims = isOwner || canReview;
  const canClaim = post.kind === "found" && !isOwner && (post.status === "open" || post.status === "found");

  return (
    <article className="grid gap-4 rounded-md border-2 border-ink/20 bg-white p-4 sm:grid-cols-[112px_minmax(0,1fr)]">
      <div className="flex h-28 items-center justify-center overflow-hidden rounded border-2 border-ink/20 bg-surface-muted">
        <MediaImage
          path={post.image_path}
          alt={post.item_name}
          fallback={<PackageSearch className="size-8 text-muted" />}
        />
      </div>

      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={post.kind === "lost" ? "danger" : "info"}>{post.kind === "lost" ? "ของหาย" : "ของที่พบ"}</Badge>
              <Badge tone={STATUS_TONE[post.status]}>{STATUS_LABEL[post.status]}</Badge>
            </div>
            <h3 className="mt-1.5 text-[15px] font-bold text-ink">{post.item_name}</h3>
            <p className="text-xs text-muted">
              {post.category}
              {post.color ? ` · ${post.color}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted">
            <Avatar name={post.reporter?.full_name ?? "ไม่ทราบชื่อ"} src={post.reporter?.avatar_url} size="xs" />
            <span>{post.reporter?.full_name ?? "ไม่ทราบชื่อ"}</span>
          </div>
        </div>

        {post.description ? <p className="text-[13px] leading-6 text-ink-soft">{post.description}</p> : null}

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" /> {post.location?.name ?? "ไม่ระบุสถานที่"}
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="size-3.5" /> {formatDateTime(post.occurred_at ?? post.created_at)}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="size-3.5" /> {post.claims?.length ?? 0} คำขอเคลม
          </span>
        </div>

        {canSeeClaims && post.claims?.length ? (
          <div className="space-y-2 rounded-md border border-line bg-surface-muted/60 p-3">
            {post.claims.map((claim) => (
              <div key={claim.id} className="space-y-1.5 border-b border-line/70 pb-2 last:border-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-ink">{claim.claimant?.full_name ?? "ผู้ขอรับคืน"}</p>
                  <Badge
                    tone={
                      claim.status === "returned"
                        ? "success"
                        : claim.status === "approved"
                          ? "brand"
                          : claim.status === "rejected"
                            ? "danger"
                            : "warning"
                    }
                  >
                    {claim.status === "pending"
                      ? "รอตรวจสอบ"
                      : claim.status === "approved"
                        ? "อนุมัติ"
                        : claim.status === "returned"
                          ? "คืนแล้ว"
                          : "ปฏิเสธ"}
                  </Badge>
                </div>
                <p className="text-xs leading-5 text-ink-soft">{claim.message}</p>
                {claim.proof ? <p className="text-[11px] text-muted">หลักฐาน: {claim.proof}</p> : null}
                {claim.review_note ? <p className="text-[11px] text-muted">หมายเหตุ: {claim.review_note}</p> : null}
                {claim.status === "pending" || claim.status === "approved" ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {claim.status === "pending" ? (
                      <>
                        <ActionButton
                          action={reviewLostFoundClaim}
                          payload={{ claim_id: claim.id, action: "approved" }}
                          variant="primary"
                        >
                          อนุมัติ
                        </ActionButton>
                        <ActionButton
                          action={reviewLostFoundClaim}
                          payload={{ claim_id: claim.id, action: "rejected" }}
                          variant="danger"
                        >
                          ปฏิเสธ
                        </ActionButton>
                      </>
                    ) : (
                      <ActionButton
                        action={reviewLostFoundClaim}
                        payload={{ claim_id: claim.id, action: "returned" }}
                        variant="primary"
                        confirmTitle="ยืนยันการคืนสิ่งของ?"
                        confirmDescription="ประกาศจะถูกปิดและบันทึกว่าคืนสิ่งของแล้ว"
                      >
                        บันทึกการคืน
                      </ActionButton>
                    )}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}

        {canClaim ? (
          <details className="rounded-md border border-line bg-surface-muted/40 p-3">
            <summary className="cursor-pointer text-xs font-bold text-ink">ส่งคำขอรับคืน</summary>
            <ActionForm action={createLostFoundClaim} submitLabel="ส่งคำขอเคลม" className="mt-3 space-y-3">
              <input type="hidden" name="post_id" value={post.id} />
              <Field label="อธิบายหลักฐานความเป็นเจ้าของ" htmlFor={`claim-${post.id}`} required>
                <Textarea id={`claim-${post.id}`} name="message" rows={2} maxLength={1000} required />
              </Field>
              <Field label="หลักฐานเพิ่มเติม (ลิงก์/รายละเอียด)" htmlFor={`proof-${post.id}`}>
                <Textarea id={`proof-${post.id}`} name="proof" rows={1} maxLength={500} />
              </Field>
            </ActionForm>
          </details>
        ) : null}

        {isOwner || canReview ? (
          <div className="flex flex-wrap gap-2">
            {post.status !== "returned" ? (
              <ActionButton
                action={updateLostFoundStatus}
                payload={{ post_id: post.id, status: "returned" }}
                confirmTitle="ปิดประกาศว่าคืนของแล้ว?"
                variant="secondary"
              >
                คืนของแล้ว
              </ActionButton>
            ) : null}
            {post.status !== "expired" && post.status !== "returned" ? (
              <ActionButton
                action={updateLostFoundStatus}
                payload={{ post_id: post.id, status: "expired" }}
                confirmTitle="ทำให้ประกาศหมดอายุ?"
                variant="ghost"
              >
                ปิดประกาศ
              </ActionButton>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}