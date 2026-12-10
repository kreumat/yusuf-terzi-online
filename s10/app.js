'use strict';

const deck = [];
const chapters = [];
function chapter(label, kind) {
  chapters.push({ label, index: deck.length });
  if (kind) deck.push({ kind });
  return chapters.at(-1).index;
}

chapter('Meet our friends', 'meet');
chapter('Numbers 1–10');
for (let number = 0; number <= 10; number++) deck.push({ kind: 'numbers', number });
deck.push({ kind: 'celebrate' });
chapter('Count and clap', 'rhythm');
const fruitStart = chapter('Fruit Market', 'friends');
deck.push({ kind: 'walk' });
const fruitBaskets = shoppers.map((_, round) => {
  deck.push({ kind: 'stall', round }, { kind: 'count', round, order: fruitOrder(round) });
  return new Set();
});
const fruitEnd = chapter('Colours');
colours.forEach((_, round) => deck.push({ kind: 'colour', round }));
chapter('Ball Shop', 'ball-intro');
const ballCarts = ballOrders.map((_, round) => {
  deck.push({ kind: 'ball-stall', round }, { kind: 'ball-count', round, order: ballOrder(round) });
  return new Set();
});
chapter('Colour by number', 'worksheet');
chapter('Colour key', 'colour-key');

const stage = document.querySelector('#stage');
const next = document.querySelector('#next');
const back = document.querySelector('#back');
const step = document.querySelector('#step');
const dialog = document.querySelector('#chapters');
const fullscreen = document.querySelector('#fullscreen');
const fruitReset = document.querySelector('#fruit-reset');
const skip = document.querySelector('#skip');
const revealed = new Set();
let position = 0;
let picked = null;
let drag = null;
let transitioning = false;
let lastTouchAdvance = -Infinity;

const current = () => deck[position];
const selectedItems = card => (card.kind === 'count' ? fruitBaskets : ballCarts)[card.round];

function updateControls() {
  const card = current();
  back.disabled = position === 0 || transitioning;
  next.disabled = transitioning || card.kind === 'colour-key'
    || Boolean(card.order && selectedItems(card).size < card.order.target);
  next.textContent = card.kind === 'worksheet' ? 'Colour key' : 'Next';
  fruitReset.hidden = position < fruitStart || position >= fruitEnd;
  fruitReset.disabled = transitioning;
  skip.hidden = !card.order;
  skip.disabled = transitioning;
  if (card.order) {
    const action = card.kind === 'ball-count' ? 'Skip this ball order' : 'Skip this fruit order';
    skip.setAttribute('aria-label', action);
    skip.title = action;
  }
}

function render() {
  const card = current();
  let content;
  switch (card.kind) {
    case 'meet': content = '<h1>Let’s meet our friends!</h1>' + cast({ interactive: true }); break;
    case 'numbers': content = numberScene(card.number); break;
    case 'celebrate': content = celebration(); break;
    case 'rhythm': content = rhythm(); break;
    case 'friends': content = '<h1>Here are our friends!</h1>' + cast(); break;
    case 'walk': content = marketBackground + '<h1 class="story-heading">Let’s go shopping!</h1>' + cast({ baskets: true }); break;
    case 'stall': content = fruitStall(card.round); break;
    case 'ball-stall': content = ballStall(card.round); break;
    case 'count':
    case 'ball-count': content = shopOrder(card.order); break;
    case 'colour': content = colourScene(card.round); break;
    case 'ball-intro': content = ballBackground + '<h1 class="story-heading">Let’s help our friends buy balls!</h1>' + cast(); break;
    case 'worksheet': content = '<img class="worksheet-page" src="assets/colour-by-number.png" alt="Colour our friends! Look at the number. Find the colour. Colour the picture." draggable="false">'; break;
    case 'colour-key': content = colourKey(); break;
  }
  stage.className = `stage scene-${card.kind}`;
  stage.innerHTML = content;
  if (card.kind === 'meet') {
    stage.querySelectorAll('[data-reveal]').forEach(button => {
      if (revealed.has(Number(button.dataset.reveal))) revealName(button);
    });
  }
  step.textContent = card.round === undefined ? '' : `${card.round + 1} / 10`;
  if (card.order) syncOrder();
  updateControls();
}

