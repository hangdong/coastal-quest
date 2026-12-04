// ============================================================================
// story mode: "My Journey to The Cove" (by Anna, Avery, Heidi and Lily)
// Eleven short scenes, each played as a different animal, each with a goal. STORY itself (the state) lives in main.js; everything here is
// the scenes (the CH array), the story's own animals (NPCS) and the visitors' behaviour while the story is on.
// ============================================================================
const NPCS = [], SCARD = $('sc'), SCT = $('sct'), SCP = $('scp'), OBJ = $('ob'), NEXT = $('nx'), FLASH = $('fl');
let HEN = null, SEALN = null, GULN = null, PELN = null, MOMN = null, GIRL = null, HUM = [], objT = 0, flT = 2;

// ---------------------------------------------------------------- small helpers
const faceTo = (tx, tz) => { AV.hd = atan2(tz - AV.z, tx - AV.x); F[YAW] = atan2(tx - AV.x, -(tz - AV.z)); F[PIT] = -0.15; };
function placeAV(x, z, mode) { AV.x = x; AV.z = z; AV.mode = mode; AV.y = mode === 0 ? ground(x, 6, z) : -0.3; AV.vx = AV.vz = AV.vy = 0; AV.sp = 0; AV.pitch = 0; F[CX] = x; F[CZ] = z; F[CY] = AV.y + 0.9; }
const dAV = (n) => hypot(n.x - AV.x, n.z - AV.z);
let narrT = 0;
function narr(text, ms = 5000) { CAPT.textContent = text; CAPT.style.opacity = 1; clearTimeout(captT); captT = setTimeout(() => { CAPT.style.opacity = 0; }, ms); }
// what to tell the player to press: a key on a keyboard, the name of the button on a touch screen
const btn = (key, label) => TOUCHUI ? 'tap ' + label : key, callBtn = () => btn('B', TLAB[ROLE]);
function showCard(title, text) { SCT.textContent = title; SCP.textContent = text; SCARD.querySelector('i').textContent = TOUCHUI ? 'Tap to continue' : 'Enter · Space · tap to continue'; SCARD.className = 'on'; STORY.card = true; release(); }
function closeCard() { if (!STORY.card) return; STORY.card = false; objT = 0; SCARD.className = ''; if (STORY.finale) endStory(); }
SCARD.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeCard(); });
canvas.addEventListener('click', () => { if (STORY.card) closeCard(); });

