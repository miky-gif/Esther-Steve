/**
 * Confirmations de présence · Mariage d'Esther & Steve
 *
 * Reçoit les réponses du formulaire du site, puis :
 *   1. les range dans ce Google Sheets (onglet « Confirmations ») ;
 *   2. envoie un WhatsApp aux mariés via WhatsApp Cloud API (Meta), si configuré ;
 *   3. envoie un e-mail au propriétaire du tableau (désactivable).
 *
 * Le jeton WhatsApp reste ici, côté Google : il n'est jamais visible sur le site.
 *
 * Installation : voir le README du site (section « Confirmations de présence »).
 * Réglages WhatsApp : Paramètres du projet (roue dentée) > Propriétés du script :
 *   WA_TOKEN         jeton d'accès Meta (permanent, utilisateur système)
 *   WA_PHONE_ID      « Phone number ID » de l'expéditeur (page API Setup de Meta)
 *   WA_DESTINATAIRE  numéro WhatsApp des mariés, ex. 32470123456
 */

const ONGLET = "Confirmations";
const ENVOYER_EMAIL = true; // false pour ne plus recevoir d'e-mail à chaque réponse
const COLONNES = ["Date", "Prénom et nom", "Présence", "Personnes", "Moments", "Contact", "Message", "WhatsApp"];

// Modèle de message validé chez Meta (voir README) : 6 variables {{1}} à {{6}}
const WA_MODELE = "confirmation_mariage";
const WA_LANGUE = "fr";
const WA_VERSION_API = "v24.0"; // version de l'API Graph (la plus récente est indiquée dans Meta > API Setup)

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

    ligne.push(envoyerWhatsApp_(ligne)); // colonne « WhatsApp » : envoyé / erreur / non configuré
    feuille.appendRow(ligne);

    if (ENVOYER_EMAIL) envoyerEmail_(ligne);
    return reponse_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// Petite page de vérification si on ouvre l'URL dans un navigateur
function doGet() {
  return reponse_({ ok: true, message: "Le formulaire de confirmation est bien relié." });
}

/* ---------- WhatsApp Cloud API (Meta) ---------- */

function envoyerWhatsApp_(ligne) {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty("WA_TOKEN");
  const phoneId = props.getProperty("WA_PHONE_ID");
  const destinataire = String(props.getProperty("WA_DESTINATAIRE") || "").replace(/\D/g, "");
  if (!token || !phoneId || !destinataire) return "non configuré";

  const oui = ligne[2] === "Oui";
  // Meta refuse les variables vides, les retours à la ligne et les tabulations
  const v = (t) => ({ type: "text", text: String(t || "—").replace(/[\r\n\t]+/g, " ").replace(/ {4,}/g, "   ").slice(0, 700) || "—" });

  const payload = {
    messaging_product: "whatsapp",
    to: destinataire,
    type: "template",
    template: {
      name: WA_MODELE,
      language: { code: WA_LANGUE },
      components: [
        {
          type: "body",
          parameters: [
            v(ligne[1]),
            v(oui ? "✅ Oui, avec joie" : "❌ Ne pourra pas venir"),
            v(oui ? ligne[3] : 0),
            v(ligne[4]),
            v(ligne[5]),
            v(ligne[6]),
          ],
        },
      ],
    },
  };

  try {
    const res = UrlFetchApp.fetch("https://graph.facebook.com/" + WA_VERSION_API + "/" + phoneId + "/messages", {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bearer " + token },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true,
    });
    if (res.getResponseCode() < 300) return "envoyé";
    console.error("WhatsApp : " + res.getContentText());
    return "erreur " + res.getResponseCode();
  } catch (err) {
    console.error("WhatsApp : " + err);
    return "erreur réseau";
  }
}

/**
 * À lancer depuis l'éditeur (bouton ▶ Exécuter) pour vérifier la configuration :
 * envoie une fausse réponse sur le WhatsApp des mariés, sans toucher au tableau.
 * Le résultat s'affiche dans le « Journal d'exécution ».
 */
function testerWhatsApp() {
  const resultat = envoyerWhatsApp_([new Date(), "Test du site", "Oui", 2, "Cérémonie civile, Église, Réception", "+32 000 00 00 00", "Ceci est un message de test."]);
  console.log("Résultat : " + resultat);
}

/* ---------- e-mail ---------- */

function envoyerEmail_(ligne) {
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
      "WhatsApp : " + ligne[7],
      "",
      "Toutes les réponses : " + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
    ].filter((l) => l !== null).join("\n"),
  });
}

/* ---------- outils ---------- */

function preparerFeuille_() {
  const classeur = SpreadsheetApp.getActiveSpreadsheet();
  const feuille = classeur.getSheetByName(ONGLET) || classeur.insertSheet(ONGLET);
  if (feuille.getLastRow() === 0) {
    feuille.appendRow(COLONNES);
    feuille.getRange(1, 1, 1, COLONNES.length).setFontWeight("bold").setBackground("#0b1a3d").setFontColor("#ffffff");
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
