// Renderer: builds the card table DOM from engine state.
// Cards are pure CSS art — suit-tinted faces, big readable cost and values.

import { SUITS } from "./cards.js";
import { telegraphedIntent, chainBonusFor } from "./engine.js";

const $ = (id) => document.getElementById(id);

export function cardFaceHTML(card, { playable = false, bonus = 0, index = -1 } = {}) {
  const def = card.def;
  const suit = SUITS[def.suit];
  const dmgLine = def.dmg
    ? `<div class="card-stat dmg-stat">⚔ ${def.dmg}${bonus ? `<span class="bonus">+${bonus}</span>` : ""}</div>` : "";
  const shieldLine = def.shield ? `<div class="card-stat shield-stat">🛡 ${def.shield}</div>` : "";
  const keyHint = index >= 0 ? `<span class="key-hint">${index + 1}</span>` : "";
  return `
    <div class="card-top"><span class="cost-orb">${def.cost}</span>
      <span class="card-suit" style="color:${suit.hue}">${suit.icon} ${suit.name.toUpperCase()}</span>${keyHint}</div>
    <div class="card-art" style="--suit:${suit.hue};--deep:${suit.deep}"><span>${def.icon}</span></div>
    <div class="card-name">${def.name}</div>
    <div class="card-stats">${dmgLine}${shieldLine}</div>
    <div class="card-text">${def.text}</div>
    ${playable ? "" : ""}`;
}

export function makeCardElement(card, opts = {}) {
  const el = document.createElement(opts.button ? "button" : "div");
  el.className = `card suit-${card.def.suit}${opts.playable ? " playable" : ""}${opts.dim ? " dim" : ""}${opts.small ? " card-small" : ""}`;
  el.dataset.uid = card.uid;
  el.innerHTML = cardFaceHTML(card, opts);
  if (opts.onClick) el.addEventListener("click", () => opts.onClick(card));
  return el;
}

function renderPips(el, energy, maxEnergy) {
  el.innerHTML = "";
  for (let i = 0; i < 6; i++) {
    const pip = document.createElement("span");
    pip.className = "pip" + (i < energy ? " lit" : i < maxEnergy ? " spent" : " locked");
    el.appendChild(pip);
  }
}

function renderFighter(prefix, fighter) {
  const pct = Math.max(0, (fighter.hp / fighter.maxHp) * 100);
  $(`${prefix}-hp-fill`).style.width = `${pct}%`;
  $(`${prefix}-hp-fill`).classList.toggle("low", pct <= 30);
  $(`${prefix}-hp-text`).textContent = `${fighter.hp} / ${fighter.maxHp}`;
  $(`${prefix}-shield`).textContent = `🛡 ${fighter.shield}`;
  $(`${prefix}-shield`).classList.toggle("active", fighter.shield > 0);
  $(`${prefix}-deck-count`).textContent = `DECK ${fighter.deck.length}`;
  renderPips($(`${prefix}-pips`), fighter.energy, fighter.maxEnergy);
}

