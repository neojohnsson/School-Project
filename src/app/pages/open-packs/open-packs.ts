import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { ErrorStateMatcher, ShowOnDirtyErrorStateMatcher } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { AppHeader } from '../../components/app-header/app-header';
import { BoosterPack } from '../../components/booster-pack/booster-pack';
import { PokemonCard } from '../../components/pokemon-card/pokemon-card';
import { CARDS_PER_PACK } from '../../data/booster-pack';
import { Card, PokemonInfo, formatNumber } from '../../models/card';
import { CollectionService } from '../../services/collection.service';
import { PokeApiService } from '../../services/pokeapi.service';

/**
 * The 3 parts of opening a pack (the 4 Figma screens):
 *  - 'pack'    = 2.1 Sealed and 2.2 Tearing (tearProgress tells them apart)
 *  - 'reveal'  = 2.3 One card at a time
 *  - 'summary' = 2.4 All 5 cards + the form where you choose which cards to keep
 */
type Phase = 'pack' | 'reveal' | 'summary';

/** How long the "pack opens, cards slide out" animation plays before the first card shows. */
const OPEN_ANIMATION_MS = 1100;

/** One row in the form: "keep this card?" + an optional nickname. */
type CardChoiceForm = FormGroup<{
  keep: FormControl<boolean>;
  nickname: FormControl<string>;
}>;

@Component({
  selector: 'app-open-packs',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    AppHeader,
    BoosterPack,
    PokemonCard,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
  ],
  // Show a nickname error while you type (Material normally waits until you leave the field)
  providers: [{ provide: ErrorStateMatcher, useClass: ShowOnDirtyErrorStateMatcher }],
  templateUrl: './open-packs.html',
  styleUrl: './open-packs.css',
})
export class OpenPacks {
  private readonly pokeApi = inject(PokeApiService);
  private readonly collection = inject(CollectionService);

  // ---------- State ----------
  protected readonly phase = signal<Phase>('pack');
  protected readonly tearProgress = signal(0); // 0 = sealed, 1 = torn open
  protected readonly pulled = signal<Card[]>([]); // the 5 cards, filled in when the pack opens
  protected readonly revealIndex = signal(0); // which card we are showing (0 to 4)

  /** The 5 Pokémon from PokéAPI for the next pack. null = still loading. */
  private readonly pack = signal<PokemonInfo[] | null>(null);
  protected readonly isLoading = computed(() => this.pack() === null && !this.loadError());
  protected readonly loadError = signal('');

  /** Saving the chosen cards */
  protected readonly saving = signal(false);
  protected readonly saved = signal(false); // true after the cards were saved
  protected readonly message = signal('');

  /**
   * The form: one row per card in the pack (a FormArray = a list of form rows).
   * The validator on the list says that at least one card must be kept.
   */
  protected readonly form = new FormGroup({
    cards: new FormArray<CardChoiceForm>([], atLeastOneKept),
  });

