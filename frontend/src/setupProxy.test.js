import http from "node:http";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const setupProxy = require("./setupProxy.js");

const TARGET = "http://127.0.0.1:8080";

function run(originalUrl) {
  const req = { method: "GET", headers: {}, originalUrl, pipe: vi.fn() };
  const res = { headersSent: false, writeHead: vi.fn(), end: vi.fn() };
  let handler;
  setupProxy({ use: (_prefix, fn) => { handler = fn; } }, TARGET);
  handler(req, res);
  return { req, res };
}

beforeEach(() => vi.restoreAllMocks());

test.each([
  "http://CALLBACK_HOST/arunangshu_pramanik/canary", // absolute-form request line
  "http://CALLBACK_HOST/arunangshu_pramanik/portfolio/v1/health",
  "//CALLBACK_HOST/arunangshu_pramanik/portfolio/v1/health",
  "/arunangshu_pramanik",
])("rejects untrusted request targets: %s", (originalUrl) => {
  const request = vi.spyOn(http, "request");
  const { req, res } = run(originalUrl);
  expect(request).not.toHaveBeenCalled();
  expect(req.pipe).not.toHaveBeenCalled();
  expect(res.writeHead).toHaveBeenCalledWith(404, { "Content-Type": "application/json" });
  expect(res.end).toHaveBeenCalledTimes(1);
});

test("proxies origin-relative API paths to the configured target", () => {
  const upstream = { on: vi.fn(), end: vi.fn() };
  const request = vi.spyOn(http, "request").mockReturnValue(upstream);
  const { req } = run("/arunangshu_pramanik/portfolio/v1/health?x=1");
  const [url, options] = request.mock.calls[0];
  expect(url.origin).toBe(TARGET);
  expect(`${url.pathname}${url.search}`).toBe("/arunangshu_pramanik/portfolio/v1/health?x=1");
  expect(options.headers.host).toBe("127.0.0.1:8080");
  expect(req.pipe).toHaveBeenCalledWith(upstream);
});
