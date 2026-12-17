import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { PokeApiPokemon, PokeApiService, rarityFromExperience, toCardInfo } from './pokeapi.service';

/** A shortened copy of PokéAPI's real answer for GET /pokemon/122 */
const MR_MIME: PokeApiPokemon = {
  id: 122,
  name: 'mr-mime',
  base_experience: 161,
  types: [
    { slot: 2, type: { name: 'fairy' } },
    { slot: 1, type: { name: 'psychic' } },
  ],
  stats: [
    { base_stat: 40, stat: { name: 'hp' } },
    { base_stat: 45, stat: { name: 'attack' } },
  ],
};

describe('PokeApiService', () => {
  it('turns a PokéAPI answer into a card', () => {
    expect(toCardInfo(MR_MIME)).toEqual({
      number: 122,
      name: 'Mr Mime',
      type: 'Psychic', // the type in slot 1
      hp: 80, // 40 × 2
      rarity: 'Uncommon',
    });
  });

  it('decides the rarity from the base experience', () => {
    expect(rarityFromExperience(64)).toBe('Common'); // Bulbasaur
    expect(rarityFromExperience(112)).toBe('Uncommon'); // Pikachu
    expect(rarityFromExperience(189)).toBe('Rare'); // Snorlax
    expect(rarityFromExperience(340)).toBe('Ultra rare'); // Mewtwo
  });

  it('asks PokéAPI for the right Pokémon', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(PokeApiService);
    const http = TestBed.inject(HttpTestingController); // a fake server we control

    const result = service.getPokemon(122);
    http.expectOne('https://pokeapi.co/api/v2/pokemon/122').flush(MR_MIME);

    expect((await result).name).toBe('Mr Mime');
    http.verify(); // no other requests were sent
  });
});
