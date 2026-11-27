# Seenby for n8n

AI search visibility tracking in your n8n workflows with the [Seenby](https://seenbyapp.com) REST API: see how ChatGPT, Perplexity, Gemini, Google AI Mode and Google AI Overviews mention your brand, where you're missing, which competitors are named instead and which pages the answers cite. This community node sends ordinary HTTP resource requests and returns JSON responses. It does not connect to an MCP server or use JSON-RPC.

## Installation

Install `n8n-nodes-seenby` from **Settings → Community nodes** in your n8n instance. You can also install the npm package in a self-hosted n8n installation.

## Authentication

Create the **Seenby OAuth2 API** credential, select **Connect my account**, sign in to Seenby, and approve the listed permissions. Credentials use dynamic registration, OAuth authorization code flow, PKCE, expiring access tokens, and refresh tokens. The API resource is `https://seenbyapp.com/v1`; these tokens are separate from the Seenby MCP connector's tokens. Disconnect at any time from `https://seenbyapp.com/oauth/n8n/connections`.

## Resources and operations

Choose a **Resource**, then an **Operation**. Only operations and input fields for that resource are shown. Resources: Account, Brand, Question, Competitor, Website Check.

| Operation                  | HTTP request                            | What it does                                                                                                                                        |
| -------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account → Get              | `GET /v1/account`                       | Your plan and limits, answers used, and your tracked brands with their IDs.                                                                         |
| Brand → Get Report         | `GET /v1/brands/:brandId`               | Latest AI visibility: action list, visibility and position per engine, share of voice, trend, top cited domains and every question's latest result. |
| Brand → Get Cited Pages    | `GET /v1/brands/:brandId/sources`       | Pages the engines cited in the last 30 days, most cited first: your outreach list.                                                                  |
| Brand → Suggest Setup      | `POST /v1/suggestions`                  | Reads a website and suggests the brand name, category, buyer questions and competitors. Free; nothing is created.                                   |
| Brand → Create             | `POST /v1/brands`                       | Starts tracking a brand and runs it now. Uses answers from your plan's allowance (questions × engines).                                             |
| Brand → Run Now            | `POST /v1/brands/:brandId/runs`         | Asks every active question again now. Uses answers from your plan's allowance; once an hour per brand.                                              |
| Question → Get History     | `GET /v1/questions/:questionId/history` | Every stored answer for one question, per engine, newest first.                                                                                     |
| Question → Create          | `POST /v1/brands/:brandId/questions`    | Adds a buyer question to a brand.                                                                                                                   |
| Question → Pause or Resume | `PATCH /v1/questions/:questionId`       | Pauses or resumes a question; history is kept.                                                                                                      |
| Question → Delete          | `DELETE /v1/questions/:questionId`      | Deletes a question and its answer history.                                                                                                          |
| Competitor → Create        | `POST /v1/brands/:brandId/competitors`  | Tracks a competitor so share of voice compares against it.                                                                                          |
| Competitor → Delete        | `DELETE /v1/competitors/:competitorId`  | Stops tracking a competitor.                                                                                                                        |
| Website Check → Run        | `POST /v1/checks`                       | Asks ChatGPT three buyer questions about any website. Returns a check ID; answers take about a minute.                                              |
| Website Check → Get        | `GET /v1/checks/:checkId`               | The check's score, each answer with position and competitors, share of voice and sources.                                                           |

## Example

Read the visibility report of the brand you track.

1. Add a **Seenby** node with **Account → Get** and run it. The output is one item:

   ```json
   {
   	"email": "you@acme.com",
   	"plan": { "id": "growth", "name": "Growth", "brands": 3, "prompts": 60, "answers": 1300 },
   	"usage": { "answers": 412 },
   	"brands": [{ "id": "b_8k2m4q7x", "name": "Acme", "domain": "acme.com" }],
   	"upgrade": "https://seenbyapp.com/pricing/"
   }
   ```

2. Add a second **Seenby** node with **Brand → Get Report**. Set **Brand ID** to the first brand's `id`, either typed (`b_8k2m4q7x`) or as the expression `{{ $json.brands[0].id }}`, and run it. It sends `GET /v1/brands/b_8k2m4q7x` and returns the report:

   ```json
   {
   	"brand": {
   		"id": "b_8k2m4q7x",
   		"name": "Acme",
   		"domain": "acme.com",
   		"category": "invoicing software"
   	},
   	"visibility": 58,
   	"actions": {
   		"gaps": [
   			{
   				"promptId": "p_3n8v1c5z",
   				"text": "What are the best invoicing tools for freelancers?",
   				"engine": "chatgpt",
   				"position": null,
   				"instead": ["FreshBooks", "Wave"]
   			}
   		]
   	},
   	"by_engine": [
   		{
   			"engine": "chatgpt",
   			"label": "ChatGPT",
   			"answers": 7,
   			"mentioned": 4,
   			"score": 57,
   			"avgPosition": 2.3
   		}
   	],
   	"dashboard": "https://seenbyapp.com/app/?brand=b_8k2m4q7x"
   }
   ```

   (Trimmed: the full report also has `share_of_voice`, `trend`, `competitors`, `top_sources` and every question with its latest result per engine.)

Use a question `id` from `questions` in **Question → Get History** to see how one answer changed, or the brand ID in **Brand → Get Cited Pages** for the pages to get onto.

The package ships a full workflow in [`examples/weekly-visibility-report.json`](examples/weekly-visibility-report.json): every Monday → Account → Get → one item per brand → Brand → Get Report → Brand → Get Cited Pages. To import it, download the file, open a new workflow in n8n, choose **⋯ → Import from File** (or paste the JSON onto the canvas), then select your Seenby credential in each Seenby node. Add a Slack, email or Google Sheets node at the end to send the results where your team reads them.

## Workflow behavior

Each input item produces one linked output item with the API's JSON response. Plan limits and refused actions (allowance used, brand or question limit, a run started less than an hour ago, unknown ID) fail the item with Seenby's message; enable **Continue On Fail** to keep going. Optional list fields left empty are not sent, so Seenby applies its defaults (for example every engine on your plan). HTTP errors omit credentials and raw request headers. Requests use the fixed product API origin, encode resource identifiers, and do not follow redirects.

## Development and support

Run `npm ci --ignore-scripts`, `npm test`, and `npm run review` to build and validate the package with the n8n node CLI and community package scanner. Source and release automation: [seenbyapp/n8n-nodes-seenby](https://github.com/seenbyapp/n8n-nodes-seenby). Report node issues in [GitHub Issues](https://github.com/seenbyapp/n8n-nodes-seenby/issues).

Product: [Seenby](https://seenbyapp.com) · [API docs](https://seenbyapp.com/developers/) · [Privacy](https://seenbyapp.com/privacy/)

MIT license.
