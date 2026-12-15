import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import SurveyForm from "@/components/features/SurveyForm";
import { surveyDoneCookie } from "@/lib/survey";
import StaffBackLink from "@/components/features/StaffBackLink";

export const metadata: Metadata = {
  title: "アンケート | University Bakery",
  description: "昼食の購入と予約システムに関するアンケート（無記名）",
};

/** 卒業研究のアンケート（本調査）。予約アプリを使っていない方も答えられるよう、ログインなしで開ける。 */
export default async function SurveyPage() {
  // 回答済みの端末には、設問を出さずに「回答済み」と伝える
  const alreadyDone = (await cookies()).has(surveyDoneCookie("main"));
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6">
      <StaffBackLink />
      <header className="mb-5">
        <p className="text-xs font-bold text-[#8B1A2C]">University Bakery</p>
        <h1 className="mt-1 text-xl font-black leading-snug text-[#1a1a1a]">
          昼食の購入と予約システムに関するアンケート
        </h1>
        <p className="mt-2 text-xs text-[#6b5e52]">無記名・1〜5分</p>
      </header>
      <SurveyForm wave="main" alreadyDone={alreadyDone} />
      <p className="mt-10 text-center">
        <Link href="/survey/results" className="text-[11px] text-[#6b5e52]/70 underline underline-offset-4">
          管理者用
        </Link>
      </p>
    </main>
  );
}
