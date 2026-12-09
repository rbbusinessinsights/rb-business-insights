(function () {
  "use strict";

  var storageKey = "rb-analytics-consent";
  var lifetime = 180 * 24 * 60 * 60 * 1000;
  var protectedPage = document.currentScript.hasAttribute("data-no-clarity");
  var clarityStarted = false;
  var choice = null;

  try {
    var saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && typeof saved.accepted === "boolean" && saved.expires > Date.now()) {
      choice = saved.accepted;
    }
  } catch (error) {
    console.error("Could not read analytics consent:", error);
  }

  function clearClarityCookies() {
    var labels = window.location.hostname.split(".");
    ["_clck", "_clsk"].forEach(function (name) {
      var expired = name + "=; Max-Age=0; Path=/; SameSite=Lax";
      document.cookie = expired;
      for (var i = 0; i < labels.length - 1; i++) {
        document.cookie = expired + "; Domain=" + labels.slice(i).join(".");
      }
    });
  }

  function startClarity() {
    if (clarityStarted || protectedPage) return;
    clarityStarted = true;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r);
      t.async = 1;
      t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0];
      y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", "zoxazq76hu");
    window.clarity("consentv2", { analytics_Storage: "granted", ad_Storage: "denied" });
  }

  if (choice === true) startClarity();
  else clearClarityCookies();

  function mount() {
    var host = document.createElement("div");
    var footer = document.querySelector("footer");
    if (footer) footer.appendChild(host);
    else document.body.appendChild(host);
    var shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = [
      '<style>',
      ':host{font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1f2933}',
      '.settings{font:inherit;color:#fff;background:#062b55;border:1px solid #fff;border-radius:4px;padding:8px 12px;cursor:pointer;margin:12px}',
      '.standalone{position:fixed;bottom:0;left:0;z-index:9998}',
      '.panel{position:fixed;z-index:9999;bottom:0;left:0;right:0;background:#fff;color:#1f2933;box-shadow:0 -3px 16px rgba(0,0,0,.25);padding:16px 20px;max-height:80vh;overflow:auto}',
      '.panel[hidden]{display:none}',
      '.content{max-width:1100px;margin:auto}',
      'h2{font-size:20px;margin:0 0 8px;color:#062b55}',
      'p{margin:0 0 10px}',
      'a{color:#075b70;text-decoration:underline}',
      '.actions{display:flex;flex-wrap:wrap;gap:10px}',
      '.actions button{font:inherit;font-weight:bold;color:#fff;background:#062b55;border:2px solid #062b55;border-radius:4px;padding:10px 16px;cursor:pointer;min-height:44px}',
      'button:focus-visible,a:focus-visible{outline:3px solid #d4a017;outline-offset:3px}',
      '.error{color:#a30000;font-weight:bold}',
      '@media print{:host{display:none}}',
      '</style>',
      '<button class="settings' + (footer ? '' : ' standalone') + '" type="button">Cookie settings</button>',
      '<section class="panel" role="region" aria-label="Analytics cookie settings" hidden>',
      '<div class="content"><h2>Analytics cookies</h2>',
      '<p>With your permission, we use Microsoft Clarity to understand how visitors use this website. It uses analytics cookies and may record page interactions, including clicks and scrolling. Microsoft receives this usage data. We do not load Clarity on our assessment and feedback tools.</p>',
      '<p>Your choice is saved in this browser for 180 days. You can change it at any time using Cookie settings. <a href="https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-cookies" target="_blank" rel="noopener noreferrer">Microsoft Clarity cookie information</a> and <a href="https://privacy.microsoft.com/en-gb/privacystatement" target="_blank" rel="noopener noreferrer">Microsoft privacy statement</a>.</p>',
      '<div class="actions"><button type="button" class="accept">Accept analytics</button><button type="button" class="reject">Reject analytics</button></div>',
      '<p class="error" role="alert" hidden></p></div></section>'
    ].join("");

    var panel = shadow.querySelector(".panel");
    var settings = shadow.querySelector(".settings");
    var errorMessage = shadow.querySelector(".error");
    panel.hidden = choice !== null;
    settings.addEventListener("click", function () {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) shadow.querySelector(".accept").focus();
    });

    function saveChoice(accepted) {
      try {
        localStorage.setItem(storageKey, JSON.stringify({
          accepted: accepted,
          expires: Date.now() + lifetime
        }));
      } catch (error) {
        console.error("Could not save analytics consent:", error);
        errorMessage.textContent = "Your choice could not be saved. Check your browser storage settings and try again.";
        errorMessage.hidden = false;
        return;
      }

      choice = accepted;
      panel.hidden = true;
      errorMessage.hidden = true;
      if (accepted) {
        startClarity();
      } else {
        if (clarityStarted) {
          window.clarity("consentv2", { analytics_Storage: "denied", ad_Storage: "denied" });
        }
        clearClarityCookies();
        if (clarityStarted) window.location.reload();
      }
    }

    shadow.querySelector(".accept").addEventListener("click", function () { saveChoice(true); });
    shadow.querySelector(".reject").addEventListener("click", function () { saveChoice(false); });
  }

  window.addEventListener("storage", function (event) {
    if (event.key !== storageKey || !clarityStarted) return;
    var updated;
    try {
      updated = JSON.parse(event.newValue);
    } catch (error) {
      console.error("Could not read updated analytics consent:", error);
    }
    if (!updated || updated.accepted !== true || updated.expires <= Date.now()) {
      window.clarity("consentv2", { analytics_Storage: "denied", ad_Storage: "denied" });
      clearClarityCookies();
      window.location.reload();
    }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
