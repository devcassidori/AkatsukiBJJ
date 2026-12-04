// Sharingan 3D — Three.js (o fogo negro do cursor fica em index.html)
import * as THREE from 'three';

const canvas = document.getElementById('sharingan');
const wrap = canvas.parentElement;
const small = innerWidth < 700;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.z = 7;

const EYE_R = 1.6;

/* ---------------- Sharingan (shader procedural) ---------------- */
const eyeMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uSpin: { value: 0 }, uPulse: { value: 0 }, uBloodA: { value: 0 }, uMorph: { value: 0 } },
  vertexShader: `
    varying vec3 vPos; varying vec3 vN; varying vec3 vView;
    void main(){
      vPos = position; vN = normalize(normalMatrix*normal);
      vec4 mv = modelViewMatrix*vec4(position,1.); vView = normalize(-mv.xyz);
      gl_Position = projectionMatrix*mv;
    }`,
  fragmentShader: `
    uniform float uTime, uSpin, uPulse, uBloodA, uMorph;
    varying vec3 vPos; varying vec3 vN; varying vec3 vView;
    #define PI 3.14159265
    // distância angular com sinal em [-PI, PI]
    float adiff(float a, float b){ return mod(a - b + PI, 2.*PI) - PI; }
    // tomoe: cabeça circular + cauda em vírgula que segue o anel
    float tomoe(vec2 q, float a0){
      float R = .50;
      vec2 c = R * vec2(cos(a0), sin(a0));
      float head = length(q - c) - .1;
      float r = length(q), a = atan(q.y, q.x);
      float d = adiff(a, a0);                // cauda atrás da cabeça
      float t = clamp(d / .62, 0., 1.);
      float th = .1 * pow(1. - t, 1.3);
      float tail = abs(r - (R + .03 + .05*t)) - th;
      tail = max(tail, max(-d, d - .62));     // cauda curta atrás do giro horário
      return min(head, tail);
    }
    void main(){
      vec3 p = normalize(vPos);
      float ang = acos(clamp(p.z, -1., 1.));
      float r = ang / .86;                         // 0 = centro, 1 = borda da íris
      float phi = atan(p.y, p.x);
      vec2 q = r * vec2(cos(phi), sin(phi));

      // íris vermelha com fibras radiais e brilho interno
      float fib = .5 + .5*sin(phi*90. + sin(r*30.)*2.) * .5 + .25*sin(phi*37. - r*12.);
      vec3 red = mix(vec3(.95,.08,.10), vec3(.55,.0,.03), smoothstep(.0, 1., r));
      red *= .85 + .15*fib;
      red += vec3(.35,.05,.0) * (1. - smoothstep(.15,.45,r)) * .4;
      vec3 col = red;

      // anel fino onde correm os tomoe
      float m = smoothstep(0., 1., uMorph);          // 0 = Sharingan, 1 = Mangekyō
      float ring = 1. - smoothstep(.006, .016, abs(r - .50));
      col = mix(col, vec3(.08,0.,.01), ring*.75*(1. - m));

      // três tomoe girando
      float rot = uSpin;
      float tm = 1e3;
      for (int i=0;i<3;i++) tm = min(tm, tomoe(q, rot + float(i)*2.0944));
      float tomoeMask = 1. - smoothstep(-.004, .006, tm);

      // Mangekyō de Itachi: cata-vento de 3 lâminas curvas presas a um disco central
      float aa = .014 / max(r, .05);
      float ms = 0.;
      for (int i=0;i<3;i++){
        float d = adiff(phi, rot + float(i)*2.0944 + r*2.4);     // lâmina curva em espiral
        float w = (d > 0. ? .78 : .34) * pow(max(0., 1. - r/.9), .85);
        ms = max(ms, 1. - smoothstep(w - aa, w + aa, abs(d)));
      }
      ms *= 1. - smoothstep(.88, .9, r);
      ms = max(ms, 1. - smoothstep(.235, .25, r));                // disco central
      ms = max(ms, 1. - smoothstep(.016, .028, abs(r - .885)));   // anel externo
      // transição: tomoe somem enquanto as lâminas crescem do centro para fora
      float grow = smoothstep(r - .15, r + .05, m * 1.15);
      float black = max(tomoeMask * (1. - smoothstep(.2, .7, m)), ms * grow);
      col = mix(col, vec3(.02,0.,.01), black);

      // pupila e borda escura da íris (limbo)
      float pupil = 1. - smoothstep(.12, .135, r * (1. - uPulse*.25));
      col = mix(col, vec3(.01,0.,.0), pupil);
      col = mix(col, vec3(.85,.04,.08), (1. - smoothstep(.055, .07, r)) * m);   // ponto vermelho no centro
      float limb = smoothstep(.88, 1.0, r);
      col = mix(col, vec3(.06,0.,.01), limb);

      // esclera (atrás da íris)
      float scl = smoothstep(1.0, 1.06, r);
      vec3 sclera = mix(vec3(.86,.80,.80), vec3(.35,.08,.08), smoothstep(1.5, 2.6, r));
      // veias vermelhas na esclera: surgem junto com o sangue
      float sv = clamp((r - 1.0) / .8, 0., 1.);       // 0 na íris -> 1 na borda
      float vein = 0.;
      for (int i=0;i<2;i++){
        float k = i==0 ? 18. : 44.;
        float sd = float(i)*7.3;
        float a = phi*k*.5 + .9*sin(sv*6. + phi*5. + sd) + .25*sin(sv*17. + phi*11. + sd);
        float id = floor(a/PI + .5);
        float len = fract(sin(id*12.9898 + sd)*43758.5453);
        float w = (i==0 ? .3 : .2) * (.35 + sv);
        float line = 1. - smoothstep(w*.4, w, abs(sin(a)));
        line *= smoothstep(.75 - .75*len, .9 - .75*len, sv);   // nem todas chegam à íris
        vein = max(vein, line * (i==0 ? 1. : .75));
      }
      float bleed = uBloodA;
      sclera = mix(sclera, vec3(.93,.55,.55), bleed*.35);                 // esclera irritada
      sclera = mix(sclera, vec3(.82,.02,.05), vein * (.12 + .88*bleed));
      col = mix(col, sclera, scl);

      // iluminação
      float l = clamp(dot(vN, normalize(vec3(.4,.6,1.))),0.,1.);
      col *= .55 + .6*l;
      float spec = pow(max(dot(reflect(-normalize(vec3(-.5,.7,1.)), vN), vView),0.), 70.);
      col += spec*.85;
      float fres = pow(1. - max(dot(vN, vView),0.), 2.5);
      col += vec3(1.,.15,.12) * fres * .8;
      gl_FragColor = vec4(col,1.);
    }`
});
const eye = new THREE.Mesh(new THREE.SphereGeometry(EYE_R, 128, 128), eyeMat);
const eyeGroup = new THREE.Group(); eyeGroup.add(eye); scene.add(eyeGroup);

