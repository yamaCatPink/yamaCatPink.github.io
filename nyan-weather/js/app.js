(function () {
  "use strict";

  var weatherData;
  var selectedIndex = 0;
  var cityNames = { Tokyo: "東京", Osaka: "大阪", Sapporo: "札幌", Naha: "那覇" };
  var elements = {};

  function setLoading(loading) {
    document.querySelectorAll(".city-chip, #location-button, #city-search button").forEach(function (button) {
      button.disabled = loading;
    });
    elements.status.textContent = loading ? "空模様を見に行っています…" : elements.status.textContent;
  }

  function formatTime(epoch, timezone) {
    var date = new Date((epoch + timezone) * 1000);
    return String(date.getUTCHours()).padStart(2, "0") + ":" + String(date.getUTCMinutes()).padStart(2, "0");
  }

  function formatDate(epoch, timezone) {
    var date = new Date((epoch + timezone) * 1000);
    return new Intl.DateTimeFormat("ja-JP", { month: "long", day: "numeric", weekday: "short", timeZone: "UTC" }).format(date);
  }

  function renderForecasts() {
    elements.rail.replaceChildren();
    weatherData.forecasts.slice(0, 12).forEach(function (forecast, index) {
      var mapped = window.WeatherMapper.map(forecast, weatherData);
      var card = document.createElement("button");
      card.type = "button";
      card.className = "forecast-card" + (index === selectedIndex ? " is-selected" : "");
      card.setAttribute("aria-pressed", String(index === selectedIndex));
      card.innerHTML = '<span class="forecast-time"></span><span class="forecast-icon" aria-hidden="true"></span><span class="forecast-temp"></span><span class="forecast-rain"></span>';
      card.querySelector(".forecast-time").textContent = index === 0 ? "いま" : formatTime(forecast.dt, weatherData.timezone);
      card.querySelector(".forecast-icon").textContent = window.WeatherMapper.iconFor(forecast);
      card.querySelector(".forecast-temp").textContent = mapped.temperature + "°";
      card.querySelector(".forecast-rain").textContent = "☂ " + mapped.rainPercent + "%";
      card.addEventListener("click", function () {
        selectedIndex = index;
        renderSelected();
        renderForecasts();
      });
      elements.rail.appendChild(card);
    });
  }

  function renderSelected() {
    var forecast = weatherData.forecasts[selectedIndex];
    var mapped = window.WeatherMapper.map(forecast, weatherData);
    elements.stage.dataset.state = mapped.state;
    elements.stage.classList.toggle("is-night", mapped.isNight);
    elements.city.textContent = weatherData.displayCity || weatherData.city;
    elements.condition.textContent = mapped.condition;
    elements.temperature.textContent = mapped.temperature + "°";
    elements.message.textContent = mapped.label;
    elements.speech.textContent = mapped.speech;
    elements.feels.textContent = mapped.feelsLike + "°";
    elements.wind.textContent = mapped.windSpeed + " m/s";
    elements.rain.textContent = mapped.rainPercent + "%";
    elements.date.textContent = formatDate(forecast.dt, weatherData.timezone);
    elements.updated.textContent = weatherData.source === "live" ? "更新 " + new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" }) : (weatherData.source === "cache" ? "保存した予報" : "オフラインデモ");
  }

  function setCityChip(city) {
    document.querySelectorAll(".city-chip").forEach(function (chip) {
      chip.classList.toggle("is-active", chip.dataset.city.toLowerCase() === city.toLowerCase());
    });
  }

  async function loadWeather(request, displayCity) {
    setLoading(true);
    try {
      var result = await request();
      weatherData = result.weather;
      weatherData.displayCity = displayCity || cityNames[weatherData.city] || weatherData.city;
      selectedIndex = 0;
      renderSelected();
      renderForecasts();
      elements.status.textContent = result.warning || (weatherData.source === "live" ? "最新の予報を表示中" : weatherData.source === "cache" ? "保存済みの予報を表示中" : "デモ予報を表示中");
    } catch (error) {
      elements.status.textContent = error.message;
      console.error("天気情報を表示できませんでした。", error);
    } finally {
      setLoading(false);
    }
  }

  function selectCity(city) {
    setCityChip(city);
    loadWeather(function () { return window.WeatherAPI.byCity(city); }, cityNames[city] || city);
  }

  function locate() {
    if (!navigator.geolocation) {
      elements.status.textContent = "このブラウザーでは現在地を取得できません。";
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(function (position) {
      loadWeather(function () {
        return window.WeatherAPI.byCoordinates(position.coords.latitude, position.coords.longitude);
      }, "現在地");
    }, function (error) {
      setLoading(false);
      var messages = { 1: "位置情報の利用が許可されませんでした。", 2: "現在地を特定できませんでした。", 3: "位置情報の取得がタイムアウトしました。" };
      elements.status.textContent = messages[error.code] || "位置情報を取得できませんでした。";
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  }

  function showDemo(state) {
    var states = {
      "sunny-nap": ["ひだまりでおひるね中…", "すやすや…"],
      "rain-shelter": ["雨宿り中。足もとに気をつけてね", "雨宿りにゃ"],
      thunder: ["ごろごろ…ちょっとこわいにゃ！", "びくっ！"],
      snow: ["マフラーを巻いてぬくぬく", "ぬくぬく♪"],
      wind: ["風に飛ばされないよう踏ん張り中", "ふんばるにゃ！"]
    };
    var demo = states[state];
    if (demo) window.CatController.show(state, false, demo[0], demo[1]);
  }

  function init() {
    elements = {
      stage: document.getElementById("weather-stage"),
      city: document.getElementById("city-name"),
      condition: document.getElementById("current-condition"),
      temperature: document.getElementById("current-temperature"),
      message: document.getElementById("stage-message"),
      speech: document.getElementById("speech-bubble"),
      feels: document.getElementById("detail-feels"),
      wind: document.getElementById("detail-wind"),
      rain: document.getElementById("detail-rain"),
      date: document.getElementById("local-date"),
      status: document.getElementById("data-status"),
      updated: document.getElementById("updated-time"),
      rail: document.getElementById("forecast-rail")
    };
    window.CatController.init({ stage: elements.stage, speech: elements.speech, message: elements.message, button: document.getElementById("cat-button") });
    document.querySelectorAll(".city-chip").forEach(function (chip) {
      chip.addEventListener("click", function () { selectCity(chip.dataset.city); });
    });
    document.getElementById("location-button").addEventListener("click", locate);
    document.getElementById("city-search").addEventListener("submit", function (event) {
      event.preventDefault();
      var input = document.getElementById("city-input");
      if (!input.value.trim()) {
        input.focus();
        elements.status.textContent = "検索する都市名を入力してください。";
        return;
      }
      setCityChip("");
      selectCity(input.value.trim());
      input.value = "";
    });
    document.querySelectorAll("[data-demo]").forEach(function (button) {
      button.addEventListener("click", function () { showDemo(button.dataset.demo); });
    });
    selectCity("Tokyo");
  }

  document.addEventListener("DOMContentLoaded", init);
}());
