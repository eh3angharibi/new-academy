/**
 * Lets CLI scripts load server modules: resolves the `server-only` guard to an empty module
 * (only in the script process; the app itself is unchanged). Use: npx tsx --require <this> <script>.
 */
/* eslint-disable @typescript-eslint/no-require-imports -- `--require` preloads must be CommonJS */
const Module = require("node:module");
const path = require("node:path");
const empty = path.join(__dirname, "empty.cjs");
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  return request === "server-only" ? empty : resolve.call(this, request, ...rest);
};
