# Supabase setup

Apply the migrations in order when configuring a new project.

1. [Appearance migration](migrations/202610200001_appearance.sql) creates profile and role tables, private image buckets and carousel publishing functions. Follow the [appearance setup guide](../docs/APPEARANCE_SETUP.md) to provision an administrator.
2. [Registration migration](migrations/202610210001_student_registration.sql) creates student details and assigns the student role at registration. Configure email confirmation and the callback URL using the [account setup guide](../docs/AUTH_SETUP.md).
3. [Consultation booking migration](migrations/202611260001_consultation_booking.sql) creates the slots, requests and role-checked booking functions. Use an account with an active `faculty`, `adviser` or `professor` role to publish an open slot at `/consultations`. Use a separate student or researcher account to request it, then return to the faculty account to approve or decline. Times in the interface use Asia/Manila.

4. [Registration email check](migrations/202611270001_registration_email_check.sql) enables the server-side duplicate check. Configure the server-only `SUPABASE_SECRET_KEY` as described in the account setup guide.

The SQL scripts in `tests/` check access policies and roll back their changes. Run them against a development project after applying the migrations. The [booking checks](tests/consultation_booking.sql) exercise competing reservations, review ownership, participant visibility and release after a decline.
