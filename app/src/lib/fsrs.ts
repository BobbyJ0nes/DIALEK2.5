import { createEmptyCard, fsrs, generatorParameters, type Card, Rating } from 'ts-fsrs';

const params = generatorParameters({ enable_fuzz: true });
const scheduler = fsrs(params);

export { Rating };
export type { Card };

export function createNewCard(): Card {
  return createEmptyCard();
}

export function reviewCard(card: Card, rating: Rating) {
  const now = new Date();
  const result = scheduler.repeat(card, now);
  return result[rating].card;
}

export function getRetrievability(card: Card): number {
  const now = new Date();
  const elapsed = (now.getTime() - new Date(card.last_review ?? card.due).getTime()) / 86400000;
  if (card.stability <= 0) return 0;
  return Math.pow(1 + elapsed / (9 * card.stability), -1);
}
