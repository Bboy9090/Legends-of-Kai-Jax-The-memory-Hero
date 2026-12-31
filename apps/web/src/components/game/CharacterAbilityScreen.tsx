import GameCodex from './GameCodex';

/** Combat-reference route. Legacy score-gated UI-only unlocks had no
 * combat consumer or persistent transaction; expose no fake purchase. */
export default function CharacterAbilityScreen() {
  return <GameCodex initialTab="abilities" />;
}
