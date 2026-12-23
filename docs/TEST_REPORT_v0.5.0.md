# v0.5.0 verification report

**Baseline:** v0.4.3 corrected source
**Node:** 22.24.0

| Check | Result |
|---|---|
| TypeScript (`npm run typecheck`) | Passed |
| ESLint (`npm run lint`) | Passed |
| Next production build (`npm run build`) | Passed; student lesson and practice routes included |
| Unit suite | Not run |
| Local Supabase lifecycle and migration execution | Not run |
| Authenticated browser and physical-device acceptance | Not run |
| Hosted Vercel/Supabase deployment | Not performed |

The 25 new practice rows are inserted by `supabase/migrations/202612200001_v05_grade1_workbook_activities.sql`. The migration is additive and was not executed against a database here. Apply it once in an isolated Supabase environment and run the existing database lifecycle scenario before hosted acceptance. No real user data was used.

New client controls submit ordinary string responses to the existing caller-scoped server RPCs. Number and token activities use bounded integer answer sets in the private practice catalog. The practice content file is no longer served from Next.js `public/`.
