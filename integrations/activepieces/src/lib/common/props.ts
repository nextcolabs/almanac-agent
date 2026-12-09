import { Property } from '@activepieces/pieces-framework';

export const docIdProp = Property.ShortText({
  displayName: 'Doc ID',
  description: "The doc's id, from Search Docs or the end of the doc's Almanac url (`/d/<id>`).",
  required: true,
});
