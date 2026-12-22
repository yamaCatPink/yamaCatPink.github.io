(function () {
  "use strict";

  var stage;
  var speech;
  var message;
  var tapTimer;

  function setState(state, night, customLabel, customSpeech) {
    stage.dataset.state = state;
    stage.classList.toggle("is-night", Boolean(night));
    message.textContent = customLabel || window.WeatherMapper.labelFor(state) || "";
    speech.textContent = customSpeech || window.WeatherMapper.speechFor(state) || "にゃ〜";
  }

  function react() {
    stage.classList.remove("is-tap");
    void stage.offsetWidth;
    stage.classList.add("is-tap");
    speech.textContent = "にゃ〜！";
    window.clearTimeout(tapTimer);
    tapTimer = window.setTimeout(function () {
      stage.classList.remove("is-tap");
    }, 1000);
  }

  window.CatController = {
    init: function (elements) {
      stage = elements.stage;
      speech = elements.speech;
      message = elements.message;
      elements.button.addEventListener("click", react);
    },
    show: setState,
    react: react
  };
}());
