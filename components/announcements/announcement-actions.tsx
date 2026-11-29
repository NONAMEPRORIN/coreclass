"use client";

import { Archive, Send, Trash2, Undo2 } from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { AnnouncementForm } from "@/components/announcements/announcement-form";
import { deleteAnnouncement, setAnnouncementStatus } from "@/lib/actions/announcements";
import { announcementIsScheduled } from "@/lib/utils";
import type { Announcement, UserRole } from "@/types";

export function AnnouncementActions({
  announcement,
  classes,
  author,
  isAdmin,
}: {
  announcement: Announcement;
  classes: { id: string; name: string }[];
  author: { fullName: string; role: UserRole };
  isAdmin: boolean;
}) {
  const scheduled = announcementIsScheduled(announcement);
  const canPublishNow = announcement.status !== "published" || scheduled;

  return (
    <div className="flex flex-wrap items-center gap-0.5">
      <div className="[&_button]:!gap-0 [&_button]:!px-0">
        <AnnouncementForm
          classes={classes}
          announcement={announcement}
          author={author}
          isAdmin={isAdmin}
          triggerLabel="แก้ไขประกาศ"
          variant="ghost"
          size="icon"
          iconOnly
        />
      </div>

      {canPublishNow ? (
        <ActionButton
          action={setAnnouncementStatus}
          payload={{ id: announcement.id, status: "published" }}
          variant="ghost"
          size="icon"
          className="text-muted hover:bg-brand-soft hover:text-ink"
          icon={<Send className="size-4" />}
          successMessage={scheduled ? "เผยแพร่ประกาศทันทีแล้ว" : "เผยแพร่ประกาศแล้ว"}
          title={scheduled ? "เผยแพร่ทันที" : "เผยแพร่"}
        >
          <span className="sr-only">{scheduled ? "เผยแพร่ทันที" : "เผยแพร่"}</span>
        </ActionButton>
      ) : (
        <ActionButton
          action={setAnnouncementStatus}
          payload={{ id: announcement.id, status: "draft" }}
          variant="ghost"
          size="icon"
          className="text-muted hover:bg-surface-muted hover:text-ink"
          icon={<Undo2 className="size-4" />}
          successMessage="ย้ายประกาศเป็นฉบับร่างแล้ว"
          title="ย้ายเป็นฉบับร่าง"
        >
          <span className="sr-only">ย้ายเป็นฉบับร่าง</span>
        </ActionButton>
      )}

      <ActionButton
        action={setAnnouncementStatus}
        payload={{ id: announcement.id, status: announcement.status === "archived" ? "draft" : "archived" }}
        variant="ghost"
        size="icon"
        className="text-muted hover:bg-surface-muted hover:text-ink"
        icon={announcement.status === "archived" ? <Undo2 className="size-4" /> : <Archive className="size-4" />}
        successMessage={announcement.status === "archived" ? "นำประกาศกลับเป็นฉบับร่างแล้ว" : "เก็บประกาศถาวรแล้ว"}
        title={announcement.status === "archived" ? "นำกลับเป็นฉบับร่าง" : "เก็บถาวร"}
      >
        <span className="sr-only">{announcement.status === "archived" ? "นำกลับเป็นฉบับร่าง" : "เก็บถาวร"}</span>
      </ActionButton>

      <ActionButton
        action={deleteAnnouncement}
        payload={{ id: announcement.id }}
        confirmTitle="ยืนยันการลบประกาศ"
        confirmDescription={`ลบประกาศ "${announcement.title}" หรือไม่? การลบไม่สามารถย้อนกลับได้`}
        confirmLabel="ลบประกาศ"
        variant="ghost"
        size="icon"
        className="text-muted hover:bg-coral-soft hover:text-rose-600"
        icon={<Trash2 className="size-4" />}
        successMessage="ลบประกาศเรียบร้อยแล้ว"
        title="ลบประกาศ"
      >
        <span className="sr-only">ลบประกาศ</span>
      </ActionButton>
    </div>
  );
}
