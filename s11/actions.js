'use strict';

const catOutline = 'M36 127 C35 111 40 94 51 84 L44 48 Q43 39 52 43 L75 59 Q92 52 109 59 L133 42 Q141 37 140 47 L136 85 Q153 99 151 122 Q149 143 125 151 Q106 157 87 154 Q58 154 46 145 Q39 140 36 127 Z';
const catFace = 'M75 102 h1 M111 102 h1 M89 113 Q94 118 99 113 M94 118 v4 M94 122 q-6 8 -11 2 M94 122 q6 8 11 2 M64 119 l-18 -5 M64 129 l-17 5 M120 119 l18 -5 M120 129 l17 5';

function pencilIcon() {
  return `<svg class="pencil" viewBox="0 0 122 32" aria-hidden="true">
    <path d="M1 16 18 4h86v24H18Z" fill="#ffcd47" stroke="#433d37" stroke-width="2"/>
    <path d="m1 16 17-12v24Z" fill="#e8b487" stroke="#433d37" stroke-width="2"/>
    <path d="m2 16 6-4v8Z" fill="#433d37"/>
    <path d="M23 12h78m-78 8h78" stroke="#e89623" stroke-width="3"/>
    <rect x="101" y="4" width="19" height="24" rx="4" fill="#f886aa" stroke="#433d37" stroke-width="2"/>
  </svg>`;
}

function actionAnimation(id) {
  if (id === 'pass') {
    return `<div class="demo pass-demo" aria-hidden="true">
      <div class="giver">${friendImage('steve')}</div><div class="receiver">${friendImage('alex')}</div>
      <div class="pass-pencil">${pencilIcon()}</div>
    </div>`;
  }
  return `<div class="demo paper-demo ${id === 'draw' ? 'draw-demo' : 'colour-demo'}" aria-hidden="true">
    <svg class="cat-paper" viewBox="10 20 170 145">
      <defs><clipPath id="cat-fill"><path d="${catOutline}"/></clipPath></defs>
      <g clip-path="url(#cat-fill)">
        <path class="orange-fill" d="M32 161 155 42 M32 142 143 35 M50 170 161 65 M69 173 166 83 M88 171 168 99 M25 123 124 34 M105 171 170 107"/>
      </g>
      <path class="cat-line" d="${catOutline}"/>
      <path class="cat-face" d="${catFace}"/>
    </svg>
    <div class="drawing-pencil">${pencilIcon()}</div>
  </div>`;
}

function commandCard(index, phase) {
  const [id, phrase, animated] = commands[index];
  const reveal = phase >= (animated ? 2 : 1);
  const hint = reveal ? 'Next command' : animated && phase === 0 ? 'Play the action' : 'Show the command';
  return `<button class="command-card ${animated ? 'has-demo' : ''} ${phase > 0 ? 'demo-started' : ''}"
      type="button" data-command aria-label="${hint}">
    <span class="command-art">
      <img src="assets/commands/${id}.webp" alt="" draggable="false">
      ${animated ? actionAnimation(id) : ''}
    </span>
    <span class="command-phrase" aria-live="polite">${reveal ? phrase : ''}</span>
  </button>`;
}

function traceCat(stage) {
  const outline = stage.querySelector('.draw-demo .cat-line');
  if (!outline || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const pencil = stage.querySelector('.draw-demo .drawing-pencil');
  const paper = outline.ownerSVGElement;
  const duration = 1500;
  const start = performance.now();
  const length = outline.getTotalLength();
  outline.style.strokeDasharray = length;
  function draw(now) {
    if (!outline.isConnected) return;
    const progress = Math.min(1, (now - start) / duration);
    outline.style.strokeDashoffset = length * (1 - progress);
    const point = outline.getPointAtLength(length * progress);
    const local = point.matrixTransform(paper.getScreenCTM());
    const bounds = pencil.offsetParent.getBoundingClientRect();
    pencil.style.left = `${local.x - bounds.left}px`;
    pencil.style.top = `${local.y - bounds.top}px`;
    if (progress < 1) requestAnimationFrame(draw);
    else pencil.classList.add('done');
  }
  draw(start);
}
