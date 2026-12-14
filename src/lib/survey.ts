/**
 * 卒業研究のアンケート（設問票）。
 *
 * 画面・受け口・CSV の3か所が同じ定義を見るように、設問はここだけに書く。
 * 設問の文言と選択肢は、10/28 から Microsoft Forms で集めていた版と一字一句
 * 同じにしてある。前半（Forms）の回答と合算するためなので、直すときは
 * SURVEY_VERSION を上げ、既存の設問の文言・選択肢・並び順は変えないこと。
 * 新しく足した設問には added: true を付けている。
 *
 * 2026-12-14：販売所をほとんど利用しない人にも予約システムの利用経験を尋ね、
 * 使った人には「予約システムを使った方へ」の部を出すようにした。それより前の
 * 回答では、この人たちは利用者として数えられていない。
 *
 * 2026-12-14.2：販売所をほとんど利用しない人でも、一度でも買ったことがあれば
 * 「販売所での経験」の部に、予約システムを使っていなければ「使っていない方へ」の
 * 部にも進むようにした。それより前の回答では、この人たちはどちらにも答えていない。
 */

export const SURVEY_VERSION = "2026-12-14.2";

export const SURVEY_WAVES = ["main", "followup"] as const;
export type SurveyWave = (typeof SURVEY_WAVES)[number];

/**
 * 画面に出すフォームの種類。addon は、設問票を直す前に「ほとんど買わない」と
 * 答えて一部の部に進めなかった人に、足りない部だけをあとから答えてもらうもの。
 * 新しい回答としては保存せず、本人の前回の回答に書き足す（/api/survey/addon）。
 */
export type SurveyFormKind = SurveyWave | "addon";

/**
 * 書き足しのフォームで、どの部を出すかを決めるのに要る前回の回答。
 * これ以外の回答は画面に渡さない。
 */
export type AddonPrior = {
  /** 予約システムを知っていたか（n5） */
  knew?: string;
  /** 予約して受け取ったことがあるか（n6）。尋ねる前の版の回答には無い */
  used?: string;
  /** 利用者向けの部にすでに答えているか */
  hasUser: boolean;
};

export const SURVEY_TEXT_MAX_LENGTH = 1000;

export type SurveyAnswers = Record<string, string | string[]>;

export type SurveyQuestion = {
  id: string;
  text: string;
  type: "single" | "multi" | "text";
  options?: readonly string[];
  /** 複数選択で、他の選択肢と同時には選べないもの（「特にない」など） */
  exclusive?: readonly string[];
  /** Forms 版には無く、12/9 に足した設問 */
  added?: boolean;
};

export type SurveySection = {
  id: string;
  title: string;
  description?: string;
  questions: SurveyQuestion[];
};

const AGREE = ["そう思う", "ややそう思う", "どちらともいえない", "あまりそう思わない", "そう思わない"] as const;
const CHANGE = ["かなり減った", "少し減った", "変わらない", "少し増えた", "かなり増えた"] as const;
const COUNT = ["ない", "1〜2回", "3〜5回", "6回以上"] as const;

export const CONSENT_YES = "はい";
export const CONSENT_NO = "いいえ（回答を終了します）";
const RARELY = "ほとんど買わない";
const USED = "予約して受け取ったことがある";
const FOLLOWUP_USED = "ある";
const KNEW = "知っていた";
const RARE_USED_YES = "ある";
const RARE_BOUGHT_YES = "ある";
/** 「ほとんど買わない」人が経験の部まで進めるようになった版。これより前の回答が書き足しの対象 */
const RARE_FULL_SINCE = "2026-12-14.2";

const CONSENT_BODY =
  "この調査は、三条市立大学 工学部 技術・経営工学科 4年 長本 陽豊が、卒業研究「学内販売所における取り置き型事前予約システムの開発と評価」（指導教員：加藤 健資 客員准教授、主任：國村 太亮　教授）のために行うものです。目的は、学内販売所（University Bakery）の事前予約システムが、学生の昼食の入手にどのように役立っているかを明らかにすることです。";
const CONSENT_TAIL =
  "回答は匿名です。氏名や学籍番号は記入しません。回答は研究目的以外には使わず、卒業論文や学内発表では個人が特定されない形で公表します。回答は任意です。途中でやめても不利益はありません。";

const consent = (description: string): SurveySection => ({
  id: "consent",
  title: "昼食の購入と予約システムに関するアンケート",
  description,
  questions: [
    {
      id: "q1_consent",
      text: "下記に同意のうえ回答します。",
      type: "single",
      options: [CONSENT_YES, CONSENT_NO],
    },
  ],
});