// ---------------------------------------------------------------- the story's own animals
// kinds: pup (Henri), lion (his mother), seal, gull, pel (pelican), shark, ray, dol (dolphin). They walk, swim or fly to (tx, tz), or circle (orb).
function npc(kind, x, z, o = {}) {
  const n = Object.assign({ kind, x, z, y: 0, hd: PI, tx: x, tz: z, sp: 2, turn: 3, mv: 0, ph: 0, mode: 1, air: false, hide: false, alert: 0.6, pitch: 0, roll: 0, stop: 0.5, fl: 0.7, ty: 10, tt: 0 }, o);
  const g = ground(x, 6, z); n.mode = n.air ? 2 : g > -0.4 ? 0 : 1; n.y = n.air ? n.ty : g > -0.4 ? g : -0.3;
  NPCS.push(n); return n;
}
function npcStep(n, dt) {
  const dx = n.tx - n.x, dz = n.tz - n.z, d = hypot(dx, dz); n.mv = 0;
  if (d > n.stop) { let da = atan2(dz, dx) - n.hd; da = atan2(sin(da), cos(da)); n.hd += clamp(da, -dt * n.turn, dt * n.turn); const sp = min(n.sp, d * 1.5 + 0.2); n.x += cos(n.hd) * sp * dt; n.z += sin(n.hd) * sp * dt; n.mv = sp; }
  if (n.air) { n.y += (n.ty - n.y) * min(1, dt * 1.2); n.ph += dt * 9; n.pitch += (clamp((n.ty - n.y) * 0.1, -0.5, 0.5) - n.pitch) * min(1, dt * 2); return; }
  const g = ground(n.x, 6, n.z), land = g > -0.4;
  n.mode = land ? 0 : 1; n.y += ((land ? g : n.kind === 'gull' ? -0.15 : -0.3) - n.y) * min(1, dt * 6);
  n.ph += dt * (land ? n.mv * 5.5 : 2.5 + n.mv * 1.2);
}
// animals that circle the player (the calm sea): a gull, a pelican that dives, a shark, a dolphin that leaps, stingrays
function npcOrbit(n, dt) {
  const o = n.orb, t = F[TIME]; n.tt += dt; if (!o.fixed) { o.cx += (AV.x - o.cx) * min(1, dt * 0.6); o.cz += (AV.z - o.cz) * min(1, dt * 0.6); }
  o.a += o.dir * o.sp * dt / o.r; n.x = o.cx + cos(o.a) * o.r; n.z = o.cz + sin(o.a) * o.r; n.hd = atan2(o.dir * cos(o.a), -o.dir * sin(o.a)); n.mv = 1;
  n.ph += dt * (n.kind === 'gull' || n.kind === 'pel' ? 9 : 3); n.pitch = 0; n.roll = 0.15 * o.dir;
  if (n.kind === 'gull') n.y = 9 + sin(t * 0.8 + o.a);
  else if (n.kind === 'pel' && o.flat) n.y = 12 + sin(t * 0.7);
  else if (n.kind === 'pel') { // circles, folds its wings and plunges, comes up again
    const u = (n.tt % 9) / 9; n.fl = 0.8;
    if (u < 0.55) n.y = 10 + sin(t * 0.7); else if (u < 0.66) { n.y = 10 * (1 - (u - 0.55) / 0.11); n.pitch = -1.1; n.fl = -1; if (n.y < 0.5 && !n.sp2) { n.sp2 = 1; splash(n.x, n.z); } } else if (u < 0.74) { n.y = -1.2; n.pitch = 0.3; n.sp2 = 0; n.fl = -1; } else { n.y = 12 * (u - 0.74) / 0.26; n.pitch = 0.4; }
  } else if (n.kind === 'shark') n.y = AV.y - 4 + 0.4 * sin(t * 0.5);
  else if (n.kind === 'ray') n.y = AV.y - 3 + 0.3 * sin(t * 0.6 + o.a * 3);
  else if (n.kind === 'dol') { // a leap every six seconds
    const u = (n.tt % 6) / 6; if (u < 0.3) { const s = u / 0.3; n.y = 3.3 * sin(PI * s) - 0.2; n.pitch = atan2(3.3 * PI * cos(PI * s) / 1.8, 7); if (u < 0.02 && !n.sp2) { n.sp2 = 1; splash(n.x, n.z); } if (s > 0.95 && n.sp2 === 1) { n.sp2 = 2; splash(n.x, n.z); } } else { n.y = -1.2; n.pitch = 0; n.sp2 = 0; }
  }
}
function emitNpc(n) {
  if (n.hide) return; const yaw = atan2(-sin(n.hd), cos(n.hd)), k = n.kind;
  if (k === 'pup' || k === 'lion') { const sc = k === 'pup' ? 0.55 : 1.1, sd = k === 'pup' ? 0.62 : 0.4; if (n.mode === 0) emit(5, n.x, n.y, n.z, yaw, 0, 0, sd, n.ph, n.alert * 0.49 + (n.mv ? 0.5 : 0), sc, 11); else emit(6, n.x, n.y, n.z, yaw, n.pitch, 0, sd, n.ph, 1, sc, 11); }
  else if (k === 'seal') { if (n.mode === 0) emit(7, n.x, n.y + 0.1, n.z, yaw, 0, 0, 10.4, n.ph, 3 + (n.mv ? 0.99 : 0), 1.1, 11); else emit(7, n.x, n.y, n.z, yaw, n.pitch, 0, 10.4, n.ph, 1, 1.1, 11); }
  else if (k === 'gull') emit(8, n.x, n.y, n.z, yaw, n.air ? n.pitch : 0, n.air ? n.roll : 0, 0.4, n.ph, n.air ? 1.6 : 0, 1.25, 13);
  else if (k === 'pel') emit(16, n.x, n.y, n.z, yaw, n.pitch, n.roll, 5.4, n.ph, n.fl < 0 ? 2 : 1 + n.fl * 0.99, 1.3, 13);
  else if (k === 'shark') emit(22, n.x, n.y, n.z, yaw, 0, 0, 13.5, n.ph, 0.6, 1.3, 11);
  else if (k === 'ray') emit(23, n.x, n.y, n.z, yaw, 0, 0, 15.4, n.ph, 0.5, 1.4, 11);
  else if (k === 'dol') emit(21, n.x, n.y, n.z, yaw, n.pitch, 0, 12.4, n.ph, 0.7, 1.2, 11);
}
function wild(kind, r, dir, sp, h = 0) { return npc(kind, AV.x + r, AV.z, { orb: { cx: AV.x, cz: AV.z, a: rnd() * TAU, r, dir, sp }, air: kind === 'gull' || kind === 'pel', ty: h, mode: 2 }); }
const killNpcs = () => { NPCS.length = 0; HEN = SEALN = GULN = PELN = MOMN = null; };
function emitWand(a) { const c = cos(a.yaw), s = sin(a.yaw), lx = 0.25 * a.sc, lz = 0.1 * a.sc; emit(25, a.x + lx * c + lz * s, a.y + 0.86 * a.sc, a.z - lx * s + lz * c, a.yaw, 0, 0, a.seed, 0, 0, a.sc, 10); }

