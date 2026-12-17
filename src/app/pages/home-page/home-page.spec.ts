import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { provideFakeAuth } from '../../../testing/fake-auth';
import { provideFakeCollection } from '../../../testing/fakes';
import { SAMPLE_SAVED } from '../../../testing/sample-cards';
import { HomePage } from './home-page';

describe('HomePage', () => {
  let fixture: ComponentFixture<HomePage>;
  let page: HTMLElement;

  /** Opens the page with these saved cards "in Firestore". */
  const openPage = async (saved = SAMPLE_SAVED) => {
    await TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [provideRouter([]), provideFakeAuth(), provideFakeCollection(saved)],
    }).compileComponents();

    fixture = TestBed.createComponent(HomePage);
    page = fixture.nativeElement;
    await fixture.whenStable();
  };

  /** Names of all the cards that are on screen right now. */
  const cardNames = () =>
    Array.from(page.querySelectorAll('app-pokemon-card .name')).map((el) => el.textContent?.trim());

  it('shows every saved card as a list (ul with li), nicknames instead of names', async () => {
    await openPage();
    expect(page.querySelectorAll('ul.grid > li app-pokemon-card').length).toBe(5);
    expect(cardNames()).toEqual(['Sparky', 'Charizard', 'Squirtle', 'Pikachu', 'Volt']);
  });

  it('counts different Pokémon (two Pikachus count once)', async () => {
    await openPage();
    expect(page.querySelector('.progress-count')?.textContent).toContain('4 / 151');
  });

  it('shows a table with the cards per rarity', async () => {
    await openPage();
    const rows = Array.from(page.querySelectorAll('.rarity tbody tr')).map((row) =>
      Array.from(row.querySelectorAll('td')).map((cell) => cell.textContent?.trim()),
    );
    // [rarity, different Pokémon, cards]
    expect(rows).toEqual([
      ['Common', '2', '2'],
      ['Uncommon', '1', '2'],
      ['Rare', '0', '0'],
      ['Ultra rare', '1', '1'],
    ]);
  });

  it('shows only Fire cards after clicking the Fire tab', async () => {
    await openPage();
    const tabs = Array.from(page.querySelectorAll<HTMLButtonElement>('.tab'));
    tabs.find((tab) => tab.textContent?.trim() === 'Fire')!.click();
    await fixture.whenStable();

    expect(cardNames()).toEqual(['Sparky', 'Charizard']);
  });

  it('finds a card by name or nickname', async () => {
    await openPage();
    const input = page.querySelector<HTMLInputElement>('.search input')!;
    input.value = 'volt';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(cardNames()).toEqual(['Volt']);
  });

  /** Clicks the bin on a card and then a button in the popup (the popup is outside the page). */
  const deleteCard = async (name: string, answer: 'Delete' | 'Cancel') => {
    page.querySelector<HTMLButtonElement>(`button[aria-label="Delete ${name}"]`)!.click();
    await fixture.whenStable();
    const buttons = Array.from(
      document.querySelectorAll<HTMLElement>('mat-dialog-container button'),
    );
    buttons.find((button) => button.textContent?.trim() === answer)!.click();
    await vi.waitFor(() => expect(document.querySelector('mat-dialog-container')).toBeNull());
    await fixture.whenStable();
  };

  it('deletes a card after you confirm', async () => {
    await openPage();
    await deleteCard('Volt', 'Delete');

    // The other Pikachu is still there
    expect(cardNames()).toEqual(['Sparky', 'Charizard', 'Squirtle', 'Pikachu']);
  });

  it('keeps the card if you cancel', async () => {
    await openPage();
    await deleteCard('Volt', 'Cancel');

    expect(cardNames()).toContain('Volt');
  });

  it('tells a new player to open a pack', async () => {
    await openPage([]);
    expect(page.querySelector('.no-results')?.textContent).toContain('Open a pack');
  });
});
