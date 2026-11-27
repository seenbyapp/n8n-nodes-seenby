import type {
	IExecuteFunctions,
	INodeExecutionData,
	INodeProperties,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';
import { executeOperations, type Operation, type ResourceRoute } from './transport';
import operations from './operations.json';
import routes from './routes.json';

const show = (resource: string, operation: string) => ({
	show: {
		resource: [resource],
		operation: [operation],
	},
});

const text = (
	resource: string,
	operation: string,
	field: string,
	displayName: string,
	description: string,
	placeholder: string,
): INodeProperties => ({
	displayName,
	name: `${operation}__${field}`,
	type: 'string',
	default: '',
	required: true,
	placeholder,
	description,
	displayOptions: show(resource, operation),
});

const brandId = (resource: string, operation: string) =>
	text(
		resource,
		operation,
		'brandId',
		'Brand ID',
		'The brand ID (b_…) from Account → Get',
		'e.g. b_8k2m4q7x',
	);
const questionId = (operation: string) =>
	text(
		'question',
		operation,
		'questionId',
		'Question ID',
		'The question ID (p_…) from Brand → Get Report',
		'e.g. p_3n8v1c5z',
	);
const domain = (resource: string, operation: string) =>
	text(resource, operation, 'domain', 'Website', 'Website domain, e.g. acme.com', 'e.g. acme.com');

export class Seenby implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Seenby',
		name: 'seenby',
		icon: {
			light: 'file:seenby.svg',
			dark: 'file:seenby.svg',
		},
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
		description:
			'AI search visibility tracking: brand mentions in ChatGPT, Perplexity, Gemini and Google AI answers, with cited pages',
		defaults: {
			name: 'Seenby',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [
			{
				name: 'seenbyOAuth2Api',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Account', value: 'account' },
					{ name: 'Brand', value: 'brand' },
					{ name: 'Competitor', value: 'competitor' },
					{ name: 'Question', value: 'question' },
					{ name: 'Website Check', value: 'check' },
				],
				default: 'brand',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Get',
						value: 'get_account',
						description:
							'Read your plan and limits, answers used and your tracked brands with their IDs',
						action: 'Get your account in seenby',
					},
				],
				default: 'get_account',
				displayOptions: { show: { resource: ['account'] } },
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Create',
						value: 'create_brand',
						description:
							"Start tracking a brand and run it now. Uses answers from your plan's allowance (questions × engines).",
						action: 'Create a tracked brand in seenby',
					},
					{
						name: 'Get Cited Pages',
						value: 'list_cited_pages',
						description: "Pages the AI engines cited in this brand's answers over the last 30 days",
						action: 'Get cited pages for a brand in seenby',
					},
					{
						name: 'Get Report',
						value: 'get_brand_report',
						description:
							'Latest AI visibility: action list, visibility per engine, share of voice, trend and every question',
						action: 'Get a brand report in seenby',
					},
					{
						name: 'Run Now',
						value: 'run_brand_now',
						description:
							"Ask every active question again now. Uses answers from your plan's allowance; once an hour per brand.",
						action: 'Run a brand now in seenby',
					},
					{
						name: 'Suggest Setup',
						value: 'suggest_setup',
						description:
							'Read a website and suggest the brand name, category, buyer questions and competitors. Free.',
						action: 'Suggest a brand setup in seenby',
					},
				],
				default: 'get_brand_report',
				displayOptions: { show: { resource: ['brand'] } },
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Create',
						value: 'add_question',
						description: "Add a buyer question to a brand, within your plan's question limit",
						action: 'Create a question in seenby',
					},
					{
						name: 'Delete',
						value: 'delete_question',
						description: 'Delete a question and its answer history. This cannot be undone.',
						action: 'Delete a question in seenby',
					},
					{
						name: 'Get History',
						value: 'get_question_history',
						description: 'Every stored answer for one question, per engine, newest first',
						action: 'Get a question history in seenby',
					},
					{
						name: 'Pause or Resume',
						value: 'set_question_active',
						description: 'Pause or resume a question. Paused questions keep their history.',
						action: 'Pause or resume a question in seenby',
					},
				],
				default: 'get_question_history',
				displayOptions: { show: { resource: ['question'] } },
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Create',
						value: 'add_competitor',
						description: 'Track a competitor so share of voice compares against it',
						action: 'Create a competitor in seenby',
					},
					{
						name: 'Delete',
						value: 'remove_competitor',
						description: 'Stop tracking a competitor',
						action: 'Delete a competitor in seenby',
					},
				],
				default: 'add_competitor',
				displayOptions: { show: { resource: ['competitor'] } },
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Get',
						value: 'get_check',
						description: 'Read a website check: score, each answer, share of voice and sources',
						action: 'Get a website check in seenby',
					},
					{
						name: 'Run',
						value: 'check_website',
						description:
							'Ask ChatGPT three buyer questions about a website. Answers take about a minute.',
						action: 'Run a website check in seenby',
					},
				],
				default: 'check_website',
				displayOptions: { show: { resource: ['check'] } },
			},
			brandId('brand', 'get_brand_report'),
			brandId('brand', 'list_cited_pages'),
			brandId('brand', 'run_brand_now'),
			domain('brand', 'suggest_setup'),
			domain('brand', 'create_brand'),
			text(
				'brand',
				'create_brand',
				'name',
				'Brand Name',
				'Brand name as buyers know it',
				'e.g. Acme',
			),
			{
				displayName: 'Questions',
				name: 'create_brand__questions',
				type: 'json',
				default: '["What are the best invoicing tools for freelancers?"]',
				required: true,
				description:
					'Buyer questions to track, as a JSON array of strings. Do not include the brand name.',
				displayOptions: show('brand', 'create_brand'),
			},
			{
				displayName: 'Additional Fields',
				name: 'options_create_brand',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: show('brand', 'create_brand'),
				options: [
					{
						displayName: 'Aliases',
						name: 'aliases',
						type: 'json',
						default: '[]',
						description: 'Other names the brand goes by, as a JSON array of strings (up to 5)',
					},
					{
						displayName: 'Category',
						name: 'category',
						type: 'string',
						default: '',
						description: 'What it is, e.g. invoicing software',
					},
					{
						displayName: 'Competitors',
						name: 'competitors',
						type: 'json',
						default: '[{ "name": "", "domain": "" }]',
						description: 'Competitors to track, as a JSON array of objects with name and domain',
					},
					{
						displayName: 'Engines',
						name: 'engines',
						type: 'multiOptions',
						default: [],
						description: 'Engines to ask. Leave empty for every engine your plan includes.',
						options: [
							{ name: 'ChatGPT', value: 'chatgpt' },
							{ name: 'Gemini', value: 'gemini' },
							{ name: 'Google AI Mode', value: 'google_ai_mode' },
							{ name: 'Google AI Overviews', value: 'google_ai_overview' },
							{ name: 'Perplexity', value: 'perplexity' },
						],
					},
				],
			},
			questionId('get_question_history'),
			brandId('question', 'add_question'),
			text(
				'question',
				'add_question',
				'text',
				'Question',
				'The question, as a buyer would ask it',
				'e.g. What is the best project management tool for agencies?',
			),
			questionId('set_question_active'),
			{
				displayName: 'Active',
				name: 'set_question_active__active',
				type: 'boolean',
				default: true,
				required: true,
				description: 'Whether the question is asked in runs. Turn off to pause it.',
				displayOptions: show('question', 'set_question_active'),
			},
			questionId('delete_question'),
			brandId('competitor', 'add_competitor'),
			text(
				'competitor',
				'add_competitor',
				'name',
				'Competitor Name',
				'Competitor name',
				'e.g. Trello',
			),
			{
				displayName: 'Additional Fields',
				name: 'options_add_competitor',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: show('competitor', 'add_competitor'),
				options: [
					{
						displayName: 'Website',
						name: 'domain',
						type: 'string',
						default: '',
						description: "Competitor's website, e.g. trello.com",
					},
				],
			},
			text(
				'competitor',
				'remove_competitor',
				'competitorId',
				'Competitor ID',
				'The competitor ID (c_…) from Brand → Get Report',
				'e.g. c_5t2w9r1k',
			),
			domain('check', 'check_website'),
			{
				displayName: 'Additional Fields',
				name: 'options_check_website',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: show('check', 'check_website'),
				options: [
					{
						displayName: 'Brand Name',
						name: 'brand',
						type: 'string',
						default: '',
						description: "Brand name, if the site's own name is not right",
					},
					{
						displayName: 'Category',
						name: 'category',
						type: 'string',
						default: '',
						description: 'What it sells, e.g. invoicing software',
					},
				],
			},
			text(
				'check',
				'get_check',
				'checkId',
				'Check ID',
				'The check ID (k_…) from Website Check → Run',
				'e.g. k_7h3j9d2f',
			),
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		return executeOperations(
			this,
			'https://seenbyapp.com',
			'seenbyOAuth2Api',
			operations as unknown as Operation[],
			routes as Record<string, ResourceRoute>,
		);
	}
}