/** 10/13 の運用開始より後の経験だけを尋ねる。利用者・非利用者の両方が答える。 */
const STOCKOUT_SINCE: SurveyQuestion = {
  id: "n1_stockout_since",
  text: "10月13日（予約システム開始）以降、販売所に行ったとき、欲しい商品が品切れだったことは何回ありましたか",
  type: "single",
  options: COUNT,
  added: true,
};

/** 仮説1の判断基準（売り切れの心配なく来られたか）。 */
const NO_WORRY: SurveyQuestion = {
  id: "n2_no_worry",
  text: "予約した日は、売り切れの心配をせずに販売所に来ることができた",
  type: "single",
  options: AGREE,
  added: true,
};

/** 導入前調査の「予約したい理由」と同じ選択肢で、使ったあとの実感を尋ねる。 */
const BENEFITS: SurveyQuestion = {
  id: "n3_benefits",
  text: "予約システムを使って、実際に良かったことはどれですか（あてはまるものすべて）",
  type: "multi",
  options: ["スマートに購入できる", "売り切れのリスクが減る", "事前に予約できる", "その他", "特にない"],
  exclusive: ["特にない"],
  added: true,
};

/** 利用者の「以前と比べて」と同じ尺度で、非利用者に店頭の品切れの変化を尋ねる。 */
const STOCKOUT_CHANGE: SurveyQuestion = {
  id: "n4_stockout_change",
  text: "10月13日以降、販売所で欲しい商品が品切れになっていることは、それ以前と比べてどうなりましたか",
  type: "single",
  options: [...CHANGE, "わからない"],
  added: true,
};

const ABOUT: SurveySection = {
  id: "about",
  title: "第1部 あなたについて",
  questions: [
    { id: "q2_grade", text: "学年", type: "single", options: ["1年", "2年", "3年", "4年", "学生以外"] },
    {
      id: "q3_frequency",
      text: "販売所を利用する頻度",
      type: "single",
      options: ["週3日以上", "週1〜2日", "月に数回", RARELY],
    },
  ],
};

const EXPERIENCE: SurveySection = {
  id: "experience",
  title: "第2部 これまでの大学生活での販売所での経験",
  description: "入学してからこれまでの経験でお答えください。",
  questions: [
    {
      id: "q4_stockout_ever",
      text: "販売所に行ったとき、自身にとって興味を惹く商品が品切れだったことは何回ありましたか",
      type: "single",
      options: COUNT,
    },
    {
      id: "q5_stockout_action",
      text: "欲しい商品が品切れだったとき、最も多かった行動はどれですか（1つ）",
      type: "single",
      options: [
        "在庫にある別の商品を買った",
        "学食や外食を利用した",
        "買うのをやめて、昼食を諦めた",
        "次の機会に買った",
        "品切れに遭った経験がない",
      ],
    },
    {
      id: "q6_confused",
      text: "販売所で商品を選ぶとき、何が売っているか分からず、どれにするか迷うことがある",
      type: "single",
      options: AGREE,
    },
    {
      id: "q7_gave_up",
      text: "欲しい商品が買えずに諦めた（昼食を抜いた、または学食や外食を利用した）ことは何回ありましたか",
      type: "single",
      options: COUNT,
    },
    {
      id: "q8_both_out",
      text: "学食および販売所（University Bakery）の両方が品切れ、または食べたい商品が残っていない経験は何回ありますか？",
      type: "single",
      options: ["ない", "１〜２回", "３〜５回", "６回以上"],
    },
    STOCKOUT_SINCE,
    {
      id: "q9_used",
      text: "販売所専用の予約システムを使ったことがありますか",
      type: "single",
      options: [USED, "知っているが使っていない", "知らなかった"],
    },
  ],
};

const SUS_ITEMS = [
  "このシステムを頻繁に使いたいと思う",
  "このシステムは不必要に複雑だと感じた",
  "このシステムは使いやすいと思った",
  "このシステムを使うには、詳しい人のサポートが必要だと思う",
  "このシステムのさまざまな機能はよくまとまっていると思った",
  "このシステムには一貫性のないところが多いと感じた",
  "ほとんどの人は、このシステムの使い方をすぐに覚えられると思う",
  "このシステムはとても扱いにくいと感じた",
  "このシステムを使うことに自信がある",
  "このシステムを使い始める前に、多くのことを学ぶ必要があった",
] as const;

