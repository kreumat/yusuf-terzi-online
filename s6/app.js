const friends = [
  ['Steve', 'steve', 'one'], ['Alex', 'alex', 'two'], ['Sonic', 'sonic', 'three'],
  ['Hello Kitty', 'hello-kitty', 'four'], ['Kuromi', 'kuromi', 'five'],
  ['Mickey Mouse', 'mickey-mouse', 'six'], ['Minnie Mouse', 'minnie-mouse', 'seven'],
  ['Cinnamoroll', 'cinnamoroll', 'eight'], ['My Melody', 'my-melody', 'nine'],
  ['Keroppi', 'keroppi', 'ten'],
];
const colours = [
  ['red', '#e5101a', 'Hello Kitty', 'bow'],
  ['blue', '#174cde', 'Sonic', 'quills'],
  ['green', '#a7c917', 'Keroppi', 'face'],
  ['orange', '#f47712', 'Alex', 'hair'],
  ['pink', '#f16e9f', 'My Melody', 'hood'],
];
const chapters = [
  ['friends', 'Meet our friends'], ['numbers', 'Friends turn into numbers'],
  ['numberQuiz', 'Number questions'], ['celebrate', 'Our friends are back'],
  ['fade', 'Colours are gone'], ['swatches', 'Choose a colour'],
  ['heads', 'What colour is it?'], ['restore', 'Colours are back'],
  ['papers', 'Worksheet time'],
];
const pages = [
  ['friends'], ['numbers'], ['transform', 10], ['help'],
  ['numberQuiz', 10], ['celebrate'], ['fade'], ['swatches', 5],
  ['heads', 5], ['restore'], ['papers'], ['worksheet'],
].flatMap(([kind, count = 1]) => Array.from({ length: count }, (_, index) => ({ kind, index, count })));

const app = document.querySelector('#app');
const next = document.querySelector('#next');
const back = document.querySelector('#back');
const progress = document.querySelector('#progress');
const menu = document.querySelector('#menu');
const dialog = document.querySelector('#chapters');
const effects = document.querySelector('#effects');
const revealed = new Set();
const solved = new Set();
let position = 0;
let restored = false;
let audioContext;

function friendImage(index) {
  const [name, file] = friends[index];
  const path = 'assets/characters/' + String(index + 1).padStart(2, '0') + '-' + file + '.png';
  return '<img class="character" src="' + path + '" alt="' + name + '" draggable="false">';
}

function group({ interactive = false, papers = false } = {}) {
  const cards = friends.map(([name], index) => {
    const art = friendImage(index);
    if (interactive) {
      return `<button class="friend" type="button" data-friend="${index}" aria-label="${name}" aria-pressed="${revealed.has(index)}">
        ${art}<span>${revealed.has(index) ? name : '&nbsp;'}</span></button>`;
    }
    return `<div class="friend">${art}${papers ? '<img class="paper" src="assets/worksheet-preview.png" alt="">' : ''}</div>`;
  });
  return '<div class="friends">' + cards.join('') + '</div>';
}

function numberOptions(index) {
  const choices = [index, (index + 3) % friends.length, (index + 7) % friends.length];
  const offset = index % choices.length;
  return [...choices.slice(offset), ...choices.slice(0, offset)].map(choice =>
    `<button type="button" class="choice" data-answer="${choice}">${friends[choice][2]}</button>`).join('');
}

function colourOptions(index, words) {
  const offset = (index * 2 + 1) % colours.length;
  return colours.map((_, order) => {
    const choice = (order + offset) % colours.length;
    const [word, tone] = colours[choice];
    return words
      ? `<button type="button" class="choice outlined" data-answer="${choice}" style="--tone:${tone}">${word}</button>`
      : `<button type="button" class="swatch" data-answer="${choice}" style="--tone:${tone}" aria-label="${word}"></button>`;
  }).join('');
}

