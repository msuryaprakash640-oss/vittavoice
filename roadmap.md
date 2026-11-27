# VitaVoice remaining verification

Preserve the existing application and UI; avoid unnecessary schema changes and paid AI calls.

Current request: execute the checks below in order, use a limited AI request budget, translate
existing hardcoded screen labels without redesign, verify supported speech controls, and
report each result as PASSED, FAILED or NOT TESTED. Do not alter schema before testing fallback.

Audit completed 27 November 2026:
- [x] Inspect existing source, managed credentials, connector availability and Cloud binding.
- [x] Confirm live database connectivity, four owner-protected tables, grants and saving function.
- [x] Confirm email/password and Google are enabled; email confirmation is required.
- [x] Confirm managed AI credential and authenticated workspace model discovery.
- [x] Run the existing routing test (1 passed).
- [x] Verify all seven private pages redirect signed-out visitors to sign-in.
- [x] Verify welcome language selection and sign-up form rendering without account creation.
- [x] Report current configuration gaps and exact remaining checks without changing app code.

Uploaded completion brief: preserve the UI; verify persistence/privacy first, repair language-specific recommendations and speech, complete existing translations, and report evidence honestly.

Remaining checks and blockers:
- [ ] Repair recommendation language handling, saved-data context and speech voice fallback.
- [ ] Complete Tamil/Hindi interface translations without changing layout.
- [ ] Resolve Gemini availability: catalog lists the selected model but marks it deprecated
      with a 20 October 2026 expiration date; no inference or model replacement was attempted.
- [ ] Verify email sign-up/confirmation, sign-in, sign-out, session refresh, Google and Lovable
      sign-in. Needs an authorized account/inbox or social account; database has 0 accounts.
- [ ] Verify first-sign-in profile creation fallback. The profile creation function exists but
      has no account-creation trigger; the saving function currently creates missing profiles.
- [ ] Verify manual activity/profile saving, meal saving, refresh, edits/deletes, history,
      analytics and weight-based calorie updates. Needs signed-in test records (currently 0).
- [ ] Verify second-account read/write/delete isolation and record-ID collision protection;
      add focused regression coverage when exercising this rule. Needs two authorized accounts.
- [ ] Verify legacy import, repeat-import prevention, retained backup and device ownership.
      Needs a safe copy of representative legacy browser data and an authorized account.
- [ ] Verify food/exercise extraction, clarification and saved personalized recommendations
      in English, Tamil and Hindi. Needs model availability and signed-in saved records.
- [ ] Verify microphone and speech play/pause/resume/stop/replay in all three languages on
      a supported real device. Needs microphone permissions and suitable browser voices.