const USER: SurveySection = {
  id: "user",
  title: "第3部 予約システムを使った方へ",
  description: "「このシステム」は販売所の予約システムのことです。",
  questions: [
    { id: "q10_reservations", text: "これまでの予約回数", type: "single", options: ["1回", "2〜3回", "4回以上"] },
    { id: "q11_convenient", text: "予約システムは、商品を手に入れるのに便利だ", type: "single", options: AGREE },
    {
      id: "q12_stockout",
      text: "予約を使い始めてから、欲しい商品が品切れで買えないことは、以前と比べてどうなりましたか",
      type: "single",
      options: CHANGE,
    },
    {
      id: "q13_hesitation",
      text: "予約を使い始めてから、販売所に行くか・何を買うかで迷うことは、以前と比べてどうなりましたか",
      type: "single",
      options: CHANGE,
    },
    {
      id: "q14_substitute",
      text: "予約を使い始めてから、やむを得ず在庫にある別のパンを買うことは、以前と比べてどうなりましたか",
      type: "single",
      options: CHANGE,
    },
    {
      id: "q15_late_days",
      text: "予約を使い始めてから、授業や研究室で遅くなった日に販売所で商品を買えず、昼食を抜いたり学食や外食を利用することは、以前と比べてどうなりましたか",
      type: "single",
      options: CHANGE,
    },
    NO_WORRY,
    BENEFITS,
    ...SUS_ITEMS.map(
      (text, i): SurveyQuestion => ({ id: `q${16 + i}_sus${i + 1}`, text, type: "single", options: AGREE })
    ),
    {
      id: "q26_no_show",
      text: "予約したのに受け取りに行けなかったことがありますか",
      type: "single",
      options: ["ない", "ある（授業や研究室が延びた）", "ある（急用が入った）", "ある（忘れた）", "ある（その他）"],
    },
    {
      id: "q27_user_free",
      text: "予約システムを使って良かった点、困った点や改善してほしい点があればお書きください。",
      type: "text",
    },
  ],
};

const NON_USER: SurveySection = {
  id: "non_user",
  title: "第4部 予約システムを使っていない方へ",
  questions: [
    {
      id: "q28_fewer_in_store",
      text: "予約で取り置かれた分があるせいで、店頭で買える商品が減ったと感じたことがありますか",
      type: "single",
      options: ["ない", "ある", "わからない"],
    },
    STOCKOUT_CHANGE,
    {
      id: "q29_reasons_not_using",
      text: "使っていない理由（あてはまるものすべて）",
      type: "multi",
      options: ["知らなかった", "登録や操作が面倒そう", "前日や朝に予定が決まらない", "店頭で見て選びたい", "その他"],
    },
  ],
};

const RARE_BUYER: SurveySection = {
  id: "rare_buyer",
  title: "第5部 販売所の利用経験がほとんどない方へ",
  questions: [
    {
      id: "q30_reasons_not_buying",
      text: "販売所で商品を買わない理由（あてはまるものすべて）",
      type: "multi",
      options: ["学食で足りている", "パンより米などの食事がよい", "欲しい商品がない", "行く時間がない", "その他"],
    },
    {
      id: "n5_knew_system",
      text: "販売所の予約システムを知っていましたか",
      type: "single",
      options: [KNEW, "知らなかった"],
      added: true,
    },
  ],
};

/**
 * 販売所はほとんど利用しないが、予約システムは使ったという人を拾う。
 * これが無いと、その人たちは第3部（便利さ・SUS など）に進めない。
 */
const RARE_USED: SurveySection = {
  id: "rare_used",
  title: "予約システムの利用について",
  questions: [
    {
      id: "n6_rare_used",
      text: "販売所専用の予約システムで、予約して受け取ったことがありますか",
      type: "single",
      options: [RARE_USED_YES, "ない"],
      added: true,
    },
  ],
};

/**
 * ほとんど利用しない人のうち、一度でも買ったことがある人を拾う。
 * 買ったことがあれば、品切れの経験などには答えられるため。
 * 予約して受け取ったことがある人は買ったことがあるので、この設問は出さない。
 */
const RARE_BOUGHT: SurveySection = {
  id: "rare_bought",
  title: "販売所の利用について",
  questions: [
    {
      id: "n7_rare_bought",
      text: "これまでに、販売所で商品を買ったことがありますか",
      type: "single",
      options: [RARE_BOUGHT_YES, "ない"],
      added: true,
    },
  ],
};

