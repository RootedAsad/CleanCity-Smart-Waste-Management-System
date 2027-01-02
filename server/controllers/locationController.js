const ADDRESS_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHED_LOCATIONS = 1000;
const MIN_UPSTREAM_INTERVAL_MS = 1000;
const NOMINATIM_USER_AGENT = "CleanCity/1.0 (https://github.com/RootedAsad/CleanCity-Smart-Waste-Management-System)";

const addressCache = new Map();
let lastUpstreamRequestAt = 0;

async function reverseGeocode(req, res) {
  const { latitude, longitude } = req.body || {};
  if (
    typeof latitude !== "number"
    || !Number.isFinite(latitude)
    || latitude < -90
    || latitude > 90
    || typeof longitude !== "number"
    || !Number.isFinite(longitude)
    || longitude < -180
    || longitude > 180
  ) {
    return res.status(400).json({
      success: false,
      message: "Latitude and longitude must be valid numeric coordinates"
    });
  }

  const roundedLatitude = Number(latitude.toFixed(5));
  const roundedLongitude = Number(longitude.toFixed(5));
  const cacheKey = `${roundedLatitude},${roundedLongitude}`;
  const now = Date.now();
  const cached = addressCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    addressCache.delete(cacheKey);
    addressCache.set(cacheKey, cached);
    return res.json({ success: true, address: cached.address, cached: true });
  }
  if (cached) addressCache.delete(cacheKey);

  if (now - lastUpstreamRequestAt < MIN_UPSTREAM_INTERVAL_MS) {
    return res
      .status(429)
      .set("Retry-After", "1")
      .json({ success: false, message: "Address lookup is rate limited. Please try again shortly." });
  }

  lastUpstreamRequestAt = now;
  const abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort(), 10000);
  try {
    const baseUrl = (process.env.NOMINATIM_BASE_URL || "https://nominatim.openstreetmap.org")
      .replace(/\/+$/, "");
    const endpoint = new URL(`${baseUrl}/reverse`);
    endpoint.searchParams.set("format", "jsonv2");
    endpoint.searchParams.set("addressdetails", "1");
    endpoint.searchParams.set("zoom", "18");
    endpoint.searchParams.set("lat", String(roundedLatitude));
    endpoint.searchParams.set("lon", String(roundedLongitude));

    const response = await fetch(endpoint, {
      headers: {
        Accept: "application/json",
        "Accept-Language": "en",
        "User-Agent": NOMINATIM_USER_AGENT
      },
      signal: abortController.signal
    });
    if (!response.ok) {
      return res.status(502).json({
        success: false,
        message: "The address service could not complete the lookup"
      });
    }

    const result = await response.json();
    const address = result?.address && typeof result.address === "object"
      ? result.address
      : null;
    if (addressCache.size >= MAX_CACHED_LOCATIONS) {
      addressCache.delete(addressCache.keys().next().value);
    }
    addressCache.set(cacheKey, {
      address,
      expiresAt: Date.now() + ADDRESS_CACHE_TTL_MS
    });

    return res.json({ success: true, address, cached: false });
  } catch (error) {
    if (error.name === "AbortError") {
      return res.status(504).json({
        success: false,
        message: "The address service timed out"
      });
    }
    return res.status(502).json({
      success: false,
      message: "The address service is unavailable"
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

module.exports = { reverseGeocode };
