import type { BadgeTone } from "@/components/ui/badge";

/** ระดับอำนาจที่ใช้แสดงผล (เลขน้อย = สูงกว่า) — ตรงกับ RANK_LEVEL_META ฝั่ง queries */
export const RANK_LEVEL_LABEL: Record<number, string> = {
  1: "ผู้ดูแลระบบ",
  2: "ครูที่ปรึกษา",
  3: "หัวหน้าห้อง",
};

/** alias เดิมที่หน้า Admin ใช้อยู่ */
export const RANK_LEVEL_META = RANK_LEVEL_LABEL;

export function rankLevelLabel(level: number) {
  if (level <= 0 || level >= 100) return "สมาชิกทั่วไป";
  return RANK_LEVEL_LABEL[level] ?? `ตำแหน่งระดับ ${level}`;
}

export function rankTone(level: number): BadgeTone {
  if (level <= 2) return "brand";
  if (level === 3) return "success";
  if (level === 4) return "info";
  if (level === 5) return "warning";
  return "neutral";
}

/** ยศที่ควรแสดงเป็นอันดับแรก (ระดับอำนาจสูงสุด) */
export function sortRanks<T extends { rank_level: number }>(ranks: T[]) {
  return [...ranks].sort((a, b) => a.rank_level - b.rank_level);
}
