// Runiks : avant l'ouverture de la bêta (25 décembre 2026, minuit à Paris), le site ne montre que
// le décompte et la page Compte. Chargé dans le <head> de chaque page, avant tout affichage.
// compte.js lève le verrou pour les admins, et renvoie les autres vers l'accueil.
(function () {
  if (Date.now() >= Date.parse("2026-12-25T00:00:00+01:00")) return;
  const html = document.documentElement;
  html.classList.add("avant");
  const nom = location.pathname.split("/").pop() || "index.html";
  if (nom !== "index.html" && nom !== "compte.html") html.classList.add("bloque");
  // Page restée ouverte au passage de minuit : le menu et le pied de page reviennent sans recharger
  const id = setInterval(() => {
    if (Date.now() < Date.parse("2026-12-25T00:00:00+01:00")) return;
    clearInterval(id); html.classList.remove("avant", "bloque");
  }, 1000);
})();
