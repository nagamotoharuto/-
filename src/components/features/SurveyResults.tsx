"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChefHat, Copy, Download, Home, Lock, RefreshCw } from "lucide-react";

type Question = {
  id: string;
  text: string;
  type: "single" | "multi" | "text";
  n: number;
  counts?: { option: string; count: number }[];
  texts?: string[];
};

type Results = {
  total: number;
  followupCount: number;
  byDay: { day: string; count: number }[];
  sus: { n: number; mean: number; min: number; max: number } | null;
  sections: { id: string; title: string; questions: Question[] }[];
  addon: { no: number; id: string }[];
};

/**
 * アンケート結果の裏画面。合言葉を入れると、設問ごとの人数と自由記述が見られる。
 * 集計はサーバーで行い、ここでは表示だけをする。
 */
export default function SurveyResults() {
  const [state, setState] = useState<"loading" | "locked" | "ready" | "error">("loading");
  const [results, setResults] = useState<Results | null>(null);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  // スタッフ画面から来た端末にだけ、戻るボタンを出す
  const [fromStaff, setFromStaff] = useState(false);
  const [copiedNo, setCopiedNo] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/survey/results", { cache: "no-store" });
      if (res.status === 401) {
        setState("locked");
        return;
      }
      if (!res.ok) {
        setState("error");
        return;
      }
      setResults((await res.json()) as Results);
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    // 開いたときに一度だけ読み込む。結果は応答が届いてから反映される。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    setFromStaff(sessionStorage.getItem("staff_auth") !== null);
  }, [load]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/survey/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setMessage(data.error ?? "ログインに失敗しました");
        return;
      }
      setPassword("");
      await load();
    } catch {
      setMessage("通信エラーが発生しました");
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading") {
    return <p className="text-sm text-[#6b5e52]">読み込み中...</p>;
  }

  if (state === "error") {
    return (
      <div className="bg-white rounded-2xl border border-[#e8e0d8] p-5">
        <p className="text-sm text-red-600">結果を読み込めませんでした。</p>
        <button onClick={() => void load()} className="mt-3 text-xs font-bold text-[#8B1A2C] underline underline-offset-4">
          もう一度読み込む
        </button>
      </div>
    );
  }

  if (state === "locked") {
    return (
      <form onSubmit={login} className="bg-white rounded-2xl border border-[#e8e0d8] shadow-sm p-5 max-w-sm">
        <label htmlFor="survey-password" className="flex items-center gap-2 text-sm font-bold text-[#1a1a1a]">
          <Lock size={15} className="text-[#8B1A2C]" />
          合言葉
        </label>
        <input
          id="survey-password"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-3 w-full border border-[#e8e0d8] rounded-xl px-3 py-2.5 text-sm bg-[#fdf8f3] focus:outline-none focus:ring-2 focus:ring-[#8B1A2C]"
        />
        {message && <p className="text-xs text-red-600 mt-2">{message}</p>}
        <button
          type="submit"
          disabled={busy || !password}
          className="mt-4 w-full rounded-xl bg-[#8B1A2C] py-3 text-sm font-bold text-white hover:bg-[#A52235] disabled:opacity-40 transition-colors"
        >
          {busy ? "確認中..." : "結果を見る"}
        </button>
        <Link
          href="/"
          className="mt-3 flex items-center justify-center gap-1.5 text-xs font-bold text-[#6b5e52] underline underline-offset-4"
        >
          <Home size={13} />
          ホームに戻る
        </Link>
      </form>
    );
  }

  if (!results) return null;
  const current = results;

  async function copyAddonLink(no: number, id: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/survey/addon/${id}`);
      setCopiedNo(no);
    } catch {
      setCopiedNo(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/"
          className="flex items-center gap-1.5 rounded-xl border border-[#e8e0d8] bg-white px-3 py-2 text-xs font-bold text-[#6b5e52] hover:border-[#8B1A2C] transition-colors"
        >
          <Home size={13} />
          ホームに戻る
        </Link>
        {fromStaff && (
          <Link
            href="/admin/records"
            className="flex items-center gap-1.5 rounded-xl border border-[#8B1A2C] bg-white px-3 py-2 text-xs font-bold text-[#8B1A2C] hover:bg-[#8B1A2C]/5 transition-colors"
          >
            <ChefHat size={13} />
            スタッフ画面に戻る
          </Link>
        )}
        <span className="flex-1" />
        <button
          onClick={() => void load()}
          className="flex items-center gap-1.5 rounded-xl border border-[#e8e0d8] bg-white px-3 py-2 text-xs font-bold text-[#6b5e52] hover:border-[#8B1A2C] transition-colors"
        >
          <RefreshCw size={13} />
          更新
        </button>
        <a
          href="/api/export?type=survey&from=2026-01-01&to=2099-12-31"
          className="flex items-center gap-1.5 rounded-xl bg-[#8B1A2C] px-3 py-2 text-xs font-bold text-white hover:bg-[#A52235] transition-colors"
        >
          <Download size={13} />
          全回答をCSVで保存
        </a>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Tile
          label="回答数"
          value={`${current.total}件`}
          note={current.followupCount ? `うち回答済みの方への追加質問 ${current.followupCount}件` : undefined}
        />
        <Tile
          label="SUS 平均（利用者）"
          value={current.sus ? current.sus.mean.toFixed(1) : "—"}
          note={current.sus ? `${current.sus.n}名・最低 ${current.sus.min}・最高 ${current.sus.max}` : "まだ回答がありません"}
        />
        <Tile
          label="回答のあった日"
          value={`${current.byDay.length}日`}
          note={current.byDay.map((d) => `${d.day.slice(5)}：${d.count}`).join("　")}
        />
      </div>

      {current.addon.length > 0 && (
        <section className="bg-white rounded-2xl border border-[#e8e0d8] shadow-sm p-5">
          <h2 className="font-bold text-[#1a1a1a]">続きを書き足すリンク（{current.addon.length}件）</h2>
          <p className="mt-2 text-xs leading-relaxed text-[#6b5e52]">
            販売所を「ほとんど買わない」と答え、販売所での経験などの質問にまだ答えていない回答です。
            回答した本人にリンクを渡すと、その回答に続きを書き足せます。出る質問は回答ごとに違います。
            番号は回答した順番です。リンクは回答ごとに別なので、渡す相手を間違えないようにしてください。
            書き足しが済んだ番号は、この一覧から消えます。
          </p>
          <ul className="mt-3 flex flex-col gap-1.5">
            {current.addon.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-lg bg-[#f5f0eb] px-2.5 py-1.5">
                <span className="w-16 text-xs font-bold text-[#1a1a1a] tabular-nums">{a.no}番目</span>
                <Link
                  href={`/survey/addon/${a.id}`}
                  className="text-xs font-bold text-[#8B1A2C] underline underline-offset-4"
                >
                  フォームを開く
                </Link>
                <span className="flex-1" />
                <button
                  onClick={() => void copyAddonLink(a.no, a.id)}
                  className="flex items-center gap-1.5 rounded-lg border border-[#e8e0d8] bg-white px-2.5 py-1 text-[11px] font-bold text-[#6b5e52] hover:border-[#8B1A2C] transition-colors"
                >
                  <Copy size={12} />
                  {copiedNo === a.no ? "コピーしました" : "リンクをコピー"}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {current.total === 0 && (
        <p className="rounded-2xl border border-[#e8e0d8] bg-white p-5 text-sm text-[#6b5e52]">
          まだ回答が届いていません。
        </p>
      )}

      {current.sections.map((section) => (
        <section key={section.id} className="bg-white rounded-2xl border border-[#e8e0d8] shadow-sm p-5">
          <h2 className="font-bold text-[#1a1a1a]">{section.title}</h2>
          <div className="mt-4 flex flex-col gap-6">
            {section.questions.map((q) => (
              <div key={q.id}>
                <p className="text-sm font-bold leading-relaxed text-[#1a1a1a]">
                  {q.text}
                </p>
                <p className="mt-1 text-[11px] text-[#6b5e52] tabular-nums">
                  回答 {q.n}名{q.type === "multi" && "（複数選択。割合は回答した人数に対するもの）"}
                </p>

                {q.counts && (
                  <div className="mt-2 flex flex-col gap-1.5">
                    {q.counts.map((c) => {
                      const pct = q.n ? (c.count / q.n) * 100 : 0;
                      return (
                        <div key={c.option} className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-3">
                          <div className="relative overflow-hidden rounded-lg bg-[#f5f0eb]">
                            <div className="absolute inset-y-0 left-0 bg-[#F0AA5A]/60" style={{ width: `${pct}%` }} />
                            <span className="relative block px-2.5 py-1.5 text-xs leading-snug text-[#1a1a1a]">
                              {c.option}
                            </span>
                          </div>
                          <span className="text-right text-xs text-[#1a1a1a] tabular-nums">
                            {c.count}名 <span className="text-[#6b5e52]">{pct.toFixed(0)}%</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {q.texts && (
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {q.texts.length === 0 && <li className="text-xs text-[#6b5e52]">記入なし</li>}
                    {q.texts.map((t, i) => (
                      <li key={i} className="whitespace-pre-wrap break-words rounded-lg bg-[#f5f0eb] px-2.5 py-1.5 text-xs leading-relaxed text-[#1a1a1a]">
                        {t}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-[#e8e0d8] bg-white p-4">
      <p className="text-[11px] font-bold text-[#6b5e52]">{label}</p>
      <p className="mt-1 text-2xl font-black text-[#1a1a1a] tabular-nums">{value}</p>
      {note && <p className="mt-1 text-[11px] leading-relaxed text-[#6b5e52] tabular-nums">{note}</p>}
    </div>
  );
}
