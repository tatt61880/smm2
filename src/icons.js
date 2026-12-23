(function () {
  'use strict';

  const dialog = document.getElementById('icon-animation');
  const canvas = dialog.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!dialog.showModal || !ctx) return;

  function ease(t) {
    const u = Math.max(0, Math.min(t, 1));
    return u * u * (3 - 2 * u);
  }
  const mix = (a, b, t) => a + (b - a) * t;

  function attach(selector, scene) {
    const button = document.querySelector(selector);
    const image = button.querySelector('img');
    if (image.naturalWidth) button.disabled = false;
    else
      image.addEventListener(
        'load',
        () => {
          button.disabled = false;
        },
        { once: true },
      );
    button.addEventListener('click', (event) => play(scene, image, event.detail > 0));
  }

  function play(scene, image, pointer) {
    if (dialog.open) return;
    const rect = image.getBoundingClientRect();
    const controller = new AbortController();
    const { signal } = controller;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const { scrollX, scrollY } = window;

    dialog.classList.toggle('from-pointer', pointer);
    dialog.showModal();
    const { clientWidth: w, clientHeight: h } = canvas;
    const density = Math.min(devicePixelRatio, 3, 2880 / Math.max(w, h));
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    const scale = Math.min(w / scene.width, h / scene.height, 720 / scene.height);
    image.style.visibility = 'hidden';
    dialog.addEventListener('click', stop, { signal });
    dialog.addEventListener('cancel', stop, { signal });
    dialog.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Tab') stop();
      },
      { signal },
    );
    motion.addEventListener('change', stop, { signal });
    document.addEventListener('visibilitychange', stop, { signal });
    window.addEventListener(
      'scroll',
      () => {
        if (window.scrollX !== scrollX || window.scrollY !== scrollY) stop();
      },
      { signal },
    );
    for (const type of ['resize', 'orientationchange', 'pagehide']) window.addEventListener(type, stop, { signal });
    let timer;
    let frame;
    const start = performance.now();
    tick(start);

    function tick(now) {
      const t = motion.matches ? scene.still : Math.max(0, (now - start) / 1000);
      if (t >= scene.duration) return stop();
      const amount = ease(Math.min(t, scene.duration - t) / 0.5);
      const zoom = mix(rect.width / image.naturalWidth, scale, amount);
      dialog.style.backgroundColor = `rgb(255 255 255 / ${amount})`;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(density, density);
      ctx.translate(mix(rect.left + rect.width / 2, w / 2, amount), mix(rect.top + rect.height / 2, h / 2, amount));
      ctx.scale(zoom, zoom);
      scene.draw(t, amount, image);
      ctx.restore();
      if (motion.matches) timer = setTimeout(stop, 1800);
      else frame = requestAnimationFrame(tick);
    }

    function stop() {
      controller.abort();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      image.style.removeProperty('visibility');
      dialog.close();
      canvas.width = 0;
    }
  }

  // アイコンの5×7ドットを1行5ビットで表し、文字ごとに動かす。
  const glyphs = {
    S: [14, 17, 16, 14, 1, 17, 14],
    M: [17, 27, 21, 21, 17, 17, 17],
    2: [14, 17, 1, 2, 4, 8, 31],
  };

  function letter(key, x, y, color, amount) {
    ctx.fillStyle = color;
    ctx.beginPath();
    glyphs[key].forEach((row, i) => {
      for (let j = 0; j < 5; j++) {
        if (row & (16 >> j)) ctx.rect(x + 8 * j, y + 8 * i, 8, 8);
      }
    });
    ctx.fill();
    if (amount < 1) {
      ctx.fillStyle = `rgb(0 0 0 / ${1 - amount})`;
      ctx.fill();
    }
  }

  function landing(time) {
    if (time < 0 || time > 0.25) return 0;
    return Math.sin((time * Math.PI) / 0.25);
  }

  function drawLogo(t, amount, image) {
    if (!amount) return ctx.drawImage(image, -76, -76);
    // 2段の文字が重ならないよう、左右に開いてから上段を下ろす。
    const progress = Math.min(t, 4.15 - t);
    const spread = ease((progress - 0.18) / 0.46);
    const lower = ease((progress - 0.46) / 0.34);
    const first = landing(t - 1.45);
    const second = landing(t - 2.16);
    letter('S', mix(-61, -116, spread), mix(-54, 34, lower), '#0a879d', spread);
    letter('M', mix(-13, -60, spread), mix(-54, 34, lower) + 5 * second, '#234990', spread);
    letter('M', mix(-29, -4, spread), mix(2, 34, spread) + 5 * first, '#234990', spread);

    // 右のM、左のM、元の位置の順。着地した瞬間はMと一緒に少し沈む。
    const jumps = [
      [0.85, 1.45, 56, 34, -4, -22, 60],
      [1.56, 2.16, -4, -22, -60, -22, 60],
      [2.27, 3.08, -60, -22, 56, 34, 92],
    ];
    let x = mix(19, 56, spread);
    let y = mix(2, 34, spread);
    for (const [start, end, ax, ay, bx, by, height] of jumps) {
      if (t < start || t > 3.08) break;
      const u = Math.min(1, (t - start) / (end - start));
      x = mix(ax, bx, u);
      y = mix(ay, by, u) - 4 * height * u * (1 - u);
    }
    letter('2', x, y + 5 * (first + second), '#db5a11', spread);

    for (const [center, impact] of [
      [16, first],
      [-40, second],
      [76, landing(t - 3.08)],
    ]) {
      if (!impact) continue;
      ctx.fillStyle = '#ffb10b';
      const rise = center === 76 ? 84 : 29;
      for (const side of [-1, 1]) {
        const dx = side * (25 + impact * 4);
        ctx.fillRect(center + dx - 3, rise - 11 * impact, 6 * impact, 6 * impact);
        ctx.fillRect(center + dx - 2, rise + 7 * impact, 4 * impact, 4 * impact);
      }
    }
  }

  attach('#logo', { width: 264, height: 216, duration: 4.15, still: 2.24, draw: drawLogo });
})();
