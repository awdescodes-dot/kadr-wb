(function () {
  "use strict";

  var FORM_ENDPOINT = "https://formsubmit.co/ajax/awdes.codes@gmail.com";
  var MAILTO = "awdes.codes@gmail.com";
  var STATS_KEY = "kadr-wb-landing";

  var shell = document.getElementById("form-shell");
  var form = document.getElementById("interest-form");
  var formPanel = document.getElementById("form-panel");
  var thanks = document.getElementById("thanks");
  var statusEl = document.getElementById("form-status");
  var intentField = document.getElementById("intent-field");
  var contactInput = document.getElementById("contact");
  var ctaClicked = false;

  function openForm(intent) {
    if (!shell) return;
    shell.classList.add("is-open");
    if (intentField) intentField.value = intent === "idea" ? "idea" : "use";
    var radios = form ? form.querySelectorAll('input[name="intent_ui"]') : [];
    radios.forEach(function (r) {
      r.checked = r.value === (intent === "idea" ? "idea" : "use");
    });
    if (intent === "use") ping("cta");
    shell.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(function () {
      if (contactInput) contactInput.focus();
    }, 250);
  }

  document.querySelectorAll("[data-open-form]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var intent = btn.getAttribute("data-open-form") || "use";
      if (btn.getAttribute("data-cta") === "primary") ctaClicked = true;
      openForm(intent);
    });
  });

  document.querySelectorAll('input[name="intent_ui"]').forEach(function (r) {
    r.addEventListener("change", function () {
      if (intentField) intentField.value = r.value;
    });
  });

  function setStatus(text, isError) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.classList.toggle("is-error", !!isError);
  }

  function payloadFromForm() {
    var intentRadio = form.querySelector('input[name="intent_ui"]:checked');
    return {
      _subject: "Кадр — отклик с лендинга",
      _template: "box",
      _captcha: "false",
      source: "kadr-landing",
      contact: (contactInput && contactInput.value || "").trim(),
      intent: intentRadio ? intentRadio.value : "use",
      willing_to_pay: form.querySelector("#pay").checked ? "yes" : "no",
      comment: (form.querySelector("#comment").value || "").trim(),
      cta_clicked: ctaClicked ? "yes" : "no",
      submitted_at: new Date().toISOString()
    };
  }

  function encodeMailto(data) {
    var subject = encodeURIComponent("Кадр — отклик с лендинга");
    var body = encodeURIComponent(
      "Контакт: " + data.contact + "\n" +
      "Зачем: " + data.intent + "\n" +
      "Готов(а) заплатить 199 ₽: " + data.willing_to_pay + "\n" +
      "Комментарий: " + (data.comment || "—") + "\n"
    );
    return "mailto:" + MAILTO + "?subject=" + subject + "&body=" + body;
  }

  function downloadTxt(data) {
    var text =
      "Кадр — отклик\n" +
      "Контакт: " + data.contact + "\n" +
      "Зачем: " + data.intent + "\n" +
      "Готов(а) заплатить 199 ₽: " + data.willing_to_pay + "\n" +
      "Комментарий: " + (data.comment || "—") + "\n" +
      "Время: " + data.submitted_at + "\n";
    var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "kadr-otklik.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function showThanks() {
    if (formPanel) formPanel.hidden = true;
    if (thanks) {
      thanks.hidden = false;
      thanks.classList.add("is-visible");
    }
  }

  function fallbackSend(data) {
    downloadTxt(data);
    window.location.href = encodeMailto(data);
  }

  function isFormSuccess(result) {
    var msg = (result.json && result.json.message) || "";
    return result.ok ||
      (result.json && (result.json.success === "true" || result.json.success === true)) ||
      /activat/i.test(msg);
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var honey = form.querySelector('input[name="_honey_pot"]');
      if (honey && honey.value) return;
      var data = payloadFromForm();
      if (!data.contact) {
        setStatus("Укажите Telegram или почту.", true);
        if (contactInput) contactInput.focus();
        return;
      }
      setStatus("Отправляем…", false);
      var submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify(data)
      })
        .then(function (res) { return res.json().then(function (j) { return { ok: res.ok, json: j }; }); })
        .then(function (result) {
          if (isFormSuccess(result)) {
            showThanks();
            ping("submit");
            return;
          }
          throw new Error((result.json && result.json.message) || "form error");
        })
        .catch(function () {
          setStatus("Не удалось отправить через форму. Откроется письмо, и сохранится файл отклика.", true);
          fallbackSend(data);
          showThanks();
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }

  function ping(kind) {
    try {
      var img = new Image();
      img.referrerPolicy = "no-referrer";
      img.src = "https://hitscounter.dev/api/hit?url=" + encodeURIComponent(STATS_KEY + "-" + kind) + "&label=" + encodeURIComponent(kind) + "&icon=heart&color=%231f5c57&message=&style=flat&tz=UTC";
    } catch (e) {}
  }

  ping("view");

  if (/^#(interest|form)/.test(location.hash || "")) {
    openForm("use");
  }
})();
