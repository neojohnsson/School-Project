import { PokemonInfo, SavedCard } from '../app/models/card';

/** 5 Pokémon, used as "the pack from PokéAPI" in the tests. */
export const SAMPLE_PACK: PokemonInfo[] = [
  { number: 1, name: 'Bulbasaur', type: 'Grass', hp: 90, rarity: 'Common' },
  { number: 4, name: 'Charmander', type: 'Fire', hp: 80, rarity: 'Common' },
  { number: 25, name: 'Pikachu', type: 'Electric', hp: 70, rarity: 'Uncommon' },
  { number: 143, name: 'Snorlax', type: 'Normal', hp: 320, rarity: 'Rare' },
  { number: 150, name: 'Mewtwo', type: 'Psychic', hp: 210, rarity: 'Ultra rare' },
];

/** A small saved collection, used as "the cards in Firestore" in the tests. */
export const SAMPLE_SAVED: SavedCard[] = [
  { id: 'a', number: 6, name: 'Charizard', type: 'Fire', hp: 160, rarity: 'Ultra rare', nickname: '', savedAt: 1 },
  { id: 'b', number: 4, name: 'Charmander', type: 'Fire', hp: 80, rarity: 'Common', nickname: 'Sparky', savedAt: 2 },
  { id: 'c', number: 25, name: 'Pikachu', type: 'Electric', hp: 70, rarity: 'Uncommon', nickname: '', savedAt: 3 },
  { id: 'd', number: 25, name: 'Pikachu', type: 'Electric', hp: 70, rarity: 'Uncommon', nickname: 'Volt', savedAt: 4 },
  { id: 'e', number: 7, name: 'Squirtle', type: 'Water', hp: 90, rarity: 'Common', nickname: '', savedAt: 5 },
];
