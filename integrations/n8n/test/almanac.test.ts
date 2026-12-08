import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Almanac } from '../nodes/Almanac/Almanac.node';

function ctx(params: Record<string, string>, reply: object, calls: any[]) {
	return {
		getInputData: () => [{ json: {} }],
		getNodeParameter: (n: string, _i: number, d: string) => params[n] ?? d,
		getNode: () => ({ name: 'Almanac' }),
		helpers: {
			httpRequestWithAuthentication: async (_c: string, opts: any) => {
				calls.push(opts);
				return reply;
			},
		},
	} as any;
}

test('search sends a tools/call for search_docs and returns the text', async () => {
	const calls: any[] = [];
	const [[item]] = await new Almanac().execute.call(
		ctx({ operation: 'searchDocs', query: 'pricing' }, { result: { content: [{ text: 'Pricing doc' }] } }, calls),
	);
	assert.equal(calls[0].url, 'https://almanac.io/mcp');
	assert.deepEqual(calls[0].body.params, { name: 'search_docs', arguments: { query: 'pricing' } });
	assert.equal(item.json.text, 'Pricing doc');
});

test('write sends base and why, and skips empty fields', async () => {
	const calls: any[] = [];
	await new Almanac().execute.call(
		ctx({ operation: 'writeDoc', doc_id: 'd1', content: '# Hi', base: 'b1', why: '' }, { result: { content: [] } }, calls),
	);
	assert.deepEqual(calls[0].body.params.arguments, { doc_id: 'd1', content: '# Hi', base: 'b1' });
});

test('a tool error becomes a node error', async () => {
	await assert.rejects(
		new Almanac().execute.call(
			ctx({ operation: 'readDoc', doc_id: 'x' }, { result: { isError: true, content: [{ text: 'not found' }] } }, []),
		),
		/not found/,
	);
});
