export const FC_MOBILE_STORES = {
  android: "https://play.google.com/store/apps/details?id=com.ea.gp.fifamobile",
  ios: "https://apps.apple.com/app/id1094930513",
  fallback: "https://fcmobile.sng.link/Dn1ol/fmnz",
};

export function fcMobileStore(userAgent: string, maxTouchPoints = 0) {
  if (/Android/i.test(userAgent)) return FC_MOBILE_STORES.android;
  // iPadOS can present a desktop Safari user agent.
  if (/iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && maxTouchPoints > 1)) {
    return FC_MOBILE_STORES.ios;
  }
  return FC_MOBILE_STORES.fallback;
}