// ---------------------------------------------------------------- the visitors: they gather round, follow, and scatter
// sm 2: gather in a ring round STORY.hum (the little girl comes close), 3: flee from (fx, fz) for fl3 seconds, then go home or gather again (a.after)
function storyHuman(a, dt) {
  const T = STORY.hum; let sp = 0; a.pose = 0;
  if (a.sm === 3) {
    a.fl3 -= dt; sp = 2.8; stepActor(a, a.x - a.fx, a.z - a.fz, sp, dt, -0.4); turnTo(a, atan2(a.mx, a.mz), 6, dt);
    if (a.fl3 <= 0) { if (a.after === 2) a.sm = 2; else { a.sm = 0; a.st = 2; a.tm = 20; } }
  } else {
    const rad = a.girl ? 0.8 : 3.4 + (a.seed * 7 % 1) * 2.2, an = a.seed * 40, tx = T.x + cos(an) * rad, tz = T.z + sin(an) * rad, d = hypot(tx - a.x, tz - a.z);
    if (d > 0.6) { sp = min(a.girl ? 1.1 : 1.9, d * 0.7 + 0.3); stepActor(a, tx - a.x, tz - a.z, sp, dt, -0.4); turnTo(a, atan2(a.mx, a.mz), 4, dt); } else turnTo(a, atan2(T.x - a.x, T.z - a.z), 3, dt);
  }
  a.amt += ((sp > 0 ? 1 : 0) - a.amt) * min(1, dt * 8); a.ph += sp * 4.2 * dt;
}
const scatter = (fromX, fromZ, secs, after) => { for (const a of HUM.concat(GIRL)) { a.sm = 3; a.fx = fromX; a.fz = fromZ; a.fl3 = secs + rnd(); a.after = after; } };
function gather(T, flash) { STORY.hum = T; STORY.flash = !!flash; for (const a of HUM.concat(GIRL)) { a.sm = 2; a.st = 2; a.ft = 0; } }
function homeHumans() { for (const a of HUM.concat(GIRL)) { a.sm = 0; a.x = a.hx; a.z = a.hz; a.y = ground(a.x, 6, a.z); a.st = 0; a.tm = 8 + a.seed * 10; a.ft = 0; } }

