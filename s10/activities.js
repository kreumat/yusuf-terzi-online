'use strict';

const words = 'zero one two three four five six seven eight nine ten'.split(' ');
const colours = [
  ['yellow', '#ffd529'], ['blue', '#2359da'], ['red', '#db2538'], ['green', '#378130'],
  ['purple', '#803cbe'], ['pink', '#f3569b'], ['brown', '#854727'], ['orange', '#f56a18'],
  ['black', '#23212a'], ['white', '#ffffff'],
];
const worksheetColours = ['red', 'blue', 'yellow', 'green', 'purple', 'pink', 'brown', 'orange', 'black', 'white'];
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
const ballOrders = [3, 1, 2, 4, 2, 1, 3, 2, 4, 1];
// Alex runs the shop. Steve returns for the final colour.
const ballCustomers = [0, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const marketBackground = '<div class="market-art" aria-hidden="true"></div>';
const ballBackground = '<div class="ball-shop-art" aria-hidden="true"></div>';

const shopperImage = (index, name = '') =>
  `<img class="shopper" src="assets/characters/${shoppers[index][1]}" alt="${name}" draggable="false">`;
const shopperBadge = index =>
  `<div class="order-person">${shopperImage(index)}<span>${shoppers[index][0]}</span></div>`;
const fruits = (type, count) => Array.from({ length: count }, () => FruitArt.icon(type)).join('');
const ball = colour => `<span class="ball item-icon" style="--tone:${colour[1]}" aria-hidden="true"></span>`;
const balls = (colour, count) => Array.from({ length: count }, () => ball(colour)).join('');

function cast({ interactive = false, baskets = false } = {}) {
  return '<div class="cast">' + shoppers.map(([name], index) => {
    const contents = `<span class="friend-art">${shopperImage(index)}${baskets ? FruitArt.basket('', { compact: true }) : ''}</span>
      <span class="friend-name">${name}</span>`;
    if (interactive) {
      return `<button type="button" class="friend" data-reveal="${index}" aria-label="Reveal friend ${index + 1}" aria-pressed="false">${contents}</button>`;
    }
    return `<div class="friend" style="--delay:${index * 32}ms">${contents}</div>`;
  }).join('') + '</div>';
}

function numberScene(number) {
  if (number === 0) return '<button class="blank-count" type="button" data-action="advance" aria-label="Start counting"></button>';
  const group = Array.from({ length: number }, (_, index) =>
    `<span style="--delay:${index * 32}ms">${shopperImage(number - 1)}</span>`).join('');
  return `<button class="number-show" type="button" data-action="advance" aria-label="${number}, ${words[number]}. Next">
    <span class="number-face"><strong>${number}</strong><span>${words[number]}</span></span>
    <span class="number-group" style="--columns:${Math.min(number, 5)}; --rows:${number > 5 ? 2 : 1}">${group}</span>
  </button>`;
}

function celebration() {
  const stream = Array.from({ length: 15 }, (_, i) =>
    `<span style="--left:${(i * 37 + 4) % 97}%;--delay:${(i % 5) * -.69}s;--duration:${3.8 + (i % 6) * .34}s">👏</span>`).join('');
  return `<div class="clap-stream" aria-hidden="true">${stream}</div>
    <div class="celebration-card"><h1>Clap your hands!</h1>
    <div class="praise"><p>Very good!</p><p>Good job!</p><p>Clap yourselves!</p></div></div>`;
}

function rhythm() {
  return `<h1>Count and clap!</h1><ol class="rhythm">${words.slice(1).map((word, i) =>
    `<li><strong>${i + 1}</strong><span>${word}</span><span class="clap-mark" aria-label="Clap">👏</span></li>`).join('')}</ol>`;
}

function colourScene(index) {
  const [name, tone] = colours[index];
  return `<button class="colour-show" type="button" data-action="advance" aria-label="${name}. Next" style="--tone:${tone}">
    <span class="colour-face"><span class="colour-swatch" aria-hidden="true"></span><strong>${name}</strong></span>
    <img class="colour-picture" src="assets/colours/${name}.webp" alt="" draggable="false">
  </button>`;
}

function colourKey() {
  return `<h1>Colour key</h1><ol class="colour-key-grid">${worksheetColours.map((name, index) => {
    const [, tone] = colours.find(colour => colour[0] === name);
    const number = index + 1;
    return `<li class="colour-key-card" style="--tone:${tone}">
      <span class="colour-key-swatch" aria-hidden="true"></span>
      <strong>${words[number]} (${number}) <span aria-hidden="true">→</span> ${name}</strong>
    </li>`;
  }).join('')}</ol>`;
}

function fruitStall(round) {
  const [name, , target, type] = shoppers[round];
  const produce = target === 1 ? `an ${type}` : FruitArt.fruit[type].plural;
  return `${marketBackground}<h1 class="story-heading">${name} wants ${produce}!</h1>
    <div class="stall-shopper">${shopperImage(round, name)}${FruitArt.basket('', { compact: true })}</div>
    <div class="vendor-place"><img class="vendor" src="assets/vendor.webp" alt="Market seller Steve" draggable="false"><span class="wood-counter" aria-hidden="true"></span></div>
    <button type="button" class="crate zoom-target" data-action="advance" aria-label="Look at the ${FruitArt.fruit[type].plural}">${fruits(type, 4)}</button>`;
}

function ballStall(round) {
  const customer = ballCustomers[round];
  const [name] = shoppers[customer];
  const colour = colours[round];
  const order = ballOrders[round] === 1 ? `a ${colour[0]} ball` : `${colour[0]} balls`;
  return `${ballBackground}<h1 class="story-heading">${name} wants ${order}!</h1>
    <div class="ball-customer">${shopperImage(customer)}<strong>${name}</strong></div>
    <div class="ball-vendor">
      <img class="ball-seller" src="assets/alex-ball-shop.webp" alt="Alex, the ball shop seller" draggable="false">
      <span class="wood-counter" aria-hidden="true"></span>
    </div>
    <button type="button" class="crate ball-crate zoom-target" data-action="advance" aria-label="Look at the balls">
      ${[round, (round + 3) % colours.length, (round + 5) % colours.length, (round + 7) % colours.length].map(index => ball(colours[index])).join('')}
    </button>`;
}

function fruitOrder(round) {
  const [, , target, type] = shoppers[round];
  const noun = target === 1 ? type : FruitArt.fruit[type].plural;
  return {
    target, pool: Array(20).fill(type), available: item => item === type,
    icon: item => FruitArt.icon(item), label: item => item, container: 'basket',
    contents: count => fruits(type, count),
    heading: `${shopperBadge(round)}
      <h1>Put <strong>${target}</strong> ${noun} in the basket.</h1>`,
  };
}

function ballOrder(round) {
  const target = ballOrders[round];
  const [name, tone] = colours[round];
  const others = colours.map((_, index) => index).filter(index => index !== round);
  const stock = [...Array(4).fill(round), ...others, ...others.slice(0, 7)];
  const pool = stock.map((_, index) => stock[(index * 7 + round * 3) % stock.length]);
  return {
    target, pool, available: item => item === round,
    icon: item => ball(colours[item]), label: item => `${colours[item][0]} ball`, container: 'cart',
    contents: count => balls(colours[round], count),
    heading: `${shopperBadge(ballCustomers[round])}
      <h1 class="ball-order"><span class="ball-quantity">${words[target]}<small>${target}</small></span>
      <span class="order-colour colour-${name}" style="--tone:${tone}">${name}</span>
      <span>${target === 1 ? 'ball' : 'balls'}</span></h1>`,
  };
}

function cart() {
  return `<span class="cart" aria-hidden="true">
    <svg viewBox="0 0 550 350" focusable="false">
      <path class="cart-frame" d="M40 45h81l27 165 36 63h284"/>
      <path class="cart-bin" d="M126 76h380l-42 149H152z"/>
      <path class="cart-rim" d="M126 76h380"/>
      <path class="cart-grooves" d="M176 203h277M170 184h287"/>
      <circle class="cart-wheel" cx="219" cy="291" r="23"/><circle class="cart-wheel" cx="441" cy="291" r="23"/>
    </svg>
    <span class="cart-balls drop-contents"></span>
  </span>`;
}

function shopOrder(order) {
  const pool = order.pool.map((item, index) => `<button type="button" class="fruit-tile" data-item="${index}"
    aria-label="${order.label(item)} ${index + 1}" aria-pressed="false">${order.icon(item)}</button>`).join('');
  return `<header class="order">${order.heading}</header>
    <div class="count-grid">
      <div class="produce"><div class="supply">${pool}</div></div>
      <div class="basket-area">
        <div class="basket-window">
          <button type="button" id="drop-zone" class="drop-zone" aria-label="Put the selected item in the ${order.container}">
            ${order.container === 'cart' ? cart() : FruitArt.basket('', { contents: 'count-fruit drop-contents' })}
          </button>
          <span id="count-pop" class="count-pop" aria-hidden="true"></span>
        </div>
        <div class="basket-counter" role="status" aria-live="polite">
          <strong id="basket-number">0</strong><span id="basket-word">zero</span>
        </div>
      </div>
    </div>`;
}
