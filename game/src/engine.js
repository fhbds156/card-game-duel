// Duel engine: pure turn state and rules for Aegis & Ember.
// The renderer and AI both drive the game through these functions, so a
// headless playtest exercises exactly the rules a player sees.

import { buildDeck, cardPower } from "./cards.js";

export const MAX_HP = 30;
export const HAND_LIMIT = 7;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeFighter(name, hp, rng) {
  return {
    name, hp, maxHp: hp, shield: 0, energy: 3, maxEnergy: 3,
    deck: buildDeck(rng), hand: [], discard: [],
    burn: 0, weaken: 0, chainSuit: null, chain: 0, bestChain: 0,
  };
}

export function newMatch({ seed = 1, difficulty = "duelist", streak = 0 } = {}) {
  const rng = makeRng(seed);
  const enemyHp = difficulty === "casual" ? 26 : difficulty === "warden" ? 36 : 30;
  const state = {
    rng, difficulty, streak, round: 1, roundStarted: true, turn: "player", over: false, winner: null,
    player: makeFighter("You", MAX_HP, rng),
    enemy: makeFighter("Kael", enemyHp, rng),
    score: 0, log: "Your move — chain a suit to build damage.",
    lastPlayed: { player: null, enemy: null }, events: [],
  };
  drawCards(state, state.player, 5);
  drawCards(state, state.enemy, 5);
  return state;
}

export function drawCards(state, fighter, n) {
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (fighter.hand.length >= HAND_LIMIT) break;
    if (fighter.deck.length === 0) {
      fighter.deck = fighter.discard.splice(0);
      for (let k = fighter.deck.length - 1; k > 0; k--) {
        const j = Math.floor(state.rng() * (k + 1));
        [fighter.deck[k], fighter.deck[j]] = [fighter.deck[j], fighter.deck[k]];
      }
      if (fighter.deck.length === 0) {
        // Fatigue: an empty deck and discard still costs you — no stalls.
        fighter.fatigue = (fighter.fatigue || 0) + 1;
        applyDamage(state, fighter, fighter === state.player ? "player" : "enemy",
          fighter.fatigue, { pierce: true });
        state.log = `Fatigue bites for ${fighter.fatigue}.`;
        break;
      }
    }
    fighter.hand.push(fighter.deck.pop());
    drawn++;
  }
  return drawn;
}

function pushEvent(state, kind, side, amount, label) {
  state.events.push({ kind, side, amount, label });
}

export function applyDamage(state, target, side, raw, { pierce = false, source = "" } = {}) {
  let dmg = Math.max(0, raw);
  let absorbed = 0;
  if (!pierce && target.shield > 0) {
    absorbed = Math.min(target.shield, dmg);
    target.shield -= absorbed;
    dmg -= absorbed;
  }
  target.hp = Math.max(0, target.hp - dmg);
  if (absorbed > 0) pushEvent(state, "blocked", side, absorbed, `🛡 -${absorbed}`);
  if (dmg > 0) pushEvent(state, "damage", side, dmg, `-${dmg}`);
  if (source) state.log = source;
  if (target.hp <= 0 && !state.over) {
    state.over = true;
    state.winner = side === "enemy" ? "player" : "enemy";
  }
  return dmg;
}

// Chain rule: same suit as your previous card this turn extends the chain;
// Star is wild and keeps any chain alive. Each link beyond the first adds
// +2 damage to damaging cards.
export function chainBonusFor(fighter, def) {
  if (!fighter.chainSuit) return 0;
  if (def.suit === "star" || fighter.chainSuit === "star" || def.suit === fighter.chainSuit) {
    return fighter.chain * 2;
  }
  return 0;
}

export function canPlay(state, side, card) {
  const f = state[side];
  return !state.over && state.turn === side && card.def.cost <= f.energy;
}

