import { CLIPS, VOTE_START, VOTE_END } from "./clips.js?v=5";
import { firebaseConfig } from "./firebase-config.js";

const $ = (s, r = document) => r.querySelector(s);
const configured = !Object.values(firebaseConfig).some((v) => String(v).startsWith("DAN_VAO_DAY"));

// ---------- Trạng thái ----------
const state = { user: null, myVotes: new Set(), counts: {}, busy: false, pendingClip: null };
let backend; // { login, logout, onUser, loadMyVotes, watchCounts, castVote }

// ---------- Tiện ích ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const phase = () => { const n = Date.now(); return n < +VOTE_START ? "before" : n >= +VOTE_END ? "closed" : "open"; };

function toast(msg, err = false) {
  const t = $("#toast");
  t.textContent = msg; t.className = "toast show" + (err ? " err" : "");
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.className = "toast"), 4200);
}
function confetti() {
  const colors = ["#ffc83d", "#ff8a1f", "#2f6bff", "#fff", "#22b14c"];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement("i");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = colors[i % colors.length];
    c.style.animationDelay = Math.random() * 0.6 + "s";
    c.style.animationDuration = 2 + Math.random() * 1.6 + "s";
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 4500);
  }
}
function openModal(id) { $(id).hidden = false; }
function closeModals() { document.querySelectorAll(".modal").forEach((m) => (m.hidden = true)); $("#vmPlayer").innerHTML = ""; }
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-close]") || e.target.classList.contains("modal")) closeModals();
});
document.addEventListener("keydown", (e) => e.key === "Escape" && closeModals());

