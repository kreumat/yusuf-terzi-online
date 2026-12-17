'use strict';

const friends = [
  ['steve', 'Steve'], ['alex', 'Alex'], ['kuromi', 'Kuromi'],
  ['hello-kitty', 'Hello Kitty'], ['keroppi', 'Keroppi'],
];

const courts = {
  basketball: { title: 'Basketball', x: 69.9, y: 31.8 },
  football: { title: 'Football', x: 68.8, y: 45 },
};

const colours = {
  red: '#de263c', blue: '#2456d8', yellow: '#ffda35', green: '#2c903c',
  purple: '#783bb7', pink: '#f25498', brown: '#864726', orange: '#f47316',
  black: '#21232d', white: '#fff',
};
const numbers = ['zero', 'one', 'two', 'three', 'four'];

const rounds = [
  ['red', 3], ['blue', 2], ['yellow', 4], ['green', 1],
  ['purple', 3], ['pink', 2], ['brown', 1], ['orange', 4],
  ['black', 2], ['white', 3], ['red', 1], ['blue', 4],
  ['yellow', 2], ['green', 3], ['purple', 1], ['orange', 2],
];

const commands = [
  ['close', 'Close the door!'], ['point', 'Point to the window!'], ['board', 'Look at the board!'],
  ['stand', 'Stand up!'], ['sit', 'Sit down!'], ['quiet', 'Be quiet!'],
  ['come', 'Come to the board!'], ['look', 'Look at me!'], ['open', 'Open your books!'],
  ['listen', 'Listen!'], ['pass', 'Pass the pencil!', true], ['draw', 'Draw a cat!', true],
  ['colour', 'Colour it!', true],
];

const chapters = [
  ['home', 'Sports Day'], ['courts', 'Choose a court'], ['commands', 'Classroom commands'],
  ['worksheet-front', 'Worksheet'], ['colours', 'Colour cards'],
];

function friendImage(id, name = '') {
  return `<img src="assets/sports/sport-${id}.webp" alt="${name}" draggable="false">`;
}

function friendCards(selectable = false) {
  return `<div class="friends">${friends.map(([id, name]) => {
    const contents = `${friendImage(id)}<strong>${name}</strong>`;
    return selectable
      ? `<button type="button" class="friend" data-player="${id}">${contents}</button>`
      : `<div class="friend">${contents}</div>`;
  }).join('')}</div>`;
}

function courtImage(id) {
  return `<img src="assets/sports/court-${id}.webp" alt="" draggable="false">`;
}

function courtChoices() {
  return `<h1>Choose a court</h1><div class="court-choices">${Object.keys(courts).map(id =>
    `<button type="button" class="court-choice" data-court="${id}">
      ${courtImage(id)}<strong>${courts[id].title}</strong>
    </button>`).join('')}</div>`;
}

function ballRack(sport) {
  return `<div class="ball-rack" aria-label="Choose a ball">${Object.entries(colours).map(([name, tone]) =>
    `<button type="button" class="ball-button" data-ball="${name}" aria-label="${name} ball" style="--tone:${tone}">
      <span class="ball ${sport}-ball" aria-hidden="true"></span>
    </button>`).join('')}</div>`;
}

function playCourt(sport, player, round, score) {
  const [colour, target] = rounds[round];
  const { x, y } = courts[sport];
  const [, name] = friends.find(([id]) => id === player);
  return `<header class="game-header">
      <span class="player-name">${name}</span>
      <h1><span class="order-swatch" style="--tone:${colours[colour]}" aria-hidden="true"></span>
        ${colour[0].toUpperCase() + colour.slice(1)} ball, ${target} ${target === 1 ? 'time' : 'times'}!
      </h1>
      <output id="tally" aria-label="Score">${score} / ${target}</output>
    </header>
    <div class="field">
      <div class="field-art">
        ${courtImage(sport)}
        <span class="target" style="--target-x:${x}%;--target-y:${y}%" aria-hidden="true"></span>
      </div>
      <div class="court-player">${friendImage(player)}</div>
      <output class="score" aria-live="polite"></output>
    </div>
    ${ballRack(sport)}`;
}

function colourReviewCard(name) {
  return `<button type="button" class="colour-review-card" data-review-colour>
    <strong>${name}</strong>
    <span class="colour-review-swatch" style="--tone:${colours[name]}" aria-hidden="true"></span>
  </button>`;
}

function colourCards() {
  return `<h1>Colours</h1><div class="colour-cards">${Object.entries(colours).map(([name, tone]) =>
    `<div class="colour-card"><strong>${name.toUpperCase()}</strong>
      <span style="--tone:${tone}" aria-hidden="true"></span></div>`).join('')}</div>`;
}
