"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Check, ChevronLeft, ChevronRight, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CONSENT_NO,
  isAnswered,
  SURVEY_TEXT_MAX_LENGTH,
  visibleSections,
  addonState,
  type AddonPrior,
  type SurveyAnswers,
  type SurveyQuestion,
  type SurveyFormKind,
} from "@/lib/survey";

/**
 * 卒業研究のアンケート。
 *
 * 1画面に1つの部だけを出し、答えに応じて次の部を切り替える。名前もメールも
 * 尋ねず、送らない。同意しなかった場合は何も送らずに終わる。
 */
export default function SurveyForm({
  wave,
  responseId,
  prior,
}: {
  wave: SurveyFormKind;
  responseId?: string;
  prior?: AddonPrior;
}) {
  // responseId と prior があるのは、前回の回答に書き足すフォーム（addon）のときだけ
  const doneKey = responseId ? `survey-done-${wave}-${responseId}` : `survey-done-${wave}`;
  const [answers, setAnswers] = useState<SurveyAnswers>({});
  const [step, setStep] = useState(0);
  const [showMissing, setShowMissing] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<"" | "sent" | "declined">("");
  const [reopened, setReopened] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // 同じ端末からの二重回答を防ぐ目印。無記名なのでこれ以上の確認はしない。
  const alreadyDone = useSyncExternalStore(
    subscribeNothing,
    () => {
      try {
        return window.localStorage.getItem(doneKey) !== null;
      } catch {
        return false; // 保存領域が使えない端末でも回答はできる
      }
    },
    () => false
  );
  const finished = result || (alreadyDone && !reopened ? "already" : "");

  const addon = useMemo(
    () => (wave === "addon" ? addonState(prior ?? { hasUser: false }, answers) : null),
    [wave, prior, answers]
  );
  const sections = useMemo(
    () => (wave === "addon" ? (addon?.sections ?? []) : visibleSections(wave, answers)),
    [wave, addon, answers]
  );
  const section = sections[Math.min(step, sections.length - 1)];
  const declined = answers.q1_consent === CONSENT_NO;

  // 最後の部かどうか。分岐を決める設問に答えるまでは次の部が見えないので、
  // その部の設問がすべて埋まってから判断する。
  const sectionComplete = section.questions.every((q) => isAnswered(q, answers[q.id]));
  const isLast = addon
    ? // 書き足しのフォームは自由記述の部で終わらないので、流れが決まったかどうかで見る
      sectionComplete && step >= sections.length - 1 && section.id !== "consent" && addon.decided
    : sectionComplete && step >= sections.length - 1 && section.id !== "consent" && !endsWithBranch(section.id);

  function setAnswer(question: SurveyQuestion, value: string | string[]) {
    setAnswers((prev) => ({ ...prev, [question.id]: value }));
    setError("");
  }

  function toggle(question: SurveyQuestion, option: string) {
    const current = Array.isArray(answers[question.id]) ? (answers[question.id] as string[]) : [];
    const exclusive = question.exclusive ?? [];
    let next: string[];
    if (current.includes(option)) next = current.filter((v) => v !== option);
    else if (exclusive.includes(option)) next = [option];
    else next = [...current.filter((v) => !exclusive.includes(v)), option];
    setAnswer(question, next);
  }

  function scrollTop() {
    topRef.current?.scrollIntoView({ block: "start" });
  }

  function goNext() {
    if (!sectionComplete) {
      setShowMissing(true);
      const missing = section.questions.find((q) => !isAnswered(q, answers[q.id]));
      if (missing) document.getElementById(`q-${missing.id}`)?.scrollIntoView({ block: "center" });
      return;
    }
    if (declined) {
      setResult("declined");
      return;
    }
    if (isLast) {
      void submit();
      return;
    }
    setShowMissing(false);
    setStep((s) => s + 1);
    scrollTop();
  }

  function goBack() {
    setShowMissing(false);
    setError("");
    setStep((s) => Math.max(0, s - 1));
    scrollTop();
  }

  async function submit() {
    setSending(true);
    setError("");
    try {
      // 通らなかった部の回答は送らない
      const visible: SurveyAnswers = {};
      for (const s of sections) {
        for (const q of s.questions) {
          const value = answers[q.id];
          if (value !== undefined) visible[q.id] = value;
        }
      }
      const res = await fetch(responseId ? "/api/survey/addon" : "/api/survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(responseId ? { id: responseId, answers: visible } : { wave, answers: visible }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "送信に失敗しました。もう一度お試しください");
        return;
      }
      try {
        window.localStorage.setItem(doneKey, "1");
      } catch {
        // 目印を残せなくても送信は済んでいる
      }
      setResult("sent");
      scrollTop();
    } catch {
      setError("通信エラーが発生しました。電波の良い場所でもう一度お試しください");
    } finally {
      setSending(false);
    }
  }

  if (finished) {
    return (
      <div className="bg-white rounded-2xl border border-[#e8e0d8] shadow-sm p-6 text-center">
        {finished !== "declined" && (
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-700">
            <Check size={24} />
          </div>
        )}
        <h2 className="font-bold text-lg text-[#1a1a1a]">
          {finished === "sent" && "回答を送信しました"}
          {finished === "already" && "この端末からは回答済みです"}
          {finished === "declined" && "アンケートを終了しました"}
        </h2>
        <p className="text-sm text-[#6b5e52] mt-2 leading-relaxed">
          {finished === "declined"
            ? "回答は送信されていません。ご覧いただきありがとうございました。"
            : "ご協力ありがとうございました。このページは閉じて構いません。"}
        </p>
        {finished === "already" && !responseId && (
          <button
            onClick={() => {
              try {
                window.localStorage.removeItem(doneKey);
              } catch {
                // 何もしない
              }
              setAnswers({});
              setStep(0);
              setReopened(true);
            }}
            className="mt-5 text-xs font-bold text-[#8B1A2C] underline underline-offset-4"
          >
            別の方が回答する
          </button>
        )}
      </div>
    );
  }

  return (
    <div ref={topRef} className="scroll-mt-4">
      {step > 0 && (
        <p className="text-xs font-bold text-[#6b5e52] mb-2 tabular-nums">
          {step} ページ目
        </p>
      )}
      <div className="bg-white rounded-2xl border border-[#e8e0d8] shadow-sm p-5">
        {/* 同意の部の題はページの見出しと同じなので、重ねて出さない */}
        {section.id !== "consent" && (
          <h2 className="font-bold text-[#1a1a1a] text-base leading-snug">{section.title}</h2>
        )}
        {section.description && section.id !== "consent" && (
          <p className="text-xs text-[#6b5e52] mt-2 leading-relaxed">{section.description}</p>
        )}

        <div className={cn("flex flex-col gap-7", section.id !== "consent" && "mt-5")}>
          {section.questions.map((question) => {
            const value = answers[question.id];
            const missing = showMissing && !isAnswered(question, value);
            return (
              <fieldset key={question.id} id={`q-${question.id}`} className="min-w-0">
                <legend className="text-sm font-bold text-[#1a1a1a] leading-relaxed">
                  {question.text}
                  {question.type === "text" && (
                    <span className="ml-2 text-[11px] font-medium text-[#6b5e52]">任意</span>
                  )}
                </legend>

                {section.id === "consent" && section.description && (
                  <p className="text-xs text-[#6b5e52] bg-[#f5f0eb] rounded-xl px-3 py-3 mt-3 leading-relaxed">
                    {section.description}
                  </p>
                )}

                {question.type === "text" ? (
                  <textarea
                    id={`input-${question.id}`}
                    value={typeof value === "string" ? value : ""}
                    onChange={(e) => setAnswer(question, e.target.value.slice(0, SURVEY_TEXT_MAX_LENGTH))}
                    rows={5}
                    className="mt-3 w-full border border-[#e8e0d8] rounded-xl px-3 py-2.5 text-sm bg-[#fdf8f3] resize-none focus:outline-none focus:ring-2 focus:ring-[#8B1A2C]"
                  />
                ) : (
                  <div className="mt-3 flex flex-col gap-2">
                    {(question.options ?? []).map((option, i) => {
                      const selected =
                        question.type === "single"
                          ? value === option
                          : Array.isArray(value) && value.includes(option);
                      return (
                        <label
                          key={option}
                          className={cn(
                            "flex items-center gap-3 rounded-xl border px-3 py-3 text-sm cursor-pointer transition-colors",
                            "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#8B1A2C]",
                            selected
                              ? "border-[#8B1A2C] bg-[#8B1A2C]/5 font-bold text-[#8B1A2C]"
                              : "border-[#e8e0d8] bg-white text-[#1a1a1a] hover:border-[#8B1A2C]"
                          )}
                        >
                          <input
                            id={`input-${question.id}-${i}`}
                            type={question.type === "single" ? "radio" : "checkbox"}
                            name={question.id}
                            checked={selected}
                            onChange={() =>
                              question.type === "single" ? setAnswer(question, option) : toggle(question, option)
                            }
                            className="h-4 w-4 flex-shrink-0 accent-[#8B1A2C]"
                          />
                          <span className="leading-snug">{option}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {missing && (
                  <p className="text-xs text-red-600 mt-2">この質問への回答をお願いします</p>
                )}
              </fieldset>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2 mt-3">{error}</p>
      )}

      <div className="mt-4 flex gap-3">
        {step > 0 && (
          <button
            onClick={goBack}
            disabled={sending}
            className="flex items-center justify-center gap-1 rounded-xl border border-[#e8e0d8] bg-white px-4 py-3 text-sm font-bold text-[#6b5e52] hover:border-[#8B1A2C] disabled:opacity-40 transition-colors"
          >
            <ChevronLeft size={15} />
            戻る
          </button>
        )}
        <button
          onClick={goNext}
          disabled={sending}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#8B1A2C] py-3 text-sm font-bold text-white hover:bg-[#A52235] disabled:opacity-40 transition-colors"
        >
          {declined ? (
            "終了する"
          ) : isLast ? (
            <>
              <Send size={15} />
              {sending ? "送信中..." : "匿名で送信する"}
            </>
          ) : (
            <>
              次へ
              <ChevronRight size={15} />
            </>
          )}
        </button>
      </div>

      <p className="text-[11px] text-[#6b5e52] mt-3 leading-relaxed">
        お名前・メールアドレスなどは送信されません。「送信する」を押すまで回答は保存されません。
      </p>
    </div>
  );
}

function subscribeNothing() {
  return () => {};
}

/** 次の部を決める設問で終わる部。ここは最後の部にならない。 */
function endsWithBranch(sectionId: string): boolean {
  return ["about", "experience", "followup_about", "rare_buyer", "rare_used", "rare_bought"].includes(sectionId);
}