export function playCard(state, side, uid) {
  const me = state[side];
  const foe = side === "player" ? state.enemy : state.player;
  const foeSide = side === "player" ? "enemy" : "player";
  const idx = me.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return { ok: false, reason: "card not in hand" };
  const card = me.hand[idx];
  if (!canPlay(state, side, card)) return { ok: false, reason: "cannot play now" };
  const def = card.def;
  me.hand.splice(idx, 1);
  me.discard.push(card);
  me.energy -= def.cost;

  const bonus = def.dmg ? chainBonusFor(me, def) : 0;
  const chained = !me.chainSuit || def.suit === "star"
    || me.chainSuit === "star" || def.suit === me.chainSuit;
  me.chain = chained ? me.chain + 1 : 1;
  if (def.suit !== "star") me.chainSuit = def.suit;
  else if (!me.chainSuit) me.chainSuit = "star";
  me.bestChain = Math.max(me.bestChain, me.chain);
  state.lastPlayed[side] = card;

  const who = side === "player" ? "You play" : "Kael plays";
  let note = `${who} ${def.name}.`;
  if (def.dmg) {
    let raw = def.dmg + bonus;
    if (me.weaken > 0) { raw = Math.max(0, raw - me.weaken); note += ` Weakened by ${me.weaken}.`; me.weaken = 0; }
    const dealt = applyDamage(state, foe, foeSide, raw, { pierce: !!def.pierce });
    note += ` ${dealt} damage${bonus ? ` (chain +${bonus})` : ""}${def.pierce ? " through shield" : ""}.`;
    if (side === "player") state.score += dealt * 10 + bonus * 5;
  }
  if (def.shield) { me.shield += def.shield; pushEvent(state, "shield", side, def.shield, `🛡 +${def.shield}`); note += ` +${def.shield} shield.`; }
  if (def.heal) {
    const healed = Math.min(def.heal, me.maxHp - me.hp);
    me.hp += healed; pushEvent(state, "heal", side, healed, `♥ +${healed}`); note += ` Healed ${healed}.`;
  }
  if (def.burn) { foe.burn += def.burn; pushEvent(state, "burn", foeSide, def.burn, `♨ burn ${def.burn}`); note += ` Burn ${def.burn} set.`; }
  if (def.weaken) { foe.weaken += def.weaken; note += ` Next hit weakened.`; }
  if (def.energy) { me.energy += def.energy; note += ` +${def.energy} energy.`; }
  if (def.draw) { const d = drawCards(state, me, def.draw); note += ` Drew ${d}.`; }
  state.log = note;
  return { ok: true, card, bonus };
}

export function startTurn(state, side) {
  const me = state[side];
  state.turn = side;
  me.shield = 0; // shield fades when your own turn begins
  me.chain = 0; me.chainSuit = null;
  if (side === "player") {
    state.round += state.roundStarted ? 1 : 0;
    state.roundStarted = true;
  }
  me.maxEnergy = Math.min(6, 2 + state.round);
  me.energy = me.maxEnergy;
  if (me.burn > 0) {
    const burn = me.burn; me.burn = 0;
    applyDamage(state, me, side, burn, { pierce: true });
    state.log = `Burn scorches ${side === "player" ? "you" : "Kael"} for ${burn}.`;
    pushEvent(state, "burntick", side, burn, `♨ -${burn}`);
  }
  drawCards(state, me, 2);
}

export function endTurn(state, side) {
  if (state.over) return;
  startTurn(state, side === "player" ? "enemy" : "player");
}

// Kael's telegraph: the strongest card he could afford next turn.
export function telegraphedIntent(state) {
  const e = state.enemy;
  const budget = Math.min(6, 2 + state.round); // Kael's energy next turn
  const affordable = e.hand.filter((c) => c.def.cost <= budget);
  if (!affordable.length) return { label: "INTENT: gathering strength", danger: 0 };
  const best = affordable.reduce((a, b) => (cardPower(b.def) > cardPower(a.def) ? b : a));
  const danger = best.def.dmg || 0;
  return {
    label: danger >= 8 ? `INTENT: ⚠ heavy hit ~${danger}` : danger > 0 ? `INTENT: attack ~${danger}` : "INTENT: guarding",
    danger,
  };
}

export function finalScore(state) {
  const winBonus = state.winner === "player" ? 500 + state.player.hp * 15 : 0;
  return state.score + winBonus + state.player.bestChain * 40;
}
