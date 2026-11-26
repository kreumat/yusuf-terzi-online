'use strict';

const words = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const oldColours = [['red', '#e63841'], ['blue', '#2764da'], ['green', '#51921e'], ['orange', '#f68c22'], ['pink', '#ef75a5']];
const newColours = [['yellow', '#ffd12d'], ['purple', '#8641ce'], ['brown', '#94532e'], ['black', '#26232b'], ['white', '#ffffff']];
const shoppers = [
  ['Steve', '01-steve.png', 7, 'apple'],
  ['Alex', '02-alex.png', 3, 'banana'],
  ['Sonic', '03-sonic.png', 10, 'orange'],
  ['Hello Kitty', '04-hello-kitty.png', 1, 'apple'],
  ['Kuromi', '05-kuromi.png', 8, 'orange'],
  ['Mickey Mouse', '06-mickey-mouse.png', 4, 'banana'],
  ['Minnie Mouse', '07-minnie-mouse.png', 2, 'orange'],
  ['Cinnamoroll', '08-cinnamoroll.png', 9, 'apple'],
  ['My Melody', '09-my-melody.png', 5, 'banana'],
  ['Keroppi', '10-keroppi.png', 6, 'apple'],
];
const orders = [
  [11, 1, 'apple'], [17, 0, 'banana'], [13, 2, 'orange'], [20, 4, 'apple'], [14, 3, 'banana'],
  [19, 0, 'orange'], [12, 4, 'banana'], [16, 2, 'apple'], [18, 1, 'orange'], [15, 3, 'apple'],
];
const deck = [];
const chapters = [];
function chapter(label) { chapters.push({ label, index: deck.length }); }
function flashNumbers(start) {
  for (let number = start; number < start + 10; number++) {
    deck.push({ kind: 'flash', number, index: number - start + 1, total: 10 });
  }
}
function flashColours(colours) {
  colours.forEach((colour, index) => deck.push({ kind: 'flash', colour, index: index + 1, total: 5 }));
}
chapter('Numbers 1–10'); flashNumbers(1);
chapter('Colours'); flashColours(oldColours);
deck.push({ kind: 'recap' });
chapter('Let’s go shopping!');
deck.push({ kind: 'friends' }, { kind: 'walk' });
shoppers.forEach((_, round) => deck.push({ kind: 'stall', round }, { kind: 'count', round }));
chapter('New numbers and colours');
deck.push({ kind: 'new' }); flashNumbers(11);
chapter('Five new colours'); flashColours(newColours);
chapter('Which basket?');
deck.push({ kind: 'return' }, { kind: 'thought' });
orders.forEach((_, round) => deck.push({ kind: 'quiz', round }));
deck.push({ kind: 'finish' });
chapter('Numbers and colours');
deck.push({ kind: 'reference' });

const stage = document.querySelector('#stage');
const next = document.querySelector('#next');
const back = document.querySelector('#back');
const step = document.querySelector('#step');
const dialog = document.querySelector('#chapters');
const fullscreen = document.querySelector('#fullscreen');
const reveals = new Set();
const baskets = shoppers.map(() => new Set());
const solved = new Set();
let position = 0;
let picked = null;
let drag = null;
let transitioning = false;
let ignoreClickUntil = 0;
let lastTouchAdvance = -Infinity;

const current = () => deck[position];
const plural = fruit => FruitArt.fruit[fruit].plural;
const quantity = (n, fruit) => n === 1 ? fruit : plural(fruit);
const shopperImage = (index, name = '') =>
  `<img class="shopper" src="assets/characters/${shoppers[index][1]}" alt="${name}" draggable="false">`;
const merchant = '<img class="vendor" src="assets/vendor.webp" alt="Market seller Steve" draggable="false">';
const background = '<div class="market-art" aria-hidden="true"></div>';

function copies(type, count, tone) {
  return Array.from({ length: count }, () => FruitArt.icon(type, tone)).join('');
}

function cast(withBaskets = false) {
  return '<div class="cast">' + shoppers.map(([name], index) => `<div class="friend" style="--delay:${index * 32}ms">
    <div class="friend-art">${shopperImage(index)}${withBaskets ? FruitArt.basket('', { compact: true }) : ''}</div>
    <span>${name}</span></div>`).join('') + '</div>';
}

function numberTiles(last) {
  return words.slice(1, last + 1).map((word, index) =>
    `<div class="recap-tile number-tile"><strong>${index + 1}</strong><span>${word}</span></div>`).join('');
}

function colourTiles(colours) {
  return colours.map(([word, tone]) =>
    `<div class="recap-tile colour-tile"><span class="recap-swatch" style="--tone:${tone}"></span><strong>${word}</strong></div>`).join('');
}