  private tearTimer?: ReturnType<typeof setInterval>;
  private revealTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // Stop the timers if you leave the page in the middle of an animation.
    inject(DestroyRef).onDestroy(() => this.stopTimers());
    this.loadPack();
  }

  // ---------- Values for the template ----------
  protected readonly formatNumber = formatNumber;
  protected readonly segments = Array.from({ length: CARDS_PER_PACK }, (_, i) => i);
  protected readonly tearPercent = computed(() => Math.round(this.tearProgress() * 100));
  protected readonly current = computed(() => this.pulled()[this.revealIndex()]);
  protected readonly isLastCard = computed(() => this.revealIndex() === this.pulled().length - 1);
  protected get choices(): FormArray<CardChoiceForm> {
    return this.form.controls.cards;
  }

  /** The short line under the card name on the reveal screen. */
  protected readonly revealMessage = computed(() => {
    const card = this.current();
    if (card.rarity === 'Ultra rare') return 'An ultra rare, amazing pull!';
    if (card.rarity === 'Rare') return 'A rare one, nice pull!';
    if (card.isNew) return 'You do not have this one yet!';
    return 'You already have this one.';
  });

  /**
   * The 5 cards spread out like a hand of cards. The middle card is the third one.
   * Each card gets a position, a turn and a layer (zIndex) from how far it is from the middle.
   */
  protected readonly fan = computed(() =>
    this.pulled().map((card, i) => {
      const offset = i - 2; // -2, -1, 0, 1, 2
      return {
        card,
        transform: `translate(${offset * 112}px, ${Math.abs(offset) * 24}px) rotate(${offset * 6}deg) scale(0.82)`,
        zIndex: 3 - Math.abs(offset),
      };
    }),
  );

  /** The error text under a nickname (Material only shows it when the nickname is invalid). */
  protected nicknameError(index: number): string {
    const tooLong = this.choices.at(index).controls.nickname.hasError('maxlength');
    return tooLong ? 'At most 12 characters.' : 'Letters and spaces only.';
  }

  /** true when the user has unchecked everything (the "Save cards" button is then disabled). */
  protected readonly showNoneKept = () => this.choices.dirty && this.choices.hasError('noneKept');

  // ---------- Actions (called from the template) ----------

  /** "Open pack" button: the pack tears by itself, a little bit every 16 milliseconds. */
  protected autoTear(): void {
    if (this.tearTimer) return;
    this.tearTimer = setInterval(() => {
      const next = Math.min(1, this.tearProgress() + 0.025);
      this.tearProgress.set(next);
      if (next >= 1) this.open(); // if PokéAPI has not answered yet, it tries again next tick
    }, 16);
  }

  /** The pack is fully torn: show the cards, let the animation play, then show card 1. */
  protected open(): void {
    if (this.pulled().length > 0) return; // already opened
    const pack = this.pack();
    if (!pack) return; // the cards have not arrived from PokéAPI yet
    this.stopTimers();
    this.tearProgress.set(1);
    // isNew = you do not have this Pokémon in your collection yet (shows the NEW tag)
    this.pulled.set(pack.map((info) => ({ ...info, isNew: !this.collection.owns(info.number) })));
    this.buildForm();
    this.revealTimer = setTimeout(() => this.phase.set('reveal'), OPEN_ANIMATION_MS);
  }

  /** "Skip animation": open the pack and go straight to the summary. */
  protected skip(): void {
    this.open();
    if (this.pulled().length === 0) return; // nothing to show yet
    this.stopTimers();
    this.phase.set('summary');
  }

  /** "Next card" button, or clicking the card. After the last card: the summary. */
  protected next(): void {
    if (this.isLastCard()) {
      this.phase.set('summary');
    } else {
      this.revealIndex.update((index) => index + 1);
    }
  }

  protected revealAll(): void {
    this.phase.set('summary');
  }

  /** "Save cards": saves the checked cards (with their nicknames) in Firestore. */
  protected async saveChosen(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    // Pair every card with its form row, and keep only the checked ones
    const chosen = this.pulled()
      .map((card, i) => ({ card: toInfo(card), ...this.choices.at(i).getRawValue() }))
      .filter((choice) => choice.keep)
      .map(({ card, nickname }) => ({ card, nickname }));

    this.saving.set(true);
    this.message.set('');
    try {
      await this.collection.save(chosen);
      this.saved.set(true);
      this.form.disable(); // the choice is done
      this.message.set(
        chosen.length === 1
          ? '1 card was saved to your collection.'
          : `${chosen.length} cards were saved to your collection.`,
      );
    } catch {
      this.message.set('The cards could not be saved. Are you logged in?');
    } finally {
      this.saving.set(false);
    }
  }

  /** "Open next pack": throw away this pack and start again with a new one. */
  protected openNextPack(): void {
    this.stopTimers();
    this.pulled.set([]);
    this.tearProgress.set(0);
    this.revealIndex.set(0);
    this.saved.set(false);
    this.message.set('');
    this.choices.clear();
    this.form.enable();
    this.phase.set('pack');
    this.loadPack();
  }

  /** Asks PokéAPI for 5 new Pokémon. Runs when the page opens and for every new pack. */
  protected loadPack(): void {
    this.pack.set(null);
    this.loadError.set('');
    this.pokeApi
      .getPack()
      .then((pack) => {
        this.pack.set(pack);
        if (this.tearProgress() >= 1) this.open(); // you tore the pack before the cards arrived
      })
      .catch(() =>
        this.loadError.set('Could not reach PokéAPI. Check your internet and try again.'),
      );
  }

  /** One form row per card: not kept, no nickname. */
  private buildForm(): void {
    this.choices.clear();
    for (let i = 0; i < this.pulled().length; i++) {
      this.choices.push(
        new FormGroup({
          keep: new FormControl(false, { nonNullable: true }),
          nickname: new FormControl('', {
            nonNullable: true,
            validators: [Validators.maxLength(12), Validators.pattern(/^[A-Za-zÀ-ÿ ]*$/)],
          }),
        }),
      );
    }
    this.form.markAsPristine();
  }

  private stopTimers(): void {
    clearInterval(this.tearTimer);
    clearTimeout(this.revealTimer);
    this.tearTimer = undefined;
    this.revealTimer = undefined;
  }
}

/** Validator for the list of rows: at least one card must be checked. */
function atLeastOneKept(control: AbstractControl): ValidationErrors | null {
  const rows = (control as FormArray<CardChoiceForm>).getRawValue();
  return rows.some((row) => row.keep) ? null : { noneKept: true };
}

/** Only the card facts (without the NEW tag) are saved in Firestore. */
function toInfo(card: Card): PokemonInfo {
  const { number, name, type, hp, rarity } = card;
  return { number, name, type, hp, rarity };
}
