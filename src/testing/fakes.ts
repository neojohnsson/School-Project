import { computed, signal } from '@angular/core';
import { PokemonInfo, SavedCard } from '../app/models/card';
import { CardChoice, CollectionService } from '../app/services/collection.service';
import { PokeApiService } from '../app/services/pokeapi.service';
import { SAMPLE_PACK } from './sample-cards';

/**
 * Fake services for the tests, so they need neither PokéAPI (internet) nor Firestore.
 * They have the same parts the pages use.
 */

/** A fake collection: starts with `start` and keeps saved cards in a signal. */
export class FakeCollectionService {
  readonly cards = signal<SavedCard[]>([]);
  readonly ownedCount = computed(() => new Set(this.cards().map((card) => card.number)).size);
  /** Every call to save(), so a test can check what was saved. */
  readonly saveCalls: CardChoice[][] = [];

  owns(number: number): boolean {
    return this.cards().some((card) => card.number === number);
  }

  async save(choices: CardChoice[]): Promise<void> {
    this.saveCalls.push(choices);
    const now = Date.now();
    this.cards.update((cards) => [
      ...cards,
      ...choices.map((c, i) => ({
        ...c.card,
        nickname: c.nickname,
        id: `new-${now}-${i}`,
        savedAt: now,
      })),
    ]);
  }

  async remove(id: string): Promise<void> {
    this.cards.update((cards) => cards.filter((card) => card.id !== id));
  }
}

export function provideFakeCollection(start: SavedCard[] = []) {
  return {
    provide: CollectionService,
    useFactory: () => {
      const fake = new FakeCollectionService();
      fake.cards.set([...start]);
      return fake;
    },
  };
}

/** A fake PokéAPI: every pack is SAMPLE_PACK. */
export function provideFakePokeApi(pack: PokemonInfo[] = SAMPLE_PACK) {
  return {
    provide: PokeApiService,
    useValue: { getPack: async () => [...pack], getPokemon: async () => pack[0] },
  };
}
