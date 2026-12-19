const DEVICE_ID_STORAGE_KEY = "david_abolade_2026_device_id_v1";

function generateUuid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getOrCreateDeviceId() {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.length >= 8 && existing.length <= 128) {
      return existing;
    }
    const created = generateUuid();
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return generateUuid();
  }
}

function detectOS(ua) {
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Android/i.test(ua)) return "Android";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Mac OS X|Macintosh/i.test(ua)) return "macOS";
  if (/Linux/i.test(ua)) return "Linux";
  return "Unknown";
}

function detectBrowser(ua) {
  if (/Edg\//i.test(ua)) return "Edge";
  if (/OPR\/|Opera/i.test(ua)) return "Opera";
  if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return "Chrome";
  if (/Firefox\//i.test(ua)) return "Firefox";
  if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return "Safari";
  return "Unknown";
}

function detectDeviceType(ua) {
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone|iPod/i.test(ua)) return "mobile";
  if (typeof window !== "undefined") {
    const coarse =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches;
    if (coarse && window.innerWidth < 768) return "mobile";
    if (coarse && window.innerWidth < 1200) return "tablet";
  }
  return "desktop";
}

// Fast deterministic 64-bit FNV-1a-style hex hash (non-cryptographic, non-PII)
function hashString(input) {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

export function getDeviceIdentity() {
  if (typeof window === "undefined") {
    return {
      deviceId: "",
      deviceInfo: {
        deviceType: "desktop",
        os: "Unknown",
        browser: "Unknown",
        screen: "",
        timezone: "",
        fingerprint: "",
      },
    };
  }

  const nav = window.navigator || {};
  const ua = String(nav.userAgent || "");
  const os = detectOS(ua);
  const browser = detectBrowser(ua);
  const deviceType = detectDeviceType(ua);
  const screenStr = window.screen
    ? `${window.screen.width}x${window.screen.height}`
    : "";
  const colorDepth = window.screen?.colorDepth || 0;
  const dpr = window.devicePixelRatio || 1;
  const touchPoints = nav.maxTouchPoints || 0;
  const cores = nav.hardwareConcurrency || 0;
  const language = String(nav.language || "");
  let timezone = "";
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    timezone = "";
  }

  const fingerprintSeed = [
    os,
    browser,
    screenStr,
    colorDepth,
    dpr,
    cores,
    touchPoints,
    timezone,
    language,
  ].join("|");

  return {
    deviceId: getOrCreateDeviceId(),
    deviceInfo: {
      deviceType,
      os,
      browser,
      screen: screenStr,
      timezone,
      fingerprint: hashString(fingerprintSeed),
    },
  };
}
