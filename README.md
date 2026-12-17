# Esther & Steve · 14 août 2027

Site de mariage statique (HTML, CSS, JavaScript), sans dépendance ni étape de build.

Style moderne « agence » : aux couleurs des mariés (bleu nuit, bleu roi et blanc, sans doré), blocs arrondis, polices choisies par les mariés d'après leur maquette (titres en Cormorant Garamond, textes en Lora, étiquettes et boutons en Nunito Sans, signature du pied de page en Great Vibes), bande défilante en Clash Display, cartes d’histoire à faire glisser, programme en tableau, galerie mosaïque, carte bancaire pour l’IBAN, formulaire de confirmation de présence.

## Structure

```
index.html            page unique
css/style.css         styles (couleurs réglables en haut du fichier, bloc :root)
js/main.js            interactions + bloc CONFIG en haut du fichier
assets/img/           photos (copies renommées du dossier images/)
assets/audio/         perfect.mp3 (musique de fond)
assets/favicon.svg
outils/rsvp-google-sheet.gs   script à coller dans Google Sheets (réception des confirmations)
```

## Couleurs

Toutes les couleurs sont réglées en haut de `css/style.css`, dans le bloc `:root` : `--accent` (bleu roi), `--dark` (bleu nuit des grands blocs), `--accent-light` (bleu clair sur fond bleu), `--bg` (blanc bleuté).

## À compléter avant la mise en ligne

1. **Musique** : `assets/audio/perfect.mp3` est en place (11 Mo). Pour un chargement plus rapide sur mobile, on peut le remplacer par une version compressée à 128 kbit/s (même nom).
2. **Confirmations de présence : WhatsApp pré-rempli (en place, rien à configurer)**
   `CONFIG.rsvp.whatsapp = "32465689544"` (+32 465 68 95 44, numéro des mariés). Quand l'invité valide le formulaire, WhatsApp s'ouvre sur son téléphone (ou WhatsApp Web sur ordinateur) avec la réponse déjà écrite : il n'a plus qu'à appuyer sur « Envoyer ». Si WhatsApp ne s'ouvre pas tout seul, un bouton « Ouvrir WhatsApp » apparaît sur l'écran de remerciement. Gratuit et sans compte à créer ; la seule limite est que l'invité doit appuyer lui-même sur « Envoyer ».
   Pour changer de numéro : modifier cette valeur (chiffres seulement, indicatif pays compris, sans `+` ni `0` initial).

   **Pour plus tard (facultatif) : envoi 100 % automatique.** Attention : dès que `googleSheet` (ou CallMeBot / Formspree) est rempli, l'envoi automatique remplace le WhatsApp pré-rempli.
   Chaque réponse est alors enregistrée dans un tableau Google Sheets, puis envoyée automatiquement sur le WhatsApp des mariés par **WhatsApp Cloud API (Meta)**, avec un e-mail en plus. Le script Google sert de petit serveur gratuit : le jeton secret de Meta n'est jamais visible sur le site.

   **A. Le tableau Google (10 min)**
   1. Créer un Google Sheets vide (par ex. « Mariage – Confirmations »).
   2. *Extensions > Apps Script* : effacer le contenu, coller `outils/rsvp-google-sheet.gs`, enregistrer.
   3. *Déployer > Nouveau déploiement > Application Web* : « Exécuter en tant que : Moi », « Qui a accès : Tout le monde ». Autoriser.
   4. Copier l'URL qui se termine par `/exec` dans `js/main.js` : `CONFIG.rsvp.googleSheet`.
   → Le formulaire marche déjà : réponses dans le tableau + e-mail à chaque réponse.

   **B. WhatsApp Cloud API (Meta) (30 à 60 min, une seule fois)**
   1. Sur developers.facebook.com : créer un compte développeur, puis *Créer une app* > cas d'usage « Se connecter avec les clients via WhatsApp ». Meta crée un compte WhatsApp Business et un **numéro de test gratuit** (il peut écrire à 5 numéros maximum, c'est suffisant ici).
   2. *WhatsApp > API Setup* : dans « To », ajouter le numéro WhatsApp des mariés et le valider avec le code reçu. Noter le **Phone number ID** affiché.
   3. *WhatsApp Manager > Modèles de message > Créer* :
      - Catégorie **Utilité**, nom `confirmation_mariage`, langue **Français**.
      - Texte (corps) :
        ```
        Nouvelle confirmation pour le mariage d'Esther & Steve.

        Invité : {{1}}
        Présence : {{2}}
        Nombre de personnes : {{3}}
        Moments : {{4}}
        Contact : {{5}}
        Message : {{6}}

        Réponse envoyée depuis le site du mariage.
        ```
      - Donner un exemple pour chaque variable (ex. Marie Dupont / Oui / 2 / Église / +32… / Félicitations), puis soumettre. La validation prend en général quelques minutes.
   4. Créer un **jeton permanent** (le jeton de la page API Setup expire après 24 h) : *Paramètres de l'entreprise > Utilisateurs système > Ajouter* (rôle Admin), lui *attribuer l'app* et le compte WhatsApp, puis *Générer un jeton* avec les permissions `whatsapp_business_messaging` et `whatsapp_business_management`, expiration « Jamais ».
   5. Dans Apps Script : *Paramètres du projet (roue dentée) > Propriétés du script*, ajouter :
      - `WA_TOKEN` = le jeton permanent
      - `WA_PHONE_ID` = le Phone number ID
      - `WA_DESTINATAIRE` = le numéro des mariés, ex. `32470123456`
   6. Dans l'éditeur Apps Script, choisir la fonction `testerWhatsApp` puis ▶ *Exécuter* : un message de test doit arriver sur WhatsApp. Le journal affiche « Résultat : envoyé » ou l'erreur de Meta.
   7. Faire un essai depuis le site. La colonne « WhatsApp » du tableau indique pour chaque réponse si le message est parti.

   À savoir :
   - Avec le numéro de test, les messages sont gratuits. Avec un vrai numéro d'entreprise, Meta facture quelques centimes par message de modèle (environ 0,05 € en Belgique, à vérifier sur la page de tarifs de Meta) et demande un moyen de paiement.
   - Si Meta change de version d'API, mettre à jour `WA_VERSION_API` en haut du script.
   - Si WhatsApp a un raté, rien n'est perdu : la réponse est toujours dans le tableau et dans l'e-mail.
   - Alternative plus simple mais peu fiable : CallMeBot (`CONFIG.rsvp.callmebot`).
   - Optionnel : `CONFIG.rsvp.deadline` (ex. « Merci de répondre avant le 1er juin 2027 »).
3. **Aperçu WhatsApp/Facebook** : une fois le site en ligne, remplacer `og:image` dans `index.html` par l'URL complète de l'image (ex. `https://mon-site.be/assets/img/studio-projecteur.jpg`).

## Tester en local

```
npx serve .
```

## Mise en ligne

Il suffit de glisser le dossier sur Netlify Drop, Vercel ou GitHub Pages. Aucun build n'est nécessaire.