function revealName(button) {
  const index = Number(button.dataset.reveal);
  revealed.add(index);
  button.setAttribute('aria-pressed', 'true');
  button.setAttribute('aria-label', shoppers[index][0]);
}

function goTo(index) {
  releaseDrag();
  picked = null;
  position = Math.max(0, Math.min(index, deck.length - 1));
  render();
}

function advance() {
  if (next.disabled || transitioning) return;
  const focus = stage.querySelector('.zoom-target');
  if (focus) {
    const box = stage.getBoundingClientRect();
    const target = focus.getBoundingClientRect();
    stage.style.setProperty('--zoom-x', `${target.left + target.width / 2 - box.left}px`);
    stage.style.setProperty('--zoom-y', `${target.top + target.height / 2 - box.top}px`);
    stage.classList.add('zooming');
    transitioning = true;
    updateControls();
    window.setTimeout(() => {
      transitioning = false;
      goTo(position + 1);
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 480);
    return;
  }
  goTo(position + 1);
}

function syncOrder() {
  const card = current();
  const selected = selectedItems(card);
  const complete = selected.size === card.order.target;
  stage.querySelectorAll('[data-item]').forEach(button => {
    const index = Number(button.dataset.item);
    button.classList.toggle('taken', selected.has(index));
    button.disabled = selected.has(index) || complete;
    button.setAttribute('aria-pressed', String(index === picked));
  });
  stage.querySelector('.drop-contents').innerHTML = card.order.contents(selected.size);
  stage.querySelector('#basket-number').textContent = selected.size;
  stage.querySelector('#basket-word').textContent = words[selected.size];
  stage.querySelector('#drop-zone').disabled = complete;
  stage.classList.toggle('order-filled', complete);
  updateControls();
}

function showCountMessage(message, retry = false) {
  const pop = stage.querySelector('#count-pop');
  pop.classList.remove('pop');
  pop.classList.toggle('pop-retry', retry);
  pop.textContent = message;
  void pop.offsetWidth;
  pop.classList.add('pop');
}

function addItem(index) {
  const card = current();
  const selected = selectedItems(card);
  if (selected.has(index) || selected.size >= card.order.target) return;
  picked = null;
  if (!card.order.available(card.order.pool[index])) {
    syncOrder();
    showCountMessage('Try again!', true);
    return;
  }
  selected.add(index);
  syncOrder();
  showCountMessage(words[selected.size]);
}

function pickItem(index) {
  picked = picked === index ? null : index;
  syncOrder();
}

function inDropArea(event) {
  const box = stage.querySelector('#drop-zone').getBoundingClientRect();
  const margin = Math.min(32, box.width * .09);
  return event.clientX >= box.left - margin && event.clientX <= box.right + margin &&
    event.clientY >= box.top - margin && event.clientY <= box.bottom + margin;
}

function releaseDrag() {
  if (!drag) return;
  const { id, ghost, button } = drag;
  drag = null;
  ghost?.remove();
  button.classList.remove('being-dragged');
  stage.querySelector('#drop-zone')?.classList.remove('over');
  if (stage.hasPointerCapture(id)) stage.releasePointerCapture(id);
}

stage.addEventListener('pointerdown', event => {
  if (!current().order) return;
  const source = event.target.closest('[data-item], #drop-zone');
  // A second contact has no effect on the active pointer or its selection.
  if (drag || !event.isPrimary) {
    if (event.cancelable) event.preventDefault();
    return;
  }
  if (!source || source.disabled || event.button !== 0) return;
  if (event.cancelable) event.preventDefault();
  source.focus({ preventScroll: true });
  drag = {
    id: event.pointerId, button: source, x: event.clientX, y: event.clientY,
    index: source.id === 'drop-zone' ? null : Number(source.dataset.item),
  };
  stage.setPointerCapture(event.pointerId);
});

stage.addEventListener('pointermove', event => {
  if (event.pointerId !== drag?.id || drag.index === null) return;
  if (!drag.ghost && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 6) {
    const icon = drag.button.firstElementChild;
    drag.ghost = icon.cloneNode();
    drag.ghost.classList.add('drag-ghost');
    drag.ghost.style.setProperty('--fruit-size', Math.max(48, icon.getBoundingClientRect().width) + 'px');
    drag.button.classList.add('being-dragged');
    document.body.append(drag.ghost);
  }
  if (!drag.ghost) return;
  drag.ghost.style.left = event.clientX + 'px';
  drag.ghost.style.top = event.clientY + 'px';
  stage.querySelector('#drop-zone').classList.toggle('over', inDropArea(event));
});

stage.addEventListener('pointerup', event => {
  if (event.pointerId !== drag?.id) return;
  const { index, ghost } = drag;
  const over = inDropArea(event);
  releaseDrag();
  if (index === null) {
    if (picked !== null && over) addItem(picked);
  } else if (over) {
    addItem(index);
  } else if (!ghost) {
    pickItem(index);
  } else {
    picked = index;
    syncOrder();
  }
});

function recoverContact(event) {
  if (event.pointerId !== drag?.id) return;
  const { index, ghost } = drag;
  releaseDrag();
  if (ghost && index !== null) {
    picked = index;
    syncOrder();
  }
}
stage.addEventListener('pointercancel', recoverContact);
stage.addEventListener('lostpointercapture', recoverContact);
stage.addEventListener('dragstart', event => event.preventDefault());
stage.addEventListener('contextmenu', event => {
  if (current().order) event.preventDefault();
});

stage.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button?.dataset.reveal !== undefined) {
    revealName(button);
    return;
  }
  if (current().order) {
    // Keyboard and assistive technology clicks have no active pointer.
    if (event.detail !== 0 || drag) return;
    if (button?.dataset.item !== undefined && !button.disabled) pickItem(Number(button.dataset.item));
    if (button?.id === 'drop-zone' && picked !== null) addItem(picked);
    return;
  }
  if (button?.dataset.action === 'advance' || (!button &&
      ['friends', 'walk', 'stall', 'ball-intro', 'ball-stall', 'celebrate', 'rhythm'].includes(current().kind))) advance();
});