// ---------------------------------------------------------------- the scenes
const CH = [
  { who: "Mom sea lion", title: 'The beach',
    text: "One day, I, the sea lion, was lounging on the beach with my four-month-old baby, Henri. But humans kept approaching us with these strange, flashy devices. Then a small green human with a sparkly stick reached out her hand and tried to pet me!\n\n" + (TOUCHUI ? 'Direction pad to move · Charge button to bite · drag to look' : 'WASD move · E bite · mouse look'),
    setup() { setRole(1); AV.pup = false; homeHumans(); killNpcs(); placeAV(141, 16, 0); faceTo(150, 8); HEN = npc('pup', 139.3, 17.7, { mode: 0, alert: 0.3, hd: 0.5, seed: 0.62 }); gather(AV, true); GIRL.x = 149; GIRL.z = 12; GIRL.y = ground(149, 6, 12); STORY.tgt = null; STORY.obj = 'The humans are crowding in with their phones…'; },
    update() {
      const S = STORY;
      if (S.st === 0 && hypot(GIRL.x - AV.x, GIRL.z - AV.z) < 2.8) { narr('The little girl in green reaches out her sparkly wand… to pet me!', 5500); S.obj = 'Bite her before she touches you! (' + btn('E', 'Charge') + ', close to her)'; S.st = 1; }
      else if (S.st === 0 && GIRL.ft > 0) S.st = 1;
      if (S.st === 1 && GIRL.ft > 0) {
        S.st = 2; scatter(AV.x, AV.z, 2.5, 2); STORY.hum = HEN; GIRL.fl3 = 5; GIRL.after = 0; narr('I was so scared I bit her with all my might — and I swam, and swam, and swam.', 6000); S.obj = 'Swim away! Get out to the open sea (west)'; S.tgt = { x: 85, z: AV.z };
      }
      return S.st === 2 && AV.x < 95;
    } },
  { who: 'Mom sea lion', title: 'Calm waters',
    text: 'Finally, I stopped swimming…',
    setup() { if (ROLE !== 1) { setRole(1); placeAV(80, -8, 1); faceTo(100, -8); } AV.pup = false; killNpcs(); homeHumans(); STORY.follow = false; STORY.tgt = null; STORY.flash = false; STORY.obj = 'Float in the calm sea and remember… (swim around if you like)'; },
    update() {
      const S = STORY, t = S.t, L = [[0.5, 'Finally, I stopped swimming.'], [3.5, 'Above me, a seagull flew…', () => wild('gull', 14, 1, 7, 9)], [8, '…a pelican dived…', () => wild('pel', 18, -1, 6, 10)],
        [13, 'Below me, a crab pinched… a leopard shark swam…', () => wild('shark', 9, 1, 1.6)], [18, '…a dolphin jumped, and some stingrays hovered.', () => { wild('dol', 13, -1, 5); wild('ray', 7, 1, 1); wild('ray', 10, -1, 1.1); }],
        [24, 'The cool breeze and the sound of the ocean crashing against the shore made me forget the shouts and the pictures.'], [30, 'It seemed like all was well. Suddenly I realised…'], [35, '…while I was running, I was running away from my four-month-old baby!'],
        [41, 'Should I move on with life, or go for a dive to calm my nerves? No. The decision was clear: I had to go back to The Cove and find my abandoned baby.']];
      while (S.st < L.length && t > L[S.st][0]) { narr(L[S.st][1], 5200); if (L[S.st][2]) L[S.st][2](); S.st++; }
      return t > 48;
    } },
  { who: 'Baby Henri', title: 'Alone on the beach',
    text: "I looked around and didn't see anything but some human stuff. I looked around again and didn't see anybody but those lousy humans again. I didn't know what to do but wanted my mom. I knew I couldn't just wait for her to find me — that might take a little while. So I decided that I, Henri, shall go and find my mom in this world.",
    setup() { setRole(1); AV.pup = true; killNpcs(); homeHumans(); placeAV(142, 19, 0); faceTo(120, 19); gather(AV, true); GIRL.x = 148; GIRL.z = 16; STORY.follow = false; STORY.obj = 'Head out to sea (west) to find Mom!'; STORY.tgt = { x: 105, z: 19 }; },
    update() { return AV.x < 112; } },
  { who: 'Mom sea lion', title: 'The long way back',
    text: "My trip back to the cove was a very annoying and long journey. First of all, these humans kept on following me, and I just helplessly kept on barking at them. Well, that did not help. Another annoying thing is this block they call a phone, stuck in my face all the time! But the most annoying thing was that I didn't know where to go: left or right, forward or backwards?",
    setup() { setRole(1); AV.pup = false; killNpcs(); homeHumans(); placeAV(76, -4, 1); faceTo(100, -8); STORY.follow = true; STORY.flash = true; STORY.calls = 0; STORY.hum = { x: 140, z: 0 }; STORY.tgt = null; STORY.obj = 'Humans on boards and kayaks keep following you! Bark at them (' + callBtn() + ')'; },
    update() {
      const S = STORY;
      if (S.st === 0 && S.calls >= 2) { narr("Barking didn't help. I just didn't know where to go… but suddenly I saw a seagull up ahead.", 5500); GULN = npc('gull', 108, -16, { mode: 1, sp: 5, hd: 1, ty: 12 }); S.tgt = GULN; S.obj = 'Swim to the seagull, he could look from above. Bark at him (' + callBtn() + ')'; S.st = 1; S.c0 = S.calls; }
      if (S.st === 1 && S.calls > S.c0 && dAV(GULN) < 9) { GULN.air = true; GULN.tx = 150; GULN.tz = -60; GULN.stop = 3; S.st = 2; S.t = 0; narr('I swam over and barked at him. He flapped away…', 4000); }
      if (S.st === 2) { if (S.t > 3) { STORY.follow = false; return true; } }
      return false;
    } },
  { who: 'Seagull', title: 'The pizza',
    text: "I gulped down the slice of pizza that this person gave me. It was delicious; meanwhile, the person who gave me the pizza was taking photos of me. I disliked it very much. They kept on sticking their weird blocky phone in my face. I was so scared of it I flew away. Later I saw the sea lion walking around the humans, and I thought I could help. So I flew down and landed next to it. Suddenly it started barking at me! I didn't know what that was about, so I flew away. Soon I saw a pelican and pooped on him to get his attention.",
    setup() { setRole(2); killNpcs(); STORY.follow = false; STORY.flash = false; placeAV(128, -4, 2); AV.y = 11; AV.sp = 7; faceTo(100, -25); PELN = npc('pel', 100, -25, { air: true, ty: 12, mode: 2, orb: { cx: 98, cz: -28, a: 0, r: 14, dir: 1, sp: 5, fixed: true, flat: true }, fl: 0.8 }); STORY.tgt = PELN; STORY.obj = 'Find the pelican and get his attention: poop on him! (' + btn('P', 'Poop') + ')'; },
    update() {
      for (const d of DROPS) if (hypot(d.x - PELN.x, d.z - PELN.z) < 2.4 && abs(d.y - PELN.y) < 2) { narr('Splat! Right on the pelican. Now he is paying attention!', 4500); if (CLICK) CLICK(0, 0.5); return true; }
      if (STORY.st === 0 && STORY.t > 8) { narr('Fly low over the water and drop it just above him…', 3500); STORY.st = 1; }
      return false;
    } },
  { who: 'Pelican', title: 'The swoop',
    text: "I am looking for this lost baby sea lion, apparently named Henri, or something? I saw a bunch of humans swarming around a baby sea lion, or I think it is a baby sea lion… I swoop down to scare the humans — the humans scatter, and I might have \"accidentally\" scared the sea lion into the water. Well, anyway, it was that seagull's job to find the sea lion, not mine.",
    setup() { setRole(4); killNpcs(); homeHumans(); HEN = npc('pup', 146, 22, { mode: 0, alert: 0.4 }); gather(HEN, false); AV.x = 100; AV.z = 6; AV.y = 11; AV.sp = 6.5; faceTo(146, 22); STORY.tgt = HEN; STORY.obj = 'Humans are swarming a baby sea lion! Swoop low over them (fly low, close to the beach)'; },
    update() {
      const S = STORY;
      if (S.st === 0 && AV.y < 6 && dAV(HEN) < 10) {
        S.st = 1; S.t = 0; scatter(AV.x, AV.z, 3, 0); HEN.tx = 114; HEN.tz = 22; HEN.sp = 4.5; HEN.alert = 1; narr('The humans scatter… and I might have "accidentally" scared the sea lion into the water.', 5500); S.obj = 'Oops! The baby bolted into the sea…';
      }
      return S.st === 1 && S.t > 5;
    } },
  { who: 'Mom sea lion', title: 'Asking for help',
    text: "I don't think the seagull found my little baby Henri. Seagulls are so clumsy. I'd better keep looking for help — and suddenly I knew a seal would be just right for the job. And at that very moment I saw a sleek seal glimmering in the water. I quickly got in the water to see her closer.",
    setup() { setRole(1); AV.pup = false; killNpcs(); homeHumans(); STORY.follow = false; STORY.flash = false; placeAV(121, 4, 1); faceTo(108, 18); SEALN = npc('seal', 108, 18, { mode: 1, sp: 1, stop: 0.6 }); STORY.tgt = SEALN; STORY.obj = 'A sleek seal! Swim over to her…'; STORY.calls = 0; },
    update(dt) {
      const S = STORY;
      if (S.st < 2 && SEALN.mv === 0 && rnd() < dt * 0.4) { SEALN.tx = 108 + rr(-4, 4); SEALN.tz = 18 + rr(-4, 4); }
      if (S.st === 0 && dAV(SEALN) < 9) { S.st = 1; S.c0 = S.calls; S.obj = 'Bark (' + callBtn() + ') and ask her to help find your baby'; }
      if (S.st === 1 && S.calls > S.c0 && dAV(SEALN) < 10) { S.st = 2; S.t = 0; if (BARK) BARK(0, 0.5, 3); narr('I barked and asked if she could help me find my baby — and she barked back: yes!', 5500); SEALN.tx = 131; SEALN.tz = 14; SEALN.sp = 5; S.obj = ''; S.tgt = null; }
      return S.st === 2 && S.t > 4;
    } },
  { who: 'Seal', title: 'Quiet barks',
    text: "I must find Henri! He is probably so scared! I hear some quiet barks towards the shore, so I head there. And there he is, or that might be him. Yes! I found him!",
    setup() { setRole(6); killNpcs(); homeHumans(); placeAV(118, 12, 1); faceTo(134, 15); HEN = npc('pup', 134.6, 15, { mode: 1, alert: 0.9 }); HEN.barkT = 0; STORY.tgt = HEN; STORY.obj = 'Follow the quiet barks near the shore and find Henri'; },
    update(dt) {
      HEN.barkT -= dt; if (HEN.barkT < 0 && BARK) { const d = dAV(HEN); BARK(clamp(((HEN.x - AV.x) * F[RX] + (HEN.z - AV.z) * F[RZ]) / (d + 1), -1, 1), 0.3 * clamp(1.4 - d / 50, 0.15, 1), 3); HEN.barkT = 2.2; }
      if (dAV(HEN) < 5) { narr('There he is! That might be him… Yes! I found him!', 4500); return true; }
      return false;
    } },
  { who: 'Baby Henri', title: 'Scary predator!',
    text: "It felt like a million years walking with a bunch of humans sticking their phones in my face and following me everywhere, even in the water — pretty annoying. It turns out I didn't have to walk too long before I saw another animal. It was a lot bigger and had this familiar scent. Was it really her, my mommy? No! It is some big scary predator!",
    setup() { setRole(1); AV.pup = true; killNpcs(); homeHumans(); placeAV(134.6, 15, 1); faceTo(122, 13); SEALN = npc('seal', 120, 12, { mode: 1, sp: 2.4, stop: 3.5 }); gather(AV, true); STORY.tgt = { x: 148, z: AV.z }; STORY.obj = 'A big scary animal is coming! Run to the shore, back to the humans (east)'; },
    update() { SEALN.tx = min(AV.x, 131); SEALN.tz = AV.z; if (STORY.st === 0 && dAV(SEALN) < 14) { narr('Is it my mommy? No! It is some big scary predator!', 4000); STORY.st = 1; } return AV.x > 141; } },
  { who: 'Seal', title: 'The chase',
    text: "Oh no! Henri is running away from me! Should I chase after him? Would that scare him too much? I don't know! Urgh! I'm just going to chase after him! … Great, he is going to the shore, back to the humans with the flashies. He almost gets to the shore, but I bark several times to get his mother to come.",
    setup() { setRole(6); killNpcs(); homeHumans(); placeAV(131, 17, 1); faceTo(146, 20); HEN = npc('pup', 146, 20, { mode: 0, alert: 1 }); gather(HEN, true); STORY.calls = 0; STORY.tgt = HEN; STORY.obj = 'Henri is hiding among the humans! Bark (' + callBtn() + ') 3 times to call his mother (0 / 3)'; },
    update() {
      const S = STORY;
      if (S.st === 0) { const c = min(S.calls, 3); S.obj = 'Henri is hiding among the humans! Bark (' + callBtn() + ') 3 times to call his mother (' + c + ' / 3)'; if (S.calls >= 3) { S.st = 1; S.t = 0; MOMN = npc('lion', 98, 14, { mode: 1, sp: 6, tx: 126, tz: 18, stop: 1 }); narr('I bark and bark… and she comes!', 4500); S.obj = 'Here comes his mother!'; S.tgt = MOMN; } }
      return S.st === 1 && dAV(MOMN) < 7;
    } },
  { who: 'Mama sea lion', title: 'Together again',
    text: "I rush over to the seal, and I see my Henri! I swim up to him and call for him! Soon he sees me and comes over! We bark to each other and nuzzle our muzzles!",
    setup() { setRole(1); AV.pup = false; killNpcs(); homeHumans(); placeAV(112, 17, 1); faceTo(134, 18); SEALN = npc('seal', 133, 19, { mode: 1, stop: 5 }); HEN = npc('pup', 138.5, 18, { mode: 1, alert: 1 }); gather(HEN, true); STORY.calls = 0; STORY.tgt = HEN; STORY.obj = 'Swim to Henri!'; },
    update() {
      const S = STORY;
      if (S.st === 0 && dAV(HEN) < 9) { S.st = 1; S.c0 = S.calls; S.obj = 'Call him: bark (' + callBtn() + ')!'; }
      if (S.st === 1 && S.calls > S.c0) { S.st = 2; if (BARK) BARK(0, 0.6, 0); HEN.tx = AV.x; HEN.tz = AV.z; HEN.sp = 3.5; HEN.stop = 1.3; narr('Soon he sees me and comes over!', 3500); S.obj = ''; }
      if (S.st === 2) { HEN.tx = AV.x; HEN.tz = AV.z; if (dAV(HEN) < 1.8) { S.st = 3; S.t = 0; if (BARK) { BARK(0, 0.5, 0); setTimeout(() => BARK && BARK(0, 0.3, 3), 400); } narr('We bark to each other and nuzzle our muzzles!', 5000); S.tgt = null; } }
      if (S.st === 3 && S.t > 5) { STORY.finale = true; showCard('The End', "If those ridiculously cruel humans wouldn't have been so horrible, I would never have lost him. Only if they could change…\n\nMy Journey to The Cove — by Anna, Avery, Heidi and Lily"); S.st = 4; }
      return false;
    } },
];

