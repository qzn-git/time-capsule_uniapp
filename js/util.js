(function() {
  "use strict";

  var util = {
    formatDate: function(date) {
      if (!date) return "";
      var d = new Date(date);
      var year = d.getFullYear();
      var month = d.getMonth() + 1;
      var day = d.getDate();
      var hour = d.getHours();
      var minute = d.getMinutes().toString().padStart(2, "0");
      return year + "\u5e74" + month + "\u6708" + day + "\u65e5 " + hour + ":" + minute;
    },

    formatDateShort: function(date) {
      if (!date) return "";
      var d = new Date(date);
      var month = d.getMonth() + 1;
      var day = d.getDate();
      return month + "\u6708" + day + "\u65e5";
    },

    getCountdown: function(targetDate) {
      if (!targetDate) return "";
      var now = new Date();
      var target = new Date(targetDate);
      var diff = target - now;
      if (diff <= 0) return "\u5df2\u5230\u89e3\u9501\u65f6\u95f4";
      var days = Math.floor(diff / (1000 * 60 * 60 * 24));
      var hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      if (days > 365) {
        var years = Math.floor(days / 365);
        var remainDays = days % 365;
        return "\u8fd8\u6709 " + years + " \u5e74 " + remainDays + " \u5929";
      }
      if (days > 30) {
        var months = Math.floor(days / 30);
        var remainDays = days % 30;
        return "\u8fd8\u6709 " + months + " \u4e2a\u6708 " + remainDays + " \u5929";
      }
      if (days > 0) {
        return "\u8fd8\u6709 " + days + " \u5929 " + hours + " \u5c0f\u65f6";
      }
      return "\u8fd8\u6709 " + hours + " \u5c0f\u65f6";
    },

    generateId: function() {
      return "letter_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
    },

    getStatusText: function(status) {
      var map = { sealed: "\u6295\u9012\u4e2d", delivered: "\u5df2\u9001\u8fbe" };
      return map[status] || status;
    }
  };

  window.TimeCapsuleUtil = util;
})();
