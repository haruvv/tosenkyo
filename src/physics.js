// ---- 投扇興 physics (cannon-es) ----
// Units: metres, kilograms, seconds. +z points toward the thrower, makura at origin.
const SIM = (() => {
  const G = {
    // 枕: 桐箱 9×9×18cm。蝶: 9×9cm の銀杏形、底に錘
    makura: { hx: 0.045, hy: 0.09, hz: 0.045, mass: 0.32 },
    chou: { mass: 0.016, baseH: 0.014, baseHx: 0.016, baseHz: 0.009, leafH: 0.076, leafHx: 0.045, leafHz: 0.0025 },
    fan: { R: 0.23, r: 0.085, theta: (160 * Math.PI) / 180, segs: 8, half: 0.0022 },
    rho: 1.2, Cn: 1.25, Ct: 0.08,
    h: 1 / 720,
  };

  function create(C) {
    const world = new C.World({ gravity: new C.Vec3(0, -9.81, 0) });
    world.allowSleep = false;
    world.broadphase = new C.NaiveBroadphase();
    world.solver.iterations = 25;
    world.solver.tolerance = 1e-7;

    const mat = {
      floor: new C.Material('floor'), wood: new C.Material('wood'),
      fan: new C.Material('fan'), chou: new C.Material('chou'),
    };
    const cm = (a, b, f, r) => world.addContactMaterial(new C.ContactMaterial(a, b, {
      friction: f, restitution: r, contactEquationStiffness: 1e7, contactEquationRelaxation: 3,
      frictionEquationStiffness: 1e7, frictionEquationRelaxation: 3,
    }));
    cm(mat.floor, mat.wood, 0.6, 0.05);
    cm(mat.floor, mat.fan, 0.55, 0.05);
    cm(mat.floor, mat.chou, 0.55, 0.1);
    cm(mat.wood, mat.fan, 0.35, 0.1);
    cm(mat.wood, mat.chou, 0.45, 0.1);
    cm(mat.fan, mat.chou, 0.4, 0.1);
    cm(mat.fan, mat.fan, 0.4, 0.1);

    // floor (緋毛氈)
    const floor = new C.Body({ mass: 0, material: mat.floor });
    floor.addShape(new C.Plane());
    floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    floor.name = 'floor';
    world.addBody(floor);

    // 枕
    const M = G.makura;
    const makura = new C.Body({ mass: M.mass, material: mat.wood });
    makura.addShape(new C.Box(new C.Vec3(M.hx, M.hy, M.hz)));
    makura.name = 'makura';
    makura.linearDamping = 0.05; makura.angularDamping = 0.05;
    world.addBody(makura);

    // 蝶: weighted base + ginkgo leaf (thin board). Body origin = centre of mass.
    const chou = new C.Body({ mass: G.chou.mass, material: mat.chou });
    const K = G.chou, baseH = K.baseH, leafH = K.leafH, mB = K.mass * 0.7, mL = K.mass * 0.3;
    const comY = (mB * baseH / 2 + mL * (baseH + leafH / 2)) / K.mass;
    chou.addShape(new C.Box(new C.Vec3(K.baseHx, baseH / 2, K.baseHz)), new C.Vec3(0, baseH / 2 - comY, 0));
    // the leaf is widest at the top: lower narrow part + upper wide part
    chou.addShape(new C.Box(new C.Vec3(K.leafHx * 0.55, leafH / 4, K.leafHz)), new C.Vec3(0, baseH + leafH / 4 - comY, 0));
    chou.addShape(new C.Box(new C.Vec3(K.leafHx, leafH / 4, K.leafHz)), new C.Vec3(0, baseH + leafH * 3 / 4 - comY, 0));
    chou.comY = comY;
    chou.name = 'chou';
    chou.linearDamping = 0.02; chou.angularDamping = 0.05;
    world.addBody(chou);

    // 扇: kaname at local origin before COM shift, paper toward local +z, plane normal = local y
    const F = G.fan;
    const parts = []; // [localPos(before shift), halfExtents, yawAngle, mass, aeroArea]
    const segA = F.theta / F.segs, rm = (F.R + F.r) / 2, len = F.R - F.r;
    const paperArea = 0.5 * F.theta * (F.R * F.R - F.r * F.r);
    for (let i = 0; i < F.segs; i++) {
      const phi = -F.theta / 2 + segA * (i + 0.5);
      const w = 2 * rm * Math.sin(segA / 2) * 1.04;
      parts.push({ p: [rm * Math.sin(phi), 0, rm * Math.cos(phi)], h: [w / 2, F.half, len / 2], phi, m: 0.010 / F.segs, area: paperArea / F.segs });
    }
    for (const phi of [-F.theta / 2, 0, F.theta / 2]) {
      const rr = (0.012 + F.r) / 2;
      parts.push({ p: [rr * Math.sin(phi), 0, rr * Math.cos(phi)], h: [0.004, F.half, (F.r - 0.012) / 2], phi, m: 0.0014, area: 0 });
    }
    parts.push({ p: [0, 0, 0], h: [0.007, 0.003, 0.007], phi: 0, m: 0.0038, area: 0 });
    const fanMass = parts.reduce((s, q) => s + q.m, 0);
    // centre of mass (sample paper as area density for accuracy)
    let com = [0, 0, 0];
    parts.forEach(q => { for (let k = 0; k < 3; k++) com[k] += q.p[k] * q.m / fanMass; });
    const fan = new C.Body({ mass: fanMass, material: mat.fan });
    fan.aero = [];
    parts.forEach(q => {
      const off = new C.Vec3(q.p[0] - com[0], q.p[1] - com[1], q.p[2] - com[2]);
      const ori = new C.Quaternion(); ori.setFromAxisAngle(new C.Vec3(0, 1, 0), q.phi);
      fan.addShape(new C.Box(new C.Vec3(...q.h)), off, ori);
      if (q.area) fan.aero.push({ off, area: q.area });
    });
    // inertia from sampled mass distribution (thin plate)
    let Ix = 0, Iy = 0, Iz = 0;
    const N = 40;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const phi = -F.theta / 2 + F.theta * (a + 0.5) / N;
      const r = Math.sqrt(F.r * F.r + (F.R * F.R - F.r * F.r) * (b + 0.5) / N);
      const m = 0.010 / (N * N), x = r * Math.sin(phi), z = r * Math.cos(phi) - com[2];
      Ix += m * z * z; Iy += m * (x * x + z * z); Iz += m * x * x;
    }
    parts.slice(F.segs).forEach(q => {
      const x = q.p[0], z = q.p[2] - com[2];
      Ix += q.m * z * z; Iy += q.m * (x * x + z * z); Iz += q.m * x * x;
    });
    Ix += 1e-7; Iz += 1e-7;
    fan.inertia.set(Ix, Iy, Iz);
    fan.invInertia.set(1 / Ix, 1 / Iy, 1 / Iz);
    fan.updateInertiaWorld(true);
    fan.comZ = com[2];
    fan.name = 'fan';
    fan.linearDamping = 0.0; fan.angularDamping = 0.02;
    world.addBody(fan);

    const tmpV = new C.Vec3(), tmpW = new C.Vec3(), tmpN = new C.Vec3(), tmpF = new C.Vec3(), tmpR = new C.Vec3();
    function aero() {
      if (!fan.flying) return;
      fan.quaternion.vmult(new C.Vec3(0, 1, 0), tmpN);
      for (const s of fan.aero) {
        fan.quaternion.vmult(s.off, tmpR);
        fan.angularVelocity.cross(tmpR, tmpW);
        fan.velocity.vadd(tmpW, tmpV);
        const vn = tmpV.dot(tmpN);
        const k = 0.5 * G.rho * s.area;
        tmpF.copy(tmpN); tmpF.scale(-k * G.Cn * vn * Math.abs(vn), tmpF);
        // tangential skin drag
        const vtx = tmpV.x - vn * tmpN.x, vty = tmpV.y - vn * tmpN.y, vtz = tmpV.z - vn * tmpN.z;
        const vt = Math.hypot(vtx, vty, vtz);
        tmpF.x -= k * G.Ct * vt * vtx; tmpF.y -= k * G.Ct * vt * vty; tmpF.z -= k * G.Ct * vt * vtz;
        fan.applyForce(tmpF, tmpR);
      }
    }

    const names = new Map([[floor.id, 'floor'], [makura.id, 'makura'], [chou.id, 'chou'], [fan.id, 'fan']]);
    let touch = new Set();
    const listeners = [];
    [fan, chou, makura].forEach(b => b.addEventListener('collide', e => {
      const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
      const other = names.get(e.body.id);
      listeners.forEach(fn => fn(b.name, other, v));
    }));

    let t = 0, calm = 0, lastSample = 0;
    const samples = [], dyn = [fan, chou, makura];
    dyn.forEach(b => { b.baseDamp = [b.linearDamping, b.angularDamping]; });
    function reset() {
      makura.position.set(0, M.hy, 0); makura.quaternion.set(0, 0, 0, 1);
      chou.position.set(0, 2 * M.hy + chou.comY + 0.0005, 0); chou.quaternion.set(0, 0, 0, 1);
      [makura, chou, fan].forEach(b => { b.velocity.setZero(); b.angularVelocity.setZero(); b.force.setZero(); b.torque.setZero(); });
      fan.position.set(0, -5, 3); fan.flying = false;
      fan.type = C.Body.KINEMATIC; fan.collisionResponse = false;
      // let makura & chou settle
      for (let i = 0; i < 400; i++) world.step(G.h);
      makura.velocity.setZero(); chou.velocity.setZero(); chou.angularVelocity.setZero();
      t = 0; calm = 0; lastSample = 0; samples.length = 0; dyn.forEach(b => { b.linearDamping = b.baseDamp[0]; b.angularDamping = b.baseDamp[1]; });
    }

    // throw: speed m/s, yaw rad (+ = right), elev rad, attitude rad (kaname-up pitch), x offset, spin rad/s
    function pose({ yaw, attitude, x = 0, y = 0.28, z = 1.0, roll = 0 }) {
      const q1 = new C.Quaternion(), q2 = new C.Quaternion(), q3 = new C.Quaternion();
      q1.setFromAxisAngle(new C.Vec3(0, 1, 0), -yaw);
      q2.setFromAxisAngle(new C.Vec3(1, 0, 0), attitude);
      q3.setFromAxisAngle(new C.Vec3(0, 0, 1), roll);
      fan.quaternion.copy(q1.mult(q2).mult(q3));
      // the kaname (held between the fingers) sits at the release point
      const w = fan.quaternion.vmult(new C.Vec3(0, 0, fan.comZ));
      fan.position.set(x + w.x, y + w.y, z + w.z);
    }
    // throw: speed m/s, yaw rad (+ = right), elev rad, attitude rad (kaname-up pitch), spin rad/s about the fan normal
    function launch(p) {
      const { speed, yaw, elev, spin = 0 } = p;
      fan.type = C.Body.DYNAMIC; fan.collisionResponse = true;
      pose(p);
      const ce = Math.cos(elev);
      fan.velocity.set(Math.sin(yaw) * ce * speed, Math.sin(elev) * speed, -Math.cos(yaw) * ce * speed);
      fan.angularVelocity.copy(fan.quaternion.vmult(new C.Vec3(0, spin, 0)));
      fan.flying = true;
      t = 0; calm = 0; lastSample = 0; samples.length = 0; dyn.forEach(b => { b.linearDamping = b.baseDamp[0]; b.angularDamping = b.baseDamp[1]; });
    }

    function step(n = 1) {
      for (let i = 0; i < n; i++) {
        // once a body is nearly at rest, damp it hard so stacked pieces stop jittering
        if (t > 0.3) for (const b of dyn) {
          const slow = b.velocity.lengthSquared() < 0.0025 && b.angularVelocity.lengthSquared() < 1;
          b.linearDamping = slow ? 0.7 : b.baseDamp[0]; b.angularDamping = slow ? 0.7 : b.baseDamp[1];
        }
        aero();
        world.step(G.h);
        t += G.h;
      }
      // contacts of the latest step
      touch = new Set();
      for (const c of world.contacts) {
        const a = names.get(c.bi.id), b = names.get(c.bj.id);
        touch.add(a + '-' + b); touch.add(b + '-' + a);
      }
      // settle check: has anything moved more than 2 mm (or turned) over the last 0.3 s?
      if (t - lastSample >= 0.05) {
        lastSample = t;
        samples.push(dyn.map(b => [b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w]));
        if (samples.length > 7) samples.shift();
      }
      let still = samples.length === 7;
      if (still) {
        const now = samples[samples.length - 1];
        for (const s of samples) for (let k = 0; k < dyn.length && still; k++) {
          const A = s[k], B = now[k];
          if (Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) > 0.002 || Math.abs(A[3] * B[3] + A[4] * B[4] + A[5] * B[5] + A[6] * B[6]) < 0.9998) still = false;
        }
      }
      if (fan.position.y < -1 || Math.abs(fan.position.x) > 6 || Math.abs(fan.position.z) > 6) still = true;
      return { t, settled: fan.flying && ((still && t > 0.5) || t > 4.5) };
    }

    const T = (a, b) => touch.has(a + '-' + b);
    function up(b) { const v = b.quaternion.vmult(new C.Vec3(0, 1, 0)); return v.y; }

    // 銘 judgement (源氏物語の銘・浅草流の点数を参考に簡略化)
    function judge() {
      const fanFloor = T('fan', 'floor'), fanMak = T('fan', 'makura'), fanChou = T('fan', 'chou');
      const chouFloor = T('chou', 'floor'), chouMak = T('chou', 'makura'), chouFan = fanChou;
      const chouUp = up(chou) > 0.85, fanN = Math.abs(up(fan));
      const fanVertical = fanN < 0.45;
      const onMakura = chouMak && !chouFloor && chou.position.y > 2 * M.hy - 0.005 && Math.abs(chou.position.x - makura.position.x) < M.hx + 0.03;
      const fanOnMakura = fanMak && !fanFloor;
      const fanLean = fanMak && fanFloor;
      const r = (mei, pts, desc) => ({ mei, pts, desc });

      if (up(makura) < 0.7) return r('野分', -30, '枕を倒してしまった。過料三十点');
      if (onMakura) {
        if (chouUp) {
          if (fanChou && fanMak && !fanFloor) return r('紅梅', 20, '蝶は立ったまま、扇が枕と蝶に支えられて掛かる');
          if (fanLean && fanVertical) return r('藤袴', 2, '蝶は倒れず、扇が枕にもたれて立ち上がる');
          if (fanMak) return r('関屋', 1, '蝶は倒れず、扇が枕にもたれる');
          return r('手習', 0, '蝶は倒れず、扇は落ちた');
        }
        return r('松風', 3, '蝶が枕の上で倒れた');
      }
      // 蝶は枕から落ちた
      if (chouUp) {
        if (fanChou && fanMak && !fanFloor) return r('夢浮橋', 100, '落ちた蝶が立ち、扇が枕と蝶に掛かって浮く');
        if (fanOnMakura) return r('桐壺', 75, '扇が枕に乗り、落ちた蝶が立っている');
        if (chouFan && !chouFloor) return r('浮舟', 30, '蝶が扇の上に立っている');
        return r('若紫', 15, '落ちた蝶が立っている');
      }
      if (fanOnMakura) return r('澪標', 35, '扇が枕に乗り、蝶は倒れて落ちた');
      if (chouFan) {
        if (chou.position.y > fan.position.y) return r('夕顔', 8, '蝶が落ち、扇が蝶の下に入った');
        return r('夕霧', 8, '落ちた蝶に扇が被さった');
      }
      if (fanLean) return r('行幸', 3, '蝶が落ち、扇が枕にもたれる');
      if (fanVertical && !fanMak) return r('総角', 5, '蝶が落ち、扇が親骨で立つ');
      return r('花散里', 1, '蝶は落ちたが、扇・蝶・枕がばらばら');
    }

    reset();
    return { world, fan, chou, makura, floor, G, reset, launch, pose, step, judge, onHit: fn => listeners.push(fn), touch: () => touch };
  }
  return { create, G };
})();
