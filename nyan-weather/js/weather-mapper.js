(function () {
  "use strict";

  var STATE_LABELS = {
    "sunny-nap": "ひだまりでおひるね中…",
    "rain-shelter": "雨宿り中。足もとに気をつけてね",
    thunder: "ごろごろ…ちょっとこわいにゃ！",
    snow: "マフラーを巻いてぬくぬく",
    wind: "風に飛ばされないよう踏ん張り中",
    "cloudy-stretch": "雲の下でのんびり中"
  };
  var STATE_SPEECH = {
    "sunny-nap": "すやすや…",
    "rain-shelter": "雨宿りにゃ",
    thunder: "びくっ！",
    snow: "ぬくぬく♪",
    wind: "ふんばるにゃ！",
    "cloudy-stretch": "のび〜っ"
  };

  function localSeconds(epoch, timezone) {
    return ((epoch + timezone) % 86400 + 86400) % 86400;
  }

  function isNight(forecast, weather) {
    var localTime = localSeconds(forecast.dt, weather.timezone);
    var sunrise = localSeconds(weather.sunrise, weather.timezone);
    var sunset = localSeconds(weather.sunset, weather.timezone);
    return localTime < sunrise || localTime >= sunset;
  }

  function stateFor(forecast) {
    var id = forecast.weatherId;
    if (id >= 200 && id < 300) return "thunder";
    if (forecast.windSpeed >= 12) return "wind";
    if (id >= 600 && id < 700) return "snow";
    if ((id >= 500 && id < 600) && (id < 502 && forecast.rain < 0.6)) return "rain-shelter";
    if (id >= 500 && id < 600) return "rain-shelter";
    if (forecast.temp <= 2) return "snow";
    if (forecast.temp >= 22 && id >= 800 && id < 802) return "sunny-nap";
    return "cloudy-stretch";
  }

  window.WeatherMapper = {
    labelFor: function (state) {
      return STATE_LABELS[state] || "";
    },
    speechFor: function (state) {
      return STATE_SPEECH[state] || "";
    },
    map: function (forecast, weather) {
      var state = stateFor(forecast);
      var description = forecast.description;
      return {
        state: state,
        isNight: isNight(forecast, weather),
        label: STATE_LABELS[state],
        speech: STATE_SPEECH[state],
        condition: description ? description.charAt(0).toUpperCase() + description.slice(1) : "天気",
        temperature: Math.round(forecast.temp),
        feelsLike: Math.round(forecast.feelsLike),
        windSpeed: Math.round(forecast.windSpeed * 10) / 10,
        rainPercent: Math.round(forecast.rain * 100)
      };
    },
    iconFor: function (forecast) {
      var id = forecast.weatherId;
      if (id >= 200 && id < 300) return "⛈️";
      if (id >= 300 && id < 600) return "🌧️";
      if (id >= 600 && id < 700) return "❄️";
      if (id >= 700 && id < 800) return "🌫️";
      if (id === 800) return forecast.icon && forecast.icon.endsWith("n") ? "🌙" : "☀️";
      if (id > 800) return "☁️";
      return "🌤️";
    }
  };
}());