function render() {
  const { kind, index, count } = pages[position];
  const done = solved.has(position);
  const quiz = ['numberQuiz', 'swatches', 'heads'].includes(kind);
  back.disabled = position === 0;
  next.disabled = position === pages.length - 1 || (quiz && !done);
  next.textContent = kind === 'restore' && !restored ? 'Bring back colours →' : 'Next →';
  progress.textContent = count > 1 ? `${index + 1} / ${count}` : '';
  let content;
  let theme = '';

  switch (kind) {
    case 'friends':
      content = '<h1>These are our friends!</h1>' + group({ interactive: true });
      break;
    case 'numbers':
      theme = 'announcement';
      content = '<h1>OH NO!<br>OUR FRIENDS TURN INTO NUMBERS!</h1>';
      break;
    case 'transform':
      content = `<h1>Our friends turn into numbers!</h1>
        <div class="morph" aria-label="${friends[index][0]} turns into ${index + 1}">
          <div class="morph-from">${friendImage(index)}</div><span class="arrow" aria-hidden="true">→</span>
          <div class="morph-to"><span class="giant">${index + 1}</span></div><span class="magic" aria-hidden="true">✦</span>
        </div>`;
      break;
    case 'help':
      theme = 'announcement help';
      content = '<h1>HELP OUR FRIENDS!<br>ANSWER THE QUESTIONS!</h1>';
      break;
    case 'numberQuiz':
      content = '<h1>What number is this?</h1>' + (done
        ? `<div class="morph rescue"><div class="morph-from"><span class="giant">${index + 1}</span></div>
          <span class="arrow" aria-hidden="true">→</span><div class="morph-to">${friendImage(index)}</div><span class="magic" aria-hidden="true">✦</span></div>
          <div class="correct" role="status">✓ ${friends[index][2]}</div>`
        : `<div class="number-prompt"><span class="giant">${index + 1}</span></div><div class="choices">${numberOptions(index)}</div>`);
      break;
    case 'celebrate':
      content = '<h1>Our friends are back!</h1>' + group() + '<button type="button" class="action" data-action="clap">👏 Clap!</button>';
      break;
    case 'fade':
      theme = 'drain';
      content = '<h1 class="warning">OH NO! COLOURS ARE GONE!</h1>' + group() + '<h2>NO COLOURS! EVERYONE, LET’S HELP OUR FRIENDS AGAIN!</h2>';
      break;
    case 'swatches': {
      const [word, tone] = colours[index];
      content = `<h1 class="colour-prompt ${done ? 'outlined' : ''}" style="--tone:${tone}">${word}</h1>
        <div class="choices colour-choices">${colourOptions(index, false)}</div>`;
      break;
    }
    case 'heads': {
      const [word, , name, part] = colours[index];
      const subject = part === 'face' || part === 'quills' ? name : `${name}’s ${part}`;
      content = `<h1>What colour is ${subject}?</h1>
        <img class="head" src="assets/${word}.png" alt="${name}’s ${part}">
        <div class="choices colour-choices">${colourOptions(index, true)}</div>`;
      break;
    }
    case 'restore':
      theme = restored ? 'restored' : 'colourless';
      content = `<h1>${restored ? 'COLOURS ARE BACK!' : 'Let’s bring back the colours!'}</h1>` + group();
      break;
    case 'papers':
      theme = 'papers';
      content = '<h1>Our friends have a worksheet!</h1>' + group({ papers: true });
      break;
    case 'worksheet':
      theme = 'announcement help';
      content = '<h1>HELP US AGAIN!<br>WORKSHEET TIME!</h1><img class="sheet-preview" src="assets/worksheet-preview.png" alt="Numbers and Colours worksheet">';
      break;
  }
  app.innerHTML = `<section class="scene ${theme}">${content}<div id="feedback" class="sr-only" aria-live="polite"></div></section>`;
  if (done && (kind === 'swatches' || kind === 'heads')) {
    app.querySelectorAll('[data-answer]').forEach(button => {
      const isAnswer = Number(button.dataset.answer) === index;
      button.disabled = true;
      button.classList.toggle('is-correct', isAnswer);
      if (isAnswer) button.insertAdjacentHTML('beforeend', '<span class="check" aria-label="Correct">✓</span>');
    });
  }
}

function goTo(target) {
  const left = pages[position].kind;
  effects.replaceChildren();
  position = Math.max(0, Math.min(target, pages.length - 1));
  if (pages[position].kind === 'restore' && left !== 'restore') restored = false;
  render();
}