/* ---------------- Gotas de sangue (anime, carmesim chapado) ---------------- */
// só gotas: nascem na borda inferior do olho, incham, esticam, soltam e caem
const dropMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#8a0a1c') });   // carmesim escuro, sem luz
const dropGeo = (() => {                       // lágrima: ponta para cima, base arredondada
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16 * Math.PI;
    pts.push(new THREE.Vector2(Math.sin(t) * Math.pow(Math.sin(t / 2), 1.6) * .085, Math.cos(t) * .11 - .11));
  }
  return new THREE.LatheGeometry(pts, 16);     // origem na ponta: cresce pendurada no olho
})();
const tearGroup = new THREE.Group(); scene.add(tearGroup);   // acompanha posição/escala do olho
const spot = (x, z) => new THREE.Vector3(x, -Math.sqrt(EYE_R * EYE_R - x * x - z * z) + .02, z);
const SPOTS = [[spot(-.42, .55), 1.7], [spot(.12, .7), 1.25], [spot(.58, .45), 1.45], [spot(-.1, .35), 1.05]];
const drops = SPOTS.map(([p, size], i) => {
  const m = new THREE.Mesh(dropGeo, dropMat); m.visible = false; scene.add(m);
  return { p, size, m, phase: 'idle', g: 0, vy: 0, wait: .15 + i * .35 };
});
eyeGroup.add(new THREE.Mesh(new THREE.SphereGeometry(EYE_R * 1.035, 64, 64),
  new THREE.MeshBasicMaterial({ color: 0xff6a6a, transparent: true, opacity: .05 })));

/* ---------------- Anéis e poeira ---------------- */
const orbit = new THREE.Group(); scene.add(orbit);
const ringMats = [];
for (let i = 0; i < 3; i++) {
  const m = new THREE.MeshBasicMaterial({ color: i === 1 ? 0xff2a3d : 0x8a0f1f, transparent: true, opacity: .55 - i * .12 });
  ringMats.push(m);
  const t = new THREE.Mesh(new THREE.TorusGeometry(2.35 + i * .32, .008, 8, 200), m);
  t.rotation.x = Math.PI / 2 + (i - 1) * .45; t.rotation.y = i * .6; orbit.add(t);
}
const N = small ? 450 : 900, pos = new Float32Array(N * 3);
for (let i = 0; i < N; i++) {
  const r = 2.2 + Math.random() * 2.4, a = Math.random() * Math.PI * 2, h = (Math.random() - .5) * 1.4;
  pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = h; pos[i * 3 + 2] = Math.sin(a) * r;
}
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
const dustMat = new THREE.PointsMaterial({ color: 0xff5a5a, size: .022, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false });
const dust = new THREE.Points(pg, dustMat);
dust.rotation.x = .35; scene.add(dust);

