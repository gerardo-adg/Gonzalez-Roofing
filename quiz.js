(() => {
  const cfg = window.FUNNEL_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const form = $("#lead");
  const answers = {};
  const steps = [...document.querySelectorAll(".step")];
  let advance; // pending move to the next step

  // Step 2 depends on what they picked in step 1
  const roofTypes = ["Shingle", "Tile", "Metal", "TPO (flat roof)", "Other or not sure"];
  const details = {
    "Roof repair": ["What's going on?", ["Water is coming in", "Missing or damaged shingles / tiles", "Storm damage", "Something else"]],
    "Seamless gutters": ["What's going on with your gutters?", ["Leaking or sagging", "Replacing old ones", "I don't have gutters yet", "Not sure"]]
  };

  if (cfg.phone) document.querySelectorAll("[data-tel]").forEach((a) => (a.href = "tel:" + cfg.phone));
  if (cfg.phoneDisplay) document.querySelectorAll("[data-phone]").forEach((el) => (el.textContent = cfg.phoneDisplay));

  // Meta Pixel (only loads once an ID is set)
  if (cfg.metaPixelId) {
    const q = window.fbq = function () { q.callMethod ? q.callMethod.apply(q, arguments) : q.queue.push(arguments); };
    q.queue = []; q.loaded = true; q.version = "2.0"; window._fbq = q;
    const s = document.createElement("script");
    s.async = true; s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
    fbq("init", cfg.metaPixelId);
    fbq("track", "PageView");
  }
  // Funnel-step events, each sent once per visit, to show where people drop off
  const sent = new Set();
  const track = (name) => {
    if (sent.has(name)) return;
    sent.add(name);
    if (window.fbq) fbq("trackCustom", name);
  };

  function show(n) {
    clearTimeout(advance);
    steps.forEach((s) => (s.hidden = +s.dataset.step !== n));
    const bar = $("#progress");
    bar.hidden = n > 4;
    $("#hero").hidden = n > 4;
    $("#top").classList.toggle("done", n > 4);
    bar.setAttribute("aria-valuenow", Math.min(n, 4));
    $("#stepLabel").textContent = `Step ${Math.min(n, 4)} of 4`;
    bar.querySelectorAll("i").forEach((el, i) => el.classList.toggle("on", i < n));
    // From step 2 on, start at the form so phones don't show the headline again
    if (n > 1 && n < 5) $(".card").scrollIntoView({ behavior: "instant" });
    else scrollTo({ top: 0, behavior: "instant" });
    steps[n - 1].querySelector("h1").focus({ preventScroll: true });
  }
  const go = (n) => { history.pushState({ step: n }, ""); show(n); };
  history.replaceState({ step: 1 }, "");
  addEventListener("popstate", (e) => {
    if (e.state && e.state.step) show(answers.done ? 5 : e.state.step);
  });
  document.querySelectorAll(".back").forEach((b) => b.addEventListener("click", () => history.back()));

  function setDetail() {
    const [title, options] = details[answers.project] || ["What kind of roof do you have?", roofTypes];
    $("#detailTitle").textContent = title;
    $('[data-q="detail"]').replaceChildren(...options.map((v) => {
      const b = document.createElement("button");
      b.type = "button"; b.dataset.v = b.textContent = v;
      b.setAttribute("aria-pressed", "false");
      return b;
    }));
    delete answers.detail;
  }

  document.querySelectorAll("[data-q]").forEach((group) => {
    group.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const key = group.dataset.q;
      const changed = answers[key] !== btn.dataset.v;
      answers[key] = btn.dataset.v;
      group.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b === btn));
      if (key === "project") { track("QuizStart"); if (changed) setDetail(); }
      if (key === "timeline") track("QuizTimeline");
      // Hold briefly so the fill is seen; a second tap just replaces the choice
      const next = +group.closest(".step").dataset.step + 1;
      clearTimeout(advance);
      advance = setTimeout(() => go(next), 300);
    });
  });

  document.querySelectorAll(".carousel").forEach((carousel) => {
    const rail = carousel.querySelector(".track");
    const [prev, next] = carousel.querySelectorAll(".arrows button");
    const update = () => {
      prev.disabled = rail.scrollLeft < 4;
      next.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 4;
    };
    [prev, next].forEach((b) => b.addEventListener("click", () => {
      rail.scrollBy({ left: (rail.firstElementChild.offsetWidth + 10) * b.dataset.dir, behavior: "smooth" });
    }));
    rail.addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    update();
  });

  form.addEventListener("input", (e) => {
    e.target.removeAttribute("aria-invalid");
    $("#error").hidden = true;
  });

  const post = async (url, body) => {
    const res = await fetch(url, { method: "POST", body });
    if (!res.ok) throw new Error(res.status);
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const field = (n) => form.elements.namedItem(n);
    const error = $("#error");
    const button = form.querySelector("[type=submit]");
    const digits = field("phone").value.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
    const bad = {
      name: !field("name").value.trim(),
      phone: digits.length !== 10,
      city: !field("city").value.trim(),
      email: !field("email").checkValidity()
    };
    Object.entries(bad).forEach(([k, v]) => field(k).setAttribute("aria-invalid", v));
    const first = Object.keys(bad).find((k) => bad[k]);
    if (first) {
      error.textContent = first === "phone" ? "Please enter a 10-digit phone number." : `Please check your ${first}.`;
      error.hidden = false;
      field(first).focus();
      return;
    }
    error.hidden = true;
    button.disabled = true;
    track("QuizContactSubmit");

    const params = new URLSearchParams(location.search);
    ["project", "detail", "timeline"].forEach((k) => (field(k).value = answers[k] || ""));
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"]
      .forEach((k) => (field(k).value = params.get(k) || ""));
    field("page").value = location.href;
    const payload = new URLSearchParams(new FormData(form));
    payload.set("phone", "+1" + digits);
    if (!payload.has("sms_consent")) payload.set("sms_consent", "no");

    // Local preview has nowhere to send leads
    const preview = ["localhost", "127.0.0.1", ""].includes(location.hostname);
    let ok = preview;
    if (preview) $("#preview").hidden = false;
    else {
      const targets = ["/", cfg.webhookUrl].filter(Boolean);
      const results = await Promise.allSettled(targets.map((url) => post(url, payload)));
      ok = results.some((r) => r.status === "fulfilled");
    }

    if (!ok) {
      error.textContent = `That didn't send. Please try again, or call ${cfg.phoneDisplay}.`;
      error.hidden = false;
      button.disabled = false;
      return;
    }
    if (window.fbq && !preview) fbq("track", "Lead", { content_name: answers.project });
    answers.done = true;
    $("#who").textContent = ", " + field("name").value.trim().split(/\s+/)[0];
    go(5);
  });
})();
