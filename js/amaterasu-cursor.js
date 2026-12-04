/* =================================================================
   AMATERASU NO CURSOR
   A kunai pega fogo negro enquanto o cursor está na área do Sharingan.
   - Chamas: shader WebGL (fbm com domain warp) numa janela que segue o cursor
   - Brasas e fumaça: canvas 2D em tela cheia (#cursorFire)
   - Sinaliza a área com .eye-wrap.burning (o Sharingan chora sangue)
   ================================================================= */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;

  const zone = document.querySelector('.eye-wrap');
  const label = zone && zone.querySelector('.eye-label');
  if (!zone) return;

  /* ---------- janela WebGL das chamas ---------- */
  const FW = 220, FH = 280;        // tamanho em px CSS
  const AX = 90, AY = 200;         // posição da ponta da kunai dentro da janela (a partir do topo-esquerdo)
  const DPR = Math.min(devicePixelRatio, 2);
  const gc = document.createElement('canvas');
  gc.id = 'fireGL';
  gc.style.cssText = `position:fixed;left:0;top:0;width:${FW}px;height:${FH}px;z-index:251;pointer-events:none;will-change:transform;display:none`;
  gc.width = FW * DPR; gc.height = FH * DPR;
  document.body.appendChild(gc);
  const gl = gc.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return;

  const VS = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
  const FS = `
    precision highp float;
    uniform vec2 uA, uB, uVel, uSize;
    uniform float uT, uHeat, uDPR;
    float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
    float n2(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
      return mix(mix(h(i),h(i+vec2(1,0)),u.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x), u.y); }
    float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<6;i++){ v+=a*n2(p); p=p*2.02+vec2(3.1,1.7); a*=.5; } return v; }
    void main(){
      vec2 p = gl_FragCoord.xy / uDPR;                 // px CSS, y para cima
      // ponto mais próximo da kunai (ponta -> argola)
      vec2 ab = uB - uA;
      float k = clamp(dot(p - uA, ab) / dot(ab, ab), 0., 1.);
      vec2 c = uA + ab * k;
      vec2 v = p - c;
      float up = max(v.y, 0.);
      // vento: chamas inclinam contra o movimento, mais quanto mais alto
      v.x += uVel.x * up * .05;
      v.y += uVel.y * up * .02;
      // balanço natural
      v.x += (fbm(vec2(p.y*.025 - uT*1.1, uT*.35)) - .5) * up * .55;
      // chamas sobem: distância comprimida para cima
      vec2 vv = vec2(v.x, v.y > 0. ? v.y * .3 : v.y * 1.5);
      float d = length(vv);
      // turbulência subindo (domain warp)
      vec2 q = vec2(p.x * .06, p.y * .042 - uT * 3.4);
      float w = fbm(q * .65 + vec2(0., uT * .5));
      float n = fbm(q + w * 1.8);
      float n3 = fbm(q * 2.3 + w + 9.);
      float R = 20. * uHeat * (.85 + .3 * sin(k * 3.1416));
      float f = 1. - d / max(R * (.5 + 1.15 * n), .001);
      f += (n3 - .5) * .45;
      // línguas que se soltam no topo
      float tongue = smoothstep(.62, .8, fbm(vec2(p.x*.09, p.y*.05 - uT*4.2))) * smoothstep(0., 18., up) * smoothstep(85., 30., up) * smoothstep(40., 8., abs(v.x));
      f = max(f, tongue * .35 * uHeat);

      float edge = smoothstep(0., .1, f);
      float core = smoothstep(.1, .5, f);
      vec3 rim = mix(vec3(1., .06, .22), vec3(.5, .0, .78), clamp(n3 * 1.3 - .2, 0., 1.));
      vec3 col = mix(rim * 1.35, vec3(.015, 0., .012), core);
      // veios incandescentes dentro do fogo negro
      col += vec3(.45, 0., .08) * core * (1. - smoothstep(.55, .95, f)) * smoothstep(.6, .85, n3);
      float a = edge;
      vec3 pre = col * a;
      // brilho de calor ao redor
      float glow = exp(-d / 20.) * .45 * uHeat * (.7 + .3 * n);
      pre += rim * glow * (1. - a) * .9;
      a = max(a, glow * .55);
      // borda da janela
      float m = smoothstep(0., 24., p.x) * smoothstep(uSize.x, uSize.x - 24., p.x) * smoothstep(uSize.y, uSize.y - 24., p.y) * smoothstep(0., 12., p.y);
      gl_FragColor = vec4(pre * m, a * m);
    }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const uA = U('uA'), uB = U('uB'), uVel = U('uVel'), uSize = U('uSize'), uT = U('uT'), uHeat = U('uHeat'), uDPR = U('uDPR');
  gl.viewport(0, 0, gc.width, gc.height);
  // kunai no espaço GL (y para cima): ponta (hotspot 2,2) -> argola (~22,22)
  gl.uniform2f(uA, AX + 2, FH - AY - 2);
  gl.uniform2f(uB, AX + 21, FH - AY - 21);
  gl.uniform2f(uSize, FW, FH);
  gl.uniform1f(uDPR, DPR);

  /* ---------- brasas e fumaça (2D) ---------- */
  const cv = document.getElementById('cursorFire'), ctx = cv.getContext('2d');
  const size = () => { cv.width = innerWidth * DPR; cv.height = innerHeight * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); };
  size(); addEventListener('resize', size);
  const sparks = [], smoke = [];

  /* ---------- estado ---------- */
  let px = -999, py = -999, lx = -999, ly = -999, svx = 0, svy = 0, inside = false, heat = 0, running = false;
  const t0 = performance.now();
  let lastT = 0;

  const check = () => {
    const r = zone.getBoundingClientRect();
    // em telas de celular/tablet (até 900 px) o fogo fica desligado
    setInside(innerWidth > 900 && px >= r.left && px <= r.right && py >= r.top && py <= r.bottom);
  };
  addEventListener('resize', check);
  function setInside(v) {
    if (v === inside) return;
    inside = v;
    zone.classList.toggle('burning', v);
    if (label) label.textContent = v ? '天照 · Amaterasu · o Sharingan sangra' : '写輪眼 · Sharingan · entre com o cursor';
    if (v && !running) { running = true; gc.style.display = 'block'; requestAnimationFrame(loop); }
  }
  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; check(); }, { passive: true });
  addEventListener('scroll', check, { passive: true });
  document.addEventListener('pointerleave', () => setInside(false));

  function loop(now) {
    const t = (now - t0) / 1000, dt = Math.min(.1, Math.max(0, t - lastT)); lastT = t;
    heat += ((inside ? 1 : 0) - heat) * Math.min(1, dt * (inside ? 4.5 : 3));

    // velocidade suavizada (para inclinar as chamas)
    if (lx > -999) { svx += ((px - lx) - svx) * .2; svy += ((py - ly) - svy) * .2; }
    lx = px; ly = py;
    svx = Math.max(-30, Math.min(30, svx)); svy = Math.max(-30, Math.min(30, svy));
    svx *= .92; svy *= .92;

    // chamas (WebGL)
    gc.style.transform = `translate(${px - AX}px, ${py - AY}px)`;
    gc.style.opacity = Math.min(1, heat * 1.4);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uT, t); gl.uniform1f(uHeat, heat);
    gl.uniform2f(uVel, -svx, svy);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // brasas e fumaça
    if (inside) {
      if (Math.random() < .7) {
        const k = Math.random();
        sparks.push({ x: px + 2 + k * 19 + (Math.random() - .5) * 10, y: py + 2 + k * 19 - Math.random() * 14,
          vx: (Math.random() - .5) * 1.4 - svx * .08, vy: -(1.6 + Math.random() * 2.6), life: 1, d: .015 + Math.random() * .03 });
      }
      if (Math.random() < .35) {
        smoke.push({ x: px + 8 + (Math.random() - .5) * 18 - svx * 1.5, y: py - 40 - Math.random() * 25,
          vx: (Math.random() - .5) * .4 - svx * .04, vy: -(.5 + Math.random() * .6), r: 8 + Math.random() * 10, life: 1, d: .008 + Math.random() * .008 });
      }
    }
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i]; s.life -= s.d; if (s.life <= 0) { smoke.splice(i, 1); continue; }
      s.x += s.vx + Math.sin(t * 1.7 + i) * .25; s.y += s.vy; s.r += .35;
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      g.addColorStop(0, `rgba(18,4,16,${.28 * s.life})`); g.addColorStop(1, 'rgba(18,4,16,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.life -= s.d; if (s.life <= 0) { sparks.splice(i, 1); continue; }
      s.vx += (Math.random() - .5) * .35; s.x += s.vx; s.y += s.vy; s.vy *= .985;
      const fl = .55 + Math.random() * .45;
      ctx.fillStyle = `rgba(255,${40 + (s.life * 60) | 0},${110 + (s.life * 40) | 0},${s.life * fl})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, .7 + s.life * 1.1, 0, 7); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    if (inside || heat > .01 || sparks.length || smoke.length) requestAnimationFrame(loop);
    else { running = false; gc.style.display = 'none'; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
})();
