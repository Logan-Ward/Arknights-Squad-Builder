# Dev seed users

Created by the "Seed Dev Users" button on `/dev/seed`, which calls
`POST /api/auth/dev-seed` (`server/src/routes/auth.ts`). Upserted by
username, so re-running the seed is safe and just resets the password
hash on existing accounts.

Both user endpoints return 404 unless `ENABLE_DEV_ROUTES=true` is set in
the root `.env`. Leave it unset in production.

All accounts share the same password.

| Username      | Email                                        | Password      |
|---------------|-----------------------------------------------|----------------|
| `dev_amiya`    | dev.amiya@arknights-squad-builder.test    | `DevPass123!` |
| `dev_kaltsit`  | dev.kaltsit@arknights-squad-builder.test  | `DevPass123!` |
| `dev_texas`    | dev.texas@arknights-squad-builder.test    | `DevPass123!` |
| `dev_exusiai`  | dev.exusiai@arknights-squad-builder.test  | `DevPass123!` |

"Clear User Database" (`DELETE /api/auth/dev-clear`) deletes **every**
user in the database, not just these — there's no way to distinguish a
seeded user from a real one server-side.

If the roster above changes, update the `DEV_SEED_USERS`/`DEV_SEED_PASSWORD`
constants in `server/src/routes/auth.ts` to match.
