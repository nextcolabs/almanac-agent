import type { IAuthenticateGeneric, ICredentialType, INodeProperties } from 'n8n-workflow';

export class AlmanacApi implements ICredentialType {
	name = 'almanacApi';
	displayName = 'Almanac API';
	documentationUrl = 'https://almanac.io/docs/claude/';
	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			description: 'Make a key in Almanac under Settings, Your agents. It starts with alm_.',
		},
	];
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: { headers: { Authorization: '=Bearer {{$credentials.apiKey}}' } },
	};
}