function recap() {
  return `<h1>Look what we remember!</h1><div class="recap-numbers">${numberTiles(10)}</div><div class="recap-colours">${colourTiles(oldColours)}</div>`;
}

function reference() {
  const numberLines = words.slice(11, 21).map((word, index) =>
    `<li><strong>${index + 11}</strong><span>${word}</span></li>`).join('');
  const colourLines = newColours.map(([word, tone]) =>
    `<li><span class="notebook-swatch" style="--tone:${tone}" aria-hidden="true"></span><span>${word}</span></li>`).join('');
  return `<h1>Numbers and colours</h1>
    <div class="notebook">
      <section class="notebook-page">
        <h2>Numbers</h2>
        <ul class="notebook-list notebook-numbers">${numberLines}</ul>
      </section>
      <section class="notebook-page">
        <h2>Colours</h2>
        <ul class="notebook-list notebook-colours">${colourLines}</ul>
      </section>
    </div>`;
}

function flashCard(card) {
  const value = card.number ?? card.colour[0];
  const face = card.number
    ? `<span class="flash-number">${card.number}</span>`
    : `<span class="flash-swatch" style="--tone:${card.colour[1]}" aria-hidden="true"></span>`;
  return `<h1>${card.number ? 'What number is this?' : 'What colour is this?'}</h1>
    <button class="flash-card" type="button" data-action="advance" aria-label="${reveals.has(position) ? 'Next card' : 'Reveal the word'}">
      ${face}<span class="flash-word" aria-live="polite">${reveals.has(position) ? `<strong>${card.number ? words[value] : value}</strong>` : ''}</span>
    </button>`;
}

function stall(round) {
  const [name, , target, type] = shoppers[round];
  const fruit = target === 1 ? `an ${type}` : plural(type);
  return `${background}<h1 class="story-heading">${name} wants ${fruit}!</h1>
    <div class="stall-shopper">${shopperImage(round, name)}${FruitArt.basket('', { compact: true })}</div>
    <div class="vendor-place">${merchant}<span class="wood-counter" aria-hidden="true"></span></div>
    <button type="button" class="crate zoom-target" data-action="advance" aria-label="Look at the ${plural(type)}">${copies(type, 4)}</button>`;
}

function counting(round) {
  const [name, , target, fruit] = shoppers[round];
  const pool = Array.from({ length: 20 }, (_, index) => `<button type="button" class="fruit-tile" data-fruit="${index}" aria-label="${fruit} ${index + 1}" aria-pressed="false">${FruitArt.icon(fruit)}</button>`).join('');
  return `<header class="order"><div class="order-person">${shopperImage(round)}<span>${name}</span></div>
    <h1>Put <strong>${target}</strong> ${quantity(target, fruit)} in the basket.</h1></header>
    <div class="count-grid">
      <div class="produce"><div class="supply" aria-label="${plural(fruit)}">${pool}</div></div>
      <div class="basket-area">
        <div class="basket-window">
          <button type="button" id="drop-zone" class="drop-zone" aria-label="Put the selected fruit in the basket">
            ${FruitArt.basket('', { contents: 'count-fruit' })}
          </button>
          <span id="count-pop" class="count-pop" aria-hidden="true"></span>
        </div>
        <div class="basket-counter" role="status" aria-live="polite"><strong id="basket-number">0</strong><span id="basket-word">zero</span></div>
      </div>
    </div>`;
}

function options(round) {
  const [count, colour, fruit] = orders[round];
  const correct = { count, colour, fruit, correct: true };
  const otherColour = (colour + 1 + (round % 4)) % newColours.length;
  const otherCount = count === 20 ? 18 : count === 11 ? 13 : count + (round % 2 ? -1 : 1);
  const choices = [{ count, colour: otherColour, fruit }, { count: otherCount, colour, fruit }];
  const positions = [1, 2, 0, 2, 1, 0, 1, 0, 2, 0];
  choices.splice(positions[round], 0, correct);
  return choices;
}

function quiz(round) {
  const [count, colour, fruit] = orders[round];
  const complete = solved.has(round);
  return `<div class="quiz-heading"><h1>${words[count]} ${newColours[colour][0]} ${plural(fruit)}</h1></div>
    <div class="choices">${options(round).map((choice, index) => {
      const [name, tone] = newColours[choice.colour];
      const label = `${words[choice.count]} ${name} ${plural(choice.fruit)}`;
      return `<button type="button" class="choice ${complete && choice.correct ? 'correct' : ''}" data-choice="${index}"
        aria-label="${label}" ${complete ? 'disabled' : ''}>
        ${FruitArt.basket(copies(choice.fruit, choice.count, tone), { contents: 'quiz-fruit' })}
        ${complete && choice.correct ? '<span class="answer-mark" aria-hidden="true">✓</span>' : ''}
      </button>`;
    }).join('')}</div>
    <div class="quiz-feedback" role="status">${complete ? 'Well done!' : ''}</div>`;
}

