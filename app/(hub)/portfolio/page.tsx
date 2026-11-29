import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Award, ExternalLink, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ActionForm } from "@/components/campus/action-form";
import { ActionButton } from "@/components/ui/action-button";
import { MediaImage } from "@/components/campus/media-image";
import { requireUser } from "@/lib/auth";
import { getMyPortfolio, listPublicPortfolios } from "@/lib/queries/portfolio";
import { deletePortfolioItem, savePortfolio, savePortfolioItem } from "@/lib/actions/portfolio";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "พอร์ตโฟลิโอ" };

const ITEM_TYPES = [
  { value: "project", label: "โครงงาน" },
  { value: "certificate", label: "ประกาศนียบัตร" },
  { value: "award", label: "รางวัล" },
  { value: "activity", label: "กิจกรรม" },
  { value: "skill", label: "ทักษะ" },
];

export default function PortfolioPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PortfolioView />
    </Suspense>
  );
}

async function PortfolioView() {
  const user = await requireUser();
  const [{ portfolio, items }, publicPortfolios] = await Promise.all([
    getMyPortfolio(user.id),
    listPublicPortfolios(),
  ]);
  const shareUrl = portfolio?.visibility === "public" && portfolio.share_slug ? `/p/${portfolio.share_slug}` : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="พอร์ตโฟลิโอ"
        eyebrow="Student portfolio"
        description="รวบรวมผลงาน กิจกรรม และทักษะของคุณ พร้อมเลือกการมองเห็นและลิงก์สาธารณะ"
        actions={
          shareUrl ? (
            <Link href={shareUrl} target="_blank" className="inline-flex h-10 items-center gap-2 rounded-md border-2 border-ink bg-white px-4 text-[13px] font-semibold text-ink">
              <ExternalLink className="size-4" /> เปิดลิงก์สาธารณะ
            </Link>
          ) : null
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>ผลงานของฉัน ({items.length})</CardTitle>
              <Badge tone={portfolio?.visibility === "public" ? "brand" : portfolio?.visibility === "school" ? "info" : "neutral"}>
                {portfolio?.visibility === "public" ? "สาธารณะ" : portfolio?.visibility === "school" ? "ในโรงเรียน" : "ส่วนตัว"}
              </Badge>
            </CardHeader>
            <CardContent>
              {items.length === 0 ? (
                <EmptyState
                  icon={<Award className="size-5" />}
                  title="ยังไม่มีผลงาน"
                  description="เพิ่มโครงงาน ประกาศนียบัตร หรือกิจกรรมที่คุณภาคภูมิใจ"
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {items.map((item) => (
                    <article key={item.id} className="overflow-hidden rounded-md border-2 border-ink/20 bg-white">
                      <div className="grid h-36 place-items-center overflow-hidden bg-surface-muted">
                        <MediaImage path={item.media_path} alt={item.title} fallback={<Award className="size-7 text-muted" />} />
                      </div>
                      <div className="space-y-1.5 p-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="neutral">{ITEM_TYPES.find((type) => type.value === item.item_type)?.label ?? item.item_type}</Badge>
                          {item.is_featured ? <Badge tone="brand">เด่น</Badge> : null}
                        </div>
                        <h3 className="text-sm font-bold text-ink">{item.title}</h3>
                        {item.description ? <p className="line-clamp-2 text-xs leading-5 text-muted">{item.description}</p> : null}
                        <p className="text-[10px] text-muted">{item.issued_on ? formatDate(item.issued_on) : ""}</p>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {item.external_url ? (
                            <a href={item.external_url} target="_blank" rel="noreferrer" className="text-[11px] font-semibold text-ink underline underline-offset-4">
                              เปิดลิงก์
                            </a>
                          ) : null}
                          <ActionButton
                            action={deletePortfolioItem}
                            payload={{ id: item.id }}
                            variant="danger"
                            confirmTitle="ลบผลงานนี้?"
                          >
                            ลบ
                          </ActionButton>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          {user.role === "student" ? (
          <Card>
            <CardHeader>
              <CardTitle>ข้อมูลพอร์ตโฟลิโอ</CardTitle>
            </CardHeader>
            <CardContent>
              <ActionForm action={savePortfolio} submitLabel="บันทึกข้อมูล" className="space-y-4">
                <Field label="คำโปรย" htmlFor="portfolio-headline">
                  <Input id="portfolio-headline" name="headline" maxLength={160} defaultValue={portfolio?.headline ?? ""} />
                </Field>
                <Field label="แนะนำตัว" htmlFor="portfolio-bio">
                  <Textarea id="portfolio-bio" name="bio" rows={4} maxLength={2000} defaultValue={portfolio?.bio ?? ""} />
                </Field>
                <Field label="ความสนใจ (คั่นด้วยจุลภาค)" htmlFor="portfolio-interests">
                  <Input id="portfolio-interests" name="interests" defaultValue={(portfolio?.interests ?? []).join(", ")} />
                </Field>
                <Field label="ทักษะ (คั่นด้วยจุลภาค)" htmlFor="portfolio-skills">
                  <Input id="portfolio-skills" name="skills" defaultValue={(portfolio?.skills ?? []).join(", ")} />
                </Field>
                <Field label="การมองเห็น" htmlFor="portfolio-visibility">
                  <Select id="portfolio-visibility" name="visibility" defaultValue={portfolio?.visibility ?? "private"}>
                    <option value="private">ส่วนตัว</option>
                    <option value="school">ในโรงเรียน</option>
                    <option value="public">สาธารณะ</option>
                  </Select>
                </Field>
              </ActionForm>
            </CardContent>
          </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>พอร์ตโฟลิโอ</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-6 text-muted">
                พอร์ตโฟลิโอเปิดใช้งานสำหรับบัญชีนักเรียน หากต้องการสร้างผลงาน กรุณาเข้าสู่ระบบด้วยบัญชีนักเรียน
              </CardContent>
            </Card>
          )}

          {user.role === "student" ? (
          <Card>
            <CardHeader>
              <CardTitle>เพิ่มผลงาน</CardTitle>
            </CardHeader>
            <CardContent>
              <ActionForm action={savePortfolioItem} submitLabel="เพิ่มผลงาน" resetOnSuccess className="space-y-4">
                <Field label="ชื่อผลงาน" htmlFor="item-title" required>
                  <Input id="item-title" name="title" maxLength={180} required />
                </Field>
                <Field label="ประเภท" htmlFor="item-type">
                  <Select id="item-type" name="item_type" defaultValue="project">
                    {ITEM_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="รายละเอียด" htmlFor="item-description">
                  <Textarea id="item-description" name="description" rows={3} maxLength={2000} />
                </Field>
                <Field label="ลิงก์ผลงาน" htmlFor="item-external">
                  <Input id="item-external" name="external_url" type="url" placeholder="https://" />
                </Field>
                <Field label="วันที่ได้รับ" htmlFor="item-issued">
                  <Input id="item-issued" name="issued_on" type="date" />
                </Field>
                <Field label="รูปภาพ" htmlFor="item-image">
                  <Input id="item-image" name="image" type="file" accept="image/*" />
                </Field>
                <label className="flex items-center gap-2 text-xs font-medium text-ink">
                  <input type="checkbox" name="is_featured" className="size-4 accent-[#111111]" />
                  แสดงเป็นผลงานเด่น
                </label>
              </ActionForm>
            </CardContent>
          </Card>
          ) : null}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="size-4" /> พอร์ตโฟลิโอในโรงเรียน
          </CardTitle>
        </CardHeader>
        <CardContent>
          {publicPortfolios.length === 0 ? (
            <p className="text-sm text-muted">ยังไม่มีพอร์ตโฟลิโอที่เปิดเผย</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {publicPortfolios.map((row) => (
                <div key={row.profile_id} className="rounded border border-line bg-surface-muted/40 p-3">
                  <p className="text-sm font-bold text-ink">{row.profile?.full_name ?? "นักเรียน"}</p>
                  <p className="text-xs text-muted">{row.headline ?? "ยังไม่มีคำโปรย"}</p>
                  <p className="mt-1 text-[11px] text-muted">{row.items?.length ?? 0} ผลงาน</p>
                  {row.visibility === "public" && row.share_slug ? (
                    <Link href={`/p/${row.share_slug}`} className="mt-1 inline-block text-[11px] font-semibold text-ink underline underline-offset-4">
                      เปิดพอร์ตโฟลิโอ
                    </Link>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}