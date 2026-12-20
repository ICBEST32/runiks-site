// Runiks : en-tête, pied de page et petites animations partagés par toutes les pages.
const LIENS = {
  itch: "https://icbest32.itch.io/runiks",
  cagnotte: "https://www.leetchi.com/fr/c/runiks-2287887436",
  youtube: "https://www.youtube.com/@twinetic02",
  discord: "https://discord.gg/uh3mncezk",
};

(function () {
  const page = document.body.dataset.page || "";
  const menu = [
    ["index.html", "Accueil", "accueil"],
    ["jouer.html", "Jouer", "jouer"],
    ["soutenir.html", "Soutenir", "soutenir"],
    ["avis.html", "Ton avis", "avis"],
  ];

  const nav = document.createElement("header");
  nav.className = "nav";
  nav.innerHTML = `
    <a class="marque" href="index.html"><img src="assets/img/favicon.png" alt=""><span class="titre-or">RUNIKS</span></a>
    <nav class="liens">${menu.map(([h, t, id]) => `<a href="${h}" class="${id === page ? "actif" : ""}">${t}</a>`).join("")}
      <a class="btn petit" href="jouer.html">▶ Jouer</a></nav>
    <button class="burger" aria-label="Menu">☰</button>`;
  document.body.prepend(nav);
  nav.querySelector(".burger").onclick = () => nav.classList.toggle("ouvert");
  const fond = () => nav.classList.toggle("plein", scrollY > 40 || page !== "accueil");
  addEventListener("scroll", fond, { passive: true }); fond();

  const pied = document.createElement("footer");
  pied.innerHTML = `
    <div class="largeur">
      <div class="marque"><img src="assets/img/logo.png" alt="Runiks">
        <div><div class="pixel titre-or" style="font-size:30px">RUNIKS</div>
        <div style="color:var(--creme2);font-size:15px">Un jeu d'aventure ninja en pixel art</div></div></div>
      <nav>${menu.map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}
        <a href="${LIENS.itch}" target="_blank" rel="noopener">itch.io</a>
        <a href="${LIENS.discord}" target="_blank" rel="noopener">Discord</a>
        <a href="${LIENS.youtube}" target="_blank" rel="noopener">YouTube</a></nav>
    </div>
    <small>Runiks · fait avec passion par une petite équipe et des artistes bénévoles · ${new Date().getFullYear()}</small>`;
  document.body.append(pied);

  // Liens partagés : <a data-lien="cagnotte">
  document.querySelectorAll("[data-lien]").forEach(a => { a.href = LIENS[a.dataset.lien]; a.target = "_blank"; a.rel = "noopener"; });

  // Apparition au défilement
  const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("vu"); obs.unobserve(e.target); } }), { threshold: .15 });
  document.querySelectorAll(".revele").forEach(el => obs.observe(el));

  // Vidéos : ne jouer que celles qui sont à l'écran
  const vids = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target; if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
  }), { threshold: .1 });
  document.querySelectorAll("video[data-auto]").forEach(v => vids.observe(v));

  // Compteurs
  const cpt = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; cpt.unobserve(e.target);
    const fin = +e.target.dataset.compte, t0 = performance.now();
    const pas = t => { const k = Math.min(1, (t - t0) / 1400); e.target.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(pas); };
    requestAnimationFrame(pas);
  }), { threshold: .5 });
  document.querySelectorAll("[data-compte]").forEach(el => cpt.observe(el));

  // Visionneuse d'images
  const vis = document.createElement("div"); vis.className = "visionneuse"; vis.innerHTML = "<img alt=''>";
  document.body.append(vis); vis.onclick = () => vis.classList.remove("ouverte");
  document.querySelectorAll("[data-zoom]").forEach(img => img.onclick = () => { vis.firstChild.src = img.src; vis.classList.add("ouverte"); });
  addEventListener("keydown", e => { if (e.key === "Escape") vis.classList.remove("ouverte"); });

  // Braises qui montent (en-tête)
  const toile = [...document.querySelectorAll("canvas.braises")].find(c => c.offsetParent !== null);
  if (toile && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const c = toile.getContext("2d"); let W, H; const parts = [];
    const taille = () => { W = toile.width = toile.offsetWidth; H = toile.height = toile.offsetHeight; };
    addEventListener("resize", taille); taille();
    for (let i = 0; i < 60; i++) parts.push({ x: Math.random() * W, y: Math.random() * H, v: .3 + Math.random() * .9, s: 2 + Math.random() * 3 | 0, p: Math.random() * 6 });
    (function boucle() {
      c.clearRect(0, 0, W, H);
      for (const q of parts) {
        q.y -= q.v; q.p += .02; q.x += Math.sin(q.p) * .4;
        if (q.y < -10) { q.y = H + 10; q.x = Math.random() * W; }
        const a = Math.min(1, q.y / H + .2);
        c.fillStyle = `rgba(255,${150 + q.s * 20 | 0},60,${a * .8})`;
        c.fillRect(q.x | 0, q.y | 0, q.s, q.s);
      }
      requestAnimationFrame(boucle);
    })();
  }
})();

const SHURIKEN = `<svg viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges"><path d="M7 0h2v5h1l2-2 1 1-2 2v1h5v2h-5v1l2 2-1 1-2-2h-1v5H7v-5H6l-2 2-1-1 2-2V9H0V7h5V6L3 4l1-1 2 2h1z"/><rect x="7" y="7" width="2" height="2" fill="#1a0d15"/></svg>`;
document.querySelectorAll(".separateur").forEach(s => s.innerHTML = SHURIKEN);