function chapterText(card) {
  if (['stall', 'count'].includes(card.kind)) return `${card.round + 1} / ${shoppers.length}`;
  if (card.kind === 'quiz') return `${card.round + 1} / ${orders.length}`;
  return card.index ? `${card.index} / ${card.total}` : '';
}

function updateControls() {
  const card = current();
  back.disabled = position === 0 || transitioning;
  next.disabled = transitioning || card.kind === 'reference'
    || (card.kind === 'count' && baskets[card.round].size !== shoppers[card.round][2])
    || (card.kind === 'quiz' && !solved.has(card.round));
  if (card.kind === 'finish') next.textContent = 'Numbers and colours';
  else next.textContent = card.kind === 'flash' && !reveals.has(position) ? 'Reveal' : 'Next';
}

function render() {
  const card = current();
  let content;
  switch (card.kind) {
    case 'flash': content = flashCard(card); break;
    case 'recap': content = recap(); break;
    case 'friends': content = '<h1>Here are our friends!</h1>' + cast(); break;
    case 'walk': content = background + '<h1 class="story-heading">Let’s go shopping!</h1>' + cast(true); break;
    case 'stall': content = stall(card.round); break;
    case 'count': content = counting(card.round); break;
    case 'new': content = '<div class="heading-card"><h1>New numbers and colours!</h1><p>11 – 20</p></div>'; break;
    case 'return': content = background + '<h1 class="story-heading">Back to the market!</h1>' + cast(true); break;
    case 'thought': content = `${background}<h1 class="story-heading">What is Steve thinking?</h1>
      <div class="thought-vendor">${merchant}<span class="wood-counter" aria-hidden="true"></span></div>
      <button class="thought-bubble zoom-target" type="button" data-action="advance" aria-label="Open Steve’s thought">?</button>`; break;
    case 'quiz': content = quiz(card.round); break;
    case 'finish': content = '<h1>Well done, shoppers!</h1>' + cast(true) +
      '<button type="button" class="control primary" data-action="restart">Play again</button>'; break;
    case 'reference': content = reference(); break;
  }
  stage.className = `stage scene-${card.kind}`;
  stage.innerHTML = content;
  step.textContent = chapterText(card);
  if (card.kind === 'count') syncBasket();
  updateControls();
}

function goTo(index) {
  releaseDrag();
  picked = null;
  ignoreClickUntil = 0;
  position = Math.max(0, Math.min(index, deck.length - 1));
  render();
}