function restoreColours() {
  if (restored) return;
  restored = true;
  render();
  burst(['✦', '●', '★']);
}

function burst(symbols, goodJob = false) {
  effects.replaceChildren();
  if (goodJob) effects.insertAdjacentHTML('beforeend', '<strong class="good-job" role="presentation">GOOD JOB!</strong>');
  for (let index = 0; index < 25; index++) {
    const piece = document.createElement('span');
    piece.className = 'particle';
    piece.textContent = symbols[index % symbols.length];
    piece.style.setProperty('--left', `${4 + Math.random() * 92}%`);
    piece.style.setProperty('--delay', `${Math.random() * 0.6}s`);
    piece.style.setProperty('--drift', `${Math.random() * 180 - 90}px`);
    piece.style.setProperty('--tone', colours[index % colours.length][1]);
    effects.append(piece);
  }
  clearTimeout(burst.timer);
  burst.timer = setTimeout(() => effects.replaceChildren(), 3000);
}

function applause() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    audioContext ??= new Context();
    void audioContext.resume().then(() => {
      const duration = 1.45;
      const buffer = audioContext.createBuffer(1, Math.floor(audioContext.sampleRate * duration), audioContext.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let clap = 0; clap < 30; clap++) {
        const start = Math.floor(Math.random() * (samples.length - 2800));
        for (let j = 0; j < 2800; j++) {
          const envelope = Math.exp(-j / 420) * Math.min(1, j / 24);
          samples[start + j] += (Math.random() * 2 - 1) * envelope * 0.18;
        }
      }
      const source = audioContext.createBufferSource();
      const filter = audioContext.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 3100;
      source.buffer = buffer;
      source.connect(filter).connect(audioContext.destination);
      source.start();
    }).catch(() => {});
  } catch {
    // The visual celebration also works without audio support.
  }
}

app.addEventListener('click', event => {
  const button = event.target.closest('button');
  const { kind, index } = pages[position];
  if (button?.dataset.friend !== undefined) {
    const friend = Number(button.dataset.friend);
    revealed.add(friend);
    button.querySelector('span').textContent = friends[friend][0];
    button.setAttribute('aria-pressed', 'true');
  } else if (button?.dataset.answer !== undefined && !solved.has(position)) {
    if (Number(button.dataset.answer) === index) {
      solved.add(position);
      render();
      document.querySelector('#feedback').textContent = 'Correct!';
    } else {
      button.classList.remove('wrong');
      void button.offsetWidth;
      button.classList.add('wrong');
      document.querySelector('#feedback').textContent = 'Try again.';
    }
  } else if (button?.dataset.action === 'clap') {
    burst(['👏', '★', '✦', '🎉'], true);
    applause();
  } else if (kind === 'restore') {
    restoreColours();
  } else if (['celebrate', 'papers'].includes(kind) && !button) {
    goTo(position + 1);
  }
});

next.addEventListener('click', () => {
  if (pages[position].kind === 'restore' && !restored) restoreColours();
  else goTo(position + 1);
});
back.addEventListener('click', () => goTo(position - 1));
menu.addEventListener('click', () => dialog.showModal());
document.querySelector('#chapter-list').innerHTML = chapters.map(([kind, label]) =>
  `<button type="button" data-chapter="${kind}">${label}</button>`).join('');
dialog.addEventListener('click', event => {
  const chapter = event.target.closest('[data-chapter]')?.dataset.chapter;
  if (!chapter) return;
  const start = pages.findIndex(page => page.kind === chapter);
  for (let index = start; index < pages.length && pages[index].kind === chapter; index++) solved.delete(index);
  if (chapter === 'friends') revealed.clear();
  if (chapter === 'restore') restored = false;
  dialog.close();
  goTo(start);
});
const fullscreen = document.querySelector('#fullscreen');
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
  fullscreen.textContent = document.fullscreenElement ? '⛶ Exit full screen' : '⛶ Full screen';
});
document.addEventListener('keydown', event => {
  if (dialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowRight' && !next.disabled) next.click();
  if (event.key === 'ArrowLeft' && !back.disabled) back.click();
});
render();
