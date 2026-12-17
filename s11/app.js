'use strict';

const stage = document.querySelector('#stage');
const back = document.querySelector('#back');
const next = document.querySelector('#next');
const progress = document.querySelector('#progress');
const dialog = document.querySelector('#chapters');
const fullscreen = document.querySelector('#fullscreen');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const reviewColours = Object.keys(colours);
let page = 'colour-review';
let reviewIndex = 0;
let sport = 'basketball';
let player = friends[0][0];
let round = 0;
let hits = 0;
let command = 0;
let phase = 0;
let busy = false;

const completeRound = () => hits === rounds[round][1];
const commandEnd = () => commands[command][2] ? 2 : 1;

function updateControls() {
  back.disabled = busy || (page === 'colour-review' && reviewIndex === 0);
  next.disabled = busy || ['courts', 'players', 'colours'].includes(page) || (page === 'play' && !completeRound());
  next.textContent = page === 'commands' && phase < commandEnd()
    ? commands[command][2] && phase === 0 ? 'Play action' : 'Show words'
    : 'Next';
  progress.textContent = ['courts', 'players', 'play'].includes(page) ? `${round + 1} / ${rounds.length}`
    : page === 'commands' ? `${command + 1} / ${commands.length}` : '';
  stage.querySelectorAll('[data-ball]').forEach(button => {
    button.setAttribute('aria-disabled', String(busy || completeRound()));
  });
}

function openPage(destination) {
  page = destination;
  const views = {
    'colour-review': () => colourReviewCard(reviewColours[reviewIndex]),
    'colour-summary': colourCards,
    home: () => '<h1>Let’s play sports!</h1>' + friendCards(),
    courts: courtChoices,
    players: () => `<div class="court-background">${courtImage(sport)}</div>
      <h1>Choose a friend</h1>${friendCards(true)}`,
    play: () => playCourt(sport, player, round, hits),
    commands: () => commandCard(command, phase),
    'worksheet-front': () => worksheetPage('front', 'Read. Look. Write.'),
    'worksheet-back': () => worksheetPage('back', 'Look at the colour words and colour the picture.'),
    colours: colourCards,
  };
  stage.className = `scene scene-${page}`;
  stage.innerHTML = views[page]();
  updateControls();
}

function worksheetPage(side, description) {
  return `<img class="worksheet" src="assets/worksheet/${side}.webp" alt="${description}" draggable="false">`;
}

function moveForward() {
  if (next.disabled) return;
  switch (page) {
    case 'colour-review':
      if (reviewIndex < reviewColours.length - 1) {
        reviewIndex += 1;
        openPage('colour-review');
      } else {
        openPage('colour-summary');
      }
      break;
    case 'colour-summary': openPage('home'); break;
    case 'home': openPage('courts'); break;
    case 'play':
      command = phase = 0;
      openPage('commands');
      break;
    case 'commands':
      if (phase < commandEnd()) {
        phase += 1;
        const card = stage.querySelector('[data-command]');
        if (phase === commandEnd()) {
          card.querySelector('.command-phrase').textContent = commands[command][1];
          card.setAttribute('aria-label', 'Next command');
        } else {
          card.classList.add('demo-started', 'action-running');
          card.setAttribute('aria-label', 'Show the command');
          traceCat(stage);
        }
        updateControls();
      } else if (command < commands.length - 1) {
        command += 1;
        phase = 0;
        openPage('commands');
      } else {
        openPage('worksheet-front');
      }
      break;
    case 'worksheet-front': openPage('worksheet-back'); break;
    case 'worksheet-back': openPage('colours'); break;
  }
}

function moveBack() {
  if (back.disabled) return;
  switch (page) {
    case 'colour-review':
      reviewIndex -= 1;
      openPage('colour-review');
      break;
    case 'colour-summary':
      reviewIndex = reviewColours.length - 1;
      openPage('colour-review');
      break;
    case 'home': openPage('colour-summary'); break;
    case 'courts': openPage('home'); break;
    case 'players': openPage('courts'); break;
    case 'play': openPage('players'); break;
    case 'commands':
      if (phase > 0) {
        phase -= 1;
      } else if (command > 0) {
        command -= 1;
        phase = commandEnd();
      } else {
        openPage(completeRound() ? 'play' : 'courts');
        return;
      }
      openPage('commands');
      break;
    case 'worksheet-front':
      command = commands.length - 1;
      phase = commandEnd();
      openPage('commands');
      break;
    case 'worksheet-back': openPage('worksheet-front'); break;
    case 'colours': openPage('worksheet-back'); break;
  }
}

async function chooseCourt(button) {
  if (busy) return;
  sport = button.dataset.court;
  busy = true;
  updateControls();
  const frame = stage.getBoundingClientRect();
  const tile = button.getBoundingClientRect();
  const scale = Math.max(frame.width / tile.width, frame.height / tile.height);
  if (!reducedMotion.matches) {
    button.classList.add('zooming');
    const x = frame.left + frame.width / 2 - (tile.left + tile.width / 2);
    const y = frame.top + frame.height / 2 - (tile.top + tile.height / 2);
    await button.animate([
      { transform: 'none' },
      { transform: `translate(${x}px,${y}px) scale(${scale * 1.14})` },
    ], { duration: 540, easing: 'cubic-bezier(.25,.75,.23,1)', fill: 'forwards' }).finished;
  }
  busy = false;
  openPage('players');
}

