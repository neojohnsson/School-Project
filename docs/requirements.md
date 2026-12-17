# Requirements checklist

Checked against `docs/course/1ik163_Project.pdf` (Project: Angular and Firebase, due 17 December 2026).

✅ = done · ⚠️ = partly done · ❌ = not done

## G (pass)

| # | Requirement | Status | How / what is missing |
|---|---|---|---|
| 1 | Layout with menu, header, footer and main area | ✅ | `app-header` (with `<nav>`), `app-footer`, `<main>` on every page |
| 2 | Components and services for the items | ✅ | Components: `pokemon-card`, `booster-pack`, header, footer. Services: `PokeApiService` (gets Pokémon from PokéAPI), `CollectionService` (saved cards in Firestore), `AuthService` (login) |
| 3 | A form that adds an item, with validation so invalid data cannot be entered | ✅ | After opening a pack: a Reactive Form (`FormArray`, one row per card) where you choose which cards to keep. At least one card must be chosen (own validator), nicknames: max 12 characters, letters and spaces only. "Save cards" is disabled while the form is invalid |
| 4 | Navigation menu with Angular Router | ✅ | `app.routes.ts` + `routerLink` / `routerLinkActive` in the header |
| 5 | Users can be added manually in Firebase | ✅ | Firebase Authentication (email/password); users are added in the Firebase console |
| 6 | The app is connected to Firebase | ✅ | Firebase Auth for login. Kept cards are saved in Firestore at `users/{uid}/cards` and read live on the Collection page |

## VG (pass with distinction)

| # | Requirement | Status | How / what is missing |
|---|---|---|---|
| 7 | One UI library (Angular Material, ng-bootstrap or PrimeNG) used in the whole app | ✅ | Angular Material on every page: toolbar (header and footer), buttons, form fields, checkboxes, cards, table, progress bar, dialog and snackbar. Our own colors are set in `src/theme.scss` |
| 8 | New users can register through the app | ✅ | "Create account" on the login page (`AuthService.register` → `createUserWithEmailAndPassword`). The password must have 8 characters, 2 capital letters, 1 number and 1 special character |
| 9 | Only logged-in users can add or delete items in the database | ✅ | Add: "Save cards" after opening a pack. Delete: the bin button on each card (`CollectionService.remove`), which asks first. Both pages need a login (`authGuard`) and the Security Rule only lets a user write their own cards |

## Submission

| # | Requirement | Status |
|---|---|---|
| 10 | Source code in `lastname1_lastname2_project.zip` (without `node_modules`) | ✅ `johnsson_tran_project.zip` |
| 11 | Uploaded to Moodle by 17 December 2026 (firm deadline) | Last step, done by hand |

## Tests

- 40 tests, all passing (`npm test`). They use fakes (`src/testing/`) for the login, PokéAPI and Firestore, so they need neither the internet nor a real Firebase project.