/* ---------------- Interação ---------------- */
let tx = 0, ty = 0;
addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect();
  tx = ((e.clientX - (r.left + r.width / 2)) / innerWidth) * 1.6;
  ty = ((e.clientY - (r.top + r.height / 2)) / innerHeight) * 1.4;
}, { passive: true });
addEventListener('deviceorientation', e => {
  if (e.gamma == null) return;
  tx = THREE.MathUtils.clamp(e.gamma / 45, -1, 1) * .6;
  ty = THREE.MathUtils.clamp((e.beta - 45) / 45, -1, 1) * .5;
}, { passive: true });

let pulse = 0;
let touchBleedUntil = 0;
canvas.addEventListener('pointerdown', e => {
  pulse = 1;
  if (e.pointerType !== 'mouse') touchBleedUntil = performance.now() + 4500;   // no celular: toque faz sangrar
  window.crowBurst && window.crowBurst(null, 30);
});

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  const fit = 3.3 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  camera.position.z = Math.max(fit, fit / camera.aspect);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas); resize();

/* ---------------- Loop ---------------- */
const clock = new THREE.Clock();
let visible = true, spin = 0, last = 0, active = 0, bloodA = 0, morph = 0;
new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
renderer.setAnimationLoop(() => {
  if (!visible || document.hidden) return;
  const t = clock.getElapsedTime(), dt = Math.min(.1, t - last); last = t;
  // cursor em chamas dentro da área do olho -> tomoe aceleram
  const on = wrap.classList.contains('burning') || performance.now() < touchBleedUntil;
  active += ((on ? 1 : 0) - active) * .06;
  // sangue escorre enquanto a kunai queima; some devagar quando sai
  // gotas pingam enquanto a kunai queima; as veias somem devagar quando sai
  bloodA = on ? Math.min(1, bloodA + dt * 2.5) : Math.max(0, bloodA - dt * .7);
  eyeMat.uniforms.uBloodA.value = bloodA;
  // Amaterasu ativo: o Sharingan desperta o Mangekyō (volta ao normal quando o fogo apaga)
  morph = on ? Math.min(1, morph + dt * 1.6) : Math.max(0, morph - dt * 1.1);
  eyeMat.uniforms.uMorph.value = morph;
  pulse *= .95;

  spin -= dt * (0.7 + active * 4 * (1 - morph * .75));   // gira rápido na transição, depois o Mangekyō gira firme
  eyeMat.uniforms.uTime.value = t;
  eyeMat.uniforms.uSpin.value = spin;
  eyeMat.uniforms.uPulse.value = pulse;

  eyeGroup.rotation.y += (tx - eyeGroup.rotation.y) * .06;
  eyeGroup.rotation.x += (ty - eyeGroup.rotation.x) * .06;
  eyeGroup.position.y = Math.sin(t * 1.1) * .08;
  eyeGroup.scale.setScalar(1 + pulse * .12);

  tearGroup.position.copy(eyeGroup.position);
  tearGroup.scale.copy(eyeGroup.scale);
  for (const d of drops) {
    if (d.phase === 'idle') {
      d.m.visible = false;
      if (on) { d.wait -= dt; if (d.wait <= 0) { d.phase = 'grow'; d.g = 0; } }
    } else if (d.phase === 'grow') {           // incha na borda e estica antes de soltar
      d.g = Math.min(1, d.g + dt * (1.1 + Math.random() * .5));
      const e = d.g * d.g * (3 - 2 * d.g), s = d.size * tearGroup.scale.x;
      d.m.visible = true;
      tearGroup.localToWorld(d.m.position.copy(d.p));
      d.m.scale.set((.25 + .75 * e) * s, (.2 + 1.05 * e) * s, (.25 + .75 * e) * s);
      if (d.g >= 1) { d.phase = 'fall'; d.vy = 0; }
    } else {                                   // cai: estica com a velocidade
      d.vy -= dt * 9.8;
      d.m.position.y += d.vy * dt;
      const s = d.size * tearGroup.scale.x;
      d.m.scale.set(.85 * s, (1.2 + Math.min(.5, -d.vy * .05)) * s, .85 * s);
      if (d.m.position.y < -5) { d.phase = 'idle'; d.wait = .2 + Math.random() * .9; }
    }
  }
  orbit.rotation.y = t * (.25 + active * .5); orbit.rotation.z = Math.sin(t * .3) * .2;
  dust.rotation.y = -t * .05;
  renderer.render(scene, camera);
});
