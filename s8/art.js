'use strict';

const FruitArt = (() => {
  const fruit = {
    apple: { plural: 'apples', tone: '#e63841',
      shape: 'M50 30 C32 17 13 28 12 49 C10 73 27 93 39 91 C45 90 48 86 51 87 C56 87 57 92 65 91 C80 89 92 67 89 48 C87 28 69 22 50 30 Z',
      gloss: 'M23 48 C26 37 35 33 41 34',
      leaf: 'M51 29 C47 19 50 11 53 7 M54 23 C56 10 67 8 77 11 C75 20 65 25 54 23 Z' },
    banana: { plural: 'bananas', tone: '#f4c02d',
      shape: 'M79 16 L89 18 C93 37 87 61 69 77 C51 92 25 92 15 80 C12 77 14 72 20 72 C44 71 64 54 72 34 L76 24 Z',
      gloss: 'M25 80 C52 80 76 60 83 31',
      leaf: 'M77 24 L80 14 L87 15 L89 19 M15 79 L20 82' },
    orange: { plural: 'oranges', tone: '#f68c22',
      shape: 'M50 22 C73 22 90 39 91 59 C92 80 75 94 52 95 C29 96 11 81 10 61 C9 40 26 22 50 22 Z',
      gloss: 'M22 55 C24 43 32 36 40 33',
      leaf: 'M49 25 L50 15 M51 19 C54 8 67 6 75 11 C69 19 60 23 51 19 Z' },
  };
  const cache = new Map();

  function image(type, colour = fruit[type].tone) {
    const key = type + colour;
    if (!cache.has(key)) {
      const drawing = document.createElement('canvas');
      drawing.width = drawing.height = 144;
      const ctx = drawing.getContext('2d');
      ctx.scale(1.44, 1.44);
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.strokeStyle = '#26362e';
      ctx.lineWidth = 3;
      ctx.fillStyle = '#72a34c';
      ctx.fill(new Path2D(fruit[type].leaf));
      ctx.stroke(new Path2D(fruit[type].leaf));
      const fill = ctx.createLinearGradient(12, 14, 88, 93);
      fill.addColorStop(0, colour);
      fill.addColorStop(.57, colour);
      fill.addColorStop(1, colour === '#ffffff' ? '#e1e7ef' : colour + 'da');
      ctx.fillStyle = fill;
      ctx.fill(new Path2D(fruit[type].shape));
      ctx.stroke(new Path2D(fruit[type].shape));
      ctx.strokeStyle = colour === '#ffffff' ? '#d3dce5' : '#ffffff95';
      ctx.lineWidth = 4.5;
      ctx.stroke(new Path2D(fruit[type].gloss));
      if (type === 'orange') {
        ctx.fillStyle = colour === '#ffffff' ? '#a3b0bc' : '#26362e50';
        for (const [x, y] of [[74,70], [67,78], [79,63], [70,62], [58,84]]) {
          ctx.beginPath();
          ctx.arc(x, y, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      cache.set(key, drawing.toDataURL());
    }
    return cache.get(key);
  }

  function icon(type, tone) {
    return '<img class="fruit" src="' + image(type, tone) + '" alt="" draggable="false">';
  }

  function basket(icons = '', { compact = false, contents = '' } = {}) {
    return `<span class="basket ${compact ? 'basket-mini' : ''}">
      <span class="handle" aria-hidden="true"></span><span class="basket-bowl" aria-hidden="true"></span>
      <span class="basket-fruit ${contents}" aria-hidden="true">${icons}</span>
      <span class="basket-rim" aria-hidden="true"></span>
    </span>`;
  }

  return { fruit, icon, basket };
})();
