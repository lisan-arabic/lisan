// ---------- Разговор с друзьями: микрофон (нажал и говоришь, пока не нажмёшь ещё раз) и текст.
// Голос идёт напрямую между телефонами (WebRTC). Если сеть не пускает, идёт зашифрованным через сервер игры.
const Talk = (() => {
  const me = Vs(8),
    isId = (x) => /^[A-Z0-9]{8}$/.test(x || ""),
    peers = new Map(),
    muted = new Set(),
    log = [],
    ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }],
    b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))),
    raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)),
    crypt = globalThis.crypto?.subtle,
    canRelay = !!(crypt && window.AudioEncoder && window.AudioDecoder && window.AudioWorkletNode);
  let mic = 0,
    stream = null,
    room = "",
    gone = 0,
    keys = null,
    pub = "",
    relay = null,
    unread = 0,
    asking = 0, micEpoch=0, npcSuspended=false, friendsAudio=true, autoMic=false;
  const active = () => !!(ce.room && ff && !ff.pub && ff.code === ce.room),
    name = () => xs(H.name) || "Гонщик",
    send = (t, d) => ce.send("v" + t, { f: me, ...d });
  try{friendsAudio=localStorage.getItem("perevalFriendsAudio")!=="off";autoMic=localStorage.getItem("perevalAutoMic")==="on"}catch{}
  const sending=()=>!!(mic&&stream&&!npcSuspended&&!document.hidden&&active());
  const silent=p=>!friendsAudio||muted.has(p.id);
  function silence(p){
    if(p.el)p.el.muted=silent(p);
    if(silent(p)){
      for(const src of p.playing||[])try{src.stop()}catch{}
      p.playing?.clear();p.at=0;p.lvl=0;
      if(p.dec?.state==="configured")try{p.dec.reset();p.dec.close()}catch{}
    }
  }
  function syncMic(){
    for(const track of stream?.getAudioTracks()||[])track.enabled=sending();
    if(!sending())relayStop();
  }
  function suspendForNPC(on){
    if(npcSuspended===!!on)return;
    npcSuspended=!!on;syncMic();hello();draw();
  }

  async function myKeys() {
    if (!canRelay || keys) return;
    keys = await crypt.generateKey({ name: "ECDH", namedCurve: "P-256" }, !1, ["deriveKey"]);
    pub = b64(await crypt.exportKey("raw", keys.publicKey));
  }
  async function hello() {
    if (!active()) return;
    await myKeys().catch(() => {});
    const wrap = {};
    if (sending() && relay)
      for (const p of peers.values())
        if (!p.rtc && p.key) {
          const iv = crypto.getRandomValues(new Uint8Array(12));
          wrap[p.id] = [b64(iv), b64(await crypt.encrypt({ name: "AES-GCM", iv }, p.key, relay.raw))];
        }
    send("h", { n: name(), m: sending()?1:0, k: pub, r: wrap });
  }
  function peer(id) {
    let p = peers.get(id);
    if (!p) {
      if (peers.size > 7) return null;
      peers.set(id, (p = { id, n: "Гонщик", m: 0, t: 0, lvl: 0, tries: 0, next: 0 }));
    }
    return p;
  }
  const wantLink = (p) => (mic || p.m) && window.RTCPeerConnection;

  function openLink(p) {
    const pc = new RTCPeerConnection({ iceServers: ICE });
    shut(p);
    p.pc = pc;
    p.since = performance.now();
    pc.ontrack = (e) => {
      p.el ||= Object.assign(new Audio(), { autoplay: !0 });
      p.el.srcObject = new MediaStream([e.track]);
      p.el.muted = silent(p);
      p.el.play?.().catch(() => {});
    };
    pc.onconnectionstatechange = () => {
      if (p.pc !== pc) return;
      const on = pc.connectionState === "connected";
      if (on !== !!p.rtc) ((p.rtc = on), on && (p.tries = 0), relayNeed(), draw());
      if (pc.connectionState === "failed") (shut(p), (p.next = performance.now() + 12e3), relayNeed());
    };
    return pc;
  }
  function shut(p) {
    p.pc && ((p.pc.onconnectionstatechange = p.pc.ontrack = null), p.pc.close());
    p.pc = p.snd = null;
    p.rtc = !1;
    p.el && (p.el.srcObject = null);
    for(const src of p.playing||[])try{src.stop()}catch{}
    p.playing?.clear();p.at=0;
  }
  // Ждём, пока телефон узнает свои адреса, и отправляем всё одним письмом.
  const gather = (pc) =>
    new Promise((r) => {
      const end = setTimeout(r, 1800);
      const look = () => pc.iceGatheringState === "complete" && (clearTimeout(end), r());
      pc.addEventListener("icegatheringstatechange", look);
      look();
    });
  async function offer(p) {
    p.tries++;
    p.next = performance.now() + 15e3;
    const pc = openLink(p),
      tr = pc.addTransceiver("audio", { direction: "sendrecv" });
    p.snd = tr.sender;
    const a = (p.att = Vs(4));
    try {
      await tr.sender.replaceTrack(stream?.getAudioTracks()[0] || null);
      await pc.setLocalDescription(await pc.createOffer());
      await gather(pc);
      p.pc === pc && send("o", { to: p.id, a, s: pc.localDescription.sdp });
    } catch {
      p.pc === pc && shut(p);
    }
  }
  async function answer(p, a, sdp) {
    const pc = openLink(p);
    try {
      await pc.setRemoteDescription({ type: "offer", sdp });
      const tr = pc.getTransceivers()[0];
      tr.direction = "sendrecv";
      p.snd = tr.sender;
      await tr.sender.replaceTrack(stream?.getAudioTracks()[0] || null);
      await pc.setLocalDescription(await pc.createAnswer());
      await gather(pc);
      p.pc === pc && send("a", { to: p.id, a, s: pc.localDescription.sdp });
    } catch {
      p.pc === pc && shut(p);
    }
  }
  const setTrack = () => {
    for (const p of peers.values()) p.snd?.replaceTrack(stream?.getAudioTracks()[0] || null).catch(() => {});
  };

  // ---------- запасной путь через сервер игры
  const TAP = `registerProcessor("tap",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2880);this.n=0}process(i){const x=i[0][0];if(x)for(let k=0;k<x.length;k++){this.b[this.n++]=x[k];if(this.n===2880){this.port.postMessage(this.b.slice());this.n=0}}return true}})`;
  let starting = 0;
  async function relayStart() {
    if (relay || starting || !canRelay || !sending()) return;
    starting = 1;
    let ctx;
    try {
      const k = crypto.getRandomValues(new Uint8Array(16));
      ctx = new AudioContext({ sampleRate: 48000 });
      await ctx.audioWorklet
        .addModule("data:text/javascript," + encodeURIComponent(TAP))
        .catch(() => ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([TAP], { type: "text/javascript" }))));
      if (!sending()) return void ctx.close();
      const R = { ctx, raw: k, key: await crypt.importKey("raw", k, "AES-GCM", !1, ["encrypt"]), pack: [], ts: 0, hang: 0, seq: 0 };
      R.enc = new AudioEncoder({
        output(c) {
          const u = new Uint8Array(c.byteLength);
          c.copyTo(u);
          R.pack.push(b64(u));
          R.pack.length > 1 && flush(R);
        },
        error() {},
      });
      R.enc.configure({ codec: "opus", sampleRate: 48000, numberOfChannels: 1, bitrate: 16000, opus: { frameDuration: 60000 } });
      const src = ctx.createMediaStreamSource(stream),
        tap = new AudioWorkletNode(ctx, "tap", { numberOfOutputs: 0 });
      tap.port.onmessage = (e) => {
        if (relay !== R || !sending()) return;
        const d = e.data;
        let s = 0;
        for (let i = 0; i < d.length; i += 4) s += d[i] * d[i];
        // тишину не отправляем
        Math.sqrt((s * 4) / d.length) > 0.006 ? (R.hang = 8) : R.hang--;
        if (R.hang < 0) return void (R.pack.length && flush(R));
        const a = new AudioData({ format: "f32-planar", sampleRate: 48000, numberOfFrames: d.length, numberOfChannels: 1, timestamp: R.ts, data: d });
        R.ts += 60000;
        R.enc.encode(a);
        a.close();
      };
      src.connect(tap);
      relay = R;
      hello();
    } catch {
      ctx?.close().catch(() => {});
    } finally {
      starting = 0;
    }
  }
  async function flush(R) {
    const list = R.pack.splice(0),
      iv = crypto.getRandomValues(new Uint8Array(12)),
      q = ++R.seq,
      d = await crypt.encrypt({ name: "AES-GCM", iv }, R.key, Rp.encode(list.join(".")));
    relay === R && sending() && send("w", { q, i: b64(iv), d: b64(d) });
  }
  function relayStop() {
    if (!relay) return;
    const R = relay;
    relay = null;
    try {
      R.enc.close();
    } catch {}
    R.ctx.close().catch(() => {});
  }
  function relayNeed() {
    const now = performance.now(),
      need = sending() && [...peers.values()].some((p) => !p.rtc && p.key && now - p.t < 9e3 && now - (p.first || now) > 5e3);
    need ? relayStart() : relayStop();
  }
  function hear(p, bytes) {
    const c = ms.c;
    if (!c || p.rtc || silent(p)) return;
    if (!p.dec || p.dec.state === "closed") {
      p.ts = 0;
      p.dec = new AudioDecoder({
        output(a) {
          if(silent(p)||p.rtc){a.close();return}
          const n = a.numberOfFrames,
            f = new Float32Array(n);
          a.copyTo(f, { planeIndex: 0, format: "f32-planar" });
          const b = c.createBuffer(1, n, a.sampleRate);
          a.close();
          b.copyToChannel(f, 0);
          let s = 0;
          for (let i = 0; i < n; i += 8) s += f[i] * f[i];
          p.lvl = Math.max(p.lvl, Math.sqrt((s * 8) / n));
          const q = c.createBufferSource();
          q.buffer = b;
          q.connect(c.destination);
          // небольшой запас, чтобы голос не рвался от задержек сети
          if (!(p.at > c.currentTime)) p.at = c.currentTime + 0.2;
          if (p.at > c.currentTime + 1.2) return;
          q.start(p.at);
          (p.playing ||= new Set()).add(q);q.onended=()=>p.playing?.delete(q);
          p.at += n / b.sampleRate;
          p.got = (p.got || 0) + 1;
        },
        error() {},
      });
      p.dec.configure({ codec: "opus", sampleRate: 48000, numberOfChannels: 1 });
    }
    p.dec.decode(new EncodedAudioChunk({ type: "key", timestamp: p.ts, data: bytes }));
    p.ts += 60000;
  }

  // ---------- письма
  async function net(t, e) {
    if (!active() || !e || typeof e != "object" || !isId(e.f) || e.f === me || (e.to && e.to !== me)) return;
    const p = peer(e.f);
    if (!p) return;
    const now = performance.now();
    if (t === "vh") {
      const fresh = !p.t || now - p.t > 9e3;
      p.t = now;
      p.n = xs(e.n) || "Гонщик";
      const m = e.m ? 1 : 0;
      if (m !== p.m) ((p.m = m), m && (p.next = 0));
      m && (p.first ||= now);
      if (crypt && typeof e.k == "string" && e.k.length < 120 && e.k && e.k !== p.k) {
        p.k = e.k;
        p.key = null;
        try {
          await myKeys();
          const k = await crypt.importKey("raw", raw(e.k), { name: "ECDH", namedCurve: "P-256" }, !1, []);
          p.key = await crypt.deriveKey({ name: "ECDH", public: k }, keys.privateKey, { name: "AES-GCM", length: 128 }, !1, ["encrypt", "decrypt"]);
        } catch {}
      }
      const w = e.r?.[me];
      if (Array.isArray(w) && p.key)
        try {
          const k = await crypt.decrypt({ name: "AES-GCM", iv: raw(w[0]) }, p.key, raw(w[1]));
          p.wire = await crypt.importKey("raw", k, "AES-GCM", !1, ["decrypt"]);
        } catch {}
      fresh && hello();
      link(p);
      draw();
    } else if (t === "vo" && typeof e.s == "string" && e.f < me && /^[A-Z0-9]{4}$/.test(e.a || "")) {
      p.t ||= now;
      answer(p, e.a, e.s);
    } else if (t === "va" && typeof e.s == "string" && p.pc && e.a === p.att && p.pc.signalingState === "have-local-offer")
      p.pc.setRemoteDescription({ type: "answer", sdp: e.s }).catch(() => shut(p));
    else if (t === "vw" && p.wire && !p.rtc && typeof e.d == "string" && canRelay) {
      if (e.q <= (p.q || 0) && (p.q || 0) - e.q < 50) return;
      p.q = e.q;
      try {
        const d = Ap.decode(await crypt.decrypt({ name: "AES-GCM", iv: raw(e.i) }, p.wire, raw(e.d)));
        for (const x of d.split(".").slice(0, 4)) hear(p, raw(x));
      } catch {}
    } else if (t === "vt" && typeof e.x == "string") {
      if (now - (p.said || 0) < 250) return;
      p.said = now;
      const x = clean(e.x);
      x && say(xs(e.n) || p.n, x);
    }
  }
  const link = (p) => {
    wantLink(p) && !p.pc && me < p.id && performance.now() > p.next && p.tries < 4 && offer(p);
  };

  // ---------- микрофон
  function stopMic(){
    micEpoch++;asking=0;mic=0;
    stream?.getTracks().forEach(q=>q.stop());stream=null;
    setTrack();relayStop();
    try{if(navigator.audioSession)navigator.audioSession.type="auto"}catch{}
    hello();draw();
  }
  async function toggle() {
    if (mic||asking){stopMic();return;}
    if(!active())return;
    const old=Upd.APP&&!window.PerevalAndroid?.mic;
    if(old||!navigator.mediaDevices?.getUserMedia){
      note(old?"Для голоса нужно один раз поставить новую версию приложения":"Здесь микрофон недоступен. Открой игру по ссылке или в приложении",old);return;
    }
    const epoch=++micEpoch,forRoom=ce.room;
    asking=1;draw();
    let acquired;
    try{
      try{if(navigator.audioSession)navigator.audioSession.type="play-and-record"}catch{}
      acquired=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});
      if(epoch!==micEpoch||!active()||ce.room!==forRoom||document.hidden){acquired.getTracks().forEach(q=>q.stop());if(epoch===micEpoch){asking=0;draw()}return}
      stream=acquired;mic=1;asking=0;syncMic();
      stream.getAudioTracks()[0].onended=()=>mic&&stopMic();
      for(const p of peers.values()){p.first ||= performance.now();p.next=0;p.tries=0}
      setTrack();peers.forEach(link);
    }catch(x){
      if(epoch!==micEpoch)return;asking=0;
      note(x?.name==="NotFoundError"?"Микрофон не найден":"Разреши игре доступ к микрофону в настройках телефона");
    }
    no(20);hello();draw();
  }
  let noteT = 0;
  function note(text, link2) {
    const n = W("#tkn");
    n.replaceChildren(ee("span", 0, text));
    if (link2) {
      const a = ee("button", 0, "Скачать");
      a.onclick = () => (location.href = "https://lisan-arabic.github.io/lisan/pereval/");
      n.append(a);
    }
    n.hidden = !1;
    clearTimeout(noteT);
    noteT = setTimeout(() => (n.hidden = !0), 7000);
  }

  // ---------- текст
  const clean = (s) => String(s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").trim().slice(0, 120);
  function say(who, text, mine) {
    log.push({ who, text, mine });
    log.length > 60 && log.shift();
    const open = !W("#tkp").hidden;
    if (!mine && !open) {
      unread++;
      ms.tap?.();
      const d = ee("div");
      d.append(ee("b", 0, who + ": "), document.createTextNode(text));
      W("#tkl").append(d);
      while (W("#tkl").children.length > 3) W("#tkl").firstChild.remove();
      setTimeout(() => d.remove(), 8000);
    }
    open && paint();
    draw();
  }
  function paint() {
    const box = W("#tkg");
    box.replaceChildren(
      ...(log.length
        ? log.map((m) => {
            const d = ee("div", m.mine ? "my" : "");
            d.append(ee("b", 0, m.mine ? "Ты" : m.who), ee("span", 0, m.text));
            return d;
          })
        : [ee("p", 0, "Напиши другу. Сообщение появится у него прямо во время гонки.")]),
    );
    box.scrollTop = 1e6;
  }
  function post() {
    const i = W("#tki"),
      x = clean(i.value);
    if (!x) return;
    i.value = "";
    send("t", { x, n: name() });
    say(name(), x, 1);
  }
  function open(on) {
    W("#tkp").hidden = !on;
    if (on) {
      unread = 0;
      W("#tkl").replaceChildren();
      (paint(), (last = ""), draw());
      W("#tki").focus();
    } else W("#tki").blur();
  }
  let last = "";
  const speaker=ee("button");speaker.id="tklisten";
  const speakerIcon=()=>friendsAudio?"🔊":"🔇";
  W("#talk .tb").append(speaker);
  speaker.onclick=()=>{ms.start();friendsAudio=!friendsAudio;try{localStorage.setItem("perevalFriendsAudio",friendsAudio?"on":"off")}catch{};peers.forEach(silence);last="";draw()};
  const auto=ee("button");auto.id="tkauto";auto.style.cssText="min-height:40px;border:1px solid #ffffff30;border-radius:10px;background:#ffffff12;color:inherit;font:600 14px system-ui";
  W("#tkp").insertBefore(auto,W("#tkf"));
  auto.onclick=()=>{
    ms.start();
    if(!autoMic&&!confirm("При входе в комнаты друзей микрофон будет включаться автоматически, если устройство уже разрешило доступ. Все участники вашей комнаты смогут услышать вас. Включить?"))return;
    autoMic=!autoMic;try{localStorage.setItem("perevalAutoMic",autoMic?"on":"off")}catch{}
    if(autoMic&&!mic&&!asking)toggle();
    if(!autoMic)stopMic();
    draw();
  };
  function draw() {
    const on = active();
    W("#talk").hidden = !on;
    if (!on) return void (W("#tkp").hidden || open(!1));
    document.body.classList.toggle("talkrun", en !== "menu");
    const b = W("#tkm");
    b.setAttribute("aria-pressed", String(sending()));
    const label=asking?"Отменить запрос микрофона":npcSuspended&&mic?"Микрофон друзей приостановлен (NPC). Нажмите для выключения":mic?"Выключить микрофон":"Включить микрофон";
    b.setAttribute("aria-label",label);b.title=label;
    speaker.textContent=speakerIcon();speaker.setAttribute("aria-pressed",String(friendsAudio));speaker.setAttribute("aria-label",friendsAudio?"Отключить голоса друзей":"Включить голоса друзей");speaker.title=speaker.getAttribute("aria-label");
    auto.textContent="Микрофон при входе: "+(autoMic?"вкл":"выкл");auto.setAttribute("aria-pressed",String(autoMic));
    const c = W("#tkc i");
    c.hidden = !unread;
    c.textContent = unread > 9 ? "9+" : unread;
    const now = performance.now(),
      list = [...peers.values()].filter((p) => now - p.t < 9e3),
      sig = list.map((p) => p.id + p.n + p.m + (p.lvl > 0.012) + silent(p) + muted.has(p.id) + p.rtc).join("|");
    if (sig === last) return;
    last = sig;
    W("#tkw").replaceChildren(
      ...list.filter((p) => p.m && !silent(p)).map((p) => ee("li", p.lvl > 0.012 ? "on" : "", p.n)),
    );
    W("#tkf").replaceChildren(
      ...list.map((p) => {
        const li = ee("li"),
          q = ee("button", 0, muted.has(p.id) ? "Включить" : "Заглушить");
        q.onclick = () => {
          muted.has(p.id) ? muted.delete(p.id) : muted.add(p.id);
          silence(p);
          draw();
        };
        li.append(ee("span", 0, p.n + (p.m ? " · говорит" : " · микрофон выключен")), q);
        return li;
      }),
    );
  }
  // ---------- каждые четверть секунды: громкость друзей, связь, выход из комнаты
  let n = 0;
  setInterval(() => {
    const now = performance.now();
    if (active()) {
      gone = 0;
      if (room !== ce.room) {
        room && (stopMic(),drop(), (log.length = 0), (unread = 0));
        room = ce.room;
        hello();
        if(autoMic&&!mic&&!asking&&!document.hidden)toggle();
      }
      if (n % 12 === 0) hello();
    } else if (room && !gone) {gone=now;syncMic()}
    if(active())syncMic();
    // между заездами комната на секунду закрывается, связь не рвём
    if (room && gone && now - gone > 4000) {
      (mic||asking)&&stopMic();
      drop();
      log.length = unread = 0;
      room = "";
    }
    let loud = 0;
    for (const p of peers.values()) {
      p.lvl *= 0.6;
      if (p.rtc) {
        const a = p.pc.getReceivers?.()[0]?.getSynchronizationSources?.()[0]?.audioLevel;
        a > 0 && (p.lvl = Math.max(p.lvl, a));
      }
      if (now - p.t > 15e3 && p.t) (shut(p), peers.delete(p.id));
      else if (p.pc && !p.rtc && now - p.since > 11e3) shut(p);
      link(p);
      p.lvl > 0.012 && !silent(p) && (loud = 1);
    }
    // когда друг говорит, мотор звучит тише
    window.__duck = loud ? 0.4 : 1;
    n % 4 === 0 && relayNeed();
    n++;
    draw();
  }, 250);
  function drop() {
    for (const p of peers.values()) (shut(p), p.dec?.state === "configured" && p.dec.close());
    peers.clear();
    window.__duck = 1;
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stopMic();else{syncMic();hello();draw()}});

  const stop = (e) => e.stopPropagation();
  for (const id of ["#talk", "#tkp"]) for (const k of ["pointerdown", "touchstart"]) W(id).addEventListener(k, stop);
  W("#tkm").onclick = () => (ms.start(), toggle());
  W("#tkc").onclick = () => open(W("#tkp").hidden);
  W("#tkx").onclick = () => open(!1);
  W("#tks").onclick = post;
  for (const k of ["keydown", "keyup"])
    W("#tki").addEventListener(k, (e) => {
      e.stopPropagation();
      if (k === "keydown" && e.key === "Enter") (post(), en === "menu" || open(!1));
      if (k === "keydown" && e.key === "Escape") open(!1);
    });
  return { net, toggle, peers, log, suspendForNPC, get mic() { return mic; }, get transmitting(){return sending()},get friendsAudio(){return friendsAudio}, get relay() { return !!relay; }, open };
})();
window.__talk = Talk;
