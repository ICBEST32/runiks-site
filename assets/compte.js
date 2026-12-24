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
  const maj = () => {
    let r = Math.max(0, OUVERTURE.getTime() - Date.now());
    const j = Math.floor(r / 864e5); r -= j * 864e5;
    const h = Math.floor(r / 36e5); r -= h * 36e5;
    const m = Math.floor(r / 6e4); r -= m * 6e4;
    const s = Math.floor(r / 1e3);
    blocs.forEach(b => b.innerHTML =
      [[j, "jours"], [h, "heures"], [m, "min"], [s, "sec"]]
        .map(([v, t]) => `<div class="case-temps"><b>${deux(v)}</b><span>${t}</span></div>`).join(""));
    if (Compte.ouvert()) { clearInterval(id); if (fini) fini(); }
  };
  const id = setInterval(maj, 1000); maj();
}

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
