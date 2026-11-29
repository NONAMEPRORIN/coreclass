"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { AnnouncementDetailContent } from "@/components/announcements/announcement-detail";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { ANNOUNCEMENT_CATEGORY_META } from "@/lib/utils";
import type { Announcement } from "@/types";

export function AnnouncementReadButton({
  announcement,
  label = "อ่านรายละเอียด",
  defaultOpen = false,
  variant = "secondary",
  size = "sm",
  className,
}: {
  announcement: Announcement;
  label?: string;
  defaultOpen?: boolean;
  variant?: "primary" | "secondary" | "ghost" | "soft" | "dark";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <>
      <Button type="button" variant={variant} size={size} className={className} onClick={() => setOpen(true)}>
        {label} <ArrowRight className="size-3.5" />
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="รายละเอียดประกาศ"
        description={ANNOUNCEMENT_CATEGORY_META[announcement.category].label}
        size="lg"
      >
        <AnnouncementDetailContent announcement={announcement} />
        <div className="mt-6 flex justify-end border-t border-line pt-4">
          <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
            ปิด
          </Button>
        </div>
      </Modal>
    </>
  );
}
