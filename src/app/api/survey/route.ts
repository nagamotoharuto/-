import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cleanAnswers, SURVEY_VERSION, SURVEY_WAVES, type SurveyWave } from "@/lib/survey";

/**
 * アンケートの回答を受け取る。
 *
 * 無記名の調査なので、名前・メール・端末の情報は受け取らず、保存もしない。
 * 回答内容そのものと、どの設問票（wave / version）に答えたかだけを残す。
 * 同意しなかった方の回答は画面側で送らないが、届いても保存しない。
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { wave?: string; answers?: unknown };

    const wave = (SURVEY_WAVES as readonly string[]).includes(body.wave ?? "")
      ? (body.wave as SurveyWave)
      : "main";

    const result = cleanAnswers(wave, body.answers);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    await db.surveyResponse.create({
      data: { wave, version: SURVEY_VERSION, answers: result.answers },
    });

    // 回答内容は返さない。送信後に自分の回答が残る画面を作らないため。
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/survey error:", error);
    return NextResponse.json({ error: "送信に失敗しました" }, { status: 500 });
  }
}
