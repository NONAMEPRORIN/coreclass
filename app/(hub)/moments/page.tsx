import type { Metadata } from "next";
import { Suspense } from "react";
import { Camera, Images } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { SearchInput } from "@/components/ui/filters";
import { ActionForm } from "@/components/campus/action-form";
import { MediaImage } from "@/components/campus/media-image";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth";
import { listMomentAlbums } from "@/lib/queries/moments";
import { saveMomentAlbum } from "@/lib/actions/moments";
import { hasPermission } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "ความทรงจำในโรงเรียน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

export default function MomentsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MomentsView searchParams={searchParams} />
    </Suspense>
  );
}

async function MomentsView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const albums = await listMomentAlbums({ q: first(params.q) });
  const canManage = hasPermission(user, "campus_moments.manage") || user.role === "teacher";

  return (
    <div className="space-y-6">
      <PageHeader
        title="ความทรงจำในโรงเรียน"
        eyebrow="Campus moments"
        description="อัลบั้มภาพกิจกรรมและบรรยากาศในโรงเรียน พร้อมพื้นที่แบ่งปันให้ชุมชนโรงเรียน"
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <SearchInput placeholder="ค้นหาอัลบั้ม…" className="max-w-sm" />
            </CardHeader>
            <CardContent>
              {albums.length === 0 ? (
                <EmptyState
                  icon={<Images className="size-5" />}
                  title="ยังไม่มีอัลบั้มภาพ"
                  description="เมื่อครูเผยแพร่อัลบั้มกิจกรรม ภาพจะแสดงที่นี่"
                />
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {albums.map((album) => (
                    <article key={album.id} className="overflow-hidden rounded-md border-2 border-ink/20 bg-white">
                      <div className="grid h-44 place-items-center overflow-hidden bg-surface-muted">
                        <MediaImage path={album.cover_path} alt={album.title} fallback={<Camera className="size-8 text-muted" />} />
                      </div>
                      <div className="space-y-2 p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={album.visibility === "public" ? "brand" : "neutral"}>
                            {album.visibility === "public" ? "สาธารณะ" : "ในโรงเรียน"}
                          </Badge>
                          <Badge tone="neutral">{formatDate(album.event_date)}</Badge>
                        </div>
                        <h3 className="text-[15px] font-bold text-ink">{album.title}</h3>
                        {album.description ? <p className="text-[13px] leading-5 text-muted">{album.description}</p> : null}
                        <p className="text-[11px] text-muted">โดย {album.creator?.full_name ?? "โรงเรียน"}</p>
                        {album.photos?.length ? (
                          <details>
                            <summary className="cursor-pointer text-xs font-bold text-ink">ดูภาพทั้งหมด ({album.photos.length})</summary>
                            <div className="mt-2 grid grid-cols-3 gap-2">
                              {album.photos.map((photo) => (
                                <div key={photo.id} className="aspect-square overflow-hidden rounded border border-line bg-surface-muted">
                                  <MediaImage path={photo.storage_path} alt={photo.caption ?? album.title} />
                                </div>
                              ))}
                            </div>
                          </details>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {canManage ? (
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>สร้างอัลบั้มภาพ</CardTitle>
            </CardHeader>
            <CardContent>
              <ActionForm action={saveMomentAlbum} submitLabel="บันทึกอัลบั้ม" resetOnSuccess className="space-y-4">
                <Field label="ชื่ออัลบั้ม" htmlFor="album-title" required>
                  <Input id="album-title" name="title" maxLength={180} required />
                </Field>
                <Field label="คำอธิบาย" htmlFor="album-description">
                  <Textarea id="album-description" name="description" rows={3} maxLength={2000} />
                </Field>
                <Field label="วันที่จัดกิจกรรม" htmlFor="album-date" required>
                  <Input id="album-date" name="event_date" type="date" required />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="การมองเห็น" htmlFor="album-visibility">
                    <Select id="album-visibility" name="visibility" defaultValue="school">
                      <option value="school">ในโรงเรียน</option>
                      <option value="public">สาธารณะ</option>
                    </Select>
                  </Field>
                  <Field label="สถานะ" htmlFor="album-status">
                    <Select id="album-status" name="status" defaultValue="published">
                      <option value="draft">ฉบับร่าง</option>
                      <option value="pending">รอตรวจสอบ</option>
                      <option value="published">เผยแพร่</option>
                      <option value="archived">เก็บถาวร</option>
                    </Select>
                  </Field>
                </div>
                <Field label="ภาพหน้าปก" htmlFor="album-cover">
                  <Input id="album-cover" name="image" type="file" accept="image/*" />
                </Field>
                <Field label="ภาพในอัลบั้ม (สูงสุด 20)" htmlFor="album-photos">
                  <Input id="album-photos" name="photos" type="file" accept="image/*" multiple />
                </Field>
                <Field label="คำอธิบายภาพ" htmlFor="album-caption">
                  <Input id="album-caption" name="caption" maxLength={300} />
                </Field>
              </ActionForm>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}