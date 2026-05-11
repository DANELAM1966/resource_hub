function renderCard(link) {
  return (
    '<a href="' + link.url + '" target="_blank" rel="noopener noreferrer" class="link-card">' +
    '<div class="card-top">' +
    '<div class="card-logo-wrap">' +
    '<div class="card-logo-fallback">' + link.name.charAt(0) + '</div>' +
    '<img class="card-logo" alt="' + link.name + '" style="display:none" />' +
    '</div>' +
    '<div class="card-name">' + link.name + '</div>' +
    '</div>' +
    '<p class="card-desc">' + link.description + '</p>' +
    '<div class="card-tags">' +
    link.tags.map(function(tag) { return '<span class="card-tag">' + tag + '</span>'; }).join("") +
    '</div>' +
    '</a>'
  );
}

function renderSection(category) {
  var html = '';
  html += '<section class="category-section" id="' + category.id + '">';
  html += '<div class="category-header">';
  html += '<span class="category-icon">' + category.icon + '</span>';
  html += '<h2 class="category-title">' + category.name + '<span class="category-count"> · ' + category.links.length + ' 个</span></h2>';
  html += '</div>';
  if (category.intro) {
    html += '<p class="category-intro">' + category.intro + '</p>';
  }
  html += '<div class="card-grid">';
  for (var i = 0; i < category.links.length; i++) {
    html += renderCard(category.links[i]);
  }
  html += '</div>';
  html += '</section>';
  return html;
}

function renderNav(categories) {
  var html = '';
  for (var i = 0; i < categories.length; i++) {
    var cat = categories[i];
    html += '<a href="#' + cat.id + '" class="nav-cat" data-cat="' + cat.id + '">' + cat.icon + ' ' + cat.name + '</a>';
  }
  return html;
}

function renderAll(data) {
  var mainEl = document.getElementById("main-content");
  var navEl = document.getElementById("nav-categories");

  navEl.innerHTML = renderNav(data.categories);

  var sectionsHtml = '';
  for (var i = 0; i < data.categories.length; i++) {
    sectionsHtml += renderSection(data.categories[i]);
  }
  mainEl.innerHTML = sectionsHtml;

  var totalLinks = 0;
  for (var j = 0; j < data.categories.length; j++) {
    totalLinks += data.categories[j].links.length;
  }
  document.querySelector(".hero-subtitle").textContent =
    "共收录 " + totalLinks + " 个精选站点 · " + data.categories.length + " 个分类";
  document.querySelector(".footer-updated").textContent = data.site.updated;

  loadAllFavicons(data);
}

function loadAllFavicons(data) {
  var cards = document.querySelectorAll(".link-card");
  var idx = 0;
  for (var c = 0; c < data.categories.length; c++) {
    var links = data.categories[c].links;
    for (var l = 0; l < links.length; l++) {
      if (idx >= cards.length) break;
      loadFavicon(cards[idx], links[l]);
      idx++;
    }
  }
}

function loadFavicon(card, link) {
  var img = card.querySelector(".card-logo");
  var fb = card.querySelector(".card-logo-fallback");
  if (!img || !fb) return;

  if ("logo" in link) {
    if (!link.logo) return;
    var s = link.logo;
    var t = new Image();
    t.onload = function() {
      img.src = s;
      img.style.display = "";
      fb.style.display = "none";
    };
    t.src = s;
    return;
  }

  var urls = [
    "https://favicon.im/" + link.domain + ".png",
    "https://" + link.domain + "/favicon.ico",
    "https://www.google.com/s2/favicons?domain=" + link.domain + "&sz=64"
  ];

  var done = false;

  for (var i = 0; i < urls.length; i++) {
    (function(url) {
      var t = new Image();
      t.onload = function() {
        if (done) return;
        done = true;
        img.src = url;
        img.style.display = "";
        fb.style.display = "none";
      };
      t.src = url;
    })(urls[i]);
  }
}

function initApp() {
  if (typeof SITE_DATA === "undefined") {
    document.getElementById("main-content").innerHTML = (
      '<div class="empty-state">' +
      '<div class="empty-state-icon">😵</div>' +
      '<p class="empty-state-text">数据加载失败，请刷新页面重试</p>' +
      '</div>'
    );
    return;
  }

  window.__siteData = SITE_DATA;
  renderAll(SITE_DATA);
  document.dispatchEvent(new CustomEvent("app:ready", { detail: SITE_DATA }));
}

document.addEventListener("DOMContentLoaded", initApp);