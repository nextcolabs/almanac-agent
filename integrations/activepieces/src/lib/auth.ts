import { PieceAuth } from '@activepieces/pieces-framework';
import { callTool } from './common/client';

export const almanacAuth = PieceAuth.SecretText({
  displayName: 'Almanac Key',
  description:
    'In Almanac, open **Settings**, then **Your agents**, and make a key. It starts with `alm_` and acts as you, in every workspace you are in.',
  required: true,
  validate: async ({ auth }) => {
    try {
      await callTool({ apiKey: auth, name: 'list_workspaces', args: {} });
      return { valid: true };
    } catch (error) {
      return {
        valid: false,
        error: `Almanac did not accept this key: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  },
});
