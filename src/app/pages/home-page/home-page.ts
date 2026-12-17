import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppHeader } from '../../components/app-header/app-header';
import { PokemonCard } from '../../components/pokemon-card/pokemon-card';
import { Card, PokemonType, RARITY_LEVEL, Rarity, SET_SIZE, SavedCard } from '../../models/card';
import { CollectionService } from '../../services/collection.service';

type TypeFilter = 'All' | PokemonType;
type SortOption = 'number' | 'name' | 'newest';

/** How many cards to show before the user clicks "Load more". */
const PAGE_SIZE = 15;

/** A saved card as it is shown on screen. */
type ShownCard = Card & { id: string; savedAt: number };

/**
 * Home page = "My collection" (page 3 in Figma).
 * Shows every card the player has kept (from Firestore), with filter tabs, search,
 * sorting and "Load more".
 */
@Component({
  selector: 'app-home-page',
  // Everything the template uses must be imported here:
  // AppHeader for <app-header>, PokemonCard for <app-pokemon-card>, RouterLink for routerLink.
  imports: [AppHeader, PokemonCard, RouterLink],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
})
export class HomePage {
  // ---------- Data ----------
  // The collection lives in Firestore; new cards from the Open Packs page show up here by themselves.
  private readonly collection = inject(CollectionService);
  protected readonly setSize = SET_SIZE;
  protected readonly tabs: TypeFilter[] = [
    'All',
    'Grass',
    'Fire',
    'Water',
    'Electric',
    'Psychic',
    'Normal',
  ];

  /** Every saved card, with the extra fields the card component needs. */
  protected readonly cards = computed<ShownCard[]>(() =>
    this.collection.cards().map((card) => toShownCard(card)),
  );

  // ---------- State ----------
  // A signal is a value that Angular watches. When it changes, the page updates by itself.
  protected readonly activeType = signal<TypeFilter>('All');
  protected readonly search = signal('');
  protected readonly sortBy = signal<SortOption>('number');
  protected readonly shownCount = signal(PAGE_SIZE);

  // ---------- Values calculated from the state ----------
  // computed() recalculates only when a signal it reads changes.
  protected readonly ownedCount = this.collection.ownedCount;
  protected readonly progress = computed(() => (this.ownedCount() / this.setSize) * 100);

  /** For the table: per rarity, how many different Pokémon and how many cards you have. */
  protected readonly rarityRows = computed(() =>
    (Object.keys(RARITY_LEVEL) as Rarity[]).map((rarity) => {
      const cards = this.cards().filter((card) => card.rarity === rarity);
      return { rarity, pokemon: new Set(cards.map((card) => card.number)).size, cards: cards.length };
    }),
  );

  /** The cards that match the active tab + search, in the chosen order. */
  protected readonly filteredCards = computed(() => {
    const type = this.activeType();
    const query = this.search().trim().toLowerCase();

    const result = this.cards().filter((card) => {
      const matchesType = type === 'All' || card.type === type;
      const matchesSearch =
        card.name.toLowerCase().includes(query) ||
        (card.nickname ?? '').toLowerCase().includes(query);
      return matchesType && matchesSearch;
    });

    return result.sort(COMPARE[this.sortBy()]);
  });

  /** Only the first `shownCount` cards are on screen. */
  protected readonly shownCards = computed(() => this.filteredCards().slice(0, this.shownCount()));
  protected readonly hasMore = computed(() => this.filteredCards().length > this.shownCount());

  // ---------- Actions (called from the template) ----------
  protected selectType(type: TypeFilter): void {
    this.activeType.set(type);
    this.shownCount.set(PAGE_SIZE); // start from the top again
  }

  protected setSearch(value: string): void {
    this.search.set(value);
    this.shownCount.set(PAGE_SIZE);
  }

  protected setSort(value: string): void {
    this.sortBy.set(value as SortOption);
  }

  protected loadMore(): void {
    this.shownCount.update((count) => count + PAGE_SIZE);
  }
}

/** Adds the tags the card component shows. NEW = saved in the last 10 minutes. */
function toShownCard(card: SavedCard): ShownCard {
  const isNew = Date.now() - card.savedAt < 10 * 60 * 1000;
  return { ...card, copies: 1, isNew };
}

/** Sort helpers for Array.sort: a negative result puts `a` first, a positive one puts `b` first. */
const COMPARE: Record<SortOption, (a: ShownCard, b: ShownCard) => number> = {
  number: (a, b) => a.number - b.number || a.savedAt - b.savedAt,
  name: (a, b) => (a.nickname || a.name).localeCompare(b.nickname || b.name),
  newest: (a, b) => b.savedAt - a.savedAt,
};
