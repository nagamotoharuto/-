import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cleanAnswers, surveyDoneCookie, SURVEY_VERSION, SURVEY_WAVES, type SurveyWave } from "@/lib/survey";

/**
 * アンケートの回答を受け取る。
 *
 * 無記名の調査なので、名前・メール・端末の情報は受け取らず、保存もしない。
 * 回答内容そのものと、どの設問票（wave / version）に答えたかだけを残す。
 * 同意しなかった方の回答は画面側で送らないが、届いても保存しない。
 *
 * 回答は1台の端末につき1回まで。送信が済んだ端末には「済み」の目印（クッキー）を
 * 残し、目印のある端末からの回答は受け付けない。目印は回答と結びつけていない。
 */
const DONE_COOKIE_DAYS = 400;

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { wave?: string; answers?: unknown };

    const wave = (SURVEY_WAVES as readonly string[]).includes(body.wave ?? "")
      ? (body.wave as SurveyWave)
      : "main";

    if (request.cookies.has(surveyDoneCookie(wave))) {
      return NextResponse.json(
        { error: "この端末からは回答済みです", alreadyDone: true },
        { status: 409 }
      );
    }

    const result = cleanAnswers(wave, body.answers);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    await db.surveyResponse.create({
      data: { wave, version: SURVEY_VERSION, answers: result.answers },
    });

    // 回答内容は返さない。送信後に自分の回答が残る画面を作らないため。
    const response = NextResponse.json({ ok: true }, { status: 201 });
    response.cookies.set(surveyDoneCookie(wave), "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: DONE_COOKIE_DAYS * 24 * 60 * 60,
    });
    return response;
  } catch (error) {
    console.error("POST /api/survey error:", error);
    return NextResponse.json({ error: "送信に失敗しました" }, { status: 500 });
  }
}
