(function() {
  "use strict";

  var util = window.TimeCapsuleUtil;

  var TEMPLATES = {
    classic: { bg: ["#FFFAF3", "#FFF3E4"], border: "#E8D5BF", text: "#2D1B0E", accent: "#D4763C" },
    warm: { bg: ["#FFF7ED", "#FFEDD5"], border: "#FDBA74", text: "#431407", accent: "#EA580C" },
    pink: { bg: ["#FDF2F8", "#FCE7F3"], border: "#F9A8D4", text: "#831843", accent: "#DB2777" },
    ocean: { bg: ["#E8F4F8", "#D0E8F2"], border: "#7DD3FC", text: "#0C4A6E", accent: "#0EA5E9" },
    green: { bg: ["#E8F5E9", "#C8E6C9"], border: "#86EFAC", text: "#14532D", accent: "#22C55E" },
    vintage: { bg: ["#F5E6D3", "#E8D5BF"], border: "#B4A574", text: "#4A3728", accent: "#D97706" },
    starry: { bg: ["#5a5a8a", "#6a6aaa"], border: "#818CF8", text: "#FFFFFF", accent: "#C4B5FD" },
    night: { bg: ["#505080", "#606090"], border: "#FFE44D", text: "#FFE44D", accent: "#FFD700" }
  };

  function drawPoster(letter, callback) {
    var canvas = document.getElementById("posterCanvas");
    if (!canvas) { callback("\u6d77\u62a5\u751f\u6210\u5931\u8d25", null); return; }
    var ctx = canvas.getContext("2d");
    var W = 375, H = 720;
    var pixelRatio = Math.min(window.devicePixelRatio || 2, 2);
    canvas.width = W * pixelRatio;
    canvas.height = H * pixelRatio;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.scale(pixelRatio, pixelRatio);

    var template = TEMPLATES[letter.templateId] || TEMPLATES.classic;

    // 背景渐变 - 更温暖柔和的配色
    var bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#FFF8F0");
    bgGrad.addColorStop(0.5, "#FFFBF5");
    bgGrad.addColorStop(1, "#FDF5E8");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 绘制装饰背景纹理
    drawBackgroundPattern(ctx, W, H);

    // 绘制顶部装饰线条
    ctx.strokeStyle = "#D4763C";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(30, 55);
    ctx.lineTo(W - 30, 55);
    ctx.stroke();

    // 绘制角标装饰
    drawCornerDecorations(ctx, W, H);

    // 标题区域
    ctx.fillStyle = "#2D1B0E";
    ctx.font = "bold 26px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("\u65f6\u5149\u4fe1\u7b3a", W / 2, 90);

    ctx.fillStyle = "#8B7355";
    ctx.font = "14px sans-serif";
    ctx.fillText("\u4e00\u5c01\u7a7f\u8d8a\u65f6\u95f4\u7684\u4fe1", W / 2, 115);

    // 信笺卡片
    var cardX = 15, cardY = 135, cardW = W - 30, cardH = 480;

    // 卡片阴影 - 更明显
    ctx.shadowColor = "rgba(45, 27, 14, 0.15)";
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;
    roundRect(ctx, cardX, cardY, cardW, cardH, 12);
    var cardGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    cardGrad.addColorStop(0, template.bg[0]);
    cardGrad.addColorStop(1, template.bg[1]);
    ctx.fillStyle = cardGrad;
    ctx.fill();
    ctx.shadowColor = "transparent";

    // 卡片边框 - 双线效果
    ctx.strokeStyle = template.border;
    ctx.lineWidth = 1;
    roundRect(ctx, cardX, cardY, cardW, cardH, 12);
    ctx.stroke();
    
    // 内边框装饰
    ctx.strokeStyle = template.border;
    ctx.lineWidth = 1;
    roundRect(ctx, cardX + 8, cardY + 8, cardW - 16, cardH - 16, 8);
    ctx.stroke();

    // 标题
    ctx.fillStyle = template.text;
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "left";
    var titleText = letter.title || "\u65e0\u6807\u9898";
    var titleWidth = cardW - 56;
    ctx.fillText(truncateText(ctx, titleText, titleWidth), cardX + 28, cardY + 42);

    // 标题下装饰线
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cardX + 28, cardY + 55);
    ctx.lineTo(cardX + cardW - 28, cardY + 55);
    ctx.stroke();

    // 正文区域
    ctx.fillStyle = template.text;
    ctx.font = "15px sans-serif";
    var content = letter.content || "";
    var contentMaxWidth = cardW - 56;
    var contentStartY = cardY + 85;
    var contentEndY = cardY + cardH - 80;
    var lineHeight = 26;
    var maxLines = Math.floor((contentEndY - contentStartY) / lineHeight);
    var lines = safeWrapText(ctx, content, contentMaxWidth, 15);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var lastLine = lines[maxLines - 1];
      if (lastLine && lastLine.length > 3) {
        lines[maxLines - 1] = lastLine.substring(0, lastLine.length - 3) + "...";
      } else if (lastLine) {
        lines[maxLines - 1] = "...";
      }
    }
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], cardX + 28, contentStartY + i * lineHeight);
    }

    // 底部时间信息
    var bottomY = cardY + cardH - 45;
    var timeColor = letter.templateId === "starry" || letter.templateId === "night" ? "#CCCCCC" : "#8B7355";
    ctx.fillStyle = timeColor;
    ctx.font = "12px sans-serif";
    ctx.textAlign = "left";
    if (letter.createdAt) {
      ctx.fillText("\u5199\u4e8e " + util.formatDate(letter.createdAt), cardX + 28, bottomY);
    }
    ctx.textAlign = "right";
    if (letter.openedAt) {
      ctx.fillText("\u62c6\u5c01\u4e8e " + util.formatDate(letter.openedAt), cardX + cardW - 28, bottomY);
    }

    // 绘制印章
    drawSeal(ctx, cardX + cardW - 55, cardY + cardH - 85, 40);

    // 卡片外部底部区域
    var outsideBottomY = cardY + cardH + 25;
    
    // 品牌标语背景
    ctx.fillStyle = "rgba(212, 118, 60, 0.1)";
    roundRect(ctx, 30, outsideBottomY - 12, W - 60, 28, 14);
    ctx.fill();
    
    ctx.fillStyle = "#D4763C";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("\u6253\u5f00\u65f6\u5149\u4fe1\u7b3a\uff0c\u7ed9\u672a\u6765\u5199\u4e00\u5c01\u4fe1", W / 2, outsideBottomY + 5);

    callback(null, canvas);
  }

  // 绘制背景纹理
  function drawBackgroundPattern(ctx, W, H) {
    ctx.fillStyle = "rgba(212, 118, 60, 0.03)";
    var dotSize = 2;
    var spacing = 20;
    for (var x = 0; x < W; x += spacing) {
      for (var y = 0; y < H; y += spacing) {
        ctx.beginPath();
        ctx.arc(x, y, dotSize, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 绘制角标装饰
  function drawCornerDecorations(ctx, W, H) {
    ctx.strokeStyle = "rgba(212, 118, 60, 0.3)";
    ctx.lineWidth = 1.5;
    
    // 左上角
    ctx.beginPath();
    ctx.moveTo(15, 35);
    ctx.lineTo(15, 15);
    ctx.lineTo(35, 15);
    ctx.stroke();
    
    // 右上角
    ctx.beginPath();
    ctx.moveTo(W - 35, 15);
    ctx.lineTo(W - 15, 15);
    ctx.lineTo(W - 15, 35);
    ctx.stroke();
    
    // 左下角
    ctx.beginPath();
    ctx.moveTo(15, H - 35);
    ctx.lineTo(15, H - 15);
    ctx.lineTo(35, H - 15);
    ctx.stroke();
    
    // 右下角
    ctx.beginPath();
    ctx.moveTo(W - 35, H - 15);
    ctx.lineTo(W - 15, H - 15);
    ctx.lineTo(W - 15, H - 35);
    ctx.stroke();
  }

  // 绘制印章
  function drawSeal(ctx, x, y, size) {
    var r = size / 2;
    
    // 印章圆形
    ctx.strokeStyle = "#C94D4D";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    
    // 内圆
    ctx.beginPath();
    ctx.arc(x, y, r - 4, 0, Math.PI * 2);
    ctx.stroke();
    
    // 印章文字
    ctx.fillStyle = "#C94D4D";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("\u65f6\u5149", x, y);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function truncateText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    var t = text;
    while (t.length > 0 && ctx.measureText(t + "...").width > maxWidth) {
      t = t.substring(0, t.length - 1);
    }
    return t + "...";
  }

  function safeWrapText(ctx, text, maxWidth, fontSize) {
    fontSize = fontSize || 14;
    var sample = "\u6d4b\u8bd5\u4e2d\u6587";
    var sampleWidth = ctx.measureText(sample).width;
    var useFixed = sampleWidth <= 0 || sampleWidth > sample.length * (fontSize + 4);
    var fixedChars = Math.floor(maxWidth / (fontSize + 1));
    if (fixedChars < 5) fixedChars = 5;
    var lines = [];
    var paragraphs = text.split("\n");
    for (var p = 0; p < paragraphs.length; p++) {
      var para = paragraphs[p];
      if (para.length === 0) { lines.push(""); continue; }
      if (useFixed) {
        for (var i = 0; i < para.length; i += fixedChars) {
          lines.push(para.substring(i, i + fixedChars));
        }
      } else {
        var safeWidth = maxWidth * 0.98;
        var currentLine = "";
        for (var i = 0; i < para.length; i++) {
          var testLine = currentLine + para[i];
          if (ctx.measureText(testLine).width > safeWidth && currentLine.length > 0) {
            lines.push(currentLine);
            currentLine = para[i];
          } else {
            currentLine = testLine;
          }
        }
        if (currentLine) { lines.push(currentLine); }
      }
    }
    return lines;
  }

  window.Poster = { draw: drawPoster };
})();