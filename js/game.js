export const CATEGORIES = ["Animales", "Comidas", "Países", "Películas", "Deportes", "Profesiones", "Videojuegos", "Otra"];
export const ALPHABET = [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"];
export const normalize = value => value.toLocaleUpperCase("es").normalize("NFD").replace(/N\u0303/g, "Ñ").replace(/[\u0300-\u036f]/g, "");
export const validWord = word => /^[A-ZÁÉÍÓÚÜÑ]{3,20}$/u.test(word);
export const isSolved = (word, guesses = "") => [...normalize(word)].every(letter => guesses.includes(letter));
export const errors = (word, guesses = "") => [...guesses].filter(letter => !normalize(word).includes(letter)).length;
export const finished = (word, guesses = "") => isSolved(word, guesses) || errors(word, guesses) >= 6;

export function roundWinner(room) {
  const [a, b] = room.order;
  const aWord = room.words[b], bWord = room.words[a];
  const aSolved = isSolved(aWord, room.guesses?.[a] || "");
  const bSolved = isSolved(bWord, room.guesses?.[b] || "");
  if (aSolved !== bSolved) return aSolved ? a : b;
  if (!aSolved) return null;
  const difference = errors(aWord, room.guesses?.[a] || "") - errors(bWord, room.guesses?.[b] || "");
  return difference === 0 ? null : difference < 0 ? a : b;
}
