import { createAction, Property } from '@activepieces/pieces-framework';
import { almanacAuth } from '../auth';
import { callTool } from '../common/client';

export const createDoc = createAction({
  auth: almanacAuth,
  name: 'create_doc',
  displayName: 'Create Doc',
  description: 'Create a doc in a folder, or in the Inbox without one.',
  audience: 'both',
  aiMetadata: { description: 'Create a new Almanac doc from markdown. Returns its id.', idempotent: false },
  props: {
    title: Property.ShortText({ displayName: 'Title', description: 'The doc title.', required: true }),
    content: Property.LongText({ displayName: 'Markdown', description: "The doc's text as markdown.", required: false }),
    folderId: Property.ShortText({ displayName: 'Folder ID', description: 'Leave empty for the Inbox.', required: false }),
  },
  async run({ auth, propsValue }) {
    const text = await callTool({
      apiKey: auth.secret_text,
      name: 'create_doc',
      args: { title: propsValue.title, content: propsValue.content, folder_id: propsValue.folderId },
    });
    const id = text.match(/Created doc (\S+?)\.?$/)?.[1];
    return { id, text };
  },
});
