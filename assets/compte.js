// Runiks : comptes joueurs (Supabase) et date d'ouverture de la bêta.
// Les deux valeurs ci-dessous sont PUBLIQUES (adresse du projet et clé « anon »), on peut les
// mettre dans le site sans risque : la sécurité est faite par les règles de la base (RLS).
const SUPABASE = {
  url: "https://aatlwyucgklixhgrjsus.supabase.co",
  cle: "sb_publishable_aRp05NhkKfG7JjoypjZc4w_OV4K3b3o",   // clé publique (publishable)
};

// Ouverture de la bêta : 25 décembre 2026 à 00:00, heure de Paris.
const OUVERTURE = new Date("2026-12-25T00:00:00+01:00");
// Adresse du site (runiks.vercel.app, ou l ancienne GitHub Pages) : les liens des e-mails ramènent au même endroit
const ADRESSE_SITE = new URL(".", location.href).href;

const Compte = (() => {
  let client = null;
  let pret = null;

  function actif() { return !!(SUPABASE.url && SUPABASE.cle); }

  function charger() {
    if (!actif()) return Promise.resolve(null);
    if (!pret) {
      pret = import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm").then(m => {
        client = m.createClient(SUPABASE.url, SUPABASE.cle, { auth: { persistSession: true, detectSessionInUrl: true } });
        return client;
      });
    }
    return pret;
  }

  async function utilisateur() {
    const c = await charger(); if (!c) return null;
    const { data } = await c.auth.getSession();
    return data.session ? data.session.user : null;
  }

  // Profil : pseudo et rôle admin (le rôle ne se change que depuis Supabase, jamais depuis le site)
  async function profil() {
    const c = await charger(); const u = await utilisateur();
    if (!c || !u) return null;
    const { data } = await c.from("profils").select("*").eq("id", u.id).maybeSingle();
    return { id: u.id, email: u.email, pseudo: (data && data.pseudo) || (u.user_metadata || {}).pseudo || "",
             admin: !!(data && data.admin), prevenir: !!(data && data.prevenir),
             maj: data && "prevenir_maj" in data ? !!data.prevenir_maj : null };   // null : colonne pas encore créée
  }

  async function inscrire(pseudo, email, mdp, prevenir) {
    const c = await charger();
    // Avant l'ouverture, la case demande le mail d'ouverture ; après, les mails de mise à jour
    const choix = ouvert() ? { prevenir: false, prevenir_maj: !!prevenir } : { prevenir: !!prevenir, prevenir_maj: false };
    return c.auth.signUp({ email, password: mdp, options: { data: { pseudo, ...choix }, emailRedirectTo: ADRESSE_SITE + "compte.html?bienvenue=1" } });
  }
  async function connecter(email, mdp) { const c = await charger(); return c.auth.signInWithPassword({ email, password: mdp }); }
  async function deconnecter() { const c = await charger(); if (c) await c.auth.signOut(); }
  async function oubli(email) {
    const c = await charger();
    return c.auth.resetPasswordForEmail(email, { redirectTo: ADRESSE_SITE + "compte.html?nouveau=1" });
  }
  async function nouveauMdp(mdp) { const c = await charger(); return c.auth.updateUser({ password: mdp }); }
  async function surChangement(f) { const c = await charger(); if (c) c.auth.onAuthStateChange((e, s) => f(e, s)); }

  // Fonctions de la base (panneau admin, choix « préviens-moi ») : la base refuse ce qui n'est pas permis
  async function rpc(nom, args) { const c = await charger(); return c.rpc(nom, args || {}); }

  function ouvert() { return Date.now() >= OUVERTURE.getTime(); }

  return { actif, charger, utilisateur, profil, inscrire, connecter, deconnecter, oubli, nouveauMdp, surChangement, ouvert, rpc };
})();

// Décompte : remplit tous les éléments [data-decompte] (jours, heures, minutes, secondes)
function lancerDecompte(fini) {
  const blocs = document.querySelectorAll("[data-decompte]");
  if (!blocs.length) return;
  const deux = n => String(n).padStart(2, "0");
  const attendait = !Compte.ouvert();
  const maj = () => {
    let r = Math.max(0, OUVERTURE.getTime() - Date.now());
    const j = Math.floor(r / 864e5); r -= j * 864e5;
    const h = Math.floor(r / 36e5); r -= h * 36e5;
    const m = Math.floor(r / 6e4); r -= m * 6e4;
    const s = Math.floor(r / 1e3);
    blocs.forEach(b => b.innerHTML =
      [[j, "jours"], [h, "heures"], [m, "min"], [s, "sec"]]
        .map(([v, t]) => `<div class="case-temps"><b>${deux(v)}</b><span>${t}</span></div>`).join(""));
    if (Compte.ouvert()) {
      clearInterval(id);
      // Le décompte vient d'arriver à zéro sous les yeux du visiteur : feu d'artifice.
      // L'accueil se recharge à ce moment-là : il le lance après le rechargement.
      if (attendait) {
        if (document.body.dataset.page === "accueil") { try { sessionStorage.setItem("feu", "1"); } catch {} }
        else feuArtifice();
      }
      if (fini) fini();
    }
  };
  const id = setInterval(maj, 1000); maj();
}

