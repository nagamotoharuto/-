"use client";

import { useEffect, useState } from "react";
import SurveyForm from "@/components/features/SurveyForm";
import type { AddonPrior } from "@/lib/survey";

/**
 * 前回の回答に続きを書き足すフォーム。
 * まだ書き足せる回答かをサーバーに確かめてから、前回出していなかった部だけを出す。
 */
export default function SurveyAddon({ responseId }: { responseId: string }) {
  const [state, setState] = useState<"loading" | "open" | "closed" | "error">("loading");
  const [prior, setPrior] = useState<AddonPrior | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/survey/addon?id=${encodeURIComponent(responseId)}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = (await res.json()) as { open?: boolean; prior?: AddonPrior };
        if (cancelled) return;
        setPrior(data.prior ?? null);
        setState(data.open && data.prior ? "open" : "closed");
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [responseId]);

  if (state === "loading") {
    return <p className="text-sm text-[#6b5e52]">読み込み中...</p>;
  }

  if (state === "open" && prior) {
    return <SurveyForm wave="addon" responseId={responseId} prior={prior} />;
  }

  return (
    <div className="bg-white rounded-2xl border border-[#e8e0d8] shadow-sm p-6 text-center">
      <h2 className="font-bold text-[#1a1a1a]">
        {state === "closed" ? "このリンクでは回答できません" : "読み込めませんでした"}
      </h2>
      <p className="text-sm text-[#6b5e52] mt-2 leading-relaxed">
        {state === "closed"
          ? "すでに回答が済んでいるか、リンクが正しくありません。"
          : "通信の状態を確かめて、もう一度開いてください。"}
      </p>
    </div>
  );
}
