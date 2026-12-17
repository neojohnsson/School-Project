# PackVault

A small Pokémon web app where you open booster packs and keep the cards you like.
School project in **Development of Web Based Applications (1ik163)**, Linnaeus University, fall 2026.
Made by Neo and Kevin.

Built with **Angular 21**, **Angular Material** (UI library) and **Firebase** (Authentication + Cloud Firestore).

## How it works

1. **Open a pack** – the app fetches 5 random Pokémon (#1–151) from [PokéAPI](https://pokeapi.co).
2. **Tear it open and flip the cards** one by one.
3. **Choose which cards to keep** in a form (at least one, optional nickname). The rest are thrown away.
4. **The kept cards are saved in Firestore** under your user, and show up on the Collection page, where you can also delete them.

## Pages

| Route | Page | Who can open it |
|---|---|---|
| `/home` | Collection: every card you have kept, with a delete button on each card | Logged-in users only (`authGuard`) |
| `/open-packs` | Open a pack, flip the cards and choose which to keep | Logged-in users only (`authGuard`) |
| `/login` | Log in with email and password, or create an account | Everyone |

## Run the app

```bash
npm install
npm start
```

Then open http://localhost:4200/.

Run the tests with `npm test`.

## Firebase

- The Firebase config is in `src/app/firebase.config.ts`. It only tells the app which Firebase project to use; it is not a secret.
- **Users** create an account on the login page. They can also be added manually in the Firebase console: *Authentication → Users → Add user*.
- **Saved cards** are in Firestore at `users/{uid}/cards/{id}` – one document per kept card.
- **Security Rules** (Firestore → Rules) – each user can only read, add and delete their own cards:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/cards/{cardId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## Project structure

```
src/app/
├─ pages/        one folder per page (home-page, open-packs, login)
├─ components/   reusable parts (app-header, app-footer, pokemon-card, booster-pack)
├─ services/     AuthService (login), PokeApiService (PokéAPI), CollectionService (Firestore)
├─ guards/       authGuard: only logged-in users can open packs and see the collection
├─ models/       the Card types
├─ data/         which Pokédex numbers go into a pack
└─ utils/        password-check
src/theme.scss   Angular Material with our own colors
src/styles.css   design tokens and the page layout
docs/
├─ requirements.md   checklist against the project instructions
├─ project-log.md    how the design and the app were made
└─ course/           the course instructions (PDF)
```
