import { SET_SIZE } from '../models/card';

export const CARDS_PER_PACK = 5;

/**
 * Picks the Pokédex numbers for a new pack: 5 different numbers from 1 to 151.
 * PokeApiService then fetches those Pokémon from PokéAPI.
 * `random` is Math.random by default; tests can pass their own to get the same pack every time.
 */
export function randomPackNumbers(random: () => number = Math.random): number[] {
  const numbers: number[] = [];
  while (numbers.length < CARDS_PER_PACK) {
    const number = 1 + Math.floor(random() * SET_SIZE);
    if (!numbers.includes(number)) numbers.push(number); // no doubles in one pack
  }
  return numbers;
}