/**
 * 第5部から来た人に見せる第2部。予約システムの利用経験（q9）は第5部のあとで
 * すでに尋ねているので外す。題の「第2部」も外す。
 */
const EXPERIENCE_AFTER_RARE: SurveySection = {
  ...EXPERIENCE,
  id: "experience_rare",
  title: "これまでの大学生活での販売所での経験",
  questions: EXPERIENCE.questions.filter((q) => q.id !== "q9_used"),
};

/** 第5部から来た人に見せる第4部。設問は同じで、題の「第4部」だけ外す。 */
const NON_USER_AFTER_RARE: SurveySection = { ...NON_USER, title: "予約システムを使っていない方へ" };

/** 第5部から来た人に見せる第3部。設問は同じで、題の「第3部」だけ外す（第5部のあとに出るため）。 */
const USER_AFTER_RARE: SurveySection = { ...USER, title: "予約システムを使った方へ" };

const CLOSING: SurveySection = {
  id: "closing",
  title: "最後に、University Bakery について自由にお書きください。",
  questions: [
    {
      id: "q31_free",
      text: "販売してほしい商品（おにぎり・弁当など）、予約システムに欲しい機能、受け取りや支払いで困ったこと、販売所への要望。予約システムを使っていない方もぜひお書きください。※直前の回答でその他を選んだ方は理由もお書きください。",
      type: "text",
    },
  ],
};

const FOLLOWUP_ABOUT: SurveySection = {
  id: "followup_about",
  title: "予約システムの利用について",
  questions: [
    {
      id: "f1_used",
      text: "販売所専用の予約システムで、予約して受け取ったことがありますか",
      type: "single",
      options: [FOLLOWUP_USED, "ない"],
      added: true,
    },
  ],
};

const FOLLOWUP_USER: SurveySection = {
  id: "followup_user",
  title: "予約システムを使った方へ",
  questions: [STOCKOUT_SINCE, NO_WORRY, BENEFITS],
};

const FOLLOWUP_NON_USER: SurveySection = {
  id: "followup_non_user",
  title: "予約システムを使っていない方へ",
  questions: [STOCKOUT_SINCE, STOCKOUT_CHANGE],
};

const ALL_SECTIONS: Record<SurveyWave, SurveySection[]> = {
  main: [
    consent(`${CONSENT_BODY}所要時間は1〜5分です。${CONSENT_TAIL}`),
    ABOUT,
    EXPERIENCE,
    USER,
    NON_USER,
    RARE_BUYER,
    RARE_USED,
    RARE_BOUGHT,
    CLOSING,
  ],
  followup: [
    consent(
      `以前「昼食の購入と予約システムに関するアンケート」に回答してくださった方への、追加の質問です（3〜4問、1分ほど）。前回の回答とは結びつけません。${CONSENT_BODY}${CONSENT_TAIL}`
    ),
    FOLLOWUP_ABOUT,
    FOLLOWUP_USER,
    FOLLOWUP_NON_USER,
  ],
};

const ADDON_CONSENT = consent(
  `以前「昼食の購入と予約システムに関するアンケート」に回答してくださった方への、追加の質問です（1〜3分）。前回はお尋ねしていなかった、販売所での経験などについて伺います。今回の回答は、前回のご自身の回答の続きとして記録します。${CONSENT_BODY}${CONSENT_TAIL}`
);

/**
 * 書き足しのフォームで見せる部と、最後の部まで決まったかどうか。
 *
 * 「ほとんど買わない」人のいまの流れ（visibleSections）のうち、前回すでに
 * 答えた部を除いたもの。自由記述の部は前回出しているので出さない。
 */
export function addonState(
  prior: AddonPrior,
  answers: SurveyAnswers
): { sections: SurveySection[]; decided: boolean } {
  const sections: SurveySection[] = [ADDON_CONSENT];
  if (answers.q1_consent !== CONSENT_YES) return { sections, decided: false };

  let used: boolean;
  if (prior.hasUser || prior.used === RARE_USED_YES) used = true;
  else if (prior.used !== undefined || prior.knew !== KNEW) used = false;
  else {
    // 知っていたと答えたが、使ったかどうかは尋ねていなかった回答
    sections.push(RARE_USED);
    const rareUsed = answers.n6_rare_used;
    if (typeof rareUsed !== "string") return { sections, decided: false };
    used = rareUsed === RARE_USED_YES;
  }

  if (!used) {
    sections.push(RARE_BOUGHT);
    const bought = answers.n7_rare_bought;
    if (typeof bought !== "string") return { sections, decided: false };
    if (bought !== RARE_BOUGHT_YES) return { sections, decided: true };
  }

  sections.push(EXPERIENCE_AFTER_RARE);
  if (!used) sections.push(NON_USER_AFTER_RARE);
  else if (!prior.hasUser) sections.push(USER_AFTER_RARE);
  return { sections, decided: true };
}

