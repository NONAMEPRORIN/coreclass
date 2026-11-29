import { FileText, Image as ImageIcon, Link2, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { ActionButton } from "@/components/ui/action-button";
import { buttonStyles } from "@/components/ui/button";
import { deleteResource } from "@/lib/actions/resources";
import { formatDate, formatFileSize, RESOURCE_CATEGORY_META } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";
import type { ClassResource, ResourceCategory } from "@/types";

const ICONS: Record<ResourceCategory, typeof FileText> = {
  document: FileText,
  image: ImageIcon,
  link: Link2,
  other: FileText,
};

export function ResourceCard({ resource, user, isAdmin }: { resource: ClassResource; user: SessionUser; isAdmin: boolean }) {
  const Icon = ICONS[resource.category];
  const canDelete = isAdmin || resource.created_by === user.id;

  return (
    <article className="flex min-w-0 flex-col rounded-lg border-[3px] border-ink bg-surface">
      <div className="flex flex-1 gap-3 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center border-2 border-ink bg-brand-soft">
          <Icon className="size-5 text-ink" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="neutral">{RESOURCE_CATEGORY_META[resource.category].label}</Badge>
            {resource.file_name ? <span className="truncate text-[10px] text-muted">{resource.file_name}</span> : null}
          </div>
          <h2 className="mt-1.5 line-clamp-2 text-sm font-bold leading-5 text-ink">{resource.title}</h2>
          {resource.description ? <p className="mt-1 line-clamp-2 text-[11.5px] leading-5 text-muted">{resource.description}</p> : null}
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-muted">
            {resource.class?.name ? <span>{resource.class.name}</span> : <span>ทั้งสถานศึกษา</span>}
            {resource.subject ? <span>· {resource.subject.code}</span> : null}
            {resource.file_size ? <span>· {formatFileSize(resource.file_size)}</span> : null}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-muted">
            <Avatar name={resource.creator?.full_name ?? "ระบบ"} src={resource.creator?.avatar_url} size="xs" />
            {resource.creator?.full_name ?? "ระบบ"} • {formatDate(resource.created_at)}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2.5">
        <a
          href={`/resources/${resource.id}/download`}
          target="_blank"
          rel="noreferrer"
          className={buttonStyles({ variant: "secondary", size: "sm" })}
        >
          {resource.category === "link" ? "เปิดลิงก์" : "ดาวน์โหลด"}
        </a>
        {canDelete ? (
          <ActionButton
            action={deleteResource}
            payload={{ id: resource.id }}
            confirmTitle="ลบแหล่งเรียนรู้"
            confirmDescription={`ต้องการลบ "${resource.title}" หรือไม่ ไฟล์ใน storage จะถูกลบด้วย`}
            confirmLabel="ลบ"
            variant="ghost"
            size="icon"
            className="text-muted hover:bg-coral-soft hover:text-rose-700"
            icon={<Trash2 className="size-4" />}
          >
            <span className="sr-only">ลบ</span>
          </ActionButton>
        ) : null}
      </div>
    </article>
  );
}
