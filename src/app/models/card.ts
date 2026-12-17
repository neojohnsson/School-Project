/**
 * Types that describe a Pokémon card.
 * A "type" in TypeScript is only a description of the data. It helps the editor
 * catch mistakes, like writing 'Fyre' instead of 'Fire'.
 */

/**
 * Every Pokémon type (the same names as in PokéAPI). Some of them are filter tabs on the
 * Collection page. `as const` keeps the exact texts, so the type below can be made from this list.
 */
export const POKEMON_TYPES = [
  'Grass',
  'Fire',
  'Water',
  'Electric',
  'Psychic',
  'Normal',
  'Ghost',
  'Bug',
  'Fighting',
  'Dragon',
  'Poison',
  'Ground',
  'Rock',
  'Ice',
  'Flying',
  'Fairy',
  'Steel',
  'Dark',
] as const;

/** One of the texts in POKEMON_TYPES, e.g. 'Fire'. */
export type PokemonType = (typeof POKEMON_TYPES)[number];

/** How rare a card is. Every step up adds one black diamond on the card. */
export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Ultra rare';

/** The facts printed on a card. They are the same for every player. */
export interface PokemonInfo {
  number: number; // Pokédex number, e.g. 25 for Pikachu
  name: string;
  type: PokemonType;
  hp: number;
  rarity: Rarity;
}

/** What one player has of a card. */
export interface Owned {
  copies: number; // how many of this card the player has (shows "×3")
  isNew: boolean; // true if it came from the latest pack (shows "NEW")
}

/** A card shown on screen = the card facts + the tags. A saved card can have a nickname. */
export interface Card extends PokemonInfo, Owned {
  nickname?: string;
}

/**
 * A card the player chose to keep. It is one document in Firestore:
 * users/{the user's uid}/cards/{id}. Firestore makes the id.
 */
export interface SavedCard extends PokemonInfo {
  id: string;
  nickname: string; // '' if the player gave it no nickname
  savedAt: number; // when it was saved (milliseconds since 1970, from Date.now())
}

/** How many Pokémon our packs can contain: #1 to #151 (the first generation). */
export const SET_SIZE = 151;

/** How many diamonds are filled in for each rarity. */
export const RARITY_LEVEL: Record<Rarity, number> = {
  Common: 1,
  Uncommon: 2,
  Rare: 3,
  'Ultra rare': 4,
};

/** Turns 25 into "#025". */
export function formatNumber(number: number): string {
  return '#' + String(number).padStart(3, '0');
}

/** The official artwork image for a Pokémon (from PokéAPI's free image collection). */
export function artworkUrl(number: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${number}.png`;
}
