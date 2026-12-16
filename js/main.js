/* =========================================================
   Esther & Steve · 14.08.2027
   ========================================================= */

/* ---------------------------------------------------------
   CONFIGURATION : à compléter si besoin
   --------------------------------------------------------- */
const CONFIG = {
  // Début de la journée (heure belge d'été = +02:00)
  weddingDate: "2027-08-14T12:00:00+02:00",

  // Musique : le fichier vient du clip, la chanson ne commence qu’à 21,3 s.
  // On joue seulement le passage musical, en boucle (en secondes).
  music: {
    start: 21.2, // début de la guitare
    end: 278,    // fin du fondu, avant le silence du clip
  },

  // Confirmation de présence : où arrivent les réponses des invités.
  rsvp: {
    // 1) RECOMMANDÉ : URL de l'Apps Script Google (outils/rsvp-google-sheet.gs, voir README).
    //    Chaque réponse → tableau Google Sheets + WhatsApp aux mariés (WhatsApp Cloud API de Meta)
    //    + e-mail. Le jeton WhatsApp reste caché chez Google, jamais dans le site.
    googleSheet: "", // ex. "https://script.google.com/macros/s/…/exec"

    // 2) Autres envois automatiques possibles (facultatifs, cumulables) :
    callmebot: {
      phone: "",  // CallMeBot (gratuit mais peu fiable) : numéro des mariés, ex. "+32 470 12 34 56"
      apikey: "", // clé reçue du robot CallMeBot
    },
    formspree: "",   // ex. "https://formspree.io/f/abcdwxyz" (réponses par e-mail, 50 par mois gratuites)

    // 3) Solutions de secours, utilisées seulement si rien ci-dessus n'est rempli :
    whatsapp: "32465689544", // numéro des mariés (+32 465 68 95 44) : WhatsApp s'ouvre chez l'invité avec le message prêt, il appuie sur Envoyer
    email: "",       // ex. "esther.steve@exemple.be" (ouvre l'application mail de l'invité)

    deadline: "",    // ex. "Merci de répondre avant le 1er juin 2027"
  },
};

