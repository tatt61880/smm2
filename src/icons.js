(function () {
  'use strict';

  const dialog = document.getElementById('icon-animation');
  const defaultLabel = dialog.getAttribute('aria-label');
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
    dialog.setAttribute('aria-label', scene.label ?? defaultLabel);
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

  // 原画の上端で見切れている緑の子。水色の子の6分の1の体積で、原画の視点から投影する。
  function jumper(lift) {
    const unit = 102 / Math.cbrt(36);
    const diagonal = unit * Math.SQRT1_2;
    function point(a, b, z = 0.5) {
      const f = 980 / (980 - diagonal * (z - a));
      return [214.5 + diagonal * (a + z) * f, 65 + (-22 - lift + unit * (b - 1)) * f];
    }
    function face(color, ...points) {
      ctx.beginPath();
      for (const p of points) ctx.lineTo(...point(...p));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.stroke();
    }
    const ink = '#004e00';
    const side = '#03ad03';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    face(side, [-1.5, 0], [-0.5, 0], [-0.5, 0, -0.5], [-1.5, 0, -0.5]);
    face(side, [0.5, 0], [1.5, 0], [1.5, 0, -0.5], [0.5, 0, -0.5]);
    face(side, [-0.5, 1], [0.5, 1], [0.5, 1, -0.5], [-0.5, 1, -0.5]);
    face('#918845', [0.5, 0], [0.5, 0, 0.16], [0.92, 1, 0.16], [0.92, 1]);
    face(side, [-0.5, 0], [-0.5, 1], [-0.5, 1, -0.5], [-0.5, 0, -0.5]);
    face('#ffff8a', [-0.5, 0], [-0.5, 0, 0.16], [-0.92, 1, 0.16], [-0.92, 1]);
    face(side, [-1.5, -1], [-1.5, 0], [-1.5, 0, -0.5], [-1.5, -1, -0.5]);
    face('#04bd04', [-1.5, -1], [1.5, -1], [1.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1], [-0.5, 0], [-1.5, 0]);
    ctx.lineWidth = 0.45;
    face('#bbbb5d', [-1.5, -0.79], [-1.5, -0.4], [-1.5, -0.4, 0.18], [-1.5, -0.79, 0.18]);
    for (const a of [-0.5, 0.1]) face('#bbbb5d', [a, 1, 0.72], [a + 0.4, 1, 0.72], [a + 0.4, 0.5, 0.72], [a, 0.5, 0.72]);
    for (const a of [-0.79, 0.79]) face(ink, [a - 0.085, -0.74], [a + 0.085, -0.74], [a + 0.085, -0.37], [a - 0.085, -0.37]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(...point(-0.24, -0.24));
    ctx.quadraticCurveTo(...point(0, -0.01), ...point(0.24, -0.24));
    ctx.stroke();
  }

  const makerId = 'VX4-FJ9-JDF';
  const makerIdGroups = makerId.split('-');
  const interval = 0.86;

  function codeBlock(elapsed) {
    const hit = Math.floor(elapsed / interval);
    const age = elapsed - hit * interval;
    const impact = hit >= 0 && hit < 3 ? landing(age) : 0;
    ctx.save();
    ctx.translate(214, -158 - 18 * impact);
    ctx.fillStyle = '#8d4609';
    ctx.fillRect(-53, -42, 106, 84);
    ctx.fillStyle = '#e0800a';
    ctx.fillRect(-48, -37, 96, 74);
    ctx.fillStyle = '#fff4b5';
    ctx.fillRect(-48, -37, 92, 67);
    ctx.fillStyle = '#ffca35';
    ctx.fillRect(-43, -31, 87, 61);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#905413';
      ctx.fillRect((i - 1) * 25 - 9, -9, 18, 18);
      ctx.fillStyle = i <= hit ? '#ffffff' : '#e0800a';
      ctx.fillRect((i - 1) * 25 - 6, -6, 12, 12);
    }
    ctx.restore();
    ctx.font = 'bold 54px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const x = 214 + (i - 1) * 164;
      ctx.fillStyle = '#234990';
      if (i > 0) ctx.fillRect(x - 91, -276, 18, 6);
      if (hit < i) {
        for (const dx of [-34, 0, 34]) ctx.fillRect(x + dx - 12, -255, 24, 6);
        continue;
      }
      const amount = ease((elapsed - i * interval) / 0.31);
      ctx.save();
      ctx.translate(mix(214, x, amount), mix(-206, -270, amount) - 92 * amount * (1 - amount));
      ctx.scale(amount, amount);
      ctx.fillText(makerIdGroups[i], 0, 0);
      ctx.restore();
    }
  }

  function drawAuthor(t, amount, image) {
    const reveal = ease((Math.min(t, 4.65 - t) - 0.25) / 0.36);
    ctx.translate(-200 - 14 * amount, -200 + 165 * amount);
    if (!reveal) return ctx.drawImage(image, 0, 0);
    const elapsed = t - 1.03;
    let lift = 0;
    for (let i = 0; i < 3; i++) {
      const u = (elapsed - interval * i) / 0.33;
      if (Math.abs(u) < 1) lift = 89 * (1 - u * u);
    }
    ctx.globalAlpha = reveal;
    jumper(lift);
    codeBlock(elapsed);
    // 足元に残る緑色の画素を除き、水色の子の頭の縁を手前に描き直す。
    ctx.globalAlpha = 1;
    ctx.drawImage(image, 0, 43, 400, 357, 0, 43, 400, 357);
    ctx.fillStyle = '#04bebe';
    ctx.fillRect(188, 43, 59, 4);
    ctx.strokeStyle = '#2560a4';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(188, 43.5);
    ctx.lineTo(247, 44.8);
    ctx.stroke();
    if (reveal < 1) {
      ctx.globalAlpha = 1 - reveal;
      ctx.drawImage(image, 0, 0);
    }
  }

  attach('.profile-icon', { label: `Tatt's Maker ID: ${makerId}`, width: 550, height: 770, duration: 4.65, still: 3.58, draw: drawAuthor });
})();
