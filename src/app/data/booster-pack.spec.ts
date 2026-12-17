import { randomPackNumbers } from './booster-pack';

describe('randomPackNumbers', () => {
  it('gives 5 different numbers from 1 to 151', () => {
    // Make 50 packs to be sure it is not luck
    for (let i = 0; i < 50; i++) {
      const numbers = randomPackNumbers();
      expect(numbers.length).toBe(5);
      expect(new Set(numbers).size).toBe(5);
      for (const number of numbers) {
        expect(number).toBeGreaterThanOrEqual(1);
        expect(number).toBeLessThanOrEqual(151);
      }
    }
  });

  it('gives the same pack when the "random" numbers are the same', () => {
    const values = [0, 0, 0.5, 0.99, 0.1, 0.2]; // the second 0 is a double and is skipped
    let i = 0;
    const fakeRandom = () => values[i++];

    expect(randomPackNumbers(fakeRandom)).toEqual([1, 76, 150, 16, 31]);
  });
});
