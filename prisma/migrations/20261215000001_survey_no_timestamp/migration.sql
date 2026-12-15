-- アンケートの回答に、回答した日時を残さないようにする。
-- 列そのものは残し（これまでの回答の日時は消さない）、今後の回答では空になる。
-- 日時が再び必要になったら、DEFAULT CURRENT_TIMESTAMP を戻せば記録が再開する。
ALTER TABLE "SurveyResponse" ALTER COLUMN "createdAt" DROP DEFAULT;
ALTER TABLE "SurveyResponse" ALTER COLUMN "createdAt" DROP NOT NULL;
