import { Injectable, Injector, computed, inject, runInInjectionContext } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  Firestore,
  collection,
  collectionData,
  deleteDoc,
  doc,
  writeBatch,
} from '@angular/fire/firestore';
import { Observable, catchError, firstValueFrom, of, switchMap } from 'rxjs';
import { PokemonInfo, SavedCard } from '../models/card';
import { AuthService } from './auth.service';

/** One card the player chose in the form, with the nickname they typed ('' = none). */
export interface CardChoice {
  card: PokemonInfo;
  nickname: string;
}

/**
 * The player's collection = the cards they chose to keep. Saved in Firestore at
 *   users/{uid}/cards/{id}     (one document per kept card)
 * so every user has their own collection, and it follows them to other devices.
 *
 * Who may do what is decided by the Security Rules in the Firebase console:
 * only the logged-in user with that uid may read or write their own cards.
 */
@Injectable({ providedIn: 'root' })
export class CollectionService {
  private readonly firestore = inject(Firestore);
  private readonly auth = inject(AuthService);
  private readonly injector = inject(Injector);

  /**
   * All saved cards of the logged-in user, live from Firestore.
   * switchMap: every time the user changes (log in / log out), stop listening to the old
   * user's cards and start listening to the new user's cards. Logged out → no cards.
   */
  readonly cards = toSignal(
    this.auth.user$.pipe(
      switchMap((user) => (user ? this.listenToCards(user.uid) : of([] as SavedCard[]))),
    ),
    { initialValue: [] as SavedCard[] },
  );

  /** How many DIFFERENT Pokémon you have (two Pikachus count as one). */
  readonly ownedCount = computed(() => new Set(this.cards().map((card) => card.number)).size);

  /** true if you already have this Pokémon. */
  owns(number: number): boolean {
    return this.cards().some((card) => card.number === number);
  }

  /**
   * Saves the chosen cards in Firestore, all in one "batch" (all are saved, or none).
   * Throws an error if no one is logged in or Firestore says no.
   */
  async save(choices: CardChoice[]): Promise<void> {
    const user = await firstValueFrom(this.auth.user$);
    if (!user) throw new Error('You must be logged in to save cards.');

    await runInInjectionContext(this.injector, () => {
      const batch = writeBatch(this.firestore);
      const cardsRef = collection(this.firestore, 'users', user.uid, 'cards');
      for (const { card, nickname } of choices) {
        // doc(cardsRef) with no id = a new document, Firestore makes a random id
        batch.set(doc(cardsRef), { ...card, nickname: nickname.trim(), savedAt: Date.now() });
      }
      return batch.commit();
    });
  }

  /**
   * Deletes one saved card from Firestore. The page updates by itself, because `cards` is live.
   * Throws an error if no one is logged in or Firestore says no.
   */
  async remove(id: string): Promise<void> {
    const user = await firstValueFrom(this.auth.user$);
    if (!user) throw new Error('You must be logged in to delete cards.');

    await runInInjectionContext(this.injector, () =>
      deleteDoc(doc(this.firestore, 'users', user.uid, 'cards', id)),
    );
  }

  /** Listens to users/{uid}/cards. idField: 'id' puts each document's id in the card. */
  private listenToCards(uid: string): Observable<SavedCard[]> {
    // AngularFire wants Firebase calls to run "in an injection context", so we give it ours.
    return runInInjectionContext(this.injector, () =>
      (
        collectionData(collection(this.firestore, 'users', uid, 'cards'), {
          idField: 'id',
        }) as Observable<SavedCard[]>
      ).pipe(
        catchError((error) => {
          console.error('Could not read your cards from Firestore', error);
          return of([] as SavedCard[]);
        }),
      ),
    );
  }
}
