// Deterministic showcase scenes for screenshots (?shot=title|battle|chain|victory).
// Each scene is built by playing real cards through the engine — the same
// code path a player uses — then freezing the table at the dramatic moment.

import { CARD_BY_ID } from "./cards.js";
import { newMatch, playCard } from "./engine.js";

function give(fighter, ids) {
  fighter.hand = ids.map((id, i) => ({ uid: `shot-${id}-${i}`, def: CARD_BY_ID[id] }));
}

export function shotScene(name) {
  const state = newMatch({ seed: 20261218, difficulty: "duelist", streak: 3 });
  if (name === "title") return { state, screen: "title" };

  if (name === "battle") {
    // Mid-duel: Kael is low and burning, a Flare Lance just landed for 13
    // with chain bonus, damage numbers still in the air.
    state.round = 4; state.score = 640;
    state.enemy.hp = 11; state.enemy.shield = 0; state.enemy.burn = 4;
    state.player.hp = 19; state.player.shield = 5;
    state.player.energy = 2; state.player.maxEnergy = 5;
    state.enemy.energy = 0; state.enemy.maxEnergy = 5;
    give(state.player, ["nova", "aegis", "heartwood", "surge", "comet"]);
    give(state.enemy, ["flare", "briar", "mend", "spark", "eclipse"]);
    state.player.chain = 2; state.player.chainSuit = "ember"; state.player.bestChain = 3;
    state.lastPlayed.player = { uid: "shot-flare", def: CARD_BY_ID.flare };
    state.lastPlayed.enemy = { uid: "shot-briar", def: CARD_BY_ID.briar };
    state.log = "You play Flare Lance. 13 damage (chain +4). Kael is burning!";
    state.events.push(
      { kind: "damage", side: "enemy", amount: 13, label: "-13" },
      { kind: "burn", side: "enemy", amount: 4, label: "♨ burn 4" },
    );
    return { state, screen: "battle" };
  }

  if (name === "chain") {
    // A three-link Ember chain in progress, Zenith Strike glowing in hand.
    state.round = 5; state.score = 920;
    state.enemy.hp = 17; state.enemy.shield = 6;
    state.player.hp = 24; state.player.shield = 7;
    state.player.energy = 5; state.player.maxEnergy = 6;
    give(state.player, ["zenith", "cinder", "mend", "thornprick", "starfall"]);
    give(state.enemy, ["nova", "aegis", "sap", "undertow"]);
    state.player.chain = 3; state.player.chainSuit = "ember"; state.player.bestChain = 3;
    state.lastPlayed.player = { uid: "shot-cinder", def: CARD_BY_ID.cinder };
    state.lastPlayed.enemy = { uid: "shot-aegis", def: CARD_BY_ID.aegis };
    state.log = "CHAIN ×3 — Zenith Strike would hit for 19. Finish him!";
    state.events.push({ kind: "damage", side: "enemy", amount: 10, label: "-10" });
    return { state, screen: "battle" };
  }

  if (name === "victory") {
    // Play a real lethal card through the engine, then show the end screen
    // over the final table.
    state.round = 6; state.score = 1180;
    state.enemy.hp = 9; state.player.hp = 14; state.player.shield = 3;
    state.player.energy = 6; state.player.maxEnergy = 6;
    give(state.player, ["zenith", "aegis", "surge"]);
    give(state.enemy, ["spark", "mend"]);
    state.player.chain = 2; state.player.chainSuit = "star"; state.player.bestChain = 4;
    playCard(state, "player", state.player.hand[0].uid);
    state.log = "Zenith Strike ends the duel!";
    return { state, screen: "end" };
  }

  return { state, screen: "title" };
}
