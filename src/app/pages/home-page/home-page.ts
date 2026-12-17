import { Component, TemplateRef, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AppHeader } from '../../components/app-header/app-header';
import { PokemonCard } from '../../components/pokemon-card/pokemon-card';
import { Card, RARITY_LEVEL, Rarity, SET_SIZE, SavedCard } from '../../models/card';
import { CollectionService } from '../../services/collection.service';

/** How many cards to show before the user clicks "Load more". */
const PAGE_SIZE = 15;

/** A saved card as it is shown on screen. */
type ShownCard = Card & { id: string; savedAt: number };

/**
 * Home page = "My collection" (page 3 in Figma).
 * Shows every card the player has kept (from Firestore), with search and "Load more".
 * Every card has a button to delete it.
 */
@Component({
  selector: 'app-home-page',
  // Everything the template uses must be imported here:
  // our own components, routerLink, and the Angular Material parts (Mat...).
  imports: [
    AppHeader,
    PokemonCard,
    RouterLink,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatTableModule,
  ],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
})
export class HomePage {
  // ---------- Data ----------
  // The collection lives in Firestore; new cards from the Open Packs page show up here by themselves.
  private readonly collection = inject(CollectionService);
  private readonly dialog = inject(MatDialog); // opens popups
  private readonly snackBar = inject(MatSnackBar); // the small message at the bottom
  protected readonly setSize = SET_SIZE;

  /** Every saved card, with the extra fields the card component needs. */
  protected readonly cards = computed<ShownCard[]>(() =>
    this.collection.cards().map((card) => toShownCard(card)),
  );

  // ---------- State ----------
  // A signal is a value that Angular watches. When it changes, the page updates by itself.
  protected readonly search = signal('');
  protected readonly shownCount = signal(PAGE_SIZE);

  // ---------- Values calculated from the state ----------
  // computed() recalculates only when a signal it reads changes.
  protected readonly ownedCount = this.collection.ownedCount;
  protected readonly progress = computed(() => (this.ownedCount() / this.setSize) * 100);

  protected readonly tableColumns = ['rarity', 'pokemon', 'cards'];

  /** For the table: per rarity, how many different Pokémon and how many cards you have. */
  protected readonly rarityRows = computed(() =>
    (Object.keys(RARITY_LEVEL) as Rarity[]).map((rarity) => {
      const cards = this.cards().filter((card) => card.rarity === rarity);
      return {
        rarity,
        pokemon: new Set(cards.map((card) => card.number)).size,
        cards: cards.length,
      };
    }),
  );

  /** The cards whose name or nickname matches the search, in Pokédex order. */
  protected readonly filteredCards = computed(() => {
    const query = this.search().trim().toLowerCase();
    return this.cards()
      .filter(
        (card) =>
          card.name.toLowerCase().includes(query) ||
          (card.nickname ?? '').toLowerCase().includes(query),
      )
      .sort((a, b) => a.number - b.number || a.savedAt - b.savedAt);
  });

  /** Only the first `shownCount` cards are on screen. */
  protected readonly shownCards = computed(() => this.filteredCards().slice(0, this.shownCount()));
  protected readonly hasMore = computed(() => this.filteredCards().length > this.shownCount());

  // ---------- Actions (called from the template) ----------
  protected setSearch(value: string): void {
    this.search.set(value);
    this.shownCount.set(PAGE_SIZE); // start from the top again
  }

  protected loadMore(): void {
    this.shownCount.update((count) => count + PAGE_SIZE);
  }

  /** The bin button: asks first (the <ng-template> in the HTML), then deletes the card. */
  protected async deleteCard(card: ShownCard, question: TemplateRef<unknown>): Promise<void> {
    const dialog = this.dialog.open(question, { data: card });
    const confirmed = await firstValueFrom(dialog.afterClosed());
    if (!confirmed) return;

    try {
      await this.collection.remove(card.id);
      this.snackBar.open(`${card.nickname || card.name} was deleted.`, 'OK', { duration: 4000 });
    } catch {
      this.snackBar.open('The card could not be deleted. Try again.', 'OK');
    }
  }
}

/** Adds the tag the card component shows. NEW = saved in the last 10 minutes. */
function toShownCard(card: SavedCard): ShownCard {
  const isNew = Date.now() - card.savedAt < 10 * 60 * 1000;
  return { ...card, isNew };
}
