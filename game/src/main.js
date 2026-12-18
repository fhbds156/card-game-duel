// Aegis & Ember — game controller: input, turn flow and screen state.
// Keyboard: 1–7 play a card, E end turn, H rules, M mute, Enter start/rematch.

import { CARD_BY_ID } from "./cards.js";
import { newMatch, playCard, endTurn, finalScore } from "./engine.js";
import { enemyTurnSteps } from "./ai.js";
import { render, drainEvents, makeCardElement } from "./render.js";
import { sfx, startMusic, toggleMute, isMuted } from "./audio.js";
import { shotScene } from "./shots.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

let state = newMatch({ seed: (Date.now() % 2147483647) || 7 });
let difficulty = "duelist";
let streak = 0;
let busy = false;
const shotMode = params.get("shot");

function refresh() {
  render(state, { onPlayCard: (card) => tryPlay(card.uid) });
}

function showEnd() {
  const won = state.winner === "player";
  $("end-icon").textContent = won ? "★" : "☾";
  $("end-title").textContent = won ? "VICTORY" : "DEFEAT";
  $("end-title").className = won ? "win" : "lose";
  $("end-subtitle").textContent = won
    ? "The Cinder Warden yields the table. The ember is yours."
    : "Kael banks the fire and keeps the table — this time.";
  $("stat-score").textContent = finalScore(state);
  $("stat-rounds").textContent = state.round;
  $("stat-chain").textContent = `×${state.player.bestChain}`;
  $("stat-streak").textContent = streak;
  $("end-screen").classList.remove("hidden");
  if (!shotMode) (won ? sfx.victory : sfx.defeat)();
}

function afterAction() {
  drainEvents(state);
  refresh();
  if (state.over) setTimeout(showEnd, shotMode ? 60 : 900);
}

function tryPlay(uid) {
  if (busy || state.over || state.turn !== "player") return;
  const before = state.enemy.hp;
  const result = playCard(state, "player", uid);
  if (!result.ok) { sfx.denied(); shakeHand(); return; }
  sfx.cardPlay();
  if (result.bonus > 0) sfx.chain(state.player.chain);
  if (result.card.def.dmg) setTimeout(() => sfx.hit(before - state.enemy.hp >= 9), 140);
  if (result.card.def.shield) sfx.shield();
  if (result.card.def.heal) sfx.heal();
  if (result.card.def.draw) sfx.draw();
  afterAction();
}

function shakeHand() {
  const hand = $("player-hand");
  hand.classList.remove("shaking");
  void hand.offsetWidth;
  hand.classList.add("shaking");
}

function playerEndTurn() {
  if (busy || state.over || state.turn !== "player") return;
  busy = true;
  endTurn(state, "player");
  sfx.turn();
  afterAction();
  const steps = enemyTurnSteps(state);
  const step = () => {
    const next = steps.next();
    if (next.done) {
      busy = false;
      if (!state.over) sfx.turn();
      afterAction();
      return;
    }
    const result = next.value;
    sfx.cardPlay();
    if (result.card.def.dmg) setTimeout(() => sfx.hit(result.card.def.dmg >= 9), 140);
    if (result.card.def.shield) sfx.shield();
    afterAction();
    setTimeout(step, shotMode ? 10 : 950);
  };
  setTimeout(step, shotMode ? 10 : 650);
}

function startMatch() {
  state = newMatch({ seed: (Date.now() % 2147483647) || 7, difficulty, streak });
  busy = false;
  $("title-screen").classList.add("hidden");
  $("end-screen").classList.add("hidden");
  startMusic();
  sfx.turn();
  refresh();
}

function buildTitleCards() {
  const wrap = $("title-cards");
  for (const id of ["nova", "zenith", "bulwark"]) {
    const el = makeCardElement({ uid: `title-${id}`, def: CARD_BY_ID[id] }, { small: true });
    el.classList.add("title-card");
    wrap.appendChild(el);
  }
}

function bindInput() {
  $("start-btn").addEventListener("click", startMatch);
  $("rematch-btn").addEventListener("click", startMatch);
  $("menu-btn").addEventListener("click", () => {
    $("end-screen").classList.add("hidden");
    $("title-screen").classList.remove("hidden");
  });
  $("end-turn-btn").addEventListener("click", playerEndTurn);
  $("help-btn").addEventListener("click", () => $("help-screen").classList.remove("hidden"));
  $("help-close-btn").addEventListener("click", () => $("help-screen").classList.add("hidden"));
  $("sound-btn").addEventListener("click", () => {
    $("sound-btn").textContent = toggleMute() ? "✕ MUTED" : "♪ SOUND";
  });
  document.querySelectorAll(".diff-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".diff-btn").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      difficulty = btn.dataset.diff;
      sfx.draw();
    });
  });
  window.addEventListener("keydown", (ev) => {
    const key = ev.key.toLowerCase();
    if (key === "h") { $("help-screen").classList.toggle("hidden"); return; }
    if (key === "m") { $("sound-btn").textContent = toggleMute() ? "✕ MUTED" : "♪ SOUND"; return; }
    if (!$("title-screen").classList.contains("hidden")) {
      if (key === "enter" || key === " ") startMatch();
      return;
    }
    if (!$("end-screen").classList.contains("hidden")) {
      if (key === "enter") startMatch();
      return;
    }
    if (key === "e" || key === " ") { ev.preventDefault(); playerEndTurn(); return; }
    const n = Number.parseInt(key, 10);
    if (n >= 1 && n <= state.player.hand.length) tryPlay(state.player.hand[n - 1].uid);
  });
  // Keep the streak honest across rematches.
  const observer = new MutationObserver(() => {
    if (!$("end-screen").classList.contains("hidden") && !shotMode) {
      streak = state.winner === "player" ? streak + 1 : 0;
      state.streak = streak;
      $("stat-streak").textContent = streak;
      $("streak-label").textContent = `WIN STREAK ${streak}`;
    }
  });
  observer.observe($("end-screen"), { attributes: true, attributeFilter: ["class"] });
}

buildTitleCards();
bindInput();

if (shotMode) {
  const scene = shotScene(shotMode);
  state = scene.state;
  streak = state.streak;
  if (scene.screen === "title") {
    $("title-screen").classList.remove("hidden");
  } else {
    $("title-screen").classList.add("hidden");
  }
  refresh();
  drainEvents(state);
  if (scene.screen === "end") showEnd();
} else {
  refresh();
}

// Exposed for headless playtests: drive the real UI state, read the result.
window.__duel = {
  get state() { return state; },
  startMatch, tryPlay, playerEndTurn,
  get busy() { return busy; },
  get muted() { return isMuted(); },
};