/**
 * いまの回答内容で、回答者に見せる部を順に返す。
 *
 * 分岐を決める設問にまだ答えていないあいだは、その先の部を返さない。
 * 同意しなかった場合は同意の部だけで終わる（回答は保存しない）。
 */
export function visibleSections(wave: SurveyWave, answers: SurveyAnswers): SurveySection[] {
  const consentSection = ALL_SECTIONS[wave][0];
  if (answers.q1_consent !== CONSENT_YES) return [consentSection];

  if (wave === "followup") {
    const used = answers.f1_used;
    if (typeof used !== "string") return [consentSection, FOLLOWUP_ABOUT];
    return [consentSection, FOLLOWUP_ABOUT, used === FOLLOWUP_USED ? FOLLOWUP_USER : FOLLOWUP_NON_USER];
  }

  const frequency = answers.q3_frequency;
  if (typeof frequency !== "string") return [consentSection, ABOUT];
  if (frequency === RARELY) {
    const rare = [consentSection, ABOUT, RARE_BUYER];
    const knew = answers.n5_knew_system;
    if (typeof knew !== "string") return rare;
    if (knew === KNEW) {
      rare.push(RARE_USED);
      const rareUsed = answers.n6_rare_used;
      if (typeof rareUsed !== "string") return rare;
      // 予約して受け取った人は買ったことがあるので、そのまま経験の部へ進む
      if (rareUsed === RARE_USED_YES) return [...rare, EXPERIENCE_AFTER_RARE, USER_AFTER_RARE, CLOSING];
    }
    rare.push(RARE_BOUGHT);
    const bought = answers.n7_rare_bought;
    if (typeof bought !== "string") return rare;
    return bought === RARE_BOUGHT_YES
      ? [...rare, EXPERIENCE_AFTER_RARE, NON_USER_AFTER_RARE, CLOSING]
      : [...rare, CLOSING];
  }

  const used = answers.q9_used;
  if (typeof used !== "string") return [consentSection, ABOUT, EXPERIENCE];
  return [consentSection, ABOUT, EXPERIENCE, used === USED ? USER : NON_USER, CLOSING];
}

export function isAnswered(question: SurveyQuestion, value: string | string[] | undefined): boolean {
  if (question.type === "text") return true; // 自由記述は任意
  if (question.type === "single") {
    return typeof value === "string" && (question.options ?? []).includes(value);
  }
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((v) => (question.options ?? []).includes(v)) &&
    !(value.length > 1 && value.some((v) => (question.exclusive ?? []).includes(v)))
  );
}

/**
 * 送られてきた回答を確かめ、保存してよい形に整える。
 *
 * 分岐で見えないはずの設問の回答は捨てる。途中で前の回答を変えて別の部に
 * 進んだとき、通らなかった部の回答が残らないようにするため。
 */
export function cleanAnswers(
  wave: SurveyWave,
  raw: unknown
): { ok: true; answers: SurveyAnswers } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "回答の形式が正しくありません" };
  }
  const input = raw as Record<string, unknown>;
  const picked: SurveyAnswers = {};
  for (const [key, value] of Object.entries(input)) {
    if (typeof value === "string") picked[key] = value;
    else if (Array.isArray(value) && value.every((v) => typeof v === "string")) picked[key] = value as string[];
  }

  if (picked.q1_consent !== CONSENT_YES) {
    return { ok: false, error: "同意いただいた場合のみ回答を受け付けます" };
  }

  const sections = visibleSections(wave, picked);
  const answers: SurveyAnswers = {};
  for (const section of sections) {
    for (const question of section.questions) {
      const value = picked[question.id];
      if (question.type === "text") {
        const text = typeof value === "string" ? value.trim() : "";
        if (text.length > SURVEY_TEXT_MAX_LENGTH) {
          return { ok: false, error: `自由記述は${SURVEY_TEXT_MAX_LENGTH}文字以内でお願いします` };
        }
        if (text) answers[question.id] = text;
        continue;
      }
      if (!isAnswered(question, value)) {
        return { ok: false, error: `未回答の質問があります：${question.text}` };
      }
      answers[question.id] = value as string | string[];
    }
  }

  // 分岐を決める設問に答えていないと最後の部まで届かない
  const last = sections[sections.length - 1].id;
  const complete = wave === "main" ? last === "closing" : last.startsWith("followup_") && last !== "followup_about";
  if (!complete) return { ok: false, error: "回答が途中までしか届いていません" };

  return { ok: true, answers };
}

