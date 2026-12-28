#!/usr/bin/env node
// serve-built.mjs <dist> : stands in for the web dev server. Serves the built app, and hands the
// paths that apps/web/vite.config.ts proxies to the T3 server. rig.mjs starts it in each copy.
import * as fs from "node:fs";
import { createServer, request } from "node:http";
import { connect } from "node:net";
import { extname, join, normalize } from "node:path";

const dist = process.argv[2];
const backend = { host: "127.0.0.1", port: Number(process.env.T3CODE_PORT) };
// Mirror of DEV_PROXIED_PATH_PREFIXES in packages/shared/src/devProxy.ts.
const PROXIED = /^\/(api|oauth|\.well-known|ws|mcp)(\/|\?|$)/;
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml",
  ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2", ".wasm": "application/wasm",
};

const server = createServer((req, res) => {
  if (PROXIED.test(req.url)) {
    const up = request({ ...backend, method: req.method, path: req.url, headers: req.headers }, (answer) => {
      res.writeHead(answer.statusCode, answer.headers);
      answer.pipe(res);
    });
    up.on("error", () => (res.headersSent ? res.destroy() : res.writeHead(502).end()));
    res.on("close", () => up.destroy());
    req.pipe(up);
    return;
  }
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  const asked = join(dist, path);
  const isFile = fs.statSync(asked, { throwIfNoEntry: false })?.isFile();
  // A missing file must fail. Only an address of the app gets the page.
  if (!isFile && extname(path)) return void res.writeHead(404).end();
  const file = isFile ? asked : join(dist, "index.html");
  const type = TYPES[extname(file)] ?? "application/octet-stream";
  res.writeHead(200, { "content-type": type, "cache-control": "no-cache" });
  fs.createReadStream(file).pipe(res);
});
server.on("upgrade", (req, socket, head) => {
  const up = connect(backend.port, backend.host, () => {
    const lines = [];
    for (let i = 0; i < req.rawHeaders.length; i += 2) lines.push(`${req.rawHeaders[i]}: ${req.rawHeaders[i + 1]}`);
    up.write(`${req.method} ${req.url} HTTP/1.1\r\n${lines.join("\r\n")}\r\n\r\n`);
    up.write(head);
    up.pipe(socket).pipe(up);
  });
  for (const [one, other] of [[up, socket], [socket, up]]) {
    one.on("error", () => other.destroy());
    one.on("close", () => other.destroy());
  }
});
server.listen(Number(process.env.PORT), "127.0.0.1");
