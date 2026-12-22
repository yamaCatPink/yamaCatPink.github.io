(function () {
  "use strict";

  var API_URL = "https://api.openweathermap.org/data/2.5/forecast";
  var CACHE_PREFIX = "nyan-weather-v1:";
  var config = window.NYAN_CONFIG;

  function readCache(key) {
    try {
      var cached = JSON.parse(localStorage.getItem(CACHE_PREFIX + key) || "null");
      if (cached && Date.now() - cached.savedAt < config.CACHE_TTL_MS) {
        return cached.data;
      }
    } catch (error) {
      console.warn("天気キャッシュを読み込めませんでした。", error);
    }
    return null;
  }

  function writeCache(key, data) {
    try {
      localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ savedAt: Date.now(), data: data }));
    } catch (error) {
      console.warn("天気キャッシュを保存できませんでした。", error);
    }
  }

  function normalize(data, source) {
    if (!data || !Array.isArray(data.list) || data.list.length === 0 || !data.city) {
      throw new Error("天気データの形式が正しくありません。");
    }
    return {
      city: data.city.name || "現在地",
      country: data.city.country || "",
      timezone: Number(data.city.timezone) || 0,
      sunrise: Number(data.city.sunrise) || 0,
      sunset: Number(data.city.sunset) || 0,
      source: source,
      fetchedAt: Date.now(),
      forecasts: data.list.map(function (item) {
        return {
          dt: Number(item.dt),
          temp: Number(item.main.temp),
          feelsLike: Number(item.main.feels_like),
          humidity: Number(item.main.humidity),
          windSpeed: Number(item.wind && item.wind.speed) || 0,
          rain: Number(item.pop) || 0,
          weatherId: Number(item.weather && item.weather[0] && item.weather[0].id) || 800,
          description: item.weather && item.weather[0] && item.weather[0].description || "天気不明",
          icon: item.weather && item.weather[0] && item.weather[0].icon || "01d"
        };
      })
    };
  }

  async function fetchForecast(params, cacheKey) {
    var cached = readCache(cacheKey);
    if (cached) return Object.assign({}, cached, { source: "cache" });
    var query = new URLSearchParams(Object.assign({
      appid: config.API_KEY,
      units: config.UNITS,
      lang: config.LANGUAGE
    }, params));
    var response = await fetch(API_URL + "?" + query.toString(), { headers: { Accept: "application/json" } });
    var data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "天気情報を取得できませんでした (" + response.status + ")");
    }
    var normalized = normalize(data, "live");
    writeCache(cacheKey, normalized);
    return normalized;
  }

  async function fetchDemo() {
    var response = await fetch("assets/demo-weather.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("デモ予報を読み込めませんでした (" + response.status + ")");
    return normalize(await response.json(), "demo");
  }

  async function withFallback(request) {
    try {
      if (!config.API_KEY) throw new Error("APIキー未設定のためデモ予報を表示しています。");
      return { weather: await request(), warning: "" };
    } catch (error) {
      var demo = await fetchDemo();
      return { weather: demo, warning: error.message || "通信に失敗したためデモ予報を表示しています。" };
    }
  }

  window.WeatherAPI = {
    byCity: function (city) {
      var normalizedCity = city.trim();
      if (!normalizedCity) return Promise.reject(new Error("都市名を入力してください。"));
      return withFallback(function () {
        return fetchForecast({ q: normalizedCity }, "city:" + normalizedCity.toLowerCase());
      });
    },
    byCoordinates: function (latitude, longitude) {
      return withFallback(function () {
        var key = "coords:" + latitude.toFixed(2) + ":" + longitude.toFixed(2);
        return fetchForecast({ lat: latitude, lon: longitude }, key);
      });
    },
    demo: fetchDemo
  };
}());
