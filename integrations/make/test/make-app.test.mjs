import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const read = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const MODULES = ["searchDocs", "createDoc", "updateDoc"];
const SECTIONS = ["metadata", "parameters", "expect", "api", "interface", "samples"];

// A small stand-in for Make's IML, enough for the expressions this app uses. It runs them as
// JavaScript with Make's one-based indexes, missing properties as undefined, and the built-ins
// below. `escapes` picks whether backslashes in IML strings act as escapes, since the
// expressions are written to give the same answer either way. Not proof of Make's runtime.
const builtins = {
  emptystring: "",
  ifempty: (a, b) => (a === undefined || a === null || a === "" ? b : a),
  iif: (c, a, b) => (c ? a : b), // IML if(); `if` is a keyword in JavaScript
  contains: (s, x) => s.includes(x),
  replace: (s, pattern, by) => {
    const re = /^\/(.*)\/([a-z]*)$/s.exec(pattern);
    return String(s).replace(re ? new RegExp(re[1], re[2]) : pattern, by);
  },
};

function iml(expr, ctx, escapes) {
  const js = expr
    .split(/('(?:[^'\\]|\\.)*')/s)
    .map((part, i) =>
      i % 2
        ? escapes ? part : part.replaceAll("\\", "\\\\")
        : part
            .replace(/\bif\(/g, "iif(")
            .replace(/\[(\d+)\]/g, (_, n) => `?.[${n - 1}]`)
            .replace(/([\w\]])\.(?=[A-Za-z_])/g, "$1?."),
    )
    .join("");
  const names = Object.keys({ ...builtins, ...ctx });
  return new Function(...names, `return (${js});`)(...names.map((n) => ({ ...builtins, ...ctx })[n]));
}

// Fills every {{...}} in a value. A string that is one whole expression keeps the expression's type,
// and undefined values drop out of objects, as they do from Make's request bodies.
function fill(value, ctx, escapes) {
  if (typeof value === "string") {
    const whole = /^\{\{([^]*)\}\}$/.exec(value);
    if (whole && !whole[1].includes("{{")) return iml(whole[1], ctx, escapes);
    return value.replace(/\{\{([^]*?)\}\}/g, (_, e) => String(iml(e, ctx, escapes)));
  }
  if (Array.isArray(value)) return value.map((v) => fill(v, ctx, escapes));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .map(([k, v]) => [k, fill(v, ctx, escapes)])
        .filter(([, v]) => v !== undefined),
    );
  }
  return value;
}

// Runs a module's communication against stubbed replies, with Base inherited as Make does:
// relative urls join baseUrl, headers merge, and a request's own valid and error win over Base's.
function runModule(name, parameters, replies, escapes = true) {
  const base = read("base.json");
  const api = read(`modules/${name}/api.json`);
  const calls = [];
  let temp = {};
  let output;
  for (const req of Array.isArray(api) ? api : [api]) {
    const ctx = { parameters, temp, connection: { apiKey: "alm_test" } };
    const url = /^https:/.test(req.url) ? req.url : base.baseUrl + req.url;
    calls.push({
      method: req.method,
      url,
      headers: fill({ ...base.headers, ...req.headers }, ctx, escapes),
      body: fill(req.body, ctx, escapes),
    });
    const body = replies.shift();
    const res = { ...base.response, ...req.response };
    const rctx = { ...ctx, body, statusCode: 200 };
    if (!fill(res.valid.condition, rctx, escapes)) throw new Error(fill(res.valid.message, rctx, escapes));
    if (res.temp) temp = { ...temp, ...fill(res.temp, rctx, escapes) };
    if (res.output) output = fill(res.output, { ...rctx, temp }, escapes);
  }
  return { calls, output };
}

const ok = (text) => ({ jsonrpc: "2.0", id: 1, result: { content: [{ type: "text", text }] } });
const rpc = (name, args) => ({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } });

test("every file parses as JSON and the app has the sections Make needs", () => {
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name.endsWith(".json")) files.push(relative(root, path));
    }
  };
  walk(root);
  for (const file of files) assert.doesNotThrow(() => read(file), file);
  assert.ok(files.length >= 23, `found ${files.length} files`);

  const meta = read("metadata.json");
  assert.equal(meta.name, "almanac");
  assert.equal(meta.label, "Almanac");
  assert.deepEqual(readdirSync(join(root, "connections")), ["almanac"]);
  assert.deepEqual(read("groups.json").flatMap((g) => g.modules), MODULES);
  assert.deepEqual(readdirSync(join(root, "modules")).sort(), [...MODULES].sort());
  for (const m of MODULES) {
    for (const s of SECTIONS) assert.doesNotThrow(() => read(`modules/${m}/${s}.json`), `${m}/${s}`);
    const md = read(`modules/${m}/metadata.json`);
    assert.equal(md.typeId, 4, `${m} is an action`);
    assert.equal(md.accountName, "almanac", `${m} uses the Almanac connection`);
    assert.ok(md.label && md.description, `${m} label and description`);
    // Every output field is declared in the interface, and the sample has exactly those fields.
    const fields = read(`modules/${m}/interface.json`).map((f) => f.name).sort();
    assert.deepEqual(Object.keys(read(`modules/${m}/samples.json`)).sort(), fields, `${m} samples`);
    const api = read(`modules/${m}/api.json`);
    const last = Array.isArray(api) ? api.at(-1) : api;
    assert.deepEqual(Object.keys(last.response.output).sort(), fields, `${m} output`);
    // Every input a request reads is declared, and every required input is read.
    const used = [...JSON.stringify(api).matchAll(/parameters\.(\w+)/g)].map((x) => x[1]);
    const expect = read(`modules/${m}/expect.json`);
    for (const u of used) assert.ok(expect.some((p) => p.name === u), `${m} declares ${u}`);
    for (const p of expect) assert.ok(used.includes(p.name), `${m} uses ${p.name}`);
  }
});

