-- 卒業研究のアンケート回答。無記名で受け取るため、回答者を特定する列
-- （名前・メール・端末情報）は持たない。設問は途中で増減しうるので、
-- 回答は設問IDをキーにしたJSONでまとめて持ち、どの版の設問票に答えたかを
-- version に残す。
CREATE TABLE "SurveyResponse" (
    "id" TEXT NOT NULL,
    "wave" TEXT NOT NULL DEFAULT 'main',
    "version" TEXT NOT NULL,
    "answers" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SurveyResponse_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SurveyResponse_createdAt_idx" ON "SurveyResponse"("createdAt");