function advance() {
  if (next.disabled || transitioning) return;
  const card = current();
  if (card.kind === 'flash' && !reveals.has(position)) {
    reveals.add(position);
    const button = stage.querySelector('.flash-card');
    button.querySelector('.flash-word').innerHTML = `<strong>${card.number ? words[card.number] : card.colour[0]}</strong>`;
    button.setAttribute('aria-label', 'Next card');
    updateControls();
    return;
  }
  if (card.kind === 'stall' || card.kind === 'thought') {
    const box = stage.getBoundingClientRect();
    const focus = stage.querySelector('.zoom-target').getBoundingClientRect();
    stage.style.setProperty('--zoom-x', `${focus.left + focus.width / 2 - box.left}px`);
    stage.style.setProperty('--zoom-y', `${focus.top + focus.height / 2 - box.top}px`);
    stage.classList.add('zooming');
    transitioning = true;
    updateControls();
    window.setTimeout(() => {
      transitioning = false;
      goTo(position + 1);
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 20 : 480);
    return;
  }
  goTo(position + 1);
}

function syncBasket(animate = false) {
  const { round } = current();
  const [, , target, fruit] = shoppers[round];
  const selected = baskets[round];
  stage.querySelectorAll('[data-fruit]').forEach(button => {
    const id = Number(button.dataset.fruit);
    button.classList.toggle('taken', selected.has(id));
    button.disabled = selected.has(id) || selected.size === target;
    button.setAttribute('aria-pressed', String(id === picked));
  });
  stage.querySelector('.count-fruit').innerHTML = copies(fruit, selected.size);
  stage.querySelector('#basket-number').textContent = selected.size;
  stage.querySelector('#basket-word').textContent = words[selected.size];
  stage.querySelector('#drop-zone').disabled = selected.size === target;
  stage.classList.toggle('order-filled', selected.size === target);
  if (animate) {
    const pop = stage.querySelector('#count-pop');
    pop.classList.remove('pop');
    pop.textContent = words[selected.size];
    void pop.offsetWidth;
    pop.classList.add('pop');
  }
  updateControls();
}

function addFruit(index) {
  if (current().kind !== 'count') return;
  const { round } = current();
  const selected = baskets[round];
  if (selected.has(index) || selected.size >= shoppers[round][2]) return;
  selected.add(index);
  picked = null;
  syncBasket(true);
}

function releaseDrag() {
  if (!drag) return;
  drag.ghost?.remove();
  stage.querySelector('#drop-zone')?.classList.remove('over');
  drag = null;
}

stage.addEventListener('pointerdown', event => {
  const button = event.target.closest('[data-fruit]');
  if (!button || button.disabled || drag || !event.isPrimary || event.button !== 0) return;
  drag = { button, index: Number(button.dataset.fruit), id: event.pointerId, x: event.clientX, y: event.clientY };
  button.setPointerCapture(event.pointerId);
});

function isOverBasket(event) {
  const box = stage.querySelector('#drop-zone').getBoundingClientRect();
  return event.clientX >= box.left && event.clientX <= box.right &&
    event.clientY >= box.top && event.clientY <= box.bottom;
}

stage.addEventListener('pointermove', event => {
  if (!drag || event.pointerId !== drag.id) return;
  if (!drag.ghost && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 8) {
    const icon = drag.button.querySelector('img');
    drag.ghost = icon.cloneNode();
    drag.ghost.classList.add('drag-ghost');
    drag.ghost.style.setProperty('--fruit-size', Math.max(50, icon.clientWidth) + 'px');
    document.body.append(drag.ghost);
  }
  if (drag.ghost) {
    drag.ghost.style.left = event.clientX + 'px';
    drag.ghost.style.top = event.clientY + 'px';
    stage.querySelector('#drop-zone').classList.toggle('over', isOverBasket(event));
  }
});

stage.addEventListener('pointerup', event => {
  if (!drag || event.pointerId !== drag.id) return;
  const { index, ghost } = drag;
  const dropped = ghost && isOverBasket(event);
  releaseDrag();
  if (ghost) ignoreClickUntil = performance.now() + 280;
  if (dropped) addFruit(index);
});
stage.addEventListener('pointercancel', releaseDrag);
stage.addEventListener('lostpointercapture', releaseDrag);

stage.addEventListener('click', event => {
  const card = current();
  const button = event.target.closest('button');
  if (button?.dataset.fruit !== undefined) {
    if (performance.now() < ignoreClickUntil) return;
    const id = Number(button.dataset.fruit);
    picked = picked === id ? null : id;
    syncBasket();
    return;
  }
  if (button?.id === 'drop-zone' && picked !== null) {
    addFruit(picked);
    return;
  }
  if (button?.dataset.choice !== undefined && !solved.has(card.round)) {
    if (options(card.round)[Number(button.dataset.choice)].correct) {
      solved.add(card.round);
      render();
    } else {
      const feedback = stage.querySelector('.quiz-feedback');
      feedback.textContent = 'Try again!';
      feedback.classList.add('incorrect');
      button.classList.remove('retry');
      void button.offsetWidth;
      button.classList.add('retry');
    }
    return;
  }
  if (button?.dataset.action === 'restart') {
    reveals.clear();
    baskets.forEach(basket => basket.clear());
    solved.clear();
    goTo(0);
    return;
  }
  if (button?.dataset.action === 'advance' || (!button &&
    ['flash', 'recap', 'friends', 'walk', 'stall', 'new', 'return', 'thought'].includes(card.kind))) advance();
});

next.addEventListener('pointerup', event => {
  if (event.pointerType !== 'touch' || !event.isPrimary || next.disabled) return;
  const box = next.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) return;
  // A browser can suppress the follow-up click after an immediately preceding drag.
  lastTouchAdvance = performance.now();
  advance();
});
next.addEventListener('click', event => {
  if (event.pointerType === 'touch' && performance.now() - lastTouchAdvance < 450) return;
  advance();
});
back.addEventListener('click', () => goTo(position - 1));
document.querySelector('#menu').addEventListener('click', () => {
  if (!transitioning && !dialog.open) dialog.showModal();
});
document.querySelector('#chapter-list').innerHTML = chapters.map(({ label, index }) =>
  `<button class="control" type="button" data-chapter="${index}">${label}</button>`).join('');
dialog.addEventListener('click', event => {
  const button = event.target.closest('[data-chapter]');
  if (!button) return;
  dialog.close();
  goTo(Number(button.dataset.chapter));
});
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    fullscreen.hidden = true;
  }
});
document.addEventListener('fullscreenchange', () => {
  fullscreen.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
});
document.addEventListener('keydown', event => {
  if (dialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowRight' && !next.disabled) advance();
  if (event.key === 'ArrowLeft' && !back.disabled) goTo(position - 1);
});
document.querySelector('.brand-icon').innerHTML = FruitArt.icon('apple');
render();
