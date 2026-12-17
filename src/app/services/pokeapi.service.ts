import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { randomPackNumbers } from '../data/booster-pack';
import { PokemonInfo, PokemonType, Rarity } from '../models/card';

/** PokéAPI: a free, public REST API with data about every Pokémon. No key is needed. */
const API_URL = 'https://pokeapi.co/api/v2';

/** The parts of PokéAPI's answer for GET /pokemon/{number} that we use. */
export interface PokeApiPokemon {
  id: number;
  name: string; // e.g. "mr-mime"
  base_experience: number;
  types: { slot: number; type: { name: string } }[];
  stats: { base_stat: number; stat: { name: string } }[];
}

/**
 * Gets Pokémon from PokéAPI and turns them into our cards.
 * HttpClient is Angular's tool for HTTP requests; it is turned on in app.config.ts.
 */
@Injectable({ providedIn: 'root' })
export class PokeApiService {
  private readonly http = inject(HttpClient);

  /** One Pokémon, e.g. getPokemon(25) → Pikachu. Sends GET https://pokeapi.co/api/v2/pokemon/25 */
  async getPokemon(number: number): Promise<PokemonInfo> {
    const data = await firstValueFrom(this.http.get<PokeApiPokemon>(`${API_URL}/pokemon/${number}`));
    return toCardInfo(data);
  }

  /** A new pack: 5 random Pokémon. The 5 requests are sent at the same time (Promise.all). */
  getPack(): Promise<PokemonInfo[]> {
    return Promise.all(randomPackNumbers().map((number) => this.getPokemon(number)));
  }
}

/** Turns PokéAPI's answer into the facts printed on our card. */
export function toCardInfo(data: PokeApiPokemon): PokemonInfo {
  const mainType = data.types.find((t) => t.slot === 1) ?? data.types[0];
  const baseHp = data.stats.find((s) => s.stat.name === 'hp')?.base_stat ?? 50;
  return {
    number: data.id,
    name: prettyName(data.name),
    type: capitalize(mainType.type.name) as PokemonType,
    hp: Math.round((baseHp * 2) / 10) * 10, // card HP: base HP × 2, in steps of 10 (Pikachu 35 → 70)
    rarity: rarityFromExperience(data.base_experience),
  };
}

/**
 * Stronger Pokémon give more experience in the games, so we use that to decide the rarity.
 * E.g. Bulbasaur 64 → Common, Pikachu 112 → Uncommon, Snorlax 189 → Rare, Mewtwo 340 → Ultra rare.
 */
export function rarityFromExperience(experience: number): Rarity {
  if (experience < 100) return 'Common';
  if (experience < 170) return 'Uncommon';
  if (experience < 240) return 'Rare';
  return 'Ultra rare';
}

/** "mr-mime" → "Mr Mime" */
function prettyName(name: string): string {
  return name.split('-').map(capitalize).join(' ');
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