next.addEventListener('pointerup', event => {
  if (event.pointerType !== 'touch' || !event.isPrimary || next.disabled || drag) return;
  const box = next.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) return;
  // Some touch browsers suppress a click immediately after a drag.
  lastTouchAdvance = performance.now();
  advance();
});
next.addEventListener('click', event => {
  if (event.detail !== 0 && performance.now() - lastTouchAdvance < 450) return;
  if (!drag) advance();
});
back.addEventListener('click', () => { if (!back.disabled && !drag) goTo(position - 1); });
skip.addEventListener('click', () => {
  if (current().order && !transitioning && !drag) goTo(position + 1);
});
fruitReset.addEventListener('click', () => {
  if (transitioning || drag) return;
  fruitBaskets.forEach(basket => basket.clear());
  goTo(fruitStart);
});

document.querySelector('#menu').addEventListener('click', () => {
  if (!transitioning && !drag && !dialog.open) dialog.showModal();
});
document.querySelector('#chapter-list').innerHTML = chapters.map(({ label, index }) =>
  `<button class="control" type="button" data-chapter="${index}">${label}</button>`).join('');
dialog.addEventListener('click', event => {
  const button = event.target.closest('[data-chapter]');
  if (!button) return;
  if (deck[Number(button.dataset.chapter)].kind === 'meet') revealed.clear();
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
  if (dialog.open || drag || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowRight' && !next.disabled) advance();
  if (event.key === 'ArrowLeft' && !back.disabled) goTo(position - 1);
});
document.querySelector('.brand-icon').innerHTML = FruitArt.icon('apple');
render();
