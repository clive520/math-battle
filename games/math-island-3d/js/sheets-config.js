/**
 * Google 試算表 (Apps Script Web App) 連線設定
 *
 * 1. 請將 Google 試算表部署後的 Apps Script 網頁應用程式網址貼到下方 GAS_WEB_APP_URL
 * 2. 若暫時留空，亦可直接在網頁右上角「🏫 教師戰情室」內貼上網址儲存，或先以本機離線模式測試
 */

export const GAS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbzv6SuTqLNbyACDGYQwU4HdsPd9osJqyxEQeey3IYZNSUk16oD5dlJvpQ3R2O6tai_nYw/exec";

export function getGasUrl() {
  try {
    const custom = localStorage.getItem("math_3d_island_gas_url_v1");
    if (custom && custom.startsWith("https://script.google.com/")) {
      return custom.trim();
    }
  } catch (e) {}
  return GAS_WEB_APP_URL.trim();
}

export function setCustomGasUrl(url) {
  try {
    if (url && url.trim()) {
      localStorage.setItem("math_3d_island_gas_url_v1", url.trim());
    } else {
      localStorage.removeItem("math_3d_island_gas_url_v1");
    }
  } catch (e) {}
}

export function isSheetsConfigured() {
  const url = getGasUrl();
  return Boolean(url && url.startsWith("https://script.google.com/"));
}
