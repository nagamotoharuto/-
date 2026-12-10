import type { Metadata } from "next";
import SurveyResults from "@/components/features/SurveyResults";

export const metadata: Metadata = {
  title: "アンケート結果 | University Bakery",
  robots: { index: false, follow: false },
};

/** アンケート結果の裏画面。合言葉を知っている人だけが中身を見られる。 */
export default function SurveyResultsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <header className="mb-5">
        <p className="text-xs font-bold text-[#8B1A2C]">University Bakery</p>
        <h1 className="mt-1 text-xl font-black leading-snug text-[#1a1a1a]">アンケート結果</h1>
      </header>
      <SurveyResults />
    </main>
  );
}
