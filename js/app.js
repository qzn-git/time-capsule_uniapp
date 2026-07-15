(function() {
  "use strict";

  var STORAGE_KEYS = {
    LETTERS: "time_capsule_letters",
    USER: "time_capsule_user"
  };

  var MOCK_LETTERS = [
    {
      _id: "mock_1", title: "\u7ed9\u4e09\u5e74\u540e\u7684\u81ea\u5df1",
      content: "\u73b0\u5728\u7684\u4f60\u6b63\u5728\u4e3a\u4e00\u4e2a\u53eb\u201c\u65f6\u5149\u4fe1\u7b3a\u201d\u7684\u9879\u76ee\u718a\u591c\u5199\u4ee3\u7801\u3002\u5e0c\u671b\u4e09\u5e74\u540e\u7684\u4f60\uff0c\u4f9d\u7136\u4fdd\u6301\u7740\u8fd9\u4efd\u5bf9\u751f\u6d3b\u7684\u70ed\u8bda\u3002",
      deliveryTime: "2029-07-14T10:00:00",
      status: "sealed", createdAt: "2026-07-14T08:00:00", openedAt: null,
      templateId: "classic"
    },
    {
      _id: "mock_2", title: "\u7ed3\u5a5a\u5341\u5468\u5e74\u5feb\u4e50",
      content: "\u4eb2\u7231\u7684\uff0c\u4eca\u665a\u5728\u5a5a\u793c\u4e0a\u4f60\u54ed\u5f97\u50cf\u4e2a\u5b69\u5b50\u3002\u5341\u5e74\u540e\u7684\u4eca\u5929\uff0c\u5e0c\u671b\u6211\u4eec\u8fd8\u662f\u73b0\u5728\u8fd9\u4e2a\u6837\u5b50\u3002",
      deliveryTime: "2036-07-14T00:00:00",
      status: "sealed", createdAt: "2026-07-14T20:00:00", openedAt: null,
      templateId: "warm"
    },
    {
      _id: "mock_3", title: "\u5199\u7ed9\u5b9d\u8d1d\u7684\u4e09\u5c81\u751f\u65e5",
      content: "\u4eb2\u7231\u7684\u5b9d\u8d1d\uff0c\u5199\u8fd9\u5c4f\u4fe1\u7684\u65f6\u5019\u4f60\u521a\u521a\u6765\u5230\u8fd9\u4e2a\u4e16\u754c\uff0c\u5c0f\u5c0f\u7684\u3001\u6696\u6696\u7684\u3002\u4e09\u5e74\u8fc7\u53bb\u4e86\uff0c\u5988\u5988\u5e0c\u671b\u4f60\u5065\u5eb7\u3001\u5feb\u4e50\u3002",
      deliveryTime: "2026-07-14T10:00:00",
      status: "delivered", createdAt: "2023-07-14T08:00:00", openedAt: null,
      templateId: "warm"
    },
    {
      _id: "mock_4", title: "\u8003\u7814\u524d\u4e00\u5929\u665a\u4e0a",
      content: "\u660e\u5929\u5c31\u8981\u8003\u7814\u4e86\u3002\u4eca\u665a\u7ffb\u6765\u8986\u53bb\u7761\u4e0d\u7740\uff0c\u7d22\u6027\u8d77\u6765\u5199\u5c4f\u4fe1\u3002\u7ed9\u4e00\u5e74\u540e\u7684\u81ea\u5df1\u3002",
      deliveryTime: "2026-07-14T10:00:00",
      status: "delivered", createdAt: "2025-12-25T23:30:00", openedAt: null,
      templateId: "classic"
    },
    {
      _id: "mock_5", title: "\u6bd5\u4e1a\u90a3\u5929\u7684\u672a\u8bf4\u51fa\u53e3\u7684\u8bdd",
      content: "\u8001\u738b\uff0c\u6bd5\u4e1a\u90a3\u5929\u6211\u5176\u5b9e\u60f3\u8ddf\u4f60\u8bf4\u5f88\u591a\u8bdd\uff0c\u4f46\u5f53\u65f6\u5fd9\u4e71\u53c8\u611f\u4f24\uff0c\u4ec0\u4e48\u90fd\u6ca1\u8bf4\u51fa\u53e3\u3002",
      deliveryTime: "2024-06-28T10:00:00",
      status: "opened", createdAt: "2023-06-28T22:00:00", openedAt: "2024-06-28T10:15:00",
      templateId: "pink"
    },
    {
      _id: "mock_6", title: "\u79bb\u5bb6\u524d\u4e00\u5929\u5199\u7ed9\u7238\u5988",
      content: "\u7238\u5988\uff0c\u660e\u5929\u6211\u5c31\u8981\u5750\u706b\u8f66\u53bb\u6df1\u5733\u4e86\u3002\u5176\u5b9e\u6211\u60f3\u4e86\u5f88\u4e45\u8981\u4e0d\u8981\u5199\u8fd9\u5c4f\u4fe1\uff0c\u4f46\u6709\u4e9b\u8bdd\u5f53\u9762\u8bf4\u4e0d\u51fa\u53e3\u3002",
      deliveryTime: "2024-03-01T08:00:00",
      status: "opened", createdAt: "2023-08-30T01:20:00", openedAt: "2024-03-01T08:30:00",
      templateId: "classic"
    },
    {
      _id: "mock_7", title: "\u4e09\u5341\u5c81\u7684\u81ea\u5df1",
      content: "\u4e8c\u5341\u5c81\u7684\u4f60\u6b63\u5728\u7126\u8651\uff0c\u8fd9\u5c4f\u4fe1\u662f\u5199\u7ed9\u4e09\u5341\u5c81\u7684\u4f60\u7684\u3002\u5e0c\u671b\u4f60\u5df2\u7ecf\u4e0d\u518d\u90a3\u4e48\u7126\u8651\u4e86\u3002",
      deliveryTime: "2025-05-20T10:00:00",
      status: "opened", createdAt: "2020-05-20T23:00:00", openedAt: "2025-05-20T10:05:00",
      templateId: "warm"
    }
  ];

  var state = {
    currentPage: "index",
    pageStack: ["index"],
    currentFilter: "all",
    selectedTemplate: "classic",
    currentLetter: null,
    editAvatar: ""
  };

  function formatDate(d) {
    var year = d.getFullYear();
    var month = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    var hours = String(d.getHours()).padStart(2, "0");
    var min = String(d.getMinutes()).padStart(2, "0");
    return year + "\u5e74" + month + "\u6708" + day + "\u65e5 " + hours + ":" + min;
  }

  function getCountdown(deliveryTime) {
    var diff = new Date(deliveryTime) - new Date();
    if (diff <= 0) return "\u5df2\u5230\u671f";
    var days = Math.floor(diff / 86400000);
    if (days > 0) return "\u8fd8\u6709 " + days + " \u5929";
    var hours = Math.floor(diff / 3600000);
    if (hours > 0) return "\u8fd8\u6709 " + hours + " \u5c0f\u65f6";
    return "\u8fd8\u6709 " + Math.floor(diff / 60000) + " \u5206\u949f";
  }

  function loadLetters() {
    var stored = localStorage.getItem(STORAGE_KEYS.LETTERS);
    var letters;
    if (!stored) {
      letters = JSON.parse(JSON.stringify(MOCK_LETTERS));
      localStorage.setItem(STORAGE_KEYS.LETTERS, JSON.stringify(letters));
    } else {
      letters = JSON.parse(stored);
    }
    var now = new Date();
    var updated = false;
    letters.forEach(function(l) {
      if (l.status === "sealed" && new Date(l.deliveryTime) <= now) {
        l.status = "delivered";
        updated = true;
      }
    });
    if (updated) localStorage.setItem(STORAGE_KEYS.LETTERS, JSON.stringify(letters));
    return letters;
  }

  function saveLetters(letters) {
    localStorage.setItem(STORAGE_KEYS.LETTERS, JSON.stringify(letters));
  }

  function loadUser() {
    var s = localStorage.getItem(STORAGE_KEYS.USER);
    return s ? JSON.parse(s) : null;
  }

  function saveUser(user) {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  }

  function showToast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(function() { t.classList.remove("show"); }, 1500);
  }

  function navigate(page) {
    document.querySelectorAll(".page").forEach(function(p) { p.classList.remove("active"); });
    document.querySelector(".page[data-page=\"" + page + "\"]").classList.add("active");
    state.currentPage = page;
    state.pageStack.push(page);
    document.querySelectorAll(".tab-item").forEach(function(t) {
      t.classList.toggle("active", t.dataset.tab === page);
    });
    if (page === "index") renderHome();
    if (page === "my") renderMy();
    window.scrollTo(0, 0);
  }

  function back() {
    if (state.pageStack.length > 1) {
      state.pageStack.pop();
      var prev = state.pageStack[state.pageStack.length - 1];
      document.querySelectorAll(".page").forEach(function(p) { p.classList.remove("active"); });
      document.querySelector(".page[data-page=\"" + prev + "\"]").classList.add("active");
      state.currentPage = prev;
      document.querySelectorAll(".tab-item").forEach(function(t) {
        t.classList.toggle("active", t.dataset.tab === prev);
      });
    }
  }

  function renderHome() {
    var letters = loadLetters();
    var stats = { sealed: 0, delivered: 0, opened: 0 };
    letters.forEach(function(l) { stats[l.status]++; });
    document.getElementById("statSealed").textContent = stats.sealed;
    document.getElementById("statDelivered").textContent = stats.delivered;
    document.getElementById("statOpened").textContent = stats.opened;

    var filtered = state.currentFilter === "all" ? letters : letters.filter(function(l) { return l.status === state.currentFilter; });
    var listEl = document.getElementById("letterList");
    if (filtered.length === 0) {
      listEl.innerHTML = "<div class=\"empty-state\"><div class=\"empty-icon\">\u2709</div><div class=\"empty-text\">\u6682\u65e0\u4fe1\u7b3a</div></div>";
      return;
    }
    listEl.innerHTML = filtered.map(function(letter) {
      var preview = letter.content ? letter.content.substring(0, 50) + "..." : "";
      var statusText = { sealed: "\u5c01\u5370\u4e2d", delivered: "\u5f85\u62c6\u5c01", opened: "\u5df2\u62c6\u5c01" }[letter.status];
      var timeInfo = letter.status === "sealed" ? getCountdown(letter.deliveryTime) : formatDate(new Date(letter.deliveryTime));
      return "<div class=\"letter-card template-" + letter.templateId + "\" data-id=\"" + letter._id + "\">" +
        "<div class=\"letter-card-top\">" +
        "<div class=\"letter-title\">" + letter.title + "</div>" +
        "<div class=\"status-tag " + letter.status + "\">" + statusText + "</div>" +
        "</div>" +
        "<div class=\"letter-card-time\">" + formatDate(new Date(letter.createdAt)) + " \u00b7 " + timeInfo + "</div>" +
        (letter.status === "opened" ? "<div class=\"letter-card-preview\">" + preview + "</div>" : "<div class=\"letter-envelope\"><div class=\"envelope-icon\">\u2709</div></div>") +
        "</div>";
    }).join("");
    listEl.querySelectorAll(".letter-card").forEach(function(card) {
      card.addEventListener("click", function() { showDetail(this.dataset.id); });
    });
  }

  function showDetail(id) {
    var letters = loadLetters();
    var letter = letters.find(function(l) { return l._id === id; });
    if (!letter) return;
    state.currentLetter = letter;
    var contentEl = document.getElementById("detailContent");
    if (letter.status === "sealed") {
      contentEl.innerHTML = "<div class=\"detail-card\"><div class=\"sealed-overlay\">" +
        "<div class=\"sealed-icon\">\ud83d\udd12</div>" +
        "<div class=\"sealed-title\">\u4fe1\u7b3a\u5c01\u5370\u4e2d</div>" +
        "<div class=\"sealed-desc\">\u8fd9\u5c4f\u4fe1\u5c06\u5728\u8bbe\u5b9a\u7684\u65f6\u95f4\u540e\u624d\u80fd\u6253\u5f00</div>" +
        "<div class=\"sealed-countdown\">" + getCountdown(letter.deliveryTime) + "</div>" +
        "</div>" +
        "<div class=\"detail-meta\"><span>\u5199\u4e8e " + formatDate(new Date(letter.createdAt)) + "</span><span>\u62c6\u5c01\u4e8e " + formatDate(new Date(letter.deliveryTime)) + "</span></div></div>";
    } else if (letter.status === "delivered") {
      contentEl.innerHTML = "<div class=\"detail-card\"><div class=\"delivered-action\">" +
        "<div class=\"sealed-icon\">\ud83d\udcec</div>" +
        "<div class=\"sealed-title\">\u4fe1\u7b3a\u5df2\u9001\u8fbe</div>" +
        "<div class=\"sealed-desc\">\u70b9\u51fb\u4e0b\u65b9\u6309\u94ae\u62c6\u4fe1\u4fe1\u7b3a</div>" +
        "<button class=\"open-btn\" id=\"openLetterBtn\">\u62c6\u4fe1\u4fe1\u7b3a</button>" +
        "</div>" +
        "<div class=\"detail-meta\"><span>\u5199\u4e8e " + formatDate(new Date(letter.createdAt)) + "</span><span>\u62c6\u5c01\u4e8e " + formatDate(new Date(letter.deliveryTime)) + "</span></div></div>";
      document.getElementById("openLetterBtn").addEventListener("click", function() {
        var idx = letters.findIndex(function(l) { return l._id === id; });
        letters[idx].status = "opened";
        letters[idx].openedAt = new Date().toISOString();
        saveLetters(letters);
        showToast("\u62c6\u5c01\u6210\u529f");
        showDetail(id);
      });
    } else {
      contentEl.innerHTML = "<div class=\"detail-card template-" + letter.templateId + "\">" +
        "<div class=\"detail-title\">" + letter.title + "</div>" +
        "<div class=\"detail-content-text\">" + letter.content.replace(/\n/g, "<br>") + "</div>" +
        "<div class=\"detail-meta\"><span>\u5199\u4e8e " + formatDate(new Date(letter.createdAt)) + "</span><span>\u62c6\u5c01\u4e8e " + formatDate(new Date(letter.openedAt || letter.deliveryTime)) + "</span></div></div>";
    }
    navigate("detail");
  }

  function renderMy() {
    var letters = loadLetters();
    var stats = { total: letters.length, sealed: 0, delivered: 0, opened: 0 };
    letters.forEach(function(l) { stats[l.status]++; });
    document.getElementById("myStatTotal").textContent = stats.total;
    document.getElementById("myStatSealed").textContent = stats.sealed;
    document.getElementById("myStatDelivered").textContent = stats.delivered;
    document.getElementById("myStatOpened").textContent = stats.opened;

    var user = loadUser();
    var avatarEl = document.getElementById("userAvatar");
    var nameEl = document.getElementById("userName");
    var descEl = document.getElementById("userDesc");
    var logoutMenu = document.getElementById("logoutMenu");
    if (user && user.nickName) {
      avatarEl.innerHTML = user.avatarUrl ? "<img src=\"" + user.avatarUrl + "\">" : "\ud83d\udc8c";
      nameEl.textContent = user.nickName;
      descEl.textContent = "\u65f6\u5149\u65c5\u4eba";
      logoutMenu.style.display = "flex";
    } else {
      avatarEl.textContent = "\ud83d\udc8c";
      nameEl.textContent = "\u70b9\u51fb\u767b\u5f55";
      descEl.textContent = "\u767b\u5f55\u540e\u53ef\u8bbe\u7f6e\u5934\u50cf\u548c\u6635\u79f0";
      logoutMenu.style.display = "none";
    }
  }

  document.addEventListener("DOMContentLoaded", function() {
    document.querySelectorAll(".tab-item").forEach(function(tab) {
      tab.addEventListener("click", function() {
        state.pageStack = [this.dataset.tab];
        navigate(this.dataset.tab);
      });
    });

    document.querySelectorAll(".filter-tag").forEach(function(tag) {
      tag.addEventListener("click", function() {
        document.querySelectorAll(".filter-tag").forEach(function(t) { t.classList.remove("active"); });
        this.classList.add("active");
        state.currentFilter = this.dataset.filter;
        renderHome();
      });
    });

    document.querySelector(".fab-btn").addEventListener("click", function() {
      navigate("create");
      var now = new Date();
      now.setDate(now.getDate() + 7);
      var iso = now.toISOString().slice(0, 16);
      document.getElementById("deliveryTime").value = iso;
      document.getElementById("letterTitle").value = "";
      document.getElementById("letterContent").value = "";
      document.getElementById("wordCount").textContent = "0 / 2000";
    });

    document.querySelectorAll("[data-action=\"back\"]").forEach(function(b) {
      b.addEventListener("click", function() { back(); });
    });

    document.querySelectorAll(".template-item").forEach(function(item) {
      item.addEventListener("click", function() {
        document.querySelectorAll(".template-item").forEach(function(i) { i.classList.remove("active"); });
        this.classList.add("active");
        state.selectedTemplate = this.dataset.template;
        var paper = document.querySelector(".letter-paper");
        paper.className = "letter-paper paper-" + state.selectedTemplate;
      });
    });

    document.getElementById("letterContent").addEventListener("input", function() {
      document.getElementById("wordCount").textContent = this.value.length + " / 2000";
    });

    document.getElementById("sealBtn").addEventListener("click", function() {
      var title = document.getElementById("letterTitle").value.trim();
      var content = document.getElementById("letterContent").value.trim();
      var deliveryTime = document.getElementById("deliveryTime").value;
      if (!title) { showToast("\u8bf7\u8f93\u5165\u6807\u9898"); return; }
      if (!content) { showToast("\u8bf7\u8f93\u5165\u5185\u5bb9"); return; }
      if (!deliveryTime) { showToast("\u8bf7\u9009\u62e9\u6295\u9012\u65f6\u95f4"); return; }
      var letters = loadLetters();
      var newLetter = {
        _id: "letter_" + Date.now(),
        title: title,
        content: content,
        deliveryTime: new Date(deliveryTime).toISOString(),
        createdAt: new Date().toISOString(),
        openedAt: null,
        status: "sealed",
        templateId: state.selectedTemplate
      };
      letters.unshift(newLetter);
      saveLetters(letters);
      showToast("\u5c01\u5370\u6210\u529f");
      state.pageStack = ["index"];
      navigate("index");
    });

    document.getElementById("userCard").addEventListener("click", function() {
      var user = loadUser();
      openEditModal(user);
    });

    document.querySelectorAll(".menu-item").forEach(function(item) {
      item.addEventListener("click", function() {
        var action = this.dataset.action;
        if (action === "create") {
          navigate("create");
        } else if (action === "clear-data") {
          if (confirm("\u786e\u5b9a\u8981\u6e05\u9664\u6240\u6709\u6570\u636e\u5417\uff1f")) {
            localStorage.setItem(STORAGE_KEYS.LETTERS, JSON.stringify([]));
            showToast("\u5df2\u6e05\u9664");
            renderHome();
          }
        } else if (action === "reset-data") {
          if (confirm("\u786e\u5b9a\u8981\u91cd\u7f6e\u4e3a\u6f14\u793a\u6570\u636e\u5417\uff1f")) {
            saveLetters(JSON.parse(JSON.stringify(MOCK_LETTERS)));
            showToast("\u5df2\u91cd\u7f6e");
            renderHome();
          }
        } else if (action === "logout") {
          if (confirm("\u786e\u5b9a\u8981\u9000\u51fa\u767b\u5f55\u5417\uff1f")) {
            localStorage.removeItem(STORAGE_KEYS.USER);
            showToast("\u5df2\u9000\u51fa");
            renderMy();
          }
        }
      });
    });

    document.getElementById("editClose").addEventListener("click", closeEditModal);
    document.getElementById("editCancel").addEventListener("click", closeEditModal);
    document.getElementById("avatarChoose").addEventListener("click", function() {
      document.getElementById("avatarInput").click();
    });
    document.getElementById("avatarInput").addEventListener("change", function(e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function(ev) {
        state.editAvatar = ev.target.result;
        document.getElementById("avatarPreview").innerHTML = "<img src=\"" + ev.target.result + "\" style=\"width:100%;height:100%;object-fit:cover;border-radius:50%;\">";
      };
      reader.readAsDataURL(file);
    });
    document.getElementById("editSave").addEventListener("click", function() {
      var nickName = document.getElementById("nickNameInput").value.trim();
      if (!nickName) { showToast("\u8bf7\u8f93\u5165\u6635\u79f0"); return; }
      saveUser({ nickName: nickName, avatarUrl: state.editAvatar || "" });
      closeEditModal();
      showToast("\u4fdd\u5b58\u6210\u529f");
      renderMy();
    });

    document.getElementById("posterClose").addEventListener("click", closePosterModal);
    document.getElementById("posterSave").addEventListener("click", function() {
      var canvas = document.getElementById("posterCanvas");
      var link = document.createElement("a");
      link.download = "\u65f6\u5149\u4fe1\u7b3a.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
      showToast("\u5df2\u4e0b\u8f7d");
    });

    renderHome();
    renderMy();
  });

  function openEditModal(user) {
    user = user || {};
    state.editAvatar = user.avatarUrl || "";
    document.getElementById("nickNameInput").value = user.nickName || "";
    document.getElementById("avatarPreview").innerHTML = user.avatarUrl ? "<img src=\"" + user.avatarUrl + "\" style=\"width:100%;height:100%;object-fit:cover;border-radius:50%;\">" : "\ud83d\udc8c";
    document.getElementById("editModal").style.display = "flex";
  }

  function closeEditModal() {
    document.getElementById("editModal").style.display = "none";
  }

  function showPosterModal(letter) {
    generatePoster(letter);
    document.getElementById("posterModal").style.display = "flex";
  }

  function closePosterModal() {
    document.getElementById("posterModal").style.display = "none";
  }

  function generatePoster(letter) {
    var canvas = document.getElementById("posterCanvas");
    var ctx = canvas.getContext("2d");
    var W = 375, H = 720;
    canvas.width = W * 2;
    canvas.height = H * 2;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.scale(2, 2);

    var bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#FFFAF3");
    bgGrad.addColorStop(1, "#FFF3E4");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#2D1B0E";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("\u65f6\u5149\u4fe1\u7b3a", W / 2, 60);
    ctx.fillStyle = "#8B7355";
    ctx.font = "14px sans-serif";
    ctx.fillText("\u4e00\u5c01\u7a7f\u8d8a\u65f6\u95f4\u7684\u4fe1", W / 2, 85);

    var cardX = 20, cardY = 110, cardW = W - 40, cardH = H - 200;
    ctx.fillStyle = "#FFFAF3";
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 16);
    ctx.fill();
    ctx.strokeStyle = "rgba(139, 115, 85, 0.2)";
    ctx.lineWidth = 1;
    ctx.stroke();

    var barGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY);
    barGrad.addColorStop(0, "#D4763C");
    barGrad.addColorStop(1, "#C4564A");
    ctx.fillStyle = barGrad;
    ctx.fillRect(cardX + 20, cardY + 24, cardW - 40, 3);

    ctx.fillStyle = "#2D1B0E";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "left";
    var title = letter.title.length > 12 ? letter.title.substring(0, 12) + "..." : letter.title;
    ctx.fillText(title, cardX + 20, cardY + 60);

    ctx.strokeStyle = "#E8D5BF";
    ctx.beginPath();
    ctx.moveTo(cardX + 20, cardY + 78);
    ctx.lineTo(cardX + cardW - 20, cardY + 78);
    ctx.stroke();

    ctx.font = "15px sans-serif";
    var maxChars = 22;
    var lines = [];
    var text = letter.content;
    while (text.length > 0) {
      lines.push(text.substring(0, maxChars));
      text = text.substring(maxChars);
    }
    var textY = cardY + 100;
    lines.slice(0, 16).forEach(function(line) {
      ctx.fillText(line, cardX + 20, textY);
      textY += 26;
    });

    var bottomY = cardY + cardH - 30;
    ctx.fillStyle = "#8B7355";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("\u5199\u4e8e " + formatDate(new Date(letter.createdAt)), cardX + 20, bottomY);
    ctx.textAlign = "right";
    ctx.fillText("\u62c6\u5c01\u4e8e " + formatDate(new Date(letter.openedAt || letter.deliveryTime)), cardX + cardW - 20, bottomY);

    ctx.fillStyle = "#D4763C";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("\u6253\u5f00\u65f6\u5149\u4fe1\u7b3a\uff0c\u7ed9\u672a\u6765\u5199\u4e00\u5c4f\u4fe1", W / 2, H - 35);
  }
})();
