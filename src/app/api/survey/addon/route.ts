import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { addonPrior, canTakeAddon, cleanAddonAnswers, type SurveyAnswers } from "@/lib/survey";

/**
 * 前回の回答に、当時は出していなかった部を書き足す。
 *
 * 以前の設問票では、販売所を「ほとんど買わない」と答えると、販売所での経験や
 * 予約システムについての部に進めなかった。その人たちに、続きだけを答えて
 * もらうための受け口。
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

/**
 * 書き足せる回答かどうかと、どの部を出すかを決めるのに要る分だけを返す。
 * それ以外の回答の中身は返さない。
 */
export async function GET(request: NextRequest) {
  try {
    const target = await findTarget(new URL(request.url).searchParams.get("id"));
    return NextResponse.json(
      target ? { open: true, prior: addonPrior(target.answers) } : { open: false }
    );
  } catch (error) {
    console.error("GET /api/survey/addon error:", error);
    return NextResponse.json({ error: "確認に失敗しました" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { id?: unknown; answers?: unknown };

    const target = await findTarget(body.id);
    if (!target) {
      return NextResponse.json(
        { error: "このリンクでは回答できません。すでに回答済みか、リンクが正しくありません" },
        { status: 409 }
      );
    }

    const result = cleanAddonAnswers(addonPrior(target.answers), body.answers);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    await db.surveyResponse.update({
      where: { id: target.response.id },
      // 前回の回答が優先。足りなかった設問だけが増える
      data: { answers: { ...result.answers, ...target.answers } },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/survey/addon error:", error);
    return NextResponse.json({ error: "送信に失敗しました" }, { status: 500 });
  }
}
