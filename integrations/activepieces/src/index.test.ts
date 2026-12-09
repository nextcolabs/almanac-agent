import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@activepieces/pieces-common';
import { almanac } from './index';
import { almanacAuth } from './lib/auth';
import { searchDocs } from './lib/actions/search-docs';
import { createDoc } from './lib/actions/create-doc';
import { updateDoc } from './lib/actions/update-doc';

// HTTP stubbed: each request is recorded and answered in turn, as in the Pipedream and Make tests.
let calls: any[];
function replies(...bodies: unknown[]) {
  calls = [];
  vi.spyOn(httpClient, 'sendRequest').mockImplementation(async (request: any) => {
    calls.push(request);
    return { status: 200, headers: {}, body: bodies.shift() } as any;
  });
}

const ok = (text: string) => ({ result: { content: [{ type: 'text', text }] } });

function run(action: { run: (ctx: any) => Promise<unknown> }, propsValue: Record<string, unknown>) {
  return action.run({ auth: { type: 'SECRET_TEXT', secret_text: 'alm_test' }, propsValue });
}

beforeEach(() => replies());
afterEach(() => vi.restoreAllMocks());

describe('Almanac piece', () => {
  it('search calls search_docs on the MCP endpoint with the key as a bearer token', async () => {
    replies(ok('d1 · Pricing · https://almanac.io/w/a/d/d1'));
    expect(await run(searchDocs, { query: 'pricing' })).toEqual({ text: 'd1 · Pricing · https://almanac.io/w/a/d/d1' });
    const [call] = calls;
    expect(call.method).toBe('POST');
    expect(call.url).toBe('https://almanac.io/mcp');
    expect(call.authentication).toEqual({ type: 'BEARER_TOKEN', token: 'alm_test' });
    expect(call.headers.Accept).toBe('application/json, text/event-stream');
    expect(call.body).toEqual({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'search_docs', arguments: { query: 'pricing' } },
    });
  });

  it('create sends title and content, skips an empty folder, and returns the new id', async () => {
    replies(ok('Created doc abc123.'));
    expect(await run(createDoc, { title: 'Notes', content: '# Notes\nHi', folderId: '' })).toEqual({
      id: 'abc123',
      text: 'Created doc abc123.',
    });
    expect(calls[0].body.params).toEqual({ name: 'create_doc', arguments: { title: 'Notes', content: '# Notes\nHi' } });
  });

  it('update reads the doc for its base, then writes with that base and the reason', async () => {
    replies(
      ok('Doc d1: Plan\nurl: https://almanac.io/w/a/d/d1\nbase: b-42\n\n# Plan'),
      ok('Saved. History shows the change with your reason.'),
    );
    expect(await run(updateDoc, { docId: 'd1', content: '# Plan v2', why: 'New plan' })).toEqual({
      text: 'Saved. History shows the change with your reason.',
    });
    expect(calls.map((c) => c.body.params)).toEqual([
      { name: 'read_doc', arguments: { doc_id: 'd1' } },
      { name: 'write_doc', arguments: { doc_id: 'd1', content: '# Plan v2', base: 'b-42', why: 'New plan' } },
    ]);
  });

  it('update stops before writing when the read has no base', async () => {
    replies(ok('Doc d1: Plan\nurl: https://almanac.io/w/a/d/d1\n'));
    await expect(run(updateDoc, { docId: 'd1', content: 'x', why: 'y' })).rejects.toThrow(/base/);
    expect(calls).toHaveLength(1);
  });

  it("a tool error becomes an error with Almanac's message", async () => {
    replies({ result: { isError: true, content: [{ type: 'text', text: 'Doc not found' }] } });
    await expect(run(searchDocs, { query: 'x' })).rejects.toThrow(/Doc not found/);
  });

  it('a JSON-RPC error becomes an error with its message', async () => {
    replies({ error: { code: -32602, message: 'Unknown tool: nope' } });
    await expect(run(searchDocs, { query: 'x' })).rejects.toThrow(/Unknown tool: nope/);
  });

  it('the connection checks the key with list_workspaces', async () => {
    replies(ok('almanac · Almanac (home)'));
    expect(await almanacAuth.validate!({ auth: ' alm_test ' } as any)).toEqual({ valid: true });
    expect(calls[0].authentication.token).toBe('alm_test');
    expect(calls[0].body.params).toEqual({ name: 'list_workspaces', arguments: {} });
  });

  it("a rejected key fails the connection check with Almanac's own words", async () => {
    // pieces-common's HttpError carries the reply as response.body.
    const rejected = Object.assign(new Error('{"response":{"status":401}}'), {
      response: { status: 401, body: { error: 'Make one in Settings, Your agents.' } },
    });
    vi.spyOn(httpClient, 'sendRequest').mockRejectedValue(rejected);
    expect(await almanacAuth.validate!({ auth: 'alm_bad' } as any)).toEqual({
      valid: false,
      error: 'Almanac did not accept this key: Make one in Settings, Your agents.',
    });
    await expect(run(searchDocs, { query: 'x' })).rejects.toThrow(/^Make one in Settings, Your agents\.$/);
  });

  it('the piece offers the three actions behind the key', () => {
    expect(almanac.displayName).toBe('Almanac');
    expect(almanac.auth).toBe(almanacAuth);
    expect(Object.keys(almanac.actions()).sort()).toEqual(['create_doc', 'search_docs', 'update_doc']);
  });
});
