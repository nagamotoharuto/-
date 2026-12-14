import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSurveyViewer } from "@/lib/surveyAuth";
import { allSections, canTakeAddon, susScore, type SurveyAnswers } from "@/lib/survey";
import { toJstDateString } from "@/lib/utils";

/**
 * アンケートの集計。設問ごとに、選択肢別の人数と自由記述の一覧を返す。
 * 1人分の回答をまとめて返すことはしない（それは CSV の書き出しで見る）。
 */
export async function GET(request: NextRequest) {
  const denied = requireSurveyViewer(request);
  if (denied) return denied;

  try {
    const responses = await db.surveyResponse.findMany({ orderBy: { createdAt: "asc" } });

    // 本調査と、Forms で回答済みの方への追加質問は、分けずにひとつにまとめる。
    // 追加質問に答えるのは本調査（この画面）に答えていない人なので、同じ設問に
    // 足し合わせても同じ人を二重に数えることにはならない。
    const all = responses.map((r) => (r.answers ?? {}) as SurveyAnswers);

    const byDay = new Map<string, number>();
    for (const r of responses) {
      const day = toJstDateString(new Date(r.createdAt));
      byDay.set(day, (byDay.get(day) ?? 0) + 1);
    }

    const sections = allSections("main")
      .filter((s) => s.id !== "consent")
      .map((section) => ({
        id: section.id,
        title: section.title,
        questions: section.questions.map((q) => {
          const values = all.map((a) => a[q.id]).filter((v) => v !== undefined);
          if (q.type === "text") {
            return { id: q.id, text: q.text, type: q.type, n: values.length, texts: values as string[] };
          }
          return {
            id: q.id,
            text: q.text,
            type: q.type,
            // この設問に答えた人数。複数選択の割合もこれを分母にする。
            n: values.length,
            counts: (q.options ?? []).map((option) => ({
              option,
              count: values.filter((v) => (Array.isArray(v) ? v.includes(option) : v === option)).length,
            })),
          };
        }),
      }));

    // 当時は出していなかった部を、あとから書き足せる回答。何番目の回答か（回答順）と、
    // 書き足し用のページを開くための ID だけを返す。回答の中身は返さない。
    const addon = responses
      .map((r, i) => ({ no: i + 1, id: r.id, eligible: canTakeAddon(r.wave, r.version, (r.answers ?? {}) as SurveyAnswers) }))
      .filter((r) => r.eligible)
      .map(({ no, id }) => ({ no, id }));

    const sus = all.map(susScore).filter((s): s is number => s !== null);

    return NextResponse.json({
      total: responses.length,
      followupCount: responses.filter((r) => r.wave === "followup").length,
      byDay: [...byDay.entries()].map(([day, count]) => ({ day, count })),
      sus: sus.length
        ? {
            n: sus.length,
            mean: sus.reduce((a, b) => a + b, 0) / sus.length,
            min: Math.min(...sus),
            max: Math.max(...sus),
          }
        : null,
      sections,
      addon,
    });
  } catch (error) {
    console.error("GET /api/survey/results error:", error);
    return NextResponse.json({ error: "集計の取得に失敗しました" }, { status: 500 });
  }
}
