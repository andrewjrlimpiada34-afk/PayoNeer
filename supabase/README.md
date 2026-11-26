# Supabase setup

Apply the migrations in order when configuring a new project.

1. [Appearance migration](migrations/202610200001_appearance.sql) creates profile and role tables, private image buckets and carousel publishing functions. Follow the [appearance setup guide](../docs/APPEARANCE_SETUP.md) to provision an administrator.
2. [Registration migration](migrations/202610210001_student_registration.sql) creates student details and assigns the student role at registration. Configure email confirmation and the callback URL using the [account setup guide](../docs/AUTH_SETUP.md).

The SQL scripts in `tests/` check access policies and roll back their changes. Run them against a development project after applying the migrations. Consultation bookings and tasks currently use browser-local sample data.
