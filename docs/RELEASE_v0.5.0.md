# Funancial Literacy v0.5.0 — Grade 1 Money Adventure

v0.5 adds five guided Grade 1 lessons based on selected exercises from the supplied 50-page workbook: Meet Money, Make Choices, Earn and Spend, Save and Share, and Play the Shop. The learner’s Money Map now opens a lesson with a short launch story, teaching points, a worked model, workbook-linked activities and an optional talk-it-out reflection.

The catalog contains 42 activities: the existing 17 practice activities and 25 new workbook exercises. New controls include selectable penny and pretend-dollar tokens and integer number entry with plus/minus controls. Students and teachers use the same exercise definitions; teachers can group and assign up to 17 activities at a time. Lesson completion is not separately recorded and these draft activities do not award mastery, grades or Change.

The existing practice RPC validates every response against its private catalog row. The new migration adds 25 new activity IDs without changing earlier exercise versions or historical responses. The answer-bearing catalog moved out of `public/` and into server-imported source content. Student and teacher client forms receive only fields required to render and submit an exercise.

## Apply and deploy

1. Start from the v0.4.3 corrected source ZIP. Apply `Funancial_Literacy_v0.5.0_Grade1_Lessons.patch` at the project root.
2. Apply `supabase/migrations/202612200001_v05_grade1_workbook_activities.sql` **once** to the same Supabase project, after confirming the existing v0.4 migrations have already run. If you use Supabase CLI, apply the migration through your normal `supabase db push` flow. If you use Dashboard SQL Editor, paste and run this migration file there.
3. Deploy the web source after the migration succeeds. No environment variables, new dependencies or role changes are required.
4. Use a synthetic Grade 1 student to open each of the five Money Map lessons. Try a choice, number stepper and token-count activity. Then assign a numeric and token activity to a synthetic learner, submit it, and review it as the teacher.
5. Keep the current protected Preview and MFA procedures for acceptance. Do not use real student records for this draft-content slice.

## Verification for this source

Node 22 TypeScript checking, ESLint and the optimized Next.js production build passed. The generated route map includes `/student/lesson` and `/student/practice`.

The unit suite, local Supabase lifecycle scenario, and authenticated browser/device workflows were **not run for v0.5**. The additive migration was not executed against a PostgreSQL/Supabase instance in this environment. Complete those checks in an isolated local or protected synthetic environment before deployment acceptance. Workbook text and printed alignment labels have not had independent educator verification.

The workbook and this application remain online-first for authenticated learning. The service worker still caches only the public offline fallback; private responses and lesson state are not added to an offline store.
