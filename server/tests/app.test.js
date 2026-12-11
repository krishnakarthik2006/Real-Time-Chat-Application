process.env.CLIENT_URL = "https://frontend.example.test";

const assert = require("node:assert/strict");
const http = require("node:http");
const { after, before, test } = require("node:test");
const createApp = require("../src/app");

let server;
let baseUrl;

before(async () => {
  server = http.createServer(createApp({ current: null }));
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("health endpoint returns a successful status", async () => {
  const response = await fetch(`${baseUrl}/api/health`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("protected session endpoint rejects missing credentials", async () => {
  const response = await fetch(`${baseUrl}/api/auth/me`);

  assert.equal(response.status, 401);
});

test("CORS allows the configured frontend and rejects other origins", async () => {
  const allowedResponse = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: "https://frontend.example.test" },
  });
  const rejectedResponse = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: "https://untrusted.example.test" },
  });

  assert.equal(allowedResponse.status, 200);
  assert.equal(allowedResponse.headers.get("access-control-allow-origin"), "https://frontend.example.test");
  assert.equal(rejectedResponse.status, 403);
  assert.equal(rejectedResponse.headers.get("access-control-allow-origin"), null);
});