// ---------------------------------------------------------------- running the story
function labelMenu() { $('sm').textContent = STORY.on ? 'Resume story' : 'Story mode'; $('d').textContent = STORY.free ? 'Resume free play' : 'Free play'; }
function startStory() {
  STORY.on = true; STORY.free = false; STORY.finale = false; HUM = ACT.filter((a) => a.k === 'V' && !a.girl); GIRL = ACT.find((a) => a.girl);
  STORY.ch = (+new URLSearchParams(location.search).get('scene') || new URLSearchParams(location.search).get('chapter') || 1) - 2; nextChapter(); labelMenu();
}
function advanceStory() { if (STORY.done && STORY.on && !STORY.card) { STORY.done = false; nextChapter(); } }
OBJ.addEventListener('pointerdown', (e) => { if (STORY.done) { e.preventDefault(); e.stopPropagation(); advanceStory(); } });
NEXT.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); advanceStory(); });
function nextChapter() {
  STORY.done = false; OBJ.className = ''; NEXT.className = ''; STORY.ch++; if (STORY.ch >= CH.length) { endStory(); return; }
  const c = CH[STORY.ch]; STORY.who = c.who; STORY.st = 0; STORY.t = 0; STORY.calls = 0; STORY.tgt = null; STORY.obj = '';
  c.setup(); roleHud(); showCard('Scene ' + (STORY.ch + 1) + ' of ' + CH.length + ' · ' + c.who + ' — ' + c.title, c.text);
}
function endStory() {
  STORY.on = false; STORY.card = false; STORY.done = false; STORY.finale = false; STORY.follow = false; STORY.flash = false; STORY.tgt = null; SCARD.className = ''; OBJ.className = ''; NEXT.className = ''; AV.pup = false;
  killNpcs(); if (HUM.length) homeHumans(); setRole(0); labelMenu();
}
function storyFrame(dt) {
  if (!STORY.on || menu) return;
  for (const n of NPCS) if (n.orb) npcOrbit(n, dt); else npcStep(n, dt);
  if (STORY.flash) { // the visitors' phones: now and then a flash from somebody close by
    flT -= dt; if (flT < 0) {
      flT = rr(1.4, 3.4); let near = false;
      for (const a of HUM.concat(GIRL)) if (a.sm && hypot(a.x - AV.x, a.z - AV.z) < 14) near = true;
      if (STORY.follow) for (const a of ACT) if ((a.k === 'K' || a.k === 'U') && hypot(a.x - AV.x, a.z - AV.z) < 16) near = true;
      if (near) { FLASH.className = 'on'; setTimeout(() => { FLASH.className = ''; }, 70); if (CLICK) CLICK(0, 0.2); }
    }
  }
  if (!STORY.card) {
    STORY.t += dt; const c = CH[STORY.ch];
    if (c && !STORY.done && c.update(dt) && STORY.on) { // scene complete: stay and explore as long as you like, Enter (or a tap on the pink line) goes on
      STORY.done = true; STORY.tgt = null; STORY.obj = STORY.ch + 1 < CH.length ? 'Scene complete! Explore as long as you like · ' + (TOUCHUI ? 'tap here' : 'press Enter (or tap here)') + ' for the next scene' : 'The End';
      if (CLICK) CLICK(0, 0.3);
    }
  }
  objT -= dt; if (objT < 0) {
    objT = 0.2; let s = STORY.card ? '' : STORY.obj || '';   // the goal line waits until the scene card is closed
    if (s && STORY.tgt) { const dx = STORY.tgt.x - AV.x, dz = STORY.tgt.z - AV.z, r = (atan2(dx, -dz) - F[YAW] + 3 * TAU + PI / 8) % TAU; s += '  ' + '↑↗→↘↓↙←↖'[floor(r / (TAU / 8)) % 8] + ' ' + round(hypot(dx, dz)) + ' m'; }
    if (TOUCHUI && STORY.done) s = '';   // on a touch screen the prompt to go on is at the bottom (NEXT)
    OBJ.textContent = s; OBJ.className = s ? (STORY.done ? 'on go' : 'on') : '';
    NEXT.className = TOUCHUI && STORY.done && !STORY.card && STORY.ch + 1 < CH.length ? 'on' : '';
  }
}
function emitStory() { if (!STORY.on) return; for (const n of NPCS) emitNpc(n); }
