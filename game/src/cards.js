// Card catalogue for Aegis & Ember: four suits, eighteen original cards.
// Every card declares its cost, suit and effects so the engine, the AI and
// the renderer all read the same single source of truth.

export const SUITS = {
  ember: { name: "Ember", icon: "▲", hue: "#ff7a3c", deep: "#8f2d12", blurb: "burns hot" },
  tide:  { name: "Tide",  icon: "●", hue: "#35c4e8", deep: "#0d4d6e", blurb: "draws & heals" },
  thorn: { name: "Thorn", icon: "✦", hue: "#7ee06a", deep: "#245c1c", blurb: "pierces shield" },
  star:  { name: "Star",  icon: "★", hue: "#ffd84d", deep: "#7a5510", blurb: "wild suit" },
};

// effect fields: dmg, shield, heal, draw, energy, pierce (ignore shield),
// burn (damage at the start of the victim's next turn), weaken (next hit -n)
export const CARDS = [
  { id: "spark",       name: "Spark Jab",      suit: "ember", cost: 1, icon: "✺", dmg: 4,
    text: "Deal 4 damage." },
  { id: "cinder",      name: "Cinder Brand",   suit: "ember", cost: 2, icon: "♨", dmg: 4, burn: 3,
    text: "Deal 4 damage. Burn 3 next turn." },
  { id: "flare",       name: "Flare Lance",    suit: "ember", cost: 3, icon: "➶", dmg: 9,
    text: "Deal 9 damage." },
  { id: "nova",        name: "Ember Nova",     suit: "ember", cost: 4, icon: "☀", dmg: 8, burn: 4,
    text: "Deal 8 damage. Burn 4 next turn." },
  { id: "aegis",       name: "Aegis Wall",     suit: "tide",  cost: 1, icon: "🛡", shield: 7,
    text: "Gain 7 shield." },
  { id: "surge",       name: "Tide Surge",     suit: "tide",  cost: 1, icon: "≈", draw: 2,
    text: "Draw 2 cards." },
  { id: "mend",        name: "Mending Rain",   suit: "tide",  cost: 2, icon: "☂", heal: 6, shield: 3,
    text: "Heal 6. Gain 3 shield." },
  { id: "undertow",    name: "Undertow",       suit: "tide",  cost: 2, icon: "↺", dmg: 5, draw: 1,
    text: "Deal 5 damage. Draw 1 card." },
  { id: "thornprick",  name: "Thorn Prick",    suit: "thorn", cost: 1, icon: "✦", dmg: 3, pierce: true,
    text: "Deal 3 damage through shield." },
  { id: "briar",       name: "Briar Guard",    suit: "thorn", cost: 2, icon: "❧", shield: 5, dmg: 3,
    text: "Gain 5 shield. Deal 3 damage." },
  { id: "heartwood",   name: "Heartwood Spike", suit: "thorn", cost: 3, icon: "♠", dmg: 7, pierce: true,
    text: "Deal 7 damage through shield." },
  { id: "sap",         name: "Sapping Vines",  suit: "thorn", cost: 2, icon: "♧", dmg: 4, weaken: 4,
    text: "Deal 4 damage. Their next hit deals 4 less." },
  { id: "starfall",    name: "Starfall",       suit: "star",  cost: 3, icon: "★", dmg: 7, draw: 1,
    text: "Wild suit. Deal 7 damage. Draw 1." },
  { id: "comet",       name: "Comet Feint",    suit: "star",  cost: 1, icon: "☄", dmg: 2, energy: 1,
    text: "Wild suit. Deal 2 damage. Gain 1 energy." },
  { id: "eclipse",     name: "Eclipse Veil",   suit: "star",  cost: 2, icon: "☾", shield: 6, draw: 1,
    text: "Wild suit. Gain 6 shield. Draw 1." },
  { id: "zenith",      name: "Zenith Strike",  suit: "star",  cost: 5, icon: "✷", dmg: 13,
    text: "Wild suit. Deal 13 damage." },
  { id: "kindle",      name: "Kindle",         suit: "ember", cost: 0, icon: "✧", energy: 1, draw: 1,
    text: "Gain 1 energy. Draw 1 card." },
  { id: "bulwark",     name: "Bulwark Oath",   suit: "tide",  cost: 3, icon: "♜", shield: 12,
    text: "Gain 12 shield." },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// A 26-card duelist deck: cheap openers, chain fuel in every suit, two finishers.
export const DECK_RECIPE = [
  "spark", "spark", "spark", "cinder", "cinder", "flare", "nova", "kindle",
  "aegis", "aegis", "surge", "mend", "undertow", "bulwark",
  "thornprick", "thornprick", "briar", "heartwood", "sap",
  "starfall", "comet", "comet", "eclipse", "zenith",
  "spark", "aegis",
];

export function buildDeck(rng) {
  const deck = DECK_RECIPE.map((id, i) => ({ uid: `${id}-${i}`, def: CARD_BY_ID[id] }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardPower(def) {
  // Rough value score the AI (and the intent telegraph) uses to rank plays.
  return (def.dmg || 0) * 1.15 + (def.shield || 0) * 0.8 + (def.heal || 0)
    + (def.draw || 0) * 2.4 + (def.burn || 0) * 0.9 + (def.energy || 0) * 1.6
    + (def.weaken || 0) * 0.7 + (def.pierce ? 1.5 : 0);
}
