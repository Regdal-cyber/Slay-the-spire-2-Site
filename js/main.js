/* ==========================================================================
   Slay the Spire 2 — фан-сайт. Поведение.
   Модули: меню, карты, боссы, реликвии/зелья, новости, формы, фолбэк картинок.
   Все тексты интерфейса берутся из window.STS_DATA (data.js / ui).
   ========================================================================== */
(function () {
  "use strict";

  var DATA = window.STS_DATA || {};
  var UI = DATA.ui || {};
  var FALLBACK = "assets/img/placeholder.svg";

  /* ---------- Утилиты ---------- */

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function fmt(template, vars) {
    return String(template || "").replace(/\{(\w+)\}/g, function (match, key) {
      return vars[key] == null ? match : vars[key];
    });
  }

  function normalize(value) {
    return String(value == null ? "" : value)
      .trim()
      .toLowerCase()
      .replace(/ё/g, "е");
  }

  function image(src, alt) {
    return (
      '<img src="' + esc(src) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async" ' +
      'onerror="this.onerror=null;this.src=\'' + FALLBACK + '\';" />'
    );
  }

  function byId(list, id) {
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function setHidden(el, hidden) {
    if (el) el.hidden = !!hidden;
  }

  /* ---------- Бургер-меню ---------- */

  function initNavigation() {
    var header = $(".site-header");
    var toggle = $(".nav-toggle");
    if (!header || !toggle) return;

    function setOpen(open) {
      header.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    }

    toggle.addEventListener("click", function () {
      setOpen(!header.classList.contains("nav-open"));
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && header.classList.contains("nav-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (!header.classList.contains("nav-open")) return;
      if (!header.contains(event.target)) setOpen(false);
    });

    $$(".site-nav a", header).forEach(function (link) {
      link.addEventListener("click", function () {
        setOpen(false);
      });
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 992) setOpen(false);
    });
  }

  /* ---------- Персонажи ---------- */

  function renderCharacters() {
    var grid = $("#characters-grid");
    if (!grid) return;

    grid.innerHTML = (DATA.characters || []).map(function (item) {
      var stats = [
        { label: UI.statHp, value: String(item.hp), note: fmt(UI.labelAsc, { n: item.ascHp }) },
        { label: UI.statEnergy, value: String(item.energy), note: UI.statPerTurn },
        { label: UI.statRelic, value: item.relic, note: "" }
      ];

      var statsHtml = stats.map(function (stat) {
        return (
          "<div><dt>" + esc(stat.label) + "</dt><dd>" + esc(stat.value) +
          (stat.note ? "<small>" + esc(stat.note) + "</small>" : "") +
          "</dd></div>"
        );
      }).join("");

      return (
        '<article class="char-card" data-character="' + esc(item.id) + '">' +
          '<div class="char-art">' +
            '<span class="char-hp">' + esc(item.hp) + " " + esc(UI.statHp) + "</span>" +
            '<span class="char-status">' + esc(item.status) + "</span>" +
            image(item.image, item.name) +
          "</div>" +
          '<div class="char-body">' +
            '<p class="char-role">' + esc(item.role) + "</p>" +
            '<h2 class="char-name">' + esc(item.name) + "<span>" + esc(item.ru) + "</span></h2>" +
            '<p class="char-tagline">' + esc(item.tagline) + "</p>" +
            '<dl class="char-stats">' + statsHtml + "</dl>" +
            '<p class="char-mechanic">' + esc(item.mechanic) + "</p>" +
            '<a class="btn btn-ghost btn-sm char-link" href="cards.html?character=' + encodeURIComponent(item.id) + '">' +
              esc(UI.cardsLink) +
            "</a>" +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  /* ---------- Карты ---------- */

  function initCards() {
    var form = $("#cards-filter");
    if (!form) return;

    var search = $("#card-q");
    var characterSelect = $("#filter-character");
    var typeSelect = $("#filter-type");
    var raritySelect = $("#filter-rarity");
    var costSelect = $("#filter-cost");
    var clearButton = $("#card-q-clear");
    var count = $("#cards-count");
    var grid = $("#cards-grid");
    var empty = $("#cards-empty");
    var emptyTitle = $("#cards-empty-title");
    var emptyText = $("#cards-empty-text");
    var cards = DATA.cards || [];

    characterSelect.innerHTML =
      '<option value="">' + esc(UI.characterAny) + "</option>" +
      (DATA.characters || []).map(function (item) {
        return '<option value="' + esc(item.id) + '">' + esc(item.name) + "</option>";
      }).join("");

    typeSelect.innerHTML =
      '<option value="">' + esc(UI.typeAny) + "</option>" +
      Object.keys(UI.cardTypes || {}).map(function (key) {
        return '<option value="' + key + '">' + esc(UI.cardTypes[key]) + "</option>";
      }).join("");

    raritySelect.innerHTML =
      '<option value="">' + esc(UI.rarityAny) + "</option>" +
      Object.keys(UI.cardRarities || {}).map(function (key) {
        return '<option value="' + key + '">' + esc(UI.cardRarities[key]) + "</option>";
      }).join("");

    costSelect.innerHTML =
      '<option value="">' + esc(UI.costAny) + "</option>" +
      '<option value="0">0</option><option value="1">1</option>' +
      '<option value="2">2</option><option value="3">' + esc(UI.cost3) + "</option>" +
      '<option value="x">' + esc(UI.costX) + "</option>";

    function cardHtml(item) {
      var typeLabel = (UI.cardTypes || {})[item.type] || item.type;
      var rarityLabel = (UI.cardRarities || {})[item.rarity] || item.rarity;
      var characterLabel = (UI.characterNames || {})[item.character] || item.character;
      var costLabel = item.cost < 0 ? "X" : String(item.cost);
      var star = item.star
        ? '<span class="star-cost">' + esc(fmt(UI.starCost, { n: item.star })) + "</span>"
        : "";
      var upgrade = item.up
        ? '<p class="game-card-up"><span>' + esc(UI.cardUpgradeLabel) + "</span> " + esc(item.up) + "</p>"
        : "";

      return (
        '<article class="game-card" data-character="' + esc(item.character) + '">' +
          '<div class="game-card-top">' +
            '<span class="cost-gem" aria-label="' + esc(fmt(UI.costAria, { cost: costLabel })) + '">' +
              esc(costLabel) + star +
            "</span>" +
            '<span class="card-rarity">' + esc(rarityLabel) + "</span>" +
          "</div>" +
          '<p class="game-card-type">' + esc(typeLabel) + " · " + esc(characterLabel) + "</p>" +
          '<h3 class="game-card-name">' + esc(item.name) + "<span>" + esc(item.ru) + "</span></h3>" +
          '<p class="game-card-desc">' + esc(item.desc) + "</p>" +
          upgrade +
        "</article>"
      );
    }

    function currentList() {
      var query = normalize(search.value);
      var character = characterSelect.value;
      var type = typeSelect.value;
      var rarity = raritySelect.value;
      var cost = costSelect.value;

      return cards.filter(function (item) {
        if (character && item.character !== character) return false;
        if (type && item.type !== type) return false;
        if (rarity && item.rarity !== rarity) return false;
        if (cost === "x" && item.cost !== -1) return false;
        if (cost === "3" && item.cost < 3) return false;
        if (cost && cost !== "x" && cost !== "3" && item.cost !== Number(cost)) return false;
        if (query) {
          var haystack = normalize([item.name, item.ru, item.desc, item.up || ""].join(" "));
          if (haystack.indexOf(query) === -1) return false;
        }
        return true;
      });
    }

    function syncUrl() {
      if (!window.history || typeof window.history.replaceState !== "function") return;
      var params = new URLSearchParams();
      if (characterSelect.value) params.set("character", characterSelect.value);
      if (search.value.trim()) params.set("q", search.value.trim());
      var query = params.toString();
      try {
        window.history.replaceState(
          null,
          "",
          window.location.pathname + (query ? "?" + query : "") + window.location.hash
        );
      } catch (error) {
        /* file:// в некоторых браузерах запрещает replaceState — молча пропускаем */
      }
    }

    function apply() {
      var list = currentList();
      grid.innerHTML = list.map(cardHtml).join("");
      count.textContent = fmt(UI.resultCount, { visible: list.length, total: cards.length });
      setHidden(empty, list.length > 0);
      setHidden(grid, list.length === 0);
      syncUrl();
    }

    function reset() {
      search.value = "";
      characterSelect.value = "";
      typeSelect.value = "";
      raritySelect.value = "";
      costSelect.value = "";
      apply();
      search.focus();
    }

    search.addEventListener("input", apply);
    characterSelect.addEventListener("change", apply);
    typeSelect.addEventListener("change", apply);
    raritySelect.addEventListener("change", apply);
    costSelect.addEventListener("change", apply);
    clearButton.addEventListener("click", function () {
      search.value = "";
      apply();
      search.focus();
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      apply();
    });
    document.addEventListener("click", function (event) {
      var trigger = event.target.closest("[data-action='reset-cards']");
      if (trigger) reset();
    });

    emptyTitle.textContent = UI.cardsEmptyTitle;
    emptyText.textContent = UI.cardsEmptyText;

    var params = new URLSearchParams(window.location.search);
    var initialCharacter = params.get("character");
    var initialQuery = params.get("q");
    if (initialCharacter && byId(DATA.characters || [], initialCharacter)) {
      characterSelect.value = initialCharacter;
    }
    if (initialQuery) search.value = initialQuery;

    apply();
  }

  /* ---------- Боссы ---------- */

  function initBosses() {
    var grid = $("#bosses-grid");
    if (!grid) return;

    var chips = $$("[data-act-filter]");
    var count = $("#bosses-count");
    var empty = $("#bosses-empty");
    var emptyTitle = $("#bosses-empty-title");
    var emptyText = $("#bosses-empty-text");
    var bosses = DATA.bosses || [];
    var state = "all";
    var actMap = { "1": ["overgrowth", "underdocks"], "2": ["hive"], "3": ["glory"] };

    function matches(item) {
      if (state === "all") return true;
      return (actMap[state] || []).indexOf(item.act) !== -1;
    }

    function bossHtml(item) {
      var pips = "";
      for (var i = 1; i <= 5; i += 1) {
        pips += '<i class="' + (i <= item.difficulty ? "is-on" : "") + '"></i>';
      }
      var tags = (item.tags || []).map(function (tag) {
        return '<span class="tag">' + esc(tag) + "</span>";
      }).join("");

      return (
        '<article class="boss-card" data-act="' + esc(item.act) + '">' +
          '<div class="boss-art">' +
            '<span class="boss-act">' + esc((item.tags || [])[0] || "") + "</span>" +
            image(item.image, item.name) +
          "</div>" +
          '<div class="boss-body">' +
            '<div class="boss-head">' +
              "<h2>" + esc(item.name) + "</h2>" +
              '<p class="boss-hp"><strong>' + esc(item.hp) + "</strong> " + esc(UI.statHp) +
                "<small>" + esc(fmt(UI.labelAsc, { n: item.ascHp })) + "</small></p>" +
            "</div>" +
            '<p class="difficulty" aria-label="' + esc(fmt(UI.difficultyAria, { n: item.difficulty })) + '">' +
              '<span class="difficulty-pips" aria-hidden="true">' + pips + "</span>" +
              '<span class="difficulty-label">' + esc(fmt(UI.difficultyLabel, { n: item.difficulty })) + "</span>" +
            "</p>" +
            '<p class="boss-mechanic">' + esc(item.mechanic) + "</p>" +
            '<details class="boss-details">' +
              "<summary>" + esc(UI.tacticLabel) + "</summary>" +
              "<p>" + esc(item.tactic) + "</p>" +
            "</details>" +
            '<div class="tag-list">' + tags + "</div>" +
          "</div>" +
        "</article>"
      );
    }

    function apply() {
      var list = bosses.filter(matches);
      grid.innerHTML = list.map(bossHtml).join("");
      count.textContent = fmt(UI.bossesCount, { visible: list.length, total: bosses.length });
      setHidden(empty, list.length > 0);
      setHidden(grid, list.length === 0);
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        state = chip.getAttribute("data-act-filter");
        chips.forEach(function (other) {
          other.setAttribute("aria-pressed", other === chip ? "true" : "false");
        });
        apply();
      });
    });

    emptyTitle.textContent = UI.bossesEmptyTitle;
    emptyText.textContent = UI.bossesEmptyText;
    apply();
  }

  /* ---------- Реликвии и зелья ---------- */

  function initItems() {
    var tabs = $$("[data-tab]");
    if (!tabs.length) return;

    var raritySelect = $("#item-rarity");
    var count = $("#items-count");
    var empty = $("#items-empty");
    var emptyTitle = $("#items-empty-title");
    var emptyText = $("#items-empty-text");
    var preview = $("#preview-panel");
    var state = { tab: "relics", rarity: "all" };
    var lastHover = null;

    function collection(tab) {
      return tab === "relics" ? DATA.relics || [] : DATA.potions || [];
    }

    function rarityMap(tab) {
      return tab === "relics" ? UI.relicRarities || {} : UI.potionRarities || {};
    }

    function kindLabel(tab) {
      return tab === "relics" ? UI.previewRelic : UI.previewPotion;
    }

    function findItem(tab, id) {
      return byId(collection(tab), id);
    }

    function tileHtml(item, tab) {
      var descriptionId = "tile-desc-" + item.id;
      return (
        '<button class="relic-tile" type="button" data-id="' + esc(item.id) + '" data-kind="' + tab + '" ' +
          'aria-expanded="false" aria-controls="' + descriptionId + '">' +
          image(item.image, item.name) +
          '<span class="relic-tile-name">' + esc(item.name) + "</span>" +
          '<span class="relic-tile-desc" id="' + descriptionId + '">' +
            "<strong>" + esc(kindLabel(tab)) + "</strong>" +
            esc(item.desc) +
          "</span>" +
        "</button>"
      );
    }

    function resetPreview() {
      preview.innerHTML = '<p class="preview-hint">' + esc(UI.previewHint) + "</p>";
      lastHover = null;
    }

    function showPreview(item, tab) {
      var rarityLabel = (rarityMap(tab) || {})[item.rarity] || item.rarity;
      var characterLabel = (UI.characterNames || {})[item.character] || item.character || "";
      var badges =
        '<span class="tag">' + esc(rarityLabel) + "</span>" +
        (characterLabel
          ? '<span class="tag">' + esc(UI.previewCharacter) + ": " + esc(characterLabel) + "</span>"
          : "");

      preview.innerHTML =
        '<div class="preview-card">' +
          '<p class="preview-kind">' + esc(kindLabel(tab)) + "</p>" +
          '<div class="preview-head">' +
            '<div class="preview-icon">' + image(item.image, item.name) + "</div>" +
            "<div>" +
              '<h2 class="preview-name">' + esc(item.name) + "</h2>" +
              '<p class="preview-ru">' + esc(item.ru) + "</p>" +
            "</div>" +
          "</div>" +
          '<div class="preview-badges">' + badges + "</div>" +
          '<p class="preview-desc">' + esc(item.desc) + "</p>" +
          (item.flavor ? '<p class="preview-flavor">' + esc(item.flavor) + "</p>" : "") +
        "</div>";
    }

    function populateRarity() {
      var map = rarityMap(state.tab);
      raritySelect.innerHTML =
        '<option value="all">' + esc(UI.rarityAny) + "</option>" +
        Object.keys(map).map(function (key) {
          return '<option value="' + key + '">' + esc(map[key]) + "</option>";
        }).join("");
      raritySelect.value = "all";
      state.rarity = "all";
    }

    function render() {
      var items = collection(state.tab);
      var list = state.rarity === "all"
        ? items
        : items.filter(function (item) { return item.rarity === state.rarity; });
      var grid = $("#" + state.tab + "-grid");

      grid.innerHTML = list.map(function (item) {
        return tileHtml(item, state.tab);
      }).join("");

      count.textContent = fmt(UI.itemsCount, { visible: list.length, total: items.length });
      setHidden(empty, list.length > 0);
      setHidden(grid, list.length === 0);
    }

    function activateTab(tab, focusTab) {
      state.tab = tab;
      tabs.forEach(function (button) {
        var selected = button.getAttribute("data-tab") === tab;
        button.setAttribute("aria-selected", selected ? "true" : "false");
        button.tabIndex = selected ? 0 : -1;
        if (selected && focusTab) button.focus();
      });
      $$("[data-panel]").forEach(function (panel) {
        panel.hidden = panel.getAttribute("data-panel") !== tab;
      });
      populateRarity();
      resetPreview();
      render();
    }

    tabs.forEach(function (button) {
      button.addEventListener("click", function () {
        activateTab(button.getAttribute("data-tab"), false);
      });
      button.addEventListener("keydown", function (event) {
        var index = tabs.indexOf(button);
        var next = null;
        if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
        if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
        if (event.key === "Home") next = tabs[0];
        if (event.key === "End") next = tabs[tabs.length - 1];
        if (next) {
          event.preventDefault();
          activateTab(next.getAttribute("data-tab"), true);
        }
      });
    });

    raritySelect.addEventListener("change", function () {
      state.rarity = raritySelect.value;
      resetPreview();
      render();
    });

    function tileFromEvent(event) {
      var target = event.target;
      if (!target || typeof target.closest !== "function") return null;
      return target.closest(".relic-tile");
    }

    document.addEventListener("mouseover", function (event) {
      var tile = tileFromEvent(event);
      if (!tile || tile === lastHover) return;
      lastHover = tile;
      var item = findItem(tile.getAttribute("data-kind"), tile.getAttribute("data-id"));
      if (item) showPreview(item, tile.getAttribute("data-kind"));
    });

    document.addEventListener("focusin", function (event) {
      var tile = tileFromEvent(event);
      if (!tile) return;
      var item = findItem(tile.getAttribute("data-kind"), tile.getAttribute("data-id"));
      if (item) showPreview(item, tile.getAttribute("data-kind"));
    });

    document.addEventListener("click", function (event) {
      var tile = tileFromEvent(event);
      if (!tile) return;
      var open = !tile.classList.contains("is-active");
      $$(".relic-tile.is-active").forEach(function (other) {
        other.classList.remove("is-active");
        other.setAttribute("aria-expanded", "false");
      });
      if (open) {
        tile.classList.add("is-active");
        tile.setAttribute("aria-expanded", "true");
      }
      var item = findItem(tile.getAttribute("data-kind"), tile.getAttribute("data-id"));
      if (open && item) showPreview(item, tile.getAttribute("data-kind"));
      if (!open) resetPreview();
    });

    emptyTitle.textContent = UI.itemsEmptyTitle;
    emptyText.textContent = UI.itemsEmptyText;

    var relicCount = $("#count-relics");
    var potionCount = $("#count-potions");
    if (relicCount) relicCount.textContent = String((DATA.relics || []).length);
    if (potionCount) potionCount.textContent = String((DATA.potions || []).length);

    activateTab("relics", false);
  }

  /* ---------- Новости ---------- */

  function sortedNews() {
    return (DATA.news || []).slice().sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });
  }

  function tagLabel(tag) {
    return (DATA.newsTags || {})[tag] || tag;
  }

  function initNewsPage() {
    var listRoot = $("#news-list");
    if (!listRoot) return;

    var chips = $$("[data-tag-filter]");
    var count = $("#news-count");
    var empty = $("#news-empty");
    var emptyTitle = $("#news-empty-title");
    var emptyText = $("#news-empty-text");
    var news = sortedNews();
    var state = "all";

    function newsHtml(item) {
      return (
        '<article class="news-item" id="' + esc(item.id) + '">' +
          '<div class="news-meta">' +
            '<span class="badge badge--' + esc(item.tag) + '">' + esc(tagLabel(item.tag)) + "</span>" +
            '<time datetime="' + esc(item.date) + '">' + esc(item.dateLabel) + "</time>" +
          "</div>" +
          "<h2>" + esc(item.title) + "</h2>" +
          '<p class="news-excerpt">' + esc(item.excerpt) + "</p>" +
          '<details class="news-details">' +
            "<summary>" + esc(UI.readMore) + "</summary>" +
            "<p>" + esc(item.body) + "</p>" +
          "</details>" +
          '<a class="news-source" href="' + esc(item.source.url) + '" target="_blank" rel="noopener noreferrer">' +
            esc(UI.sourceLabel) + ": " + esc(item.source.label) + " ↗" +
          "</a>" +
        "</article>"
      );
    }

    function apply() {
      var list = state === "all"
        ? news
        : news.filter(function (item) { return item.tag === state; });
      listRoot.innerHTML = list.map(newsHtml).join("");
      count.textContent = fmt(UI.newsCount, { visible: list.length, total: news.length });
      setHidden(empty, list.length > 0);
      setHidden(listRoot, list.length === 0);
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        state = chip.getAttribute("data-tag-filter");
        chips.forEach(function (other) {
          other.setAttribute("aria-pressed", other === chip ? "true" : "false");
        });
        apply();
      });
    });

    emptyTitle.textContent = UI.newsEmptyTitle;
    emptyText.textContent = UI.newsEmptyText;
    apply();

    if (window.location.hash) {
      try {
        var target = document.querySelector(window.location.hash);
        if (target) target.scrollIntoView();
      } catch (error) {
        /* некорректный hash — игнорируем */
      }
    }
  }

  function initHomeNews() {
    var root = $("#home-news");
    if (!root) return;

    root.innerHTML = sortedNews().slice(0, 3).map(function (item) {
      return (
        '<article class="news-card">' +
          '<div class="news-card-top">' +
            '<span class="badge badge--' + esc(item.tag) + '">' + esc(tagLabel(item.tag)) + "</span>" +
            '<time datetime="' + esc(item.date) + '">' + esc(item.dateLabel) + "</time>" +
          "</div>" +
          "<h3><a href=\"news.html#" + esc(item.id) + "\">" + esc(item.title) + "</a></h3>" +
          "<p>" + esc(item.excerpt) + "</p>" +
          '<a class="text-link" href="news.html#' + esc(item.id) + '">' + esc(UI.readMore) + " →</a>" +
        "</article>"
      );
    }).join("");
  }

  /* ---------- Формы ---------- */

  function initForms() {
    var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function fieldError(form, field, message) {
      var holder = form.querySelector('[data-error-for="' + field.name + '"]');
      if (holder) holder.textContent = message || "";
      field.setAttribute("aria-invalid", message ? "true" : "false");
      field.classList.toggle("is-invalid", !!message);
      var wrap = field.closest(".checkbox");
      if (wrap) wrap.classList.toggle("is-invalid", !!message);
    }

    function validate(field, kind) {
      var value = field.type === "checkbox" ? field.checked : field.value.trim();
      if (kind === "feedback") {
        if (field.name === "name" && value.length < 2) return UI.form.nameInvalid;
        if (field.name === "message" && value.length < 10) return UI.form.messageInvalid;
      }
      if (field.name === "email") {
        if (!value) return UI.form.emailRequired;
        if (!emailPattern.test(value)) return UI.form.emailInvalid;
      }
      if (field.name === "consent" && !value) return UI.form.consentInvalid;
      return "";
    }

    function validateForm(form, kind, focusFirst) {
      var fields = $$("input, textarea", form).filter(function (field) {
        return field.name && field.type !== "submit";
      });
      var firstInvalid = null;
      fields.forEach(function (field) {
        var message = validate(field, kind);
        fieldError(form, field, message);
        if (message && !firstInvalid) firstInvalid = field;
      });
      if (firstInvalid && focusFirst) firstInvalid.focus();
      return !firstInvalid;
    }

    function bind(form, kind) {
      var status = form.querySelector("[data-form-status]");
      var fields = $$("input, textarea", form).filter(function (field) {
        return field.name && field.type !== "submit";
      });

      form.addEventListener("submit", function (event) {
        event.preventDefault();
        form.dataset.attempted = "true";
        if (status) {
          status.hidden = true;
          status.textContent = "";
        }
        if (!validateForm(form, kind, true)) return;
        form.reset();
        form.dataset.attempted = "";
        fields.forEach(function (field) { fieldError(form, field, ""); });
        if (status) {
          status.textContent = kind === "feedback" ? UI.form.feedbackSuccess : UI.form.subscribeSuccess;
          status.hidden = false;
        }
      });

      form.addEventListener("input", function (event) {
        if (form.dataset.attempted !== "true") return;
        var field = event.target;
        if (!field.name) return;
        fieldError(form, field, validate(field, kind));
      });

      form.addEventListener("focusout", function (event) {
        if (form.dataset.attempted !== "true") return;
        var field = event.target;
        if (!field.name) return;
        fieldError(form, field, validate(field, kind));
      });
    }

    $$("form[data-form='feedback']").forEach(function (form) {
      bind(form, "feedback");
    });
    $$("form[data-form='subscribe']").forEach(function (form) {
      bind(form, "subscribe");
    });
  }

  /* ---------- Фолбэк изображений ---------- */

  function initImageFallback() {
    document.addEventListener("error", function (event) {
      var target = event.target;
      if (!target || target.tagName !== "IMG" || target.dataset.fallbackApplied) return;
      target.dataset.fallbackApplied = "true";
      target.src = FALLBACK;
    }, true);
  }

  /* ---------- Запуск ---------- */

  function init() {
    initNavigation();
    renderCharacters();
    initCards();
    initBosses();
    initItems();
    initNewsPage();
    initHomeNews();
    initForms();
    initImageFallback();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