/** 書き足しのフォームに渡す、前回の回答のうち分岐に要る分。 */
export function addonPrior(answers: SurveyAnswers): AddonPrior {
  return {
    knew: typeof answers.n5_knew_system === "string" ? answers.n5_knew_system : undefined,
    used: typeof answers.n6_rare_used === "string" ? answers.n6_rare_used : undefined,
    hasUser: answers.q10_reservations !== undefined,
  };
}

/**
 * あとから続きを書き足せる回答かどうか。
 * 経験の部まで進めるようになる前の版の本調査で「ほとんど買わない」と答え、
 * 経験の部にも「買ったことがあるか」にもまだ答えていないもの。
 */
export function canTakeAddon(wave: string, version: string, answers: SurveyAnswers): boolean {
  return (
    wave === "main" &&
    version < RARE_FULL_SINCE &&
    answers.q3_frequency === RARELY &&
    answers.q4_stockout_ever === undefined &&
    answers.n7_rare_bought === undefined
  );
}

/**
 * 書き足す分の回答を確かめ、前回の回答に重ねる形に整える。
 * 見せた部の設問だけを返す（同意の回答は前回のものを残す）。
 */
export function cleanAddonAnswers(
  prior: AddonPrior,
  raw: unknown
): { ok: true; answers: SurveyAnswers } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "回答の形式が正しくありません" };
  }
  const picked: SurveyAnswers = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === "string") picked[key] = value;
    else if (Array.isArray(value) && value.every((v) => typeof v === "string")) picked[key] = value as string[];
  }
  if (picked.q1_consent !== CONSENT_YES) {
    return { ok: false, error: "同意いただいた場合のみ回答を受け付けます" };
  }

  const { sections, decided } = addonState(prior, picked);
  const answers: SurveyAnswers = {};
  for (const section of sections.slice(1)) {
    for (const question of section.questions) {
      const value = picked[question.id];
      if (question.type === "text") {
        const text = typeof value === "string" ? value.trim() : "";
        if (text.length > SURVEY_TEXT_MAX_LENGTH) {
          return { ok: false, error: `自由記述は${SURVEY_TEXT_MAX_LENGTH}文字以内でお願いします` };
        }
        if (text) answers[question.id] = text;
        continue;
      }
      if (!isAnswered(question, value)) {
        return { ok: false, error: `未回答の質問があります：${question.text}` };
      }
      answers[question.id] = value as string | string[];
    }
  }
  if (!decided) return { ok: false, error: "回答が途中までしか届いていません" };
  return { ok: true, answers };
}

/** CSV の列。本調査と追加調査のどちらの回答も同じ表に並べられるよう、全設問を一度ずつ。 */
export function allQuestions(): SurveyQuestion[] {
  const seen = new Set<string>();
  const out: SurveyQuestion[] = [];
  for (const wave of SURVEY_WAVES) {
    for (const section of ALL_SECTIONS[wave]) {
      for (const question of section.questions) {
        if (seen.has(question.id)) continue;
        seen.add(question.id);
        out.push(question);
      }
    }
  }
  return out;
}

export const SURVEY_WAVE_LABELS: Record<string, string> = {
  main: "本調査",
  followup: "追加調査",
};

/** 結果画面用。分岐に関係なく、その調査のすべての部を順に返す。 */
export function allSections(wave: SurveyWave): SurveySection[] {
  return ALL_SECTIONS[wave];
}

const AGREE_SCORE: Record<string, number> = Object.fromEntries(AGREE.map((label, i) => [label, 5 - i]));

/**
 * SUS 得点（0〜100）。奇数番目は「点数−1」、偶数番目は「5−点数」を足して 2.5 を掛ける。
 * 10項目がそろっていない回答は null。
 */
export function susScore(answers: SurveyAnswers): number | null {
  let sum = 0;
  for (let i = 0; i < SUS_ITEMS.length; i++) {
    const value = answers[`q${16 + i}_sus${i + 1}`];
    const score = typeof value === "string" ? AGREE_SCORE[value] : undefined;
    if (!score) return null;
    sum += i % 2 === 0 ? score - 1 : 5 - score;
  }
  return sum * 2.5;
}
