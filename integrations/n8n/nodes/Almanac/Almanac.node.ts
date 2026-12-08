import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

const MCP_URL = 'https://almanac.io/mcp';

type Operation = 'searchDocs' | 'readDoc' | 'createDoc' | 'writeDoc' | 'addComment';

// One place per operation: the MCP tool it calls and the node fields it sends.
const TOOLS: Record<Operation, { tool: string; fields: string[] }> = {
	searchDocs: { tool: 'search_docs', fields: ['query'] },
	readDoc: { tool: 'read_doc', fields: ['doc_id'] },
	createDoc: { tool: 'create_doc', fields: ['title', 'folder_id', 'content'] },
	writeDoc: { tool: 'write_doc', fields: ['doc_id', 'content', 'base', 'why'] },
	addComment: { tool: 'add_comment', fields: ['doc_id', 'body'] },
};

const field = (name: string, displayName: string, ops: Operation[], extra: object = {}) => ({
	displayName,
	name,
	type: 'string' as const,
	default: '',
	displayOptions: { show: { operation: ops } },
	...extra,
});

export class Almanac implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Almanac',
		name: 'almanac',
		icon: 'file:almanac.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: "Search, read, create, and comment on your team's Almanac docs",
		defaults: { name: 'Almanac' },
		inputs: ['main'],
		outputs: ['main'],
		credentials: [{ name: 'almanacApi', required: true }],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				default: 'searchDocs',
				options: [
					{ name: 'Add Comment', value: 'addComment', action: 'Comment on a doc' },
					{ name: 'Create Doc', value: 'createDoc', action: 'Create a doc' },
					{ name: 'Read Doc', value: 'readDoc', action: 'Read a doc' },
					{ name: 'Search Docs', value: 'searchDocs', action: 'Search docs' },
					{ name: 'Write Doc', value: 'writeDoc', action: 'Write a doc' },
				],
			},
			field('query', 'Query', ['searchDocs']),
			field('doc_id', 'Doc ID', ['readDoc', 'writeDoc', 'addComment']),
			field('title', 'Title', ['createDoc']),
			field('folder_id', 'Folder ID', ['createDoc'], { description: 'Leave empty for the Inbox' }),
			field('content', 'Markdown', ['createDoc', 'writeDoc'], { typeOptions: { rows: 6 } }),
			field('base', 'Base', ['writeDoc'], { description: 'The base from the Read Doc result' }),
			field('why', 'Why', ['writeDoc'], { description: 'A few words on the reason for the change' }),
			field('body', 'Comment', ['addComment'], { typeOptions: { rows: 3 } }),
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const out: INodeExecutionData[] = [];
		for (let i = 0; i < items.length; i++) {
			const operation = this.getNodeParameter('operation', i) as Operation;
			const { tool, fields } = TOOLS[operation];
			const args: IDataObject = {};
			for (const f of fields) {
				const v = this.getNodeParameter(f, i, '') as string;
				if (v !== '') args[f] = v;
			}
			const res = (await this.helpers.httpRequestWithAuthentication.call(this, 'almanacApi', {
				method: 'POST',
				url: MCP_URL,
				headers: { Accept: 'application/json, text/event-stream' },
				body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: args } },
				json: true,
			})) as IDataObject;
			if (res.error) {
				throw new NodeOperationError(this.getNode(), String((res.error as IDataObject).message), { itemIndex: i });
			}
			const result = res.result as { isError?: boolean; content?: { text?: string }[] };
			const text = (result.content ?? []).map((c) => c.text ?? '').join('\n');
			if (result.isError) throw new NodeOperationError(this.getNode(), text, { itemIndex: i });
			out.push({ json: { text }, pairedItem: i });
		}
		return [out];
	}
}
