import { createAction, Property } from '@activepieces/pieces-framework';
import { almanacAuth } from '../auth';
import { callTool } from '../common/client';

export const searchDocs = createAction({
  auth: almanacAuth,
  name: 'search_docs',
  displayName: 'Search Docs',
  description: 'Find docs by words in their title or text, best match first: up to 10, each with its id, title, url, and a snippet.',
  audience: 'both',
  aiMetadata: { description: 'Search the Almanac docs the key can open. Read-only.', idempotent: true },
  props: {
    query: Property.ShortText({ displayName: 'Query', description: 'Words to look for.', required: true }),
  },
  async run({ auth, propsValue }) {
    const text = await callTool({ apiKey: auth.secret_text, name: 'search_docs', args: { query: propsValue.query } });
    return { text };
  },
});
