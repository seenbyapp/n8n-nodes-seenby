import type { ICredentialType, INodeProperties } from 'n8n-workflow';

export class SeenbyOAuth2Api implements ICredentialType {
	name = 'seenbyOAuth2Api';
	displayName = 'Seenby OAuth2 API';
	documentationUrl = 'https://github.com/seenbyapp/n8n-nodes-seenby#authentication';
	icon = { light: 'file:seenby.svg', dark: 'file:seenby.svg' } as const;
	extends = ['oAuth2Api'];
	properties: INodeProperties[] = [
		{
			displayName: 'Use Dynamic Client Registration',
			name: 'useDynamicClientRegistration',
			type: 'hidden',
			default: true,
		},
		{
			displayName: 'Server URL',
			name: 'serverUrl',
			type: 'hidden',
			default: 'https://seenbyapp.com/v1',
		},
		{
			displayName: 'Resource URL',
			name: 'resourceUrl',
			type: 'hidden',
			default: 'https://seenbyapp.com/v1',
		},
	];
}
