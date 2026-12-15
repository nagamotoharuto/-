import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import SurveyForm from "@/components/features/SurveyForm";
import { surveyDoneCookie } from "@/lib/survey";

export const metadata: Metadata = {
  title: "追加の質問 | University Bakery",
  description: "以前アンケートに回答してくださった方への追加の質問（無記名）",
};

/**
 * 11月〜12月上旬に Forms 版へ回答済みの方に、あとから足した設問だけを尋ねる。
 * 前回の回答とは結びつけず、追加調査として別に集計する。
 */
export default async function SurveyFollowupPage() {
  // 回答済みの端末には、設問を出さずに「回答済み」と伝える
  const alreadyDone = (await cookies()).has(surveyDoneCookie("followup"));
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6">
      <header className="mb-5">
        <p className="text-xs font-bold text-[#8B1A2C]">University Bakery</p>
        <h1 className="mt-1 text-xl font-black leading-snug text-[#1a1a1a]">
          アンケートに回答済みの方への追加の質問
        </h1>
        <p className="mt-2 text-xs text-[#6b5e52]">無記名・1分ほど</p>
      </header>
      <SurveyForm wave="followup" alreadyDone={alreadyDone} />
      <p className="mt-10 text-center">
        <Link href="/survey/results" className="text-[11px] text-[#6b5e52]/70 underline underline-offset-4">
          管理者用
        </Link>
      </p>
    </main>
  );
}
