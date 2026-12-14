import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canTakeAddon, cleanAddonAnswers, type SurveyAnswers } from "@/lib/survey";

/**
 * 前回の回答に、予約システムを使った方への部を書き足す。
 *
 * 12/14 より前の設問票では、販売所を「ほとんど買わない」と答えると利用者向けの
 * 部に進めなかった。その人たちに、続きだけを答えてもらうための受け口。
 * どの回答に書き足すかは ID で決める。ID は結果画面（合言葉が要る）でしか
 * 分からず、推測もできないので、リンクを渡された本人だけが書き足せる。
 * 書き足せるのは一度だけで、すでにある回答は上書きしない。
 */

async function findTarget(id: unknown) {
  if (typeof id !== "string" || !id || id.length > 64) return null;
  const response = await db.surveyResponse.findUnique({ where: { id } });
  if (!response) return null;
  const answers = (response.answers ?? {}) as SurveyAnswers;
  return canTakeAddon(response.wave, response.version, answers) ? { response, answers } : null;
}

/** 書き足せる回答かどうかだけを返す。回答の中身は返さない。 */
export async function GET(request: NextRequest) {
  try {
    const target = await findTarget(new URL(request.url).searchParams.get("id"));
    return NextResponse.json({ open: target !== null });
  } catch (error) {
    console.error("GET /api/survey/addon error:", error);
    return NextResponse.json({ error: "確認に失敗しました" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { id?: unknown; answers?: unknown };

    const result = cleanAddonAnswers(body.answers);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const target = await findTarget(body.id);
    if (!target) {
      return NextResponse.json(
        { error: "このリンクでは回答できません。すでに回答済みか、リンクが正しくありません" },
        { status: 409 }
      );
    }

    await db.surveyResponse.update({
      where: { id: target.response.id },
      // 前回の回答はそのまま残し、利用者向けの部だけを足す
      data: { answers: { ...target.answers, ...result.answers } },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/survey/addon error:", error);
    return NextResponse.json({ error: "送信に失敗しました" }, { status: 500 });
  }
}
