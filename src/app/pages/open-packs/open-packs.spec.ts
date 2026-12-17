import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { provideFakeAuth } from '../../../testing/fake-auth';
import {
  FakeCollectionService,
  provideFakeCollection,
  provideFakePokeApi,
} from '../../../testing/fakes';
import { SAMPLE_PACK } from '../../../testing/sample-cards';
import { BoosterPack } from '../../components/booster-pack/booster-pack';
import { PokemonInfo } from '../../models/card';
import { CollectionService } from '../../services/collection.service';
import { PokeApiService } from '../../services/pokeapi.service';
import { OpenPacks } from './open-packs';

describe('OpenPacks', () => {
  let fixture: ComponentFixture<OpenPacks>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OpenPacks],
      providers: [
        provideRouter([]),
        provideFakeAuth(),
        provideFakeCollection(),
        provideFakePokeApi(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OpenPacks);
    page = fixture.nativeElement;
    await settle(); // let the (fake) PokéAPI answer
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Waits for promises (PokéAPI, saving) and then updates the page. */
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  const button = (text: string) =>
    Array.from(page.querySelectorAll('button')).find((b) => b.textContent?.trim() === text)!;
  const title = () => page.querySelector('h1')?.textContent?.trim();
  const checkboxes = () =>
    Array.from(page.querySelectorAll<HTMLInputElement>('.choice input[type="checkbox"]'));
  const nicknames = () => Array.from(page.querySelectorAll<HTMLInputElement>('.choice .nickname'));

  /** Skips straight to the summary, where the form is. */
  const goToSummary = async () => {
    button('Skip animation').click();
    await settle();
  };

  it('starts with a sealed pack', () => {
    expect(title()).toBe('Open a pack');
    expect(page.querySelector('app-booster-pack')).toBeTruthy();
  });

  it('shows the 5 cards and one form row per card', async () => {
    await goToSummary();

    expect(title()).toBe('Pack opened');
    expect(page.querySelectorAll('app-pokemon-card').length).toBe(5);
    expect(checkboxes().length).toBe(5);
  });

  it('cannot save until at least one card is chosen', async () => {
    await goToSummary();
    expect(button('Save cards').disabled).toBe(true);

    checkboxes()[2].click(); // Pikachu
    await fixture.whenStable();
    expect(button('Save cards').disabled).toBe(false);
  });

  it('does not accept a nickname with numbers', async () => {
    await goToSummary();
    checkboxes()[0].click();
    nicknames()[0].value = 'Bulba123';
    nicknames()[0].dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(page.querySelector('.choice mat-error')?.textContent).toContain(
      'Letters and spaces only.',
    );
    expect(button('Save cards').disabled).toBe(true);
  });

  it('saves only the chosen cards, with their nicknames', async () => {
    await goToSummary();
    checkboxes()[2].click(); // Pikachu
    checkboxes()[4].click(); // Mewtwo
    nicknames()[2].value = 'Sparky';
    nicknames()[2].dispatchEvent(new Event('input'));
    await fixture.whenStable();

    button('Save cards').click();
    await settle();

    const collection = TestBed.inject(CollectionService) as unknown as FakeCollectionService;
    expect(collection.saveCalls[0].map((c) => [c.card.name, c.nickname])).toEqual([
      ['Pikachu', 'Sparky'],
      ['Mewtwo', ''],
    ]);
    expect(page.textContent).toContain('2 cards were saved to your collection.');
  });

  it('cannot skip to the next pack while the cards are being saved', async () => {
    await goToSummary();
    checkboxes()[0].click();
    const collection = TestBed.inject(CollectionService);
    vi.spyOn(collection, 'save').mockReturnValue(new Promise(() => {})); // never finishes
    await fixture.whenStable();

    button('Save cards').click();
    await settle();

    expect(button('Skip, open next pack').disabled).toBe(true);
  });

  it('opens by itself if you tear the pack before PokéAPI has answered', async () => {
    // A new page where PokéAPI answers only when the test says so
    let answer!: (pack: PokemonInfo[]) => void;
    vi.spyOn(TestBed.inject(PokeApiService), 'getPack').mockReturnValue(
      new Promise((resolve) => (answer = resolve)),
    );
    fixture = TestBed.createComponent(OpenPacks);
    page = fixture.nativeElement;
    await fixture.whenStable();

    const pack = fixture.debugElement.query(By.directive(BoosterPack)).componentInstance;
    pack.progress.set(1); // torn all the way by dragging
    pack.opened.emit();
    await settle();
    expect(title()).toBe('Keep pulling');
    expect(page.textContent).toContain('Getting 5 Pokémon');

    vi.useFakeTimers();
    answer(SAMPLE_PACK);
    await vi.advanceTimersByTimeAsync(2000); // the opening animation
    fixture.detectChanges();
    expect(page.textContent).toContain('Card 1 of 5');
  });

  it('reveals the cards one by one', async () => {
    vi.useFakeTimers(); // lets the test jump forward in time instead of waiting

    button('Open pack').click();
    vi.advanceTimersByTime(2000); // tearing (about 0.7 s) + opening animation (1.1 s)
    fixture.detectChanges();
    expect(page.textContent).toContain('Card 1 of 5');

    button('Next card').click();
    fixture.detectChanges();
    expect(page.textContent).toContain('Card 2 of 5');
  });
});
