import { AuthenticationType, httpClient, HttpMethod } from '@activepieces/pieces-common';

type ToolReply = {
  result?: { content?: { text?: string }[]; isError?: boolean };
  error?: { message: string };
};

// Almanac's connector at https://almanac.io/mcp, called one MCP tool at a time, the same calls the Pipedream app and Make app make.
export async function callTool({
  apiKey,
  name,
  args,
}: {
  apiKey: string;
  name: string;
  args: Record<string, unknown>;
}): Promise<string> {
  const request = {
    method: HttpMethod.POST,
    url: 'https://almanac.io/mcp',
    headers: { Accept: 'application/json, text/event-stream' },
    authentication: { type: AuthenticationType.BEARER_TOKEN as const, token: apiKey.trim() },
    body: {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name,
        arguments: Object.fromEntries(Object.entries(args).filter(([, v]) => v !== undefined && v !== null && v !== '')),
      },
    },
  };
  const { body } = await httpClient.sendRequest<ToolReply>(request).catch((error: unknown) => {
    // A refused request (such as 401 for a bad key) carries Almanac's reason in the reply body.
    const reason = (error as { response?: { body?: { error?: unknown } } }).response?.body?.error;
    throw typeof reason === 'string' ? new Error(reason) : error;
  });
  if (body.error) throw new Error(body.error.message);
  const text = (body.result?.content ?? []).map((c) => c.text ?? '').join('\n');
  if (body.result?.isError) throw new Error(text);
  return text;
}
