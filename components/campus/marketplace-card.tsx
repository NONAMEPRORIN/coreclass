import { Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ActionButton } from "@/components/ui/action-button";
import { MediaImage } from "@/components/campus/media-image";
import { deleteMarketplaceListing, moderateMarketplaceListing, updateListingStatus } from "@/lib/actions/marketplace";
import { formatTHB } from "@/lib/treasury-ui";
import { formatDateTime } from "@/lib/utils";
import type { MarketplaceListing } from "@/types";

const CONDITION_LABEL: Record<string, string> = {
  new: "ใหม่",
  like_new: "เหมือนใหม่",
  used: "ใช้แล้ว",
  fair: "พอใช้",
};

export function MarketplaceCard({
  listing,
  viewerId,
  canModerate,
}: {
  listing: MarketplaceListing;
  viewerId: string;
  canModerate: boolean;
}) {
  const isOwner = listing.seller_id === viewerId;

  return (
    <article className="overflow-hidden rounded-md border-2 border-ink/20 bg-white">
      <div className="grid h-40 place-items-center overflow-hidden bg-surface-muted">
        <MediaImage path={listing.image_path} alt={listing.title} fallback={<Store className="size-8 text-muted" />} />
      </div>
      <div className="space-y-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={listing.moderation_status === "approved" ? "success" : listing.moderation_status === "rejected" ? "danger" : "warning"}>
            {listing.moderation_status === "approved" ? "อนุมัติแล้ว" : listing.moderation_status === "rejected" ? "ไม่ผ่าน" : "รอตรวจ"}
          </Badge>
          <Badge tone="neutral">{listing.condition ? CONDITION_LABEL[listing.condition] ?? listing.condition : "ไม่ระบุสภาพ"}</Badge>
          {listing.status !== "available" ? <Badge tone="info">{listing.status}</Badge> : null}
        </div>
        <h3 className="text-[15px] font-bold text-ink">{listing.title}</h3>
        <p className="text-lg font-bold text-ink">{formatTHB(listing.price)} บาท</p>
        <p className="line-clamp-3 text-[13px] leading-5 text-ink-soft">{listing.description}</p>
        <p className="text-[11px] text-muted">
          {listing.seller?.full_name ?? "นักเรียน"} · {formatDateTime(listing.created_at)}
        </p>
        {listing.contact_note ? <p className="rounded bg-surface-muted px-2 py-1 text-[11px] text-ink-soft">{listing.contact_note}</p> : null}
        {listing.moderation_note ? <p className="text-[11px] text-rose-700">{listing.moderation_note}</p> : null}

        {isOwner ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {listing.status !== "sold" ? (
              <ActionButton action={updateListingStatus} payload={{ id: listing.id, status: "sold" }} variant="secondary">
                ทำเครื่องหมายว่าขายแล้ว
              </ActionButton>
            ) : null}
            {listing.status === "available" ? (
              <ActionButton action={updateListingStatus} payload={{ id: listing.id, status: "reserved" }} variant="ghost">
                จองไว้
              </ActionButton>
            ) : null}
            <ActionButton
              action={deleteMarketplaceListing}
              payload={{ id: listing.id }}
              variant="danger"
              confirmTitle="ลบประกาศ?"
              confirmDescription="ประกาศจะหายออกจากตลาดทันที"
            >
              ลบ
            </ActionButton>
          </div>
        ) : null}

        {canModerate && listing.moderation_status === "pending" ? (
          <div className="flex flex-wrap gap-2 pt-1">
            <ActionButton
              action={moderateMarketplaceListing}
              payload={{ id: listing.id, decision: "approved" }}
              variant="primary"
            >
              อนุมัติ
            </ActionButton>
            <ActionButton
              action={moderateMarketplaceListing}
              payload={{ id: listing.id, decision: "rejected" }}
              variant="danger"
              confirmTitle="ปฏิเสธประกาศ?"
            >
              ปฏิเสธ
            </ActionButton>
          </div>
        ) : null}
      </div>
    </article>
  );
}