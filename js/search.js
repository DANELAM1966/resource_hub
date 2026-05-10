function initSearch() {
  var input = document.getElementById("search-input");
  if (!input) return;

  var timer = null;

  function showAll() {
    var sections = document.querySelectorAll(".category-section");
    for (var i = 0; i < sections.length; i++) {
      sections[i].classList.remove("search-hidden");
    }
    var cards = document.querySelectorAll(".link-card");
    for (var j = 0; j < cards.length; j++) {
      cards[j].classList.remove("search-hidden");
    }
    var hero = document.querySelector(".hero");
    if (hero) hero.classList.remove("search-hidden");
    var emptyEl = document.getElementById("search-empty");
    if (emptyEl) emptyEl.parentNode.removeChild(emptyEl);
  }

  function doSearch() {
    var query = input.value.trim().toLowerCase();
    var data = window.__siteData;
    if (!data) return;

    var mainEl = document.getElementById("main-content");
    var sections = document.querySelectorAll(".category-section");
    var navCats = document.querySelectorAll(".nav-cat");

    showAll();

    if (!query) {
      for (var i = 0; i < navCats.length; i++) {
        navCats[i].classList.remove("active");
      }
      return;
    }

    var hero = document.querySelector(".hero");
    if (hero) hero.classList.add("search-hidden");

    var hasAny = false;
    for (var c = 0; c < data.categories.length; c++) {
      var section = sections[c];
      if (!section) break;

      var cards = section.querySelectorAll(".link-card");
      var count = 0;
      for (var k = 0; k < cards.length; k++) {
        var text = cards[k].textContent.toLowerCase();
        if (text.indexOf(query) !== -1) {
          cards[k].classList.remove("search-hidden");
          count++;
        } else {
          cards[k].classList.add("search-hidden");
        }
      }

      if (count > 0) {
        section.classList.remove("search-hidden");
        hasAny = true;
      } else {
        section.classList.add("search-hidden");
      }
    }

    if (!hasAny) {
      var el = document.createElement("div");
      el.id = "search-empty";
      el.className = "empty-state";
      el.innerHTML = '<div class="empty-state-icon">🔍</div><p class="empty-state-text">未找到相关的站点</p>';
      mainEl.appendChild(el);
    }
  }

  input.addEventListener("input", function() {
    clearTimeout(timer);
    timer = setTimeout(doSearch, 200);
  });

  input.addEventListener("keydown", function(e) {
    if (e.key === "Escape") {
      input.value = "";
      doSearch();
      input.blur();
    }
  });
}

document.addEventListener("app:ready", initSearch);