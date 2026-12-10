import { NextRequest, NextResponse } from "next/server";
import { safeEqual } from "@/lib/staffAuth";
import { attachSurveySession, issueSurveySession } from "@/lib/surveyAuth";
import { clientKey, recordFailure, recordSuccess, retryAfterSeconds } from "@/lib/loginThrottle";

/**
 * アンケート結果の画面の入口。合言葉が合えば署名付きの札をCookieに入れる。
 * 短い合言葉なので、間違いが続いた接続元はしばらく締め出す。数える枠は
 * スタッフ画面と分けてあり、ここでの間違いでスタッフが締め出されることはない。
 */
export async function POST(request: NextRequest) {
  try {
    const { password } = (await request.json()) as { password?: string };
    if (!password) {
      return NextResponse.json({ error: "合言葉を入力してください" }, { status: 400 });
    }

    const key = `survey:${clientKey(request.headers)}`;
    const wait = retryAfterSeconds(key);
    if (wait > 0) {
      return NextResponse.json(
        { error: `入力の間違いが続いたため、しばらくお待ちください（あと約${Math.ceil(wait / 60)}分）` },
        { status: 429, headers: { "Retry-After": String(wait) } }
      );
    }

    const expected = process.env.SURVEY_RESULTS_PASSWORD;
    if (!expected) {
      console.error("SURVEY_RESULTS_PASSWORD が設定されていません");
      return NextResponse.json(
        { error: "サーバーの設定が未完了です（合言葉が未設定）" },
        { status: 503 }
      );
    }

    if (!safeEqual(password, expected)) {
      recordFailure(key);
      return NextResponse.json({ error: "合言葉が違います" }, { status: 401 });
    }

    recordSuccess(key);
    const token = issueSurveySession();
    if (!token) return NextResponse.json({ error: "ログインに失敗しました" }, { status: 500 });
    return attachSurveySession(NextResponse.json({ success: true }), token);
  } catch (error) {
    console.error("POST /api/survey/auth error:", error);
    return NextResponse.json({ error: "ログインに失敗しました" }, { status: 500 });
  }
}
