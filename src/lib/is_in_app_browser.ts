/** TikTok's, Instagram's and Facebook's built-in browsers often block downloads and the share sheet. */
const IN_APP_BROWSERS = /musical_ly|BytedanceWebview|TikTok|Instagram|FBAN|FBAV/i;

export function is_in_app_browser() {
  return IN_APP_BROWSERS.test(navigator.userAgent);
}