export function render(state, { onPlayCard } = {}) {
  renderFighter("enemy", state.enemy);
  renderFighter("player", state.player);
  $("round-label").textContent = `ROUND ${state.round}`;
  $("streak-label").textContent = `WIN STREAK ${state.streak}`;
  $("score-label").textContent = `SCORE ${state.score}`;
  $("energy-now").textContent = state.player.energy;
  $("energy-max").textContent = state.player.maxEnergy;
  $("battle-log").textContent = state.log;
  $("turn-banner").textContent = state.over
    ? (state.winner === "player" ? "VICTORY" : "DEFEAT")
    : state.turn === "player" ? "YOUR TURN" : "KAEL'S TURN";
  $("turn-banner").className = state.turn === "player" && !state.over ? "banner-you" : "banner-foe";
  const intent = telegraphedIntent(state);
  $("enemy-intent").textContent = intent.label;
  $("enemy-intent").classList.toggle("danger", intent.danger >= 8);
  $("player-status").textContent = state.player.burn > 0
    ? `♨ BURNING ${state.player.burn}` : state.player.weaken > 0 ? "WEAKENED" : "READY";

  const chain = state.turn === "player" ? state.player.chain : state.enemy.chain;
  const chainSuit = state.turn === "player" ? state.player.chainSuit : state.enemy.chainSuit;
  $("combo-value").textContent = `×${chain}`;
  $("combo-suit").textContent = chainSuit
    ? `${SUITS[chainSuit].icon} ${SUITS[chainSuit].name} chain — next hit +${chain * 2}`
    : "same suit = +2 dmg";
  $("combo-meter").classList.toggle("hot", chain >= 2);

  // Opponent hand: face-down backs with a suit pip, count always visible.
  const enemyHand = $("enemy-hand");
  enemyHand.innerHTML = "";
  state.enemy.hand.forEach((card, i) => {
    const back = document.createElement("div");
    back.className = "card-back";
    back.style.setProperty("--tilt", `${(i - (state.enemy.hand.length - 1) / 2) * 4}deg`);
    back.innerHTML = `<span class="back-mark">◆</span><span class="back-suit" style="color:${SUITS[card.def.suit].hue}">${SUITS[card.def.suit].icon}</span>`;
    enemyHand.appendChild(back);
  });

  // Player hand: fanned, playable cards glow and lift on hover.
  const hand = $("player-hand");
  hand.innerHTML = "";
  state.player.hand.forEach((card, i) => {
    const playable = !state.over && state.turn === "player" && card.def.cost <= state.player.energy;
    const bonus = card.def.dmg ? chainBonusFor(state.player, card.def) : 0;
    const el = makeCardElement(card, { button: true, playable, dim: !playable, bonus, index: i, onClick: onPlayCard });
    const mid = (state.player.hand.length - 1) / 2;
    el.style.setProperty("--tilt", `${(i - mid) * 2.6}deg`);
    el.style.setProperty("--lift", `${Math.abs(i - mid) * 5}px`);
    el.title = `${card.def.name} — ${card.def.text}`;
    hand.appendChild(el);
  });

  for (const side of ["player", "enemy"]) {
    const slot = $(`played-${side}`);
    slot.innerHTML = "";
    const played = state.lastPlayed[side];
    if (played) {
      const el = makeCardElement(played, { small: true });
      el.classList.add("played-card");
      slot.appendChild(el);
      const tag = document.createElement("div");
      tag.className = "played-tag";
      tag.textContent = side === "player" ? "YOUR LAST CARD" : "KAEL'S LAST CARD";
      slot.appendChild(tag);
    } else {
      slot.innerHTML = `<div class="empty-slot">${side === "player" ? "your cards land here" : "kael's cards land here"}</div>`;
    }
  }
  $("end-turn-btn").disabled = state.over || state.turn !== "player";
}

// Floating combat text + particle burst over a fighter zone.
export function spawnFx(side, label, kind, slot = 0) {
  const layer = $("fx-layer");
  const el = document.createElement("div");
  el.className = `float-text fx-${kind}`;
  el.textContent = label;
  const arena = $("arena").getBoundingClientRect();
  const zone = $(side === "enemy" ? "enemy-zone" : "player-zone").getBoundingClientRect();
  el.style.left = `${zone.left - arena.left + zone.width * (0.40 + slot * 0.17)}px`;
  el.style.top = side === "enemy" ? "2px" : `${arena.height - 44}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1500);
  if (kind === "damage" || kind === "burntick") burst(layer, el, kind === "damage" ? "#ffb03a" : "#ff6a3c");
  const card = document.querySelector(side === "enemy" ? ".enemy-card" : ".player-card");
  if (card && (kind === "damage" || kind === "burntick")) {
    card.classList.remove("shaking");
    void card.offsetWidth;
    card.classList.add("shaking");
  }
}

function burst(layer, anchor, color) {
  for (let i = 0; i < 14; i++) {
    const p = document.createElement("span");
    p.className = "particle";
    p.style.background = color;
    p.style.left = anchor.style.left;
    p.style.top = anchor.style.top;
    const angle = Math.random() * Math.PI * 2;
    const dist = 34 + Math.random() * 70;
    p.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    p.style.setProperty("--dy", `${Math.sin(angle) * dist - 26}px`);
    layer.appendChild(p);
    setTimeout(() => p.remove(), 820);
  }
}

export function drainEvents(state) {
  const events = state.events.splice(0);
  events.forEach((ev, i) => setTimeout(() => spawnFx(ev.side, ev.label, ev.kind, i), i * 160));
  return events;
}
