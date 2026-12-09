import { test } from "node:test";
import assert from "node:assert/strict";
import app from "../almanac.app.mjs";
import searchDocs from "../actions/search-docs/search-docs.mjs";
import createDoc from "../actions/create-doc/create-doc.mjs";
import updateDoc from "../actions/update-doc/update-doc.mjs";

// The app as Pipedream binds it, with HTTP stubbed: each request is recorded and answered in turn.
function almanac(...replies) {
  const calls = [];
  return {
    calls,
    ...app.methods,
    $auth: { api_key: "alm_test" },
    async _request($, config) {
      calls.push(config);
      return replies.shift();
    },
  };
}

const ok = (text) => ({ result: { content: [{ type: "text", text }] } });

function run(action, props, client) {
  const summaries = [];
  const $ = { export: (k, v) => k === "$summary" && summaries.push(v) };
  return { summaries, result: action.run.call({ ...props, almanac: client }, { $ }) };
}

test("search calls search_docs on the MCP endpoint with the key as a bearer token", async () => {
  const client = almanac(ok("d1 · Pricing · https://almanac.io/w/a/d/d1"));
  const { result, summaries } = run(searchDocs, { query: "pricing" }, client);
  assert.deepEqual(await result, { text: "d1 · Pricing · https://almanac.io/w/a/d/d1" });
  const [call] = client.calls;
  assert.equal(call.method, "POST");
  assert.equal(call.url, "https://almanac.io/mcp");
  assert.equal(call.headers.Authorization, "Bearer alm_test");
  assert.deepEqual(call.data, {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: "search_docs", arguments: { query: "pricing" } },
  });
  assert.equal(summaries.length, 1);
});

test("create sends title and content, skips an empty folder, and returns the new id", async () => {
  const client = almanac(ok("Created doc abc123."));
  const { result } = run(createDoc, { title: "Notes", content: "# Notes\nHi", folderId: "" }, client);
  assert.deepEqual(await result, { id: "abc123", text: "Created doc abc123." });
  assert.deepEqual(client.calls[0].data.params, {
    name: "create_doc",
    arguments: { title: "Notes", content: "# Notes\nHi" },
  });
});

test("update reads the doc for its base, then writes with that base and the reason", async () => {
  const client = almanac(
    ok("Doc d1: Plan\nurl: https://almanac.io/w/a/d/d1\nbase: b-42\n\n# Plan"),
    ok("Saved. History shows the change with your reason."),
  );
  const { result } = run(updateDoc, { docId: "d1", content: "# Plan v2", why: "New plan" }, client);
  assert.deepEqual(await result, { text: "Saved. History shows the change with your reason." });
  assert.deepEqual(client.calls.map((c) => c.data.params), [
    { name: "read_doc", arguments: { doc_id: "d1" } },
    { name: "write_doc", arguments: { doc_id: "d1", content: "# Plan v2", base: "b-42", why: "New plan" } },
  ]);
});

test("update stops before writing when the read has no base", async () => {
  const client = almanac(ok("Doc d1: Plan\nurl: https://almanac.io/w/a/d/d1\n"));
  await assert.rejects(run(updateDoc, { docId: "d1", content: "x", why: "y" }, client).result, /base/);
  assert.equal(client.calls.length, 1);
});

test("a tool error becomes an error with Almanac's message", async () => {
  const client = almanac({ result: { isError: true, content: [{ type: "text", text: "Doc not found" }] } });
  await assert.rejects(run(searchDocs, { query: "x" }, client).result, /Doc not found/);
});

test("a JSON-RPC error becomes an error with its message", async () => {
  const client = almanac({ error: { code: -32602, message: "Unknown tool: nope" } });
  await assert.rejects(run(searchDocs, { query: "x" }, client).result, /Unknown tool: nope/);
});

test("every action meets the Pipedream registry rules", () => {
  for (const action of [searchDocs, createDoc, updateDoc]) {
    assert.match(action.key, /^almanac-[a-z-]+$/);
    assert.equal(action.type, "action");
    assert.equal(action.version, "0.0.1");
    assert.match(action.description, /\[See the documentation\]\(https:\/\/almanac\.io\//);
    assert.equal(action.props.almanac, app);
    for (const hint of ["destructiveHint", "openWorldHint", "readOnlyHint"]) {
      assert.equal(typeof action.annotations[hint], "boolean", `${action.key} ${hint}`);
    }
  }
  assert.equal(app.type, "app");
  assert.equal(app.app, "almanac");
});