async function takeShot(button) {
  if (busy || completeRound()) return;
  const [colour, target] = rounds[round];
  const ball = button.querySelector('.ball');
  if (button.dataset.ball !== colour) {
    if (!reducedMotion.matches) ball.animate([{ transform: 'none' }, { transform: 'translateX(-9px)' },
      { transform: 'translateX(9px)' }, { transform: 'none' }], 335);
    button.classList.remove('incorrect');
    void button.offsetWidth;
    button.classList.add('incorrect');
    return;
  }
  busy = true;
  stage.querySelector('.score').textContent = '';
  updateControls();
  const a = ball.getBoundingClientRect();
  const b = stage.querySelector('.target').getBoundingClientRect();
  const field = stage.querySelector('.field').getBoundingClientRect();
  const athlete = stage.querySelector('.court-player');
  const c = athlete.getBoundingClientRect();
  const flying = ball.cloneNode();
  flying.classList.add('flying-ball');
  flying.style.setProperty('--tone', colours[colour]);
  Object.assign(flying.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.append(flying);
  const x = b.x - a.left - a.width / 2;
  const y = b.y - a.top - a.height / 2;
  const launchX = c.left + c.width * .68 - a.left - a.width / 2;
  const launchY = c.top + c.height * (sport === 'basketball' ? .42 : .91) - a.top - a.height / 2;
  const launch = { transform: `translate(${launchX}px,${launchY}px) scale(1.09)`, offset: .22 };
  const length = sport === 'basketball' ? 1180 : 1030;
  if (!reducedMotion.matches) {
    athlete.animate([
      { transform: 'none' },
      { transform: 'translate(5px, -8px) rotate(-3deg)' },
      { transform: 'none' },
    ], { delay: length * .15, duration: 280, easing: 'ease-in-out' });
  }
  const frames = sport === 'basketball' ? [
    { transform: 'none', offset: 0 },
    launch,
    { transform: `translate(${(launchX + x) / 2}px,${y - field.height * .24}px) rotate(240deg) scale(1.18)`, offset: .57 },
    { transform: `translate(${x}px,${y}px) rotate(375deg) scale(.74)`, opacity: 1, offset: .82 },
    { transform: `translate(${x}px,${y + field.height * .14}px) rotate(420deg) scale(.62)`, opacity: 0, offset: 1 },
  ] : [
    { transform: 'none', offset: 0 },
    launch,
    { transform: `translate(${(launchX + x) / 2}px,${(launchY + y) / 2 - field.height * .12}px) rotate(205deg) scale(1.14)`, offset: .61 },
    { transform: `translate(${x}px,${y}px) rotate(340deg) scale(.82)`, opacity: 1, offset: .86 },
    { transform: `translate(${x + field.width * .025}px,${y - field.height * .025}px) rotate(370deg) scale(.65)`, opacity: 0, offset: 1 },
  ];
  await flying.animate(frames, { duration: reducedMotion.matches ? 0 : length, easing: 'ease-out' }).finished;
  flying.remove();
  hits += 1;
  const score = stage.querySelector('.score');
  score.textContent = `${hits} (${numbers[hits].toUpperCase()})`;
  score.classList.remove('scored');
  void score.offsetWidth;
  score.classList.add('scored');
  stage.querySelector('#tally').textContent = `${hits} / ${target}`;
  if (completeRound() && round < rounds.length - 1) {
    await new Promise(resolve => setTimeout(resolve, 1400));
    round += 1;
    hits = 0;
    busy = false;
    openPage('courts');
    return;
  }
  busy = false;
  updateControls();
}

stage.addEventListener('click', event => {
  if (page === 'colour-summary') {
    moveForward();
    return;
  }
  const button = event.target.closest('button');
  if (!button || busy) return;
  if (button.dataset.court) chooseCourt(button);
  if (button.dataset.player) {
    player = button.dataset.player;
    openPage('play');
  }
  if (button.dataset.ball) takeShot(button);
  if (button.hasAttribute('data-review-colour')) {
    moveForward();
    stage.querySelector('[data-review-colour]')?.focus({ preventScroll: true });
  }
  if (button.hasAttribute('data-command')) moveForward();
});
next.addEventListener('click', moveForward);
back.addEventListener('click', moveBack);

document.querySelector('#menu').addEventListener('click', () => {
  if (!busy && !dialog.open) dialog.showModal();
});
document.querySelector('#chapter-list').innerHTML = chapters.map(([id, title]) =>
  `<button class="button" type="button" data-chapter="${id}">${title}</button>`).join('');
dialog.addEventListener('click', event => {
  const button = event.target.closest('[data-chapter]');
  if (!button) return;
  dialog.close();
  if (button.dataset.chapter === 'commands') command = phase = 0;
  openPage(button.dataset.chapter);
});

fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.addEventListener('click', async () => {
  if (busy) return;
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
  if (event.key === 'ArrowLeft') moveBack();
  if (event.key === 'ArrowRight') moveForward();
});

openPage('colour-review');
