import { createAction, Property } from '@activepieces/pieces-framework';
import { almanacAuth } from '../auth';
import { callTool } from '../common/client';

export const updateDoc = createAction({
  auth: almanacAuth,
  name: 'update_doc',
  displayName: 'Update Doc',
  description:
    "Replace a doc's markdown. Only what changed is merged, so people typing at the same time keep their words. Unless the workspace allows direct edits, it becomes a suggested edit a person accepts.",
  audience: 'both',
  aiMetadata: { description: "Replace an Almanac doc's markdown with a reason shown in its history.", idempotent: false },
  props: {
    docId: Property.ShortText({
      displayName: 'Doc ID',
      description: "The doc's id, from Search Docs or the end of the doc's Almanac url (`/d/<id>`).",
      required: true,
    }),
    content: Property.LongText({ displayName: 'Markdown', description: 'The whole doc as markdown.', required: true }),
    why: Property.ShortText({ displayName: 'Why', description: "A few words on the reason, shown in the doc's history.", required: true }),
  },
  async run({ auth, propsValue }) {
    const apiKey = auth.secret_text;
    // A write sends back the base of the latest read, so Almanac merges only this change.
    const read = await callTool({ apiKey, name: 'read_doc', args: { doc_id: propsValue.docId } });
    const base = read.match(/^base: (\S+)$/m)?.[1];
    if (!base) throw new Error(`Almanac returned no base for doc ${propsValue.docId}, so it can't be updated safely.`);
    const text = await callTool({
      apiKey,
      name: 'write_doc',
      args: { doc_id: propsValue.docId, content: propsValue.content, base, why: propsValue.why },
    });
    return { text };
  },
});
