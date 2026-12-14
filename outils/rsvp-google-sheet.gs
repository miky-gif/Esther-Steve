/**
 * Confirmations de présence · Mariage d'Esther & Steve
 *
 * Reçoit les réponses du formulaire du site et les range dans ce Google Sheets,
 * puis envoie un e-mail de notification au propriétaire du tableau.
 *
 * Installation (5 minutes, voir aussi le README) :
 *  1. Créer un Google Sheets vide, par ex. « Mariage – Confirmations ».
 *  2. Menu Extensions > Apps Script, effacer le contenu et coller ce fichier.
 *  3. Enregistrer, puis Déployer > Nouveau déploiement > type « Application Web » :
 *       - Exécuter en tant que : Moi
 *       - Qui a accès : Tout le monde
 *     Autoriser l'accès demandé par Google.
 *  4. Copier l'URL qui se termine par /exec et la coller dans js/main.js :
 *       CONFIG.rsvp.googleSheet = "https://script.google.com/macros/s/…/exec"
 */

const ONGLET = "Confirmations";
const ENVOYER_EMAIL = true; // false pour ne pas recevoir d'e-mail à chaque réponse
const COLONNES = ["Date", "Prénom et nom", "Présence", "Personnes", "Moments", "Contact", "Message"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const p = (e && e.parameter) || {};
    const feuille = preparerFeuille_();
    const ligne = [
      new Date(),
      propre_(p.nom, 80),
      propre_(p.presence, 10),
      Number(p.personnes) || 0,
      propre_(p.moments, 120),
      propre_(p.contact, 100),
      propre_(p.message, 1500),
    ];
    if (!ligne[1]) return reponse_({ ok: false });
    feuille.appendRow(ligne);

    if (ENVOYER_EMAIL) {
      const oui = ligne[2] === "Oui";
      MailApp.sendEmail({
        to: Session.getEffectiveUser().getEmail(),
        subject: (oui ? "✅ " : "❌ ") + ligne[1] + (oui ? " sera présent(e) (" + ligne[3] + " pers.)" : " ne pourra pas venir"),
        body: [
          "Nouvelle réponse sur le site du mariage :",
          "",
          "Prénom et nom : " + ligne[1],
          "Présence : " + ligne[2],
          oui ? "Personnes : " + ligne[3] : null,
          ligne[4] ? "Moments : " + ligne[4] : null,
          ligne[5] ? "Contact : " + ligne[5] : null,
          ligne[6] ? "Message : " + ligne[6] : null,
          "",
          "Toutes les réponses : " + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
        ].filter((l) => l !== null).join("\n"),
      });
    }
    return reponse_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// Petite page de vérification si on ouvre l'URL dans un navigateur
function doGet() {
  return reponse_({ ok: true, message: "Le formulaire de confirmation est bien relié." });
}

function preparerFeuille_() {
  const classeur = SpreadsheetApp.getActiveSpreadsheet();
  const feuille = classeur.getSheetByName(ONGLET) || classeur.insertSheet(ONGLET);
  if (feuille.getLastRow() === 0) {
    feuille.appendRow(COLONNES);
    feuille.getRange(1, 1, 1, COLONNES.length).setFontWeight("bold").setBackground("#1f4bd8").setFontColor("#ffffff");
    feuille.setFrozenRows(1);
    feuille.setColumnWidth(7, 380);
  }
  return feuille;
}

// Texte nettoyé : longueur limitée, et pas de formule (=, +, -, @) exécutée par le tableau
function propre_(valeur, max) {
  let t = String(valeur || "").trim().slice(0, max);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

function reponse_(objet) {
  return ContentService.createTextOutput(JSON.stringify(objet)).setMimeType(ContentService.MimeType.JSON);
}
