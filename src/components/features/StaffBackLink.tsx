"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChefHat } from "lucide-react";

/**
 * スタッフ画面（記録ページ）に戻るボタン。
 * スタッフ画面にログイン済みの端末でだけ出す。お客さんの端末には出ない。
 */
export default function StaffBackLink() {
  const [fromStaff, setFromStaff] = useState(false);

  useEffect(() => {
    // sessionStorage は画面が開いてからでないと読めない
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFromStaff(sessionStorage.getItem("staff_auth") !== null);
  }, []);

  if (!fromStaff) return null;

  return (
    <Link
      href="/admin/records"
      className="mb-4 inline-flex items-center gap-1.5 rounded-xl border border-[#8B1A2C] bg-white px-3 py-2 text-xs font-bold text-[#8B1A2C] hover:bg-[#8B1A2C]/5 transition-colors"
    >
      <ChefHat size={13} />
      スタッフ画面に戻る
    </Link>
  );
}
