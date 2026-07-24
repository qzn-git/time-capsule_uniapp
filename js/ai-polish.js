(function() {
  "use strict";

  var WORD_MAP = {
    '\u5f88\u597d': '\u7279\u522b\u68d2', '\u5f00\u5fc3': '\u6ee1\u5fc3\u6b22\u559c', '\u9ad8\u5174': '\u7531\u8877\u5730\u611f\u5230\u9ad8\u5174',
    '\u96be\u8fc7': '\u5fc3\u91cc\u6709\u4e9b\u96be\u8fc7', '\u4f24\u5fc3': '\u5fcd\u4e0d\u4f4f\u7ea2\u4e86\u773c\u7736', '\u60f3\u4f60': '\u65f6\u5e38\u4f1a\u60f3\u8d77\u4f60',
    '\u52a0\u6cb9': '\u65e0\u8bba\u600e\u6837\uff0c\u90fd\u8981\u597d\u597d\u7167\u987e\u81ea\u5df1', '\u5bf9\u4e0d\u8d77': '\u6709\u4e9b\u8bdd\u4e00\u76f4\u6ca1\u6765\u5f97\u53ca\u8bf4',
    '\u8c22\u8c22': '\u771f\u5fc3\u611f\u8c22', '\u5e0c\u671b': '\u7531\u8877\u5730\u5e0c\u671b', '\u559c\u6b22': '\u6253\u5fc3\u5e95\u91cc\u559c\u6b22',
    '\u5feb\u4e50': '\u90a3\u4e9b\u95ea\u95ea\u53d1\u5149\u7684\u5feb\u4e50', '\u5e78\u798f': '\u90a3\u79cd\u8e0f\u5b9e\u7684\u5e78\u798f\u611f', '\u91cd\u8981': '\u751f\u547d\u4e2d\u4e0d\u53ef\u6216\u7f3a\u7684',
    '\u6c38\u8fdc': '\u4e0d\u8bba\u65f6\u5149\u5982\u4f55\u6d41\u8f6c', '\u8bb0\u5f97': '\u8bf7\u4f60\u4e00\u5b9a\u8bb0\u5f97', '\u4ee5\u540e': '\u5728\u672a\u6765\u7684\u65e5\u5b50\u91cc',
    '\u52aa\u529b': '\u62fc\u5c3d\u5168\u529b\u53bb', '\u52c7\u6562': '\u5e26\u7740\u52c7\u6c14', '\u957f\u5927': '\u6162\u6162\u957f\u5927',
    '\u60f3\u5ff5': '\u6df1\u6df1\u5730\u60f3\u5ff5\u7740', '\u966a\u4f34': '\u4e00\u76f4\u966a\u5728\u8eab\u8fb9', '\u6e29\u6696': '\u90a3\u79cd\u4ece\u5fc3\u5e95\u6d8c\u4e0a\u6765\u7684\u6e29\u6696',
    '\u73cd\u60dc': '\u7528\u5fc3\u53bb\u73cd\u60dc', '\u9057\u61be': '\u90a3\u4e9b\u6765\u4e0d\u53ca\u8bf4\u51fa\u53e3\u7684\u9057\u61be', '\u611f\u8c22': '\u6ee1\u5fc3\u611f\u6fc0',
    '\u7f8e\u597d': '\u95ea\u95ea\u53d1\u5149\u7684\u7f8e\u597d'
  };

  var OPENING_TEMPLATES = [
    { keywords: ['\u7238','\u5988','\u7236','\u6bcd','\u5b69\u5b50','\u5b9d\u8d1d'], text: '\u63d0\u7b14\u5199\u4e0b\u8fd9\u5c01\u4fe1\u7684\u65f6\u5019\uff0c\u5fc3\u91cc\u6709\u5343\u8a00\u4e07\u8bed\uff0c\u5374\u4e0d\u77e5\u8be5\u4ece\u4f55\u8bf4\u8d77\u3002\n\n' },
    { keywords: ['\u6bd5\u4e1a','\u540c\u5b66','\u5ba4\u53cb','\u670b\u53cb','\u5144\u5f1f'], text: '\u597d\u4e45\u4e0d\u89c1\u3002\u6709\u4e9b\u8bdd\u5f53\u9762\u603b\u8bf4\u4e0d\u51fa\u53e3\uff0c\u6240\u4ee5\u5199\u4e86\u8fd9\u5c01\u4fe1\u3002\n\n' },
    { keywords: ['\u81ea\u5df1','\u672a\u6765','\u4e00\u5e74\u540e','\u4e09\u5e74\u540e','\u5341\u5e74\u540e'], text: '\u563f\uff0c\u6536\u5230\u8fd9\u5c01\u4fe1\u7684\u4f60\uff0c\u8fd8\u597d\u5417\uff1f\n\n' },
    { keywords: ['\u7231','\u4eb2\u7231\u7684','\u8001\u5a46','\u8001\u516c','\u7ed3\u5a5a'], text: '\u4eb2\u7231\u7684\uff0c\u6709\u4e9b\u8bdd\u60f3\u6162\u6162\u5bf9\u4f60\u8bf4\u3002\n\n' },
    { keywords: ['\u751f\u65e5','\u65b0\u5e74','\u8282\u65e5','\u5468\u5e74'], text: '\u5728\u8fd9\u4e2a\u7279\u522b\u7684\u65e5\u5b50\u91cc\uff0c\u60f3\u5bf9\u4f60\u8bf4\u51e0\u53e5\u5fc3\u91cc\u8bdd\u3002\n\n' },
    { keywords: ['\u52a0\u6cb9','\u8003\u7814','\u5de5\u4f5c','\u8003\u8bd5','\u9762\u8bd5'], text: '\u4e0d\u77e5\u9053\u4f60\u73b0\u5728\u6b63\u5728\u505a\u4ec0\u4e48\uff0c\u4f46\u6211\u60f3\u5bf9\u4f60\u8bf4\u2014\u2014\n\n' }
  ];

  var DEFAULT_OPENING = '\u5199\u8fd9\u5c01\u4fe1\u7684\u65f6\u5019\uff0c\u8111\u6d77\u91cc\u6d6e\u73b0\u51fa\u5f88\u591a\u753b\u9762\u3002\n\n';

  var CLOSING_TEMPLATES = [
    '\u65e0\u8bba\u672a\u6765\u600e\u6837\uff0c\u8fd9\u4e9b\u8bdd\u90fd\u662f\u6b64\u523b\u6700\u771f\u5fc3\u7684\u3002',
    '\u6709\u4e9b\u8bdd\uff0c\u53ea\u6709\u5199\u4e0b\u6765\uff0c\u624d\u4e0d\u4f1a\u5fd8\u8bb0\u3002',
    '\u5e0c\u671b\u8bfb\u5230\u8fd9\u5c01\u4fe1\u7684\u4f60\uff0c\u4e00\u5207\u90fd\u597d\u3002',
    '\u8fd9\u4e9b\u6587\u5b57\uff0c\u662f\u6b64\u523b\u7684\u6211\uff0c\u80fd\u7ed9\u7684\u6700\u771f\u8bda\u7684\u793c\u7269\u3002',
    '\u613f\u4f60\u4e00\u5207\u5b89\u597d\uff0c\u88ab\u8fd9\u4e2a\u4e16\u754c\u6e29\u67d4\u4ee5\u5f85\u3002'
  ];

  function matchOpening(context) {
    for (var i = 0; i < OPENING_TEMPLATES.length; i++) {
      var tpl = OPENING_TEMPLATES[i];
      for (var j = 0; j < tpl.keywords.length; j++) {
        if (context.indexOf(tpl.keywords[j]) !== -1) return tpl.text;
      }
    }
    return DEFAULT_OPENING;
  }

  function enhanceParagraph(text) {
    var result = text;
    var keys = Object.keys(WORD_MAP).sort(function(a, b) { return b.length - a.length; });
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var regex = new RegExp('([^\\u4e00-\\u9fa5])' + key + '([^\\u4e00-\\u9fa5])', 'g');
      result = result.replace(regex, '$1' + WORD_MAP[key] + '$2');
    }
    if (result.length > 80 && result.indexOf('\n') === -1) {
      var mid = Math.floor(result.length / 2);
      var breakChars = ['\u3002', '\uff01', '\uff1f', '\uff0c', '\uff1b', '.', '!', '?', ','];
      var breakPos = -1;
      for (var b = 0; b < breakChars.length; b++) {
        var pos = result.lastIndexOf(breakChars[b], mid + 20);
        if (pos > 20 && pos < result.length - 10) { breakPos = pos + 1; break; }
      }
      if (breakPos > 0) {
        result = result.substring(0, breakPos) + '\n\n' + result.substring(breakPos);
      }
    }
    return result;
  }

  function polishText(text) {
    if (!text || text.trim().length < 10) return text;
    var lines = text.split('\n').filter(function(l) { return l.trim().length > 0; });
    if (lines.length === 0) return text;
    var result = '';
    var firstParagraph = lines[0];
    var lastParagraph = lines[lines.length - 1];
    var bodyLines = lines.slice(1, -1);
    var opening = matchOpening(firstParagraph + ' ' + lastParagraph);
    result += opening;
    for (var i = 0; i < bodyLines.length; i++) {
      result += enhanceParagraph(bodyLines[i]) + '\n\n';
    }
    if (bodyLines.length === 0) {
      result += enhanceParagraph(firstParagraph) + '\n\n';
    } else {
      result += enhanceParagraph(lastParagraph) + '\n\n';
    }
    var lastLine = lastParagraph.trim();
    var hasClosing = /\u5e0c\u671b|\u795d\u798f|\u613f|\u7231|\u52a0\u6cb9|\u597d\u597d|\u4fdd\u91cd|\u60f3\u5ff5/.test(lastLine);
    if (!hasClosing) {
      var closing = CLOSING_TEMPLATES[Math.floor(Math.random() * CLOSING_TEMPLATES.length)];
      result += closing;
    }
    return result.trim();
  }

  function polishWithDelay(text, callback) {
    var delay = 800 + Math.random() * 700;
    setTimeout(function() {
      try { callback(null, polishText(text)); } catch (e) { callback('\u6da6\u8272\u5931\u8d25', null); }
    }, delay);
  }

  window.AIPolish = { polishText: polishText, polishWithDelay: polishWithDelay };
})();
