import { createPiece } from '@activepieces/pieces-framework';
import { PieceCategory } from '@activepieces/shared';
import { almanacAuth } from './lib/auth';
import { createDoc } from './lib/actions/create-doc';
import { searchDocs } from './lib/actions/search-docs';
import { updateDoc } from './lib/actions/update-doc';

export const almanac = createPiece({
  displayName: 'Almanac',
  description: 'Shared docs for people and their AI agents.',
  logoUrl: 'https://raw.githubusercontent.com/nextcolabs/almanac-agent/main/assets/logo-400.png',
  categories: [PieceCategory.CONTENT_AND_FILES, PieceCategory.PRODUCTIVITY],
  authors: [],
  auth: almanacAuth,
  actions: [searchDocs, createDoc, updateDoc],
  triggers: [],
});