// Feu d'artifice en pixels par-dessus la page, une seule fois, sans gêner les clics
let feuLance = false;
function feuArtifice(duree = 10) {
  if (feuLance || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  feuLance = true;
  const toile = document.createElement("canvas"), c = toile.getContext("2d");
  toile.id = "feu"; toile.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:9999;pointer-events:none";
  document.body.append(toile);
  const taille = () => { toile.width = innerWidth; toile.height = innerHeight; };
  taille(); addEventListener("resize", taille);
  const COULEURS = ["#ffd27a", "#f2b544", "#d63a2f", "#ff7a4a", "#fff3d6", "#5bb8ff", "#8be07a"];
  const hasard = (a, b) => a + Math.random() * (b - a);
  const fusees = [], eclats = [];
  let t = 0, prochaine = 0, avant = performance.now();
  const image = maintenant => {
    const d = Math.min(.05, (maintenant - avant) / 1000); avant = maintenant; t += d;
    prochaine -= d;
    if (t < duree && prochaine <= 0) {
      prochaine = t > duree - 2 ? .14 : hasard(.25, .6);   // bouquet final
      const but = toile.height * hasard(.12, .45);
      fusees.push({ x: toile.width * hasard(.12, .88), y: toile.height, but, v: (toile.height - but) / .8, c: COULEURS[Math.random() * COULEURS.length | 0] });
    }
    c.clearRect(0, 0, toile.width, toile.height);
    for (let i = fusees.length - 1; i >= 0; i--) {
      const f = fusees[i]; f.y -= f.v * d;
      c.fillStyle = f.c; c.fillRect(f.x | 0, f.y | 0, 4, 12);
      if (f.y > f.but) continue;
      fusees.splice(i, 1);
      const n = 54, force = hasard(150, 270);
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2, v = force * (k % 2 ? 1 : .6) * hasard(.9, 1.1);
        eclats.push({ x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: hasard(.9, 1.5), max: 1.5, c: k % 5 ? f.c : "#fff3d6", t: k % 3 ? 5 : 7 });
      }
    }
    for (let i = eclats.length - 1; i >= 0; i--) {
      const e = eclats[i]; e.vie -= d;
      if (e.vie <= 0) { eclats.splice(i, 1); continue; }
      const frein = Math.pow(.25, d); e.vx *= frein; e.vy = e.vy * frein + 130 * d;
      e.x += e.vx * d; e.y += e.vy * d;
      c.globalAlpha = Math.min(1, e.vie / e.max * 1.6); c.fillStyle = e.c;
      c.fillRect(e.x - e.x % 2, e.y - e.y % 2, e.t, e.t);
    }
    c.globalAlpha = 1;
    if (t < duree || fusees.length || eclats.length) requestAnimationFrame(image);
    else { removeEventListener("resize", taille); toile.remove(); }
  };
  requestAnimationFrame(image);
}
try { if (sessionStorage.getItem("feu")) { sessionStorage.removeItem("feu"); feuArtifice(); } } catch {}

// Lien « Compte » dans le menu, avec le pseudo une fois connecté
(async function () {
  const liens = document.querySelector(".nav .liens");
  if (!liens) return;
  const a = document.createElement("a");
  a.href = "compte.html"; a.textContent = "Compte";
  if (document.body.dataset.page === "compte") a.className = "actif";
  liens.insertBefore(a, liens.querySelector(".btn"));
  const p = await Compte.profil().catch(() => null);
  if (p) a.textContent = "👤 " + (p.pseudo || "Mon compte");
  if (p && p.admin) {
    const b = document.createElement("a");
    b.href = "admin.html"; b.textContent = "👑 Panneau";
    if (document.body.dataset.page === "admin") b.className = "actif";
    liens.insertBefore(b, a);
  }
  leverVerrou(p);
})();

// Avant l'ouverture : un admin voit tout le site, les autres sont renvoyés vers le décompte
function leverVerrou(p) {
  const html = document.documentElement;
  if (!html.classList.contains("avant")) return;
  if (p && p.admin) { html.classList.remove("avant", "bloque"); return; }
  if (html.classList.contains("bloque")) location.replace("index.html");
}
// Si le menu n'existe pas (page sans en-tête), on vérifie quand même
if (!document.querySelector(".nav .liens") && document.documentElement.classList.contains("bloque"))
  Compte.profil().catch(() => null).then(leverVerrou);
