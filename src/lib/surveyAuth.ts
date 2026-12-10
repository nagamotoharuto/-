import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hasStaffSession, safeEqual } from "@/lib/staffAuth";

/**
 * アンケート結果の画面の出入口。
 *
 * 販売員用の合言葉とは別にしてある。結果を見るのは研究の担当者で、
 * 予約や在庫を操作する画面まで開けられる必要はないため。
 * 合言葉は環境変数 SURVEY_RESULTS_PASSWORD に置く。ソースは公開している
 * ので、ここには書かない。
 */

export const SURVEY_COOKIE = "survey_results_session";

const SESSION_HOURS = 12;

function secret(): string | null {
  const password = process.env.SURVEY_RESULTS_PASSWORD;
  if (!password) return null;
  return createHmac("sha256", "sanjo-bakery/survey-results-session").update(password).digest("hex");
}

function sign(payload: string, key: string): string {
  return createHmac("sha256", key).update(payload).digest("hex");
}

export function issueSurveySession(now: Date = new Date()): string | null {
  const key = secret();
  if (!key) return null;
  const payload = String(now.getTime() + SESSION_HOURS * 60 * 60 * 1000);
  return `${payload}.${sign(payload, key)}`;
}

function hasSurveySession(request: NextRequest, now: Date = new Date()): boolean {
  const token = request.cookies.get(SURVEY_COOKIE)?.value;
  const key = secret();
  if (!token || !key) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  if (!safeEqual(signature, sign(payload, key))) return false;
  const expires = Number(payload);
  return Number.isFinite(expires) && expires > now.getTime();
}

/**
 * 結果を返す処理の先頭で呼ぶ。通してよければ null。
 * スタッフ画面にログイン済みの端末も通す（記録ページの書き出しボタンのため）。
 */
export function requireSurveyViewer(request: NextRequest): NextResponse | null {
  if (hasSurveySession(request) || hasStaffSession(request)) return null;
  return NextResponse.json({ error: "合言葉を入力してください" }, { status: 401 });
}

export function attachSurveySession(response: NextResponse, token: string): NextResponse {
  response.cookies.set(SURVEY_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 60 * 60,
  });
  return response;
}