// ---------- Backend thật (Firebase) ----------
async function makeFirebaseBackend() {
  const V = "10.12.2";
  const base = `https://www.gstatic.com/firebasejs/${V}`;
  const [{ initializeApp }, A, F] = await Promise.all([
    import(`${base}/firebase-app.js`), import(`${base}/firebase-auth.js`), import(`${base}/firebase-firestore.js`),
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  const db = F.getFirestore(app);
  return {
    login: () => A.signInWithPopup(auth, new A.GoogleAuthProvider()),
    logout: () => A.signOut(auth),
    onUser: (cb) => A.onAuthStateChanged(auth, (u) => cb(u && { uid: u.uid, name: u.displayName || u.email, email: u.email, photo: u.photoURL })),
    // Mỗi (tài khoản, MV) là 1 tài liệu votes/{uid}_{clipId}: tạo 1 lần, không sửa/xóa
    async loadMyVotes(uid) {
      const out = [];
      await Promise.all(CLIPS.map(async (c) => {
        const snap = await F.getDoc(F.doc(db, "votes", `${uid}_${c.id}`));
        if (snap.exists()) out.push(c.id);
      }));
      return out;
    },
    watchCounts(cb) {
      return F.onSnapshot(F.collection(db, "clips"), (snap) => {
        const m = {}; snap.forEach((d) => (m[d.id] = d.data().count || 0)); cb(m);
      }, () => {});
    },
    async castVote(uid, clipId) {
      const voteRef = F.doc(db, "votes", `${uid}_${clipId}`);
      const clipRef = F.doc(db, "clips", clipId);
      await F.runTransaction(db, async (tx) => {
        const v = await tx.get(voteRef);
        if (v.exists()) throw Object.assign(new Error("already"), { code: "already" });
        const c = await tx.get(clipRef);
        tx.set(voteRef, { clipId, createdAt: F.serverTimestamp() });
        tx.set(clipRef, { count: (c.exists() ? c.data().count || 0 : 0) + 1 });
      });
    },
  };
}

// ---------- Backend DEMO (localStorage) ----------
function makeDemoBackend() {
  const K = "demo-mv-vote", U = "demo-mv-user";
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let userCb = () => {}, countCb = () => {};
  const counts = () => { const m = {}; CLIPS.forEach((c) => (m[c.id] = 0)); read(K, []).forEach((id) => (m[id] = 1)); return m; };
  return {
    async login() { const u = { uid: "demo", name: "Người dùng Demo", email: "demo@example.com", photo: "" }; write(U, u); userCb(u); },
    async logout() { write(U, null); userCb(null); },
    onUser(cb) { userCb = cb; cb(read(U, null)); },
    async loadMyVotes() { return read(K, []); },
    watchCounts(cb) { countCb = cb; cb(counts()); return () => {}; },
    async castVote(_uid, clipId) {
      const v = read(K, []);
      if (v.includes(clipId)) throw Object.assign(new Error("already"), { code: "already" });
      write(K, [...v, clipId]); countCb(counts());
    },
  };
}

// ---------- Hiển thị ----------
function renderAuth() {
  const el = $("#auth");
  if (!state.user) {
    el.innerHTML = `<button class="btn btn-google" id="loginBtn">
      <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
      Đăng nhập Google</button>`;
    $("#loginBtn").onclick = doLogin;
  } else {
    const p = state.user.photo ? `<img class="avatar" src="${esc(state.user.photo)}" alt="" referrerpolicy="no-referrer">` : "";
    el.innerHTML = `${p}<span class="who">${esc(state.user.name)}</span><button class="btn btn-ghost btn-sm" id="logoutBtn">Đăng xuất</button>`;
    $("#logoutBtn").onclick = () => backend.logout();
  }
}

const PLAY = `<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>`;

function thumbHtml(c) {
  const img = c.cover ? c.cover : c.youtubeId ? `https://img.youtube.com/vi/${encodeURIComponent(c.youtubeId)}/hqdefault.jpg` : "";
  return `${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ""}
    <span class="play">${PLAY}</span>${c.youtubeId || c.videoUrl ? "" : `<span class="soon">Sắp ra mắt</span>`}`;
}

function renderGrid() {
  const total = CLIPS.reduce((a, c) => a + (state.counts[c.id] || 0), 0);
  const ph = phase();
  const max = Math.max(0, ...CLIPS.map((c) => state.counts[c.id] || 0));
  const leaders = CLIPS.filter((c) => max > 0 && (state.counts[c.id] || 0) === max);
  const leaderId = leaders.length === 1 ? leaders[0].id : null;
  $("#grid").innerHTML = CLIPS.map((c, i) => {
    const n = state.counts[c.id] || 0, pct = total ? Math.round((n / total) * 100) : 0;
    const mine = state.myVotes.has(c.id);
    const disabled = ph !== "open" || mine;
    const label = mine ? "✓ Đã bình chọn" : ph === "before" ? "Chưa mở bình chọn" : ph === "closed" ? "Đã kết thúc" : "Bình chọn";
    return `<article class="card${mine ? " voted" : ""}${leaderId === c.id ? " leader" : ""}" data-id="${c.id}">
      <span class="tag tag-num">MV ${i + 1}</span>
      ${leaderId === c.id ? `<span class="tag tag-leader">🔥 Dẫn đầu</span>` : ""}${mine ? `<span class="tag tag-mine">✓ Bạn đã chọn</span>` : ""}
      <button class="thumb" data-act="watch" aria-label="Xem ${esc(c.title)}">${thumbHtml(c)}</button>
      <div class="card-body">
        <h3>${esc(c.title)}</h3><div class="team">${esc(c.team)}</div><p class="desc">${esc(c.desc)}</p>
        <div class="meter">
          <div class="meter-top"><span class="meter-n">${n}<small>phiếu</small></span><span class="meter-p">${pct}%</span></div>
          <div class="bar"><i style="width:${pct}%"></i></div>
        </div>
        <div class="card-actions">
          <button class="btn btn-ghost" data-act="watch">▶ Xem</button>
          <button class="btn btn-primary btn-vote${mine ? " is-mine" : ""}" data-act="vote" ${disabled ? "disabled" : ""}>${label}</button>
        </div>
      </div></article>`;
  }).join("");
  updateChrome(total);
}

// Thanh trạng thái: tổng phiếu, nhãn "đang mở", thanh hành động cho điện thoại
let dockAction = null;
function updateChrome(total) {
  if (total === undefined) total = CLIPS.reduce((a, c) => a + (state.counts[c.id] || 0), 0);
  $("#statVotes").textContent = total;
  const ph = phase();
  const pill = $("#livePill");
  pill.dataset.state = ph;
  $("#liveText").textContent = ph === "before" ? "Sắp mở bình chọn" : ph === "open" ? "Đang mở bình chọn" : "Đã kết thúc bình chọn";

  const dock = $("#dock"), txt = $("#dockText"), btn = $("#dockBtn");
  let t, b, act;
  if (ph === "before") { t = "<b>Chưa đến giờ bình chọn</b>Bắt đầu 19h00 ngày 01/12"; b = "Xem MV"; act = "list"; }
  else if (ph === "closed") { t = "<b>Bình chọn đã kết thúc</b>Cảm ơn bạn đã tham gia"; b = "Xem kết quả"; act = "list"; }
  else if (!state.user) { t = "<b>Đăng nhập để bình chọn</b>Được vote nhiều MV, mỗi MV 1 lần"; b = "Đăng nhập Google"; act = "login"; }
  else if (!state.myVotes.size) { t = "<b>Chọn MV yêu thích</b>Bạn có thể bình chọn nhiều MV"; b = "Chọn MV ▾"; act = "list"; }
  else { const n = state.myVotes.size, all = n === CLIPS.length; t = `<b>Bạn đã bình chọn ${n}/${CLIPS.length} MV 🎉</b>${all ? "Cảm ơn bạn đã bình chọn đủ" : "Bấm để bình chọn thêm MV khác"}`; b = all ? "Xem kết quả" : "Xem MV ▾"; act = "list"; }
  txt.innerHTML = t; btn.textContent = b; dockAction = act;
  dock.hidden = false;
  document.body.classList.add("has-dock");
}
$("#dockBtn").onclick = () => (dockAction === "login" ? doLogin() : $("#clips").scrollIntoView({ behavior: "smooth" }));

function renderAll() { renderAuth(); renderGrid(); }

// ---------- Hành động ----------
async function doLogin() {
  try { await backend.login(); }
  catch (e) { if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") toast("Đăng nhập chưa thành công. Vui lòng thử lại.", true); }
}

function watch(id) {
  const c = CLIPS.find((x) => x.id === id);
  $("#vmTitle").textContent = `${c.title} – ${c.team}`;
  const poster = c.cover ? ` poster="${esc(c.cover)}"` : "";
  $("#vmPlayer").innerHTML = c.videoUrl
    ? `<video controls autoplay playsinline preload="metadata"${poster} src="${esc(c.videoUrl)}"></video>`
    : c.youtubeId
    ? `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(c.youtubeId)}?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
    : `<p>Video sẽ được cập nhật sớm.</p>`;
  $("#vmActions").innerHTML = `<button class="btn btn-primary" data-act="vote-modal" data-id="${c.id}">Bình chọn MV này</button>`;
  openModal("#videoModal");
}

function askVote(id) {
  if (phase() !== "open") return toast(phase() === "before" ? "Bình chọn chưa bắt đầu." : "Bình chọn đã kết thúc.", true);
  if (!state.user) { toast("Vui lòng đăng nhập Google để bình chọn."); return doLogin(); }
  if (state.myVotes.has(id)) return toast("Bạn đã bình chọn MV này rồi, mỗi MV chỉ được 1 lần.", true);
  const c = CLIPS.find((x) => x.id === id), i = CLIPS.indexOf(c) + 1;
  state.pendingClip = id;
  $("#cfText").innerHTML = `Bạn chọn <b>MV ${i} – ${esc(c.title)}</b> (${esc(c.team)}).`;
  closeModals(); openModal("#confirmModal");
}

$("#cfOk").onclick = async () => {
  if (state.busy || !state.pendingClip) return;
  state.busy = true; $("#cfOk").disabled = true;
  try {
    await backend.castVote(state.user.uid, state.pendingClip);
    state.myVotes.add(state.pendingClip); closeModals(); renderGrid(); confetti(); toast("Bình chọn thành công. Cảm ơn bạn!");
  } catch (e) {
    closeModals();
    if (e.code === "already") { state.myVotes = new Set(await backend.loadMyVotes(state.user.uid)); renderGrid(); toast("Bạn đã bình chọn MV này rồi.", true); }
    else { console.error("castVote lỗi:", e); toast(phase() !== "open" ? "Ngoài thời gian bình chọn." : `Không gửi được phiếu (${e.code || e.message}). Vui lòng thử lại.`, true); }
  } finally { state.busy = false; $("#cfOk").disabled = false; state.pendingClip = null; }
};

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const id = b.dataset.id || b.closest(".card")?.dataset.id;
  if (b.dataset.act === "watch") watch(id);
  else if (b.dataset.act === "vote" || b.dataset.act === "vote-modal") askVote(id);
});

// ---------- Đếm ngược ----------
let lastPhase = "";
function tick() {
  const ph = phase(), now = Date.now();
  const target = ph === "before" ? +VOTE_START : +VOTE_END;
  $("#cdLabel").textContent = ph === "before" ? "Bình chọn bắt đầu sau" : ph === "open" ? "Bình chọn kết thúc sau" : "Bình chọn đã kết thúc";
  const left = ph === "closed" ? 0 : Math.max(0, target - now);
  const s = Math.floor(left / 1000);
  $("#cdD").textContent = pad(Math.floor(s / 86400)); $("#cdH").textContent = pad(Math.floor((s % 86400) / 3600));
  $("#cdM").textContent = pad(Math.floor((s % 3600) / 60)); $("#cdS").textContent = pad(s % 60);
  if (ph !== lastPhase) { lastPhase = ph; renderGrid(); }
}

// ---------- Khởi động ----------
(async function init() {
  const img = $("#heroTitleImg");
  img.onload = () => { img.hidden = false; $("#heroTitleText").hidden = true; };
  img.src = "assets/title.png";

  $("#demoBanner").hidden = configured;
  try { backend = configured ? await makeFirebaseBackend() : makeDemoBackend(); }
  catch { backend = makeDemoBackend(); $("#demoBanner").hidden = false; toast("Không kết nối được Firebase, đang chạy chế độ demo.", true); }

  const tb = $("#topbar");
  const onScroll = () => tb.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  } else document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));

  renderAll(); tick(); setInterval(tick, 1000);
  backend.watchCounts((m) => { state.counts = m; renderGrid(); });
  backend.onUser(async (u) => {
    state.user = u; state.myVotes = new Set(u ? await backend.loadMyVotes(u.uid).catch(() => []) : []); renderAll();
  });
})();