test("Base sends the key as a bearer token to almanac.io and hides it in logs", () => {
  const base = read("base.json");
  assert.equal(base.baseUrl, "https://almanac.io");
  assert.equal(base.headers.Authorization, "Bearer {{connection.apiKey}}");
  assert.deepEqual(base.log.sanitize, ["request.headers.authorization"]);
  for (const m of MODULES) {
    const api = read(`modules/${m}/api.json`);
    for (const req of Array.isArray(api) ? api : [api]) {
      assert.equal(req.url, "/mcp", m);
      assert.equal(req.method, "POST", m);
    }
  }
});

test("the connection takes a password field and checks the key with list_workspaces", () => {
  const [param] = read("connections/almanac/parameters.json");
  assert.equal(param.name, "apiKey");
  assert.equal(param.type, "password");
  assert.equal(read("connections/almanac/metadata.json").type, "basic");
  const api = read("connections/almanac/api.json");
  // Connection checks don't inherit Base, so this one carries its own url, auth, and log mask.
  assert.equal(api.url, "https://almanac.io/mcp");
  assert.equal(api.method, "POST");
  assert.equal(fill(api.headers.Authorization, { parameters: { apiKey: "alm_x" } }), "Bearer alm_x");
  assert.deepEqual(api.body, rpc("list_workspaces", {}));
  assert.deepEqual(api.log.sanitize, ["request.headers.authorization"]);
});

// The JSON-RPC bodies below are the ones the Pipedream app's tests expect for the same inputs.
test("search calls search_docs on the MCP endpoint with the key as a bearer token", () => {
  const { calls, output } = runModule("searchDocs", { query: "pricing" }, [ok("d1 · Pricing · https://almanac.io/w/a/d/d1")]);
  assert.deepEqual(output, { text: "d1 · Pricing · https://almanac.io/w/a/d/d1" });
  const [call] = calls;
  assert.equal(call.method, "POST");
  assert.equal(call.url, "https://almanac.io/mcp");
  assert.equal(call.headers.Authorization, "Bearer alm_test");
  assert.deepEqual(call.body, rpc("search_docs", { query: "pricing" }));
});

test("create sends title and content, skips an empty folder, and returns the new id", () => {
  for (const escapes of [true, false]) {
    const { calls, output } = runModule("createDoc", { title: "Notes", content: "# Notes\nHi", folderId: "" }, [ok("Created doc abc123.")], escapes);
    assert.deepEqual(output, { id: "abc123", text: "Created doc abc123." });
    assert.deepEqual(calls[0].body, rpc("create_doc", { title: "Notes", content: "# Notes\nHi" }));
  }
});

test("update reads the doc for its base, then writes with that base and the reason", () => {
  for (const escapes of [true, false]) {
    const { calls, output } = runModule("updateDoc", { docId: "d1", content: "# Plan v2", why: "New plan" }, [
      ok("Doc d1: Plan\nurl: https://almanac.io/w/a/d/d1\nbase: b-42\n\n# Plan\nbase: not-this-one"),
      ok("Saved. History shows the change with your reason."),
    ], escapes);
    assert.deepEqual(output, { text: "Saved. History shows the change with your reason." });
    assert.deepEqual(calls.map((c) => c.body), [
      rpc("read_doc", { doc_id: "d1" }),
      rpc("write_doc", { doc_id: "d1", content: "# Plan v2", base: "b-42", why: "New plan" }),
    ]);
  }
});

test("update stops before writing when the read has no base", () => {
  const replies = [ok("Doc d1: Plan\nurl: https://almanac.io/w/a/d/d1\n"), ok("never sent")];
  assert.throws(() => runModule("updateDoc", { docId: "d1", content: "x", why: "y" }, replies), /no base/);
  assert.equal(replies.length, 1);
});

test("a tool error becomes an error with Almanac's message", () => {
  const reply = { jsonrpc: "2.0", id: 1, result: { isError: true, content: [{ type: "text", text: "Doc not found" }] } };
  assert.throws(() => runModule("searchDocs", { query: "x" }, [reply]), /^Error: Doc not found$/);
  assert.throws(() => runModule("updateDoc", { docId: "x", content: "x", why: "y" }, [reply]), /^Error: Doc not found$/);
});

test("a JSON-RPC error becomes an error with its message", () => {
  const reply = { jsonrpc: "2.0", id: 1, error: { code: -32602, message: "Unknown tool: nope" } };
  assert.throws(() => runModule("searchDocs", { query: "x" }, [reply]), /Unknown tool: nope/);
});
