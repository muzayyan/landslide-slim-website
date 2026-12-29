/* Landslide Slim website: renders the editable content (content/*.json) into the pages. */
(function () {
  "use strict";

  // ---------- helpers ----------
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const cache = {};
  function load(name) {
    if (!cache[name]) {
      cache[name] = fetch("content/" + name + ".json", { cache: "no-cache" })
        .then((r) => { if (!r.ok) throw new Error(name); return r.json(); });
    }
    return cache[name];
  }
  function md(text) {
    if (!text) return "";
    if (window.marked && window.DOMPurify) return DOMPurify.sanitize(marked.parse(text));
    return "<p>" + esc(text).replace(/\n\n+/g, "</p><p>") + "</p>";
  }
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September",
    "October", "November", "December"];
  function fmtDate(d) {
    if (!d) return "";
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d));
    return m ? (+m[3]) + " " + MONTHS[+m[2] - 1] + " " + m[1] : esc(d);
  }
  const byDate = (a, b) => String(b.date || "").localeCompare(String(a.date || ""));
  const link = (item) => item.file || item.url || "";
  const slugify = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  function fail(el, what) {
    if (el) el.innerHTML = '<p class="empty">The ' + what + " could not be loaded. Open the site through its web address, not as a local file.</p>";
  }

  // ---------- menu ----------
  const btn = $(".menu-btn"), nav = $(".nav");
  if (btn && nav) {
    btn.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // ---------- site settings (email, citation, footer) ----------
  load("site").then((s) => {
    document.querySelectorAll("[data-site]").forEach((el) => {
      const k = el.getAttribute("data-site");
      if (s[k]) el.textContent = s[k];
    });
    document.querySelectorAll("[data-site-mail]").forEach((el) => {
      if (s.email) { el.href = "mailto:" + s.email; el.textContent = s.email; }
    });
    document.querySelectorAll("[data-site-link]").forEach((el) => {
      const k = el.getAttribute("data-site-link");
      if (s[k]) { el.href = s[k]; el.closest("li, p, span").hidden = false; }
    });
    const lic = $("[data-licence]");
    if (lic) lic.textContent = s.licence ? s.licence : "";
  }).catch(() => {});

  // ---------- citation copy ----------
  document.querySelectorAll("[data-copy]").forEach((b) => {
    b.addEventListener("click", () => {
      const src = $(b.getAttribute("data-copy"));
      if (!src || !navigator.clipboard) return;
      navigator.clipboard.writeText(src.textContent).then(() => {
        const old = b.textContent; b.textContent = "Copied"; setTimeout(() => (b.textContent = old), 1600);
      });
    });
  });

  // ---------- releases ----------
  function releaseButton(r, label) {
    const href = link(r);
    if (!href) return '<span class="btn btn-primary" aria-disabled="true">Installer not uploaded yet</span>';
    return '<a class="btn btn-primary" href="' + esc(href) + '">' + esc(label || ("Download version " + r.version)) + "</a>";
  }
  function current(list) {
    return list.find((r) => r.status === "current") || list.slice().sort(byDate)[0];
  }

  const latestShort = $("#latest-release");
  const heroBtn = $("#hero-download");
  if (latestShort || heroBtn) {
    load("releases").then((d) => {
      const r = current(d.releases || []);
      if (!r) { if (latestShort) latestShort.innerHTML = '<p class="empty">No version has been published yet.</p>'; return; }
      if (heroBtn) {
        heroBtn.textContent = "Download version " + r.version;
        const meta = $("#hero-meta"); if (meta && r.platform) meta.textContent = "For " + r.platform + ".";
      }
      if (latestShort) {
        latestShort.innerHTML =
          '<h3>Version ' + esc(r.version) + ' <span class="status current">current</span></h3>' +
          '<p class="entry-meta">Released ' + fmtDate(r.date) + (r.platform ? ", " + esc(r.platform) : "") + "</p>" +
          '<div class="prose">' + md(String(r.notes || "").split(/\n\s*\n/)[0]) + "</div>" +
          '<p class="small"><a href="download.html">Release notes and download</a></p>';
      }
    }).catch(() => fail(latestShort, "release list"));
  }

  const relCurrent = $("#release-current"), relTable = $("#release-table");
  if (relCurrent || relTable) {
    load("releases").then((d) => {
      const list = (d.releases || []).slice().sort(byDate);
      const r = current(list);
      if (relCurrent) {
        if (!r) { relCurrent.innerHTML = '<p class="empty">No version has been published yet.</p>'; }
        else {
          relCurrent.innerHTML =
            '<h2>Version ' + esc(r.version) + ' <span class="status ' + esc(r.status || "current") + '">' + esc(r.status || "current") + "</span></h2>" +
            '<dl class="release-facts">' +
            "<dt>Released</dt><dd>" + fmtDate(r.date) + "</dd>" +
            (r.platform ? "<dt>System</dt><dd>" + esc(r.platform) + "</dd>" : "") +
            (r.size ? "<dt>File size</dt><dd>" + esc(r.size) + "</dd>" : "") +
            (r.sha256 ? '<dt>SHA-256</dt><dd class="mono">' + esc(r.sha256) + "</dd>" : "") +
            "</dl>" +
            '<div class="actions">' + releaseButton(r) + "</div>" +
            '<h3 style="margin-top:2rem">What this version contains</h3><div class="prose">' + md(r.notes) + "</div>";
        }
      }
      if (relTable) {
        if (!list.length) { relTable.innerHTML = '<p class="empty">No version has been published yet.</p>'; return; }
        relTable.innerHTML = '<div class="table-wrap"><table><thead><tr><th>Version</th><th>Released</th><th>System</th><th>Status</th><th>File</th></tr></thead><tbody>' +
          list.map((x) => {
            const h = link(x);
            return "<tr><td>" + esc(x.version) + "</td><td>" + fmtDate(x.date) + "</td><td>" + esc(x.platform || "") +
              '</td><td><span class="status ' + esc(x.status || "previous") + '">' + esc(x.status || "previous") + "</span></td><td>" +
              (h ? '<a href="' + esc(h) + '">Download' + (x.size ? " (" + esc(x.size) + ")" : "") + "</a>" : '<span class="muted">not uploaded yet</span>') +
              "</td></tr>";
          }).join("") + "</tbody></table></div>";
      }
    }).catch(() => { fail(relCurrent, "release list"); fail(relTable, "release list"); });
  }

  // ---------- news ----------
  function postItem(p) {
    return '<li class="entry"><div class="entry-meta">' + fmtDate(p.date) + "</div>" +
      '<h3 class="entry-title"><a href="news.html?post=' + encodeURIComponent(p.slug || slugify(p.title)) + '">' + esc(p.title) + "</a></h3>" +
      (p.summary ? "<p>" + esc(p.summary) + "</p>" : "") + "</li>";
  }
  const newsShort = $("#news-latest");
  if (newsShort) {
    load("news").then((d) => {
      const posts = (d.posts || []).slice().sort(byDate).slice(0, 3);
      newsShort.innerHTML = posts.length ? '<ul class="entries">' + posts.map(postItem).join("") + "</ul>"
        : '<p class="empty">No news yet.</p>';
    }).catch(() => fail(newsShort, "news"));
  }
  const newsAll = $("#news-all");
  if (newsAll) {
    load("news").then((d) => {
      const posts = (d.posts || []).slice().sort(byDate);
      const want = new URLSearchParams(location.search).get("post");
      const p = want && posts.find((x) => (x.slug || slugify(x.title)) === want);
      if (p) {
        document.title = p.title + " | Landslide Slim";
        $("#news-head").innerHTML = '<p class="small"><a href="news.html">All news</a></p><h1>' + esc(p.title) + '</h1><p class="entry-meta">' + fmtDate(p.date) + "</p>";
        newsAll.innerHTML = '<article class="post-body">' +
          (p.image ? '<figure><img src="' + esc(p.image) + '" alt=""></figure>' : "") + md(p.body || p.summary) + "</article>";
        return;
      }
      newsAll.innerHTML = posts.length ? '<ul class="entries">' + posts.map(postItem).join("") + "</ul>"
        : '<p class="empty">No news yet.</p>';
    }).catch(() => fail(newsAll, "news"));
  }

  // ---------- documents ----------
  const docsEl = $("#documents");
  if (docsEl) {
    const ORDER = ["Manual", "Tutorial", "Technical note", "Dataset", "Presentation", "Other"];
    const TITLES = { "Manual": "Manuals", "Tutorial": "Tutorials", "Technical note": "Technical notes",
      "Dataset": "Example data", "Presentation": "Talks and posters", "Other": "Other documents" };
    load("documents").then((d) => {
      const docs = d.documents || [];
      if (!docs.length) { docsEl.innerHTML = '<p class="empty">No documents yet.</p>'; return; }
      const groups = {};
      docs.forEach((x) => { const c = ORDER.includes(x.category) ? x.category : "Other"; (groups[c] = groups[c] || []).push(x); });
      docsEl.innerHTML = ORDER.filter((c) => groups[c]).map((c) =>
        '<section class="doc-group" style="margin-bottom:2.5rem"><h2>' + TITLES[c] + '</h2><ul class="entries">' +
        groups[c].sort(byDate).map((x) => {
          const h = link(x);
          return '<li class="entry"><h3 class="entry-title">' + esc(x.title) + "</h3>" +
            '<div class="entry-meta">' + (x.version ? "For version " + esc(x.version) : "") +
            (x.version && x.date ? ", " : "") + (x.date ? "updated " + fmtDate(x.date) : "") + "</div>" +
            (x.description ? "<p>" + esc(x.description) + "</p>" : "") +
            '<div class="entry-links">' + (h ? '<a href="' + esc(h) + '">Open</a>' : '<span class="muted">Coming soon</span>') + "</div></li>";
        }).join("") + "</ul></section>").join("");
    }).catch(() => fail(docsEl, "document list"));
  }

  // ---------- publications ----------
  const pubsEl = $("#publications");
  if (pubsEl) {
    load("publications").then((d) => {
      const pubs = (d.publications || []).slice().sort((a, b) => String(b.year).localeCompare(String(a.year)));
      pubsEl.innerHTML = pubs.length ? '<ul class="entries">' + pubs.map((p) => {
        const st = p.status || "published";
        const links = [];
        if (p.doi) links.push('<a href="https://doi.org/' + esc(p.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//, "")) + '">DOI ' + esc(p.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//, "")) + "</a>");
        if (p.url) links.push('<a href="' + esc(p.url) + '">Article page</a>');
        if (p.file) links.push('<a href="' + esc(p.file) + '">PDF</a>');
        return '<li class="entry"><p style="margin-bottom:.4rem">' + esc(p.authors) + " (" + esc(p.year) + "). " +
          "<b>" + esc(p.title) + ".</b> <i>" + esc(p.journal) + "</i>. " +
          '<span class="status ' + slugify(st) + '">' + esc(st) + "</span></p>" +
          (links.length ? '<div class="entry-links">' + links.join("") + "</div>" : "") + "</li>";
      }).join("") + "</ul>" : '<p class="empty">No publications yet.</p>';
    }).catch(() => fail(pubsEl, "publication list"));
  }

  // ---------- team ----------
  const teamEl = $("#team");
  if (teamEl) {
    load("team").then((d) => {
      const m = d.members || [];
      teamEl.innerHTML = m.length ? '<ul class="people">' + m.map((x) =>
        '<li class="person">' +
        (x.photo ? '<img class="avatar" src="' + esc(x.photo) + '" alt="" width="88" height="88" loading="lazy">'
                 : '<span class="avatar avatar-blank" aria-hidden="true"></span>') +
        '<span class="person-text"><span class="person-name">' +
        (x.url ? '<a href="' + esc(x.url) + '">' + esc(x.name) + "</a>" : esc(x.name)) + "</span>" +
        '<span class="person-role">' + esc(x.role || "") + "</span>" +
        (x.affiliation ? '<span class="person-aff">' + esc(x.affiliation) + "</span>" : "") +
        "</span></span></li>").join("") + "</ul>"
        : '<p class="empty">No team members listed yet.</p>';
    }).catch(() => fail(teamEl, "team list"));
  }

})();
