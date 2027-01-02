const assert = require("node:assert/strict");
const { reverseGeocode } = require("../controllers/locationController");

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    set(name, value) {
      this.headers[name] = value;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

async function request(latitude, longitude) {
  const response = createResponse();
  await reverseGeocode({ body: { latitude, longitude } }, response);
  return response;
}

async function main() {
  const originalFetch = global.fetch;
  let upstreamRequests = 0;
  let requestUrl;
  let requestHeaders;

  try {
    global.fetch = async (url, options) => {
      upstreamRequests += 1;
      requestUrl = new URL(url);
      requestHeaders = options.headers;
      return {
        ok: true,
        json: async () => ({
          address: {
            house_number: "12",
            road: "Green Street",
            city: "Example City",
            country: "Example Country"
          }
        })
      };
    };

    const result = await request(31.4504, 73.0479);
    assert.equal(result.statusCode, 200, "Valid coordinates did not return an address");
    assert.equal(result.body.address.road, "Green Street", "Nominatim address was not returned");
    assert.equal(requestUrl.pathname, "/reverse", "Unexpected Nominatim endpoint");
    assert.equal(requestUrl.searchParams.get("format"), "jsonv2");
    assert.equal(requestUrl.searchParams.get("addressdetails"), "1");
    assert.equal(requestUrl.searchParams.get("lat"), "31.4504");
    assert.equal(requestUrl.searchParams.get("lon"), "73.0479");
    assert.match(requestHeaders["User-Agent"], /^CleanCity\//, "Application User-Agent was not sent");

    const cached = await request(31.4504001, 73.0479001);
    assert.equal(cached.body.cached, true, "Repeated coordinates did not use the cache");
    assert.equal(upstreamRequests, 1, "A cached lookup called Nominatim again");

    const invalid = await request(91, 73.0479);
    assert.equal(invalid.statusCode, 400, "Invalid latitude was accepted");
    assert.equal(upstreamRequests, 1, "Invalid coordinates reached Nominatim");

    const limited = await request(31.451, 73.048);
    assert.equal(limited.statusCode, 429, "Requests inside the rate-limit window were not limited");
    assert.equal(limited.headers["Retry-After"], "1");

    await new Promise((resolve) => setTimeout(resolve, 1000));
    global.fetch = async () => {
      throw new Error("upstream unavailable");
    };
    const failed = await request(31.46, 73.05);
    assert.equal(failed.statusCode, 502, "Upstream failure was not surfaced");

    console.log("Reverse geocoding endpoint, validation, caching, rate limit and upstream failure checks passed");
  } finally {
    global.fetch = originalFetch;
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
