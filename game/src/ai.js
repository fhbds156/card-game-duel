// Kael, the Cinder Warden: a readable opponent AI.
// He plans a whole turn at once — lethal first, then chain-aware value,
// shielding when hurt or when your last hit was heavy.

import { cardPower } from "./cards.js";
import { chainBonusFor, playCard, endTurn } from "./engine.js";

function evaluate(state, card) {
  const def = card.def;
  const me = state.enemy;
  const foe = state.player;
  let value = cardPower(def) - def.cost * 1.1;
  if (def.dmg) value += chainBonusFor(me, def) * 1.2;
  if (def.dmg && foe.hp <= def.dmg + chainBonusFor(me, def)) value += 100; // lethal
  if (def.shield && me.hp <= 12) value += 4;
  if (def.heal && me.hp > me.maxHp - 4) value -= 5; // don't waste a heal at full
  if (def.draw && me.hand.length >= 6) value -= 3;
  if (state.difficulty === "warden" && def.suit === me.chainSuit) value += 2.5;
  if (state.difficulty === "casual") value += state.rng() * 4 - 2; // sloppier
  return value;
}

// Returns the ordered list of card uids Kael will play this turn.
export function planEnemyTurn(state) {
  const me = state.enemy;
  const plan = [];
  let energy = me.energy;
  const hand = [...me.hand];
  // Simulate chain growth while planning so same-suit runs get picked.
  const sim = { chainSuit: me.chainSuit, chain: me.chain };
  for (;;) {
    const affordable = hand.filter((c) => c.def.cost <= energy);
    if (!affordable.length) break;
    const scored = affordable
      .map((c) => ({ c, v: evaluate(state, c) + (c.def.dmg ? chainBonusFor(sim, c.def) : 0) }))
      .sort((a, b) => b.v - a.v);
    const pick = scored[0];
    if (pick.v < 0.4 && plan.length > 0) break;
    plan.push(pick.c.uid);
    energy -= pick.c.def.cost;
    if (pick.c.def.energy) energy += pick.c.def.energy;
    hand.splice(hand.indexOf(pick.c), 1);
    const chained = !sim.chainSuit || pick.c.def.suit === "star"
      || sim.chainSuit === "star" || pick.c.def.suit === sim.chainSuit;
    sim.chain = chained ? sim.chain + 1 : 1;
    if (pick.c.def.suit !== "star") sim.chainSuit = pick.c.def.suit;
    else if (!sim.chainSuit) sim.chainSuit = "star";
    if (plan.length >= 5) break;
  }
  return plan;
}

// Plays Kael's turn step by step so the renderer can animate each card.
export function* enemyTurnSteps(state) {
  const plan = planEnemyTurn(state);
  for (const uid of plan) {
    if (state.over) return;
    const result = playCard(state, "enemy", uid);
    if (result.ok) yield result;
  }
  if (!state.over) endTurn(state, "enemy");
}
