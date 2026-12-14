import type { Metadata } from "next";
import SurveyAddon from "@/components/features/SurveyAddon";

export const metadata: Metadata = {
  title: "追加の質問 | University Bakery",
  description: "以前アンケートに回答してくださった方への追加の質問",
  robots: { index: false, follow: false },
};

/**
 * 以前の回答に、予約システムを使った方への質問を書き足すページ。
 * リンクは回答ごとに別で、結果画面から本人に渡す。
 */
export default async function SurveyAddonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6">
      <header className="mb-5">
        <p className="text-xs font-bold text-[#8B1A2C]">University Bakery</p>
        <h1 className="mt-1 text-xl font-black leading-snug text-[#1a1a1a]">
          予約システムを使った方への追加の質問
        </h1>
        <p className="mt-2 text-xs text-[#6b5e52]">2〜3分</p>
      </header>
      <SurveyAddon responseId={id} />
    </main>
  );
}