{
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- message ---------- */
  const toastEl = $("#toast");
  let toastTimer;
  const toast = (msg) => {
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
  };

  /* =======================================================
     MUSIQUE : lancée dès que possible
     (les navigateurs l'autorisent souvent seulement après un premier clic)
     ======================================================= */
  const audio = $("#bgMusic");
  const musicBtn = $("#musicToggle");
  let userPaused = false;
  let pausedByTab = false;

  const setMusicUI = (playing) => {
    musicBtn.classList.toggle("is-playing", playing);
    musicBtn.classList.toggle("is-waiting", !playing && !userPaused);
    musicBtn.setAttribute("aria-pressed", String(playing));
    musicBtn.setAttribute("aria-label", (playing ? "Couper la musique" : "Écouter notre chanson") + " : Perfect, Ed Sheeran");
  };
  const fade = (to, ms) =>
    new Promise((done) => {
      const from = audio.volume;
      const t0 = performance.now();
      const step = (now) => {
        const t = Math.min(Math.max((now - t0) / ms, 0), 1); // l'horodatage de l'image peut précéder t0
        audio.volume = from + (to - from) * t;
        t < 1 ? requestAnimationFrame(step) : done();
      };
      requestAnimationFrame(step);
    });
  /* on saute l’intro silencieuse du clip et on boucle sur la chanson */
  const { start: M_START, end: M_END } = CONFIG.music;
  const toStart = () => {
    if (audio.readyState >= 1 && (audio.currentTime < M_START - 0.5 || audio.currentTime >= M_END)) audio.currentTime = M_START;
  };
  audio.addEventListener("loadedmetadata", toStart);
  audio.addEventListener("timeupdate", () => {
    if (audio.currentTime >= M_END) audio.currentTime = M_START;
  });
  audio.addEventListener("ended", () => {
    audio.currentTime = M_START;
    if (!userPaused) audio.play().catch(() => setMusicUI(false));
  });

  let starting = null;
  const play = () => (starting ||= start().finally(() => (starting = null)));
  const start = async () => {
    try {
      toStart();
      audio.volume = 0;
      await audio.play();
      setMusicUI(true);
      fade(0.5, 2500);
      return true;
    } catch {
      setMusicUI(false);
      return false;
    }
  };

  // Les navigateurs interdisent le son avant un premier geste du visiteur :
  // on relance la musique au tout premier geste (clic, toucher, touche, molette…)
  // et on garde l’écoute tant qu’elle n’a pas réussi.
  const unlockEvents = ["pointerdown", "pointerup", "click", "touchend", "keydown", "wheel", "scroll"];
  const stopUnlock = () => unlockEvents.forEach((ev) => removeEventListener(ev, unlock, true));
  function unlock(e) {
    if (e.target.closest && e.target.closest("#musicToggle")) return;
    if (userPaused || !audio.paused) return stopUnlock();
    play().then((ok) => ok && stopUnlock());
  }

  audio.addEventListener("error", () => {
    musicBtn.hidden = true; // fichier audio absent
    stopUnlock();
  });
  musicBtn.addEventListener("click", async () => {
    stopUnlock();
    if (audio.paused) {
      userPaused = false;
      play();
    } else {
      userPaused = true;
      await fade(0, 400);
      audio.pause();
      setMusicUI(false);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !audio.paused) {
      pausedByTab = true;
      audio.pause();
    } else if (!document.hidden && pausedByTab) {
      pausedByTab = false;
      audio.play().catch(() => setMusicUI(false));
    }
  });
  setMusicUI(false);
  play().then((ok) => {
    if (!ok) unlockEvents.forEach((ev) => addEventListener(ev, unlock, { capture: true, passive: true }));
  });

  /* =======================================================
     NAVIGATION
     ======================================================= */
  const nav = $("#nav");
  const burger = $("#burger");
  const menu = $("#mobileMenu");

  const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 60);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const setMenu = (open) => {
    menu.hidden = !open;
    document.body.classList.toggle("menu-open", open);
    document.documentElement.style.overflow = open ? "hidden" : "";
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  };
  burger.addEventListener("click", () => setMenu(menu.hidden));
  $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));

  const navLinks = $$(".nav__links a");
  const sectionWatcher = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting) navLinks.forEach((a) => a.classList.toggle("is-active", a.hash === "#" + en.target.id));
      }),
    { rootMargin: "-45% 0px -50% 0px" }
  );
  $$("main section[id]").forEach((s) => sectionWatcher.observe(s));

  /* =======================================================
     APPARITIONS AU DÉFILEMENT
     ======================================================= */
  const revealWatcher = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          revealWatcher.unobserve(en.target);
        }
      }),
    { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
  );
  $$(".reveal").forEach((el) => revealWatcher.observe(el));

  /* =======================================================
     NOTRE HISTOIRE : cartes à faire défiler
     (flèches, glisser à la souris, bulle « Glisser »)
     ======================================================= */
  const cards = $("#storyCards");
  const prevBtn = $("[data-cards-prev]");
  const nextBtn = $("[data-cards-next]");
  const step = () => {
    const c = $(".card", cards);
    return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(cards).columnGap || 18) : 300;
  };
  const updateArrows = () => {
    const max = cards.scrollWidth - cards.clientWidth - 4;
    prevBtn.disabled = cards.scrollLeft <= 4;
    nextBtn.disabled = cards.scrollLeft >= max;
  };
  prevBtn.addEventListener("click", () => cards.scrollBy({ left: -step(), behavior: calm ? "auto" : "smooth" }));
  nextBtn.addEventListener("click", () => cards.scrollBy({ left: step(), behavior: calm ? "auto" : "smooth" }));
  cards.addEventListener("scroll", updateArrows, { passive: true });
  addEventListener("resize", updateArrows);
  addEventListener("load", updateArrows);
  updateArrows();
  cards.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); nextBtn.click(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); prevBtn.click(); }
  });

  // glisser à la souris
  let dragX = null;
  let startScroll = 0;
  let moved = false;
  cards.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    dragX = e.clientX;
    startScroll = cards.scrollLeft;
    moved = false;
  });
  addEventListener("pointermove", (e) => {
    if (dragX === null) return;
    const dx = e.clientX - dragX;
    if (!moved && Math.abs(dx) > 4) {
      moved = true;
      cards.classList.add("is-dragging");
    }
    if (moved) cards.scrollLeft = startScroll - dx;
  });
  addEventListener("pointerup", () => {
    if (dragX === null) return;
    dragX = null;
    if (!moved) return;
    cards.classList.remove("is-dragging");
    // se cale sur la carte la plus proche
    const s = step();
    cards.scrollTo({ left: Math.round(cards.scrollLeft / s) * s, behavior: calm ? "auto" : "smooth" });
  });

  // bulle qui suit la souris
  const bubble = $(".drag");
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let bx = 0, by = 0, tx = 0, ty = 0, raf = 0;
    const follow = () => {
      bx += (tx - bx) * 0.2;
      by += (ty - by) * 0.2;
      bubble.style.transform = `translate(${bx - 46}px, ${by - 46}px)`;
      raf = Math.abs(tx - bx) + Math.abs(ty - by) > 0.5 ? requestAnimationFrame(follow) : 0;
    };
    cards.addEventListener("pointerenter", (e) => {
      bx = tx = e.clientX;
      by = ty = e.clientY;
      bubble.style.transform = `translate(${bx - 46}px, ${by - 46}px)`;
      bubble.classList.add("is-on");
    });
    cards.addEventListener("pointermove", (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!raf) raf = requestAnimationFrame(follow);
    });
    cards.addEventListener("pointerleave", () => bubble.classList.remove("is-on"));
  }


  /* =======================================================
     COMPTE À REBOURS
     ======================================================= */
  const target = new Date(CONFIG.weddingDate).getTime();
  const cd = Object.fromEntries(["days", "hours", "minutes", "seconds"].map((k) => [k, $(`[data-cd="${k}"]`)]));
  const pad = (n) => String(n).padStart(2, "0");
  let countTimer;
  const tick = () => {
    const diff = target - Date.now();
    if (diff <= 0) {
      $("#countdown").hidden = true;
      $("#countdownDone").hidden = false;
      clearInterval(countTimer);
      return;
    }
    const s = Math.floor(diff / 1000);
    const set = (el, v) => {
      v = String(v);
      if (el.textContent === v) return;
      el.textContent = v;
      if (calm) return;
      el.classList.remove("is-tick");
      void el.offsetWidth;
      el.classList.add("is-tick");
    };
    set(cd.days, Math.floor(s / 86400));
    set(cd.hours, pad(Math.floor((s % 86400) / 3600)));
    set(cd.minutes, pad(Math.floor((s % 3600) / 60)));
    set(cd.seconds, pad(s % 60));
  };
  tick();
  countTimer = setInterval(tick, 1000);

  /* =======================================================
     ITINÉRAIRES
     ======================================================= */
  $$("[data-maps]").forEach((a) => (a.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(a.dataset.maps)));

  /* =======================================================
     CALENDRIER (.ics + Google Agenda)
     ======================================================= */
  const cal = {
    title: "Mariage d'Esther & Steve",
    start: "20270814T100000Z", // 12h00 heure belge
    end: "20270814T215900Z", // 23h59 heure belge
    location: "Maison du Village, Place de Thuillies 1, 6536 Thuillies (Thuin), Belgique",
    details: [
      "Programme du samedi 14 août 2027 :",
      "12h00 - Cérémonie civile - Maison du Village, Place de Thuillies 1, 6536 Thuillies (Thuin)",
      "13h30 - Église paroissiale Saint-Martin - Grand-Place, 6120 Ham-sur-Heure-Nalinnes",
      "18h00 - Réception - Salle Luxury Event, Chaussée de Bruxelles 342, 6040 Jumet",
    ],
  };
  const esc = (s) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,");

  $$("[data-add-calendar]").forEach((b) =>
    b.addEventListener("click", () => {
      const ics = [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Esther & Steve//Mariage//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        "UID:mariage-esther-steve-20270814@invitation",
        "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z",
        "DTSTART:" + cal.start,
        "DTEND:" + cal.end,
        "SUMMARY:" + esc(cal.title),
        "LOCATION:" + esc(cal.location),
        "DESCRIPTION:" + cal.details.map(esc).join("\\n"),
        "BEGIN:VALARM", "TRIGGER:-P7D", "ACTION:DISPLAY", "DESCRIPTION:Mariage d'Esther & Steve dans une semaine", "END:VALARM",
        "END:VEVENT", "END:VCALENDAR",
      ].join("\r\n");
      const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: "mariage-esther-steve.ics" });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast("Rendez-vous le 14 août 2027 !");
    })
  );
  $("#googleCal").href =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent(cal.title) +
    "&dates=" + cal.start + "/" + cal.end +
    "&details=" + encodeURIComponent(cal.details.join("\n")) +
    "&location=" + encodeURIComponent(cal.location);

  /* =======================================================
     IBAN
     ======================================================= */
  const copyBtn = $("#copyIban");
  const copyLabel = $(".copy__label", copyBtn);
  copyBtn.addEventListener("click", async () => {
    const iban = $("#ibanValue").textContent.replace(/\s/g, "");
    try {
      await navigator.clipboard.writeText(iban);
    } catch {
      const t = Object.assign(document.createElement("textarea"), { value: iban });
      document.body.append(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    copyBtn.classList.add("is-done");
    copyLabel.textContent = "Copié !";
    toast("Numéro de compte copié. Merci !");
    setTimeout(() => {
      copyBtn.classList.remove("is-done");
      copyLabel.textContent = "Copier le numéro";
    }, 2500);
  });

  /* =======================================================
     VISIONNEUSE
     ======================================================= */
  const lb = $("#lightbox");
  const lbImg = $(".lb__img", lb);
  const items = $$(".shot");
  const lbCount = $(".lb__count", lb);
  let idx = 0;
  let lastFocus = null;

  const show = (i) => {
    idx = (i + items.length) % items.length;
    const img = $("img", items[idx]);
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lbCount.textContent = idx + 1 + " / " + items.length;
  };
  const openLb = (i) => {
    lastFocus = document.activeElement;
    show(i);
    lb.hidden = false;
    document.documentElement.style.overflow = "hidden";
    $(".lb__close", lb).focus();
  };
  const closeLb = () => {
    lb.hidden = true;
    document.documentElement.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  };
  items.forEach((it, i) => it.addEventListener("click", () => openLb(i)));
  $(".lb__close", lb).addEventListener("click", closeLb);
  $(".lb__prev", lb).addEventListener("click", () => show(idx - 1));
  $(".lb__next", lb).addEventListener("click", () => show(idx + 1));
  lb.addEventListener("click", (e) => e.target === lb && closeLb());
  document.addEventListener("keydown", (e) => {
    if (!lb.hidden) {
      if (e.key === "Escape") closeLb();
      if (e.key === "ArrowLeft") show(idx - 1);
      if (e.key === "ArrowRight") show(idx + 1);
    } else if (e.key === "Escape" && !menu.hidden) setMenu(false);
  });
  let touchX = null;
  lb.addEventListener("touchstart", (e) => (touchX = e.touches[0].clientX), { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  /* =======================================================
     GALERIE SUR MOBILE : une ligne de photos qui défile seule
     (pause quand l'invité touche les photos, quand la galerie
     n'est pas à l'écran ou quand la visionneuse est ouverte)
     ======================================================= */
  const bento = $(".bento");
  const dotsBox = $(".gallery__dots");
  const phone = matchMedia("(max-width: 860px)");
  const SLIDE_MS = 3500;
  let holdUntil = 0;
  let galleryOnScreen = false;

  const dots = items.map((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", "Photo " + (i + 1));
    b.addEventListener("click", () => { hold(); goTo(i); });
    dotsBox.appendChild(b);
    return b;
  });
  const hold = (ms = 7000) => (holdUntil = Date.now() + ms);
  const offset = (i) => items[i].offsetLeft - items[0].offsetLeft;
  const current = () => {
    const x = bento.scrollLeft;
    const max = bento.scrollWidth - bento.clientWidth;
    if (max > 4 && x >= max - 4) return items.length - 1;
    let best = 0;
    items.forEach((_, i) => { if (Math.abs(offset(i) - x) < Math.abs(offset(best) - x)) best = i; });
    return best;
  };
  const goTo = (i) => bento.scrollTo({ left: offset(i), behavior: calm ? "auto" : "smooth" });
  const paintDots = () => {
    const c = current();
    dots.forEach((d, i) => {
      d.classList.toggle("is-active", i === c);
      d.setAttribute("aria-current", i === c ? "true" : "false");
    });
  };
  bento.addEventListener("scroll", () => requestAnimationFrame(paintDots), { passive: true });
  ["pointerdown", "touchstart", "wheel"].forEach((ev) => bento.addEventListener(ev, () => hold(), { passive: true }));
  bento.addEventListener("focusin", () => hold(15000));
  new IntersectionObserver(([e]) => (galleryOnScreen = e.isIntersecting), { threshold: 0.4 }).observe(bento);
  paintDots();

  if (!calm) {
    setInterval(() => {
      if (!phone.matches || !galleryOnScreen || !lb.hidden || document.hidden || Date.now() < holdUntil) return;
      const c = current();
      goTo(c >= items.length - 1 ? 0 : c + 1);
    }, SLIDE_MS);
  }

  /* =======================================================
     CONFIRMATION DE PRÉSENCE (RSVP)
     ======================================================= */
  const r = CONFIG.rsvp;
  const form = $("#rsvpForm");
  const statusEl = $("#rsvpStatus");
  const more = $("#rsvpMore");
  const done = $("#rsvpDone");
  const guestsIn = $("#rsvpGuests");
  const submitBtn = $("button[type=submit]", form);
  const submitLabel = $(".submit__label", form);
  const STORE = "mariage-esther-steve-rsvp";
  const waBtn = $("#rsvpWa");
  let lastWaLink = "";

  const submitText = "Envoyer ma réponse";

  const say = (msg, kind) => {
    statusEl.textContent = msg;
    statusEl.className = "form__status" + (kind ? " is-" + kind : "");
  };
  const clampGuests = () => {
    const v = parseInt(guestsIn.value, 10) || 1;
    guestsIn.value = Math.min(Math.max(v, +guestsIn.min), +guestsIn.max);
    return guestsIn.value;
  };

  if (r.deadline) {
    $("#rsvpDeadline").textContent = r.deadline;
    $("#rsvpDeadline").hidden = false;
  }

  form.addEventListener("change", (e) => {
    if (e.target.name === "presence") more.hidden = e.target.value !== "Oui";
    if (statusEl.classList.contains("is-error")) say("");
  });
  $$("[data-step]", form).forEach((b) =>
    b.addEventListener("click", () => {
      guestsIn.value = (parseInt(guestsIn.value, 10) || 1) + Number(b.dataset.step);
      clampGuests();
    })
  );
  guestsIn.addEventListener("blur", clampGuests);

  // écran « merci »
  const showDone = ({ prenom, coming, again = false, note = "", waLink = "" }) => {
    const merci = prenom ? "Merci " + prenom : "Merci";
    $("#rsvpDoneTitle").textContent = again ? merci + ", c'est noté !" : merci + " !";
    $("#rsvpDoneText").textContent = again
      ? "Vous avez déjà répondu depuis cet appareil. Une erreur ou un changement ? Vous pouvez modifier votre réponse."
      : waLink
        ? "Il ne reste qu'une chose : appuyer sur « Envoyer » dans WhatsApp, pour que votre réponse nous parvienne."
        : coming
          ? "Votre présence est bien notée. Nous avons hâte de vous retrouver le samedi 14 août 2027 !"
          : "Merci de nous avoir prévenus. Vous serez dans nos cœurs ce jour-là.";
    $("#rsvpNote").textContent = note;
    $("#rsvpNote").hidden = !note;
    // bouton de secours si WhatsApp ne s'est pas ouvert tout seul
    waBtn.hidden = !waLink;
    if (waLink) waBtn.href = waLink;
    $("#rsvpCal").classList.toggle("btn--primary", !waLink);
    $("#rsvpCal").classList.toggle("btn--line", !!waLink);
    $("#rsvpCal").hidden = !coming;
    form.hidden = true;
    done.hidden = false;
  };
  $("#rsvpEdit").addEventListener("click", () => {
    done.hidden = true;
    form.hidden = false;
    say("");
    $("#rsvpName").focus();
  });

  // l'invité a déjà répondu depuis cet appareil
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    if (saved && saved.prenom) showDone({ ...saved, again: true });
  } catch {}

  // texte du message WhatsApp (*gras* = mise en forme WhatsApp)
  const whatsappText = (data, max = 3000) => {
    const oui = data.presence === "Oui";
    const message = data.message.length > max ? data.message.slice(0, max) + "…" : data.message;
    return [
      "💌 *Confirmation – Mariage Esther & Steve*\n",
      "👤 *" + data.nom + "*",
      oui ? "✅ Sera présent(e) : *" + data.personnes + " personne" + (data.personnes > 1 ? "s" : "") + "*" : "❌ Ne pourra pas venir",
      data.moments ? "🕒 " + data.moments : "",
      data.contact ? "📞 " + data.contact : "",
      message ? "\n💬 « " + message + " »" : "",
    ].filter(Boolean).join("\n");
  };

  // envoi selon la configuration choisie
  const send = async (data) => {
    lastWaLink = "";
    const auto = [];
    const bot = r.callmebot || {};
    if (bot.phone && bot.apikey) {
      // CallMeBot n'autorise pas la lecture de sa réponse depuis un navigateur :
      // la requête part bien, seule une coupure réseau fait échouer l'envoi.
      const url =
        "https://api.callmebot.com/whatsapp.php?phone=" + encodeURIComponent(bot.phone.replace(/[^\d+]/g, "")) +
        "&text=" + encodeURIComponent(whatsappText(data, 600)) +
        "&apikey=" + encodeURIComponent(bot.apikey.trim());
      auto.push(fetch(url, { mode: "no-cors", cache: "no-store" }));
    }
    if (r.googleSheet) {
      // Google Apps Script ne renvoie pas de réponse lisible ici non plus
      auto.push(fetch(r.googleSheet, { method: "POST", mode: "no-cors", body: new URLSearchParams(data) }));
    }
    if (r.formspree) {
      auto.push(
        fetch(r.formspree, {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ ...data, _subject: "Confirmation mariage : " + data.nom }),
        }).then((res) => { if (!res.ok) throw new Error(res.status); })
      );
    }
    if (auto.length) {
      // réussi si au moins une destination a reçu la réponse
      const results = await Promise.allSettled(auto);
      if (!results.some((x) => x.status === "fulfilled")) throw new Error("envoi impossible");
      return "sent";
    }

    const text = whatsappText(data);
    if (r.whatsapp) {
      // ouvert tout de suite (pendant le clic) pour ne pas être bloqué comme une fenêtre surgissante
      lastWaLink = "https://wa.me/" + r.whatsapp.replace(/\D/g, "") + "?text=" + encodeURIComponent(text);
      window.open(lastWaLink, "_blank", "noopener");
      return "app";
    }
    if (r.email) {
      location.href = "mailto:" + r.email + "?subject=" + encodeURIComponent("Confirmation mariage : " + data.nom) + "&body=" + encodeURIComponent(text);
      return "app";
    }
    console.warn("Confirmation de présence : aucune destination dans CONFIG.rsvp (js/main.js). Réponse non envoyée :", data);
    return "test";
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    // champ invisible rempli = robot : on fait semblant d'envoyer
    if (fd.get("site")) return showDone({ prenom: "", coming: false });
    const nom = (fd.get("nom") || "").trim();
    if (!nom) {
      say("Merci d'indiquer votre prénom et votre nom.", "error");
      $("#rsvpName").focus();
      return;
    }
    const presence = fd.get("presence");
    if (!presence) {
      say("Merci de nous dire si vous serez présent(e).", "error");
      $("[name=presence]", form).focus();
      return;
    }
    const coming = presence === "Oui";
    const moments = fd.getAll("moments");
    if (coming && !moments.length) {
      say("Cochez au moins un moment de la journée.", "error");
      $("[name=moments]", form).focus();
      return;
    }

    const data = {
      nom,
      presence,
      personnes: coming ? clampGuests() : "0",
      moments: coming ? moments.join(", ") : "",
      contact: (fd.get("contact") || "").trim(),
      message: (fd.get("message") || "").trim(),
    };

    form.classList.add("is-sending");
    submitBtn.disabled = true;
    submitLabel.textContent = "Envoi en cours…";
    say("");
    try {
      const how = await send(data);
      const prenom = nom.split(/\s+/)[0];
      if (how !== "test") {
        try { localStorage.setItem(STORE, JSON.stringify({ prenom, coming })); } catch {}
      }
      showDone({
        prenom,
        coming,
        waLink: how === "app" ? lastWaLink : "",
        note:
          how === "test" ? "Mode test : la réponse n'a été envoyée nulle part. Reliez le formulaire dans js/main.js (voir le README)."
          : how === "app" && lastWaLink ? "WhatsApp ne s'est pas ouvert ? Touchez le bouton ci-dessous."
          : how === "app" ? "Dernière étape : envoyez le message qui vient de s'ouvrir."
          : "",
      });
      form.reset();
      more.hidden = true;
      done.focus({ preventScroll: true });
      done.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
    } catch {
      say("Oups, l'envoi n'a pas abouti. Vérifiez votre connexion et réessayez.", "error");
    } finally {
      form.classList.remove("is-sending");
      submitBtn.disabled = false;
      submitLabel.textContent = submitText;
    }
  });
}
