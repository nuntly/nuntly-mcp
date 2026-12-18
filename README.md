# @nuntly/sdk-mcp

[![npm version](https://img.shields.io/npm/v/@nuntly/sdk-mcp.svg)](https://www.npmjs.com/package/@nuntly/sdk-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/nuntly/nuntly-mcp/blob/main/LICENSE)

MCP server for [Nuntly](https://nuntly.com), the developer-first email platform. Exposes tools for sending emails, managing domains, webhooks, inboxes, and more.

[Documentation](https://nuntly.com/docs) | [SDK Reference](https://github.com/nuntly/nuntly-sdk-typescript/blob/main/api.md) | [Get your API key](https://nuntly.com/auth/sign-up)

## Table of contents

- [Requirements](#requirements)
- [Setup](#setup)
- [Environment variables](#environment-variables)
- [Programmatic usage](#programmatic-usage)
- [Tools](#tools)
- [FAQ](#faq)
- [Upgrading](#upgrading)
- [Semantic versioning](#semantic-versioning)
- [Previous versions](#previous-versions)
- [Contributing](#contributing)
- [License](#license)

## Requirements

- Node.js 20 or later (or Bun)
- A Nuntly API key from [https://nuntly.com/auth/sign-up](https://nuntly.com/auth/sign-up)
- An MCP-aware client: Claude Desktop, Claude Code, Cursor, Continue, or any custom integration based on the Model Context Protocol

## Setup

Your MCP client starts the server with `npx -y @nuntly/sdk-mcp@2` and passes your API key in `NUNTLY_API_KEY`.

To connect Claude Code, Cursor, VS Code or another client, from a one-line prompt or by hand, follow [Use Nuntly from an AI agent](https://nuntly.com/docs/guides/ai-agents), which links a page for each client. Each setup keeps your API key out of the files you commit.

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NUNTLY_API_KEY` | Yes | Your Nuntly API key |
| `NUNTLY_BASE_URL` | No | Custom API base URL (default: `https://api.nuntly.com`) |

## Programmatic usage

The 2.x line builds its tool schemas with zod v4. `registerTools` accepts an `McpServer` from `@modelcontextprotocol/sdk` v1, as before, or from `@modelcontextprotocol/server` v2; `createMcpServer` returns a v1 `McpServer`. Running the stdio server (`npx -y @nuntly/sdk-mcp@2`) is not affected.

`registerTools` takes your `Nuntly` client: your project needs a single copy of `@nuntly/sdk` that satisfies this package's dependency on it: the same version for a prerelease, this version or a later 2.x for a release. Check with `npm ls @nuntly/sdk` or your package manager's equivalent; `npm dedupe` merges duplicate copies.

### Embed the server

`createMcpServer` returns a fully-configured `McpServer` (all tools registered); connect it to any transport yourself.

```typescript
import { createMcpServer } from '@nuntly/sdk-mcp/ai';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

const server = createMcpServer({ apiKey: process.env.NUNTLY_API_KEY });
await server.connect(new StdioServerTransport());
```

### Custom integration

```typescript
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { Nuntly } from '@nuntly/sdk';
import { registerTools } from '@nuntly/sdk-mcp';

const server = new McpServer({ name: 'my-server', version: '1.0.0' });
const nuntly = new Nuntly({ apiKey: process.env.NUNTLY_API_KEY });
registerTools(server, nuntly);
```

## Tools

Tools available:

**Agents**: `retrieve-agent-memory`, `upsert-agent-memory`

**API Keys**: `create-api-key`, `delete-api-key`, `list-api-keys`, `retrieve-api-key`, `update-api-key`

**Broadcasts**: `create-broadcast`, `delete-broadcast`, `list-broadcast-recipients`, `list-broadcasts`, `retrieve-broadcast`, `send-broadcast`, `update-broadcast`

**Contact Properties**: `create-contact-property`, `delete-contact-property`, `list-contact-properties`, `retrieve-contact-property`, `update-contact-property`

**Contacts**: `create-contact`, `create-contact-import`, `delete-contact`, `list-contact-imports`, `list-contacts`, `retrieve-contact`, `retrieve-contact-import`, `update-contact`

**Domains**: `create-domain`, `delete-domain`, `list-domains`, `retrieve-domain`, `update-domain`

**Emails**: `cancel-email`, `list-email-events`, `list-emails`, `retrieve-email`, `retrieve-email-bulk`, `retrieve-email-content`, `retrieve-email-stats`, `send-email`, `send-email-bulk`

**Inboxes**: `create-inbox`, `delete-inbox`, `list-inboxes`, `retrieve-inbox`, `send-inbox-message`, `update-inbox`

**Messages**: `forward-message`, `list-message-attachments`, `list-messages`, `reply-message`, `retrieve-message`, `retrieve-message-attachment`, `retrieve-message-content`, `update-message`

**Namespaces**: `create-namespace`, `delete-namespace`, `list-namespace-inboxes`, `list-namespaces`, `retrieve-namespace`, `update-namespace`

**Organizations**: `list-organizations`, `retrieve-organization`, `retrieve-organization-usage`

**Segment memberships**: `add-contact-segment`, `list-contact-segments`, `list-segment-members`, `remove-contact-segment`, `retrieve-contact-segment`

**Segments**: `create-segment`, `delete-segment`, `list-segments`, `retrieve-segment`, `update-segment`

**Templates**: `create-template`, `create-template-version`, `delete-template`, `list-template-versions`, `list-templates`, `publish-template-version`, `render-template`, `retrieve-template`, `retrieve-template-version`, `retrieve-template-version-content`, `update-template`

**Threads**: `list-inbox-threads`, `list-thread-messages`, `retrieve-thread`, `update-thread`

**Topic memberships**: `list-contact-topics`, `list-topic-memberships`, `update-contact-topic`

**Topics**: `create-topic`, `delete-topic`, `list-topics`, `retrieve-topic`, `update-topic`

**Webhooks**: `create-webhook`, `delete-webhook`, `list-webhooks`, `retrieve-webhook`, `update-webhook`

**Webhooks Events**: `list-webhook-event-deliveries`, `list-webhook-events`, `replay-webhook-event`

## FAQ

**Does this require Node.js or Bun?**
Either. The published package runs on Node.js 20+ via `npx -y @nuntly/sdk-mcp@2` and on Bun via `bunx @nuntly/sdk-mcp@2`. Most MCP clients spawn `npx` directly.

**Do I need an LLM provider account?**
No. The MCP server only talks to the Nuntly API. The LLM client (Claude Desktop, Cursor, etc.) handles its own provider authentication.

**How do I report a bug or request a tool?**
Open an issue at [github.com/nuntly/nuntly-mcp/issues](https://github.com/nuntly/nuntly-mcp/issues).

## Upgrading

Upgrading from 1.x? See [MIGRATION.md](https://github.com/nuntly/nuntly-mcp/blob/main/MIGRATION.md).

## Semantic versioning

This package follows [Semantic Versioning 2.0](https://semver.org). The published version tracks the underlying Nuntly SDK version closely. New tools and tool argument additions are minor bumps; tool removals or argument breaking changes are major bumps.

## Previous versions

Versions `1.x` and `0.x` remain installable from npm via `npm install @nuntly/sdk-mcp@1` or `npm install @nuntly/sdk-mcp@0`.

## Contributing

Issues, bug reports, and feature requests are welcome at [github.com/nuntly/nuntly-mcp/issues](https://github.com/nuntly/nuntly-mcp/issues).

## Troubleshooting

**Server does not appear in the Claude Desktop tools list**
Validate the JSON syntax of `claude_desktop_config.json` (a trailing comma silently breaks the whole file), fully quit and restart Claude Desktop, and confirm the `command` path resolves on your `$PATH` (try running it from a terminal first).

**`NUNTLY_API_KEY missing` at startup**
Grab a key from [nuntly.com](https://nuntly.com) and set it as shown in the setup guide for [Claude Code](https://nuntly.com/docs/guides/ai-agents-claude-code), [Cursor](https://nuntly.com/docs/guides/ai-agents-cursor), [VS Code](https://nuntly.com/docs/guides/ai-agents-vscode), [Codex](https://nuntly.com/docs/guides/ai-agents-codex) or [Gemini CLI](https://nuntly.com/docs/guides/ai-agents-gemini-cli). The server reads the variable from the spawned process environment, not from your shell.

**Tool returns `isError: true`**
The text `content` block holds the HTTP status, the error message, the API error `code`, its `details` when the API sent any, and the request id. Use the request id when contacting support. A 401 means the API key is missing, revoked, or scoped to a different organization.

**`command not found: npx`**
Install Node.js 20 or later from [nodejs.org](https://nodejs.org). `npx` ships with Node and is what your MCP client runs to start the server.

## License

MIT. See [LICENSE](https://github.com/nuntly/nuntly-mcp/blob/main/LICENSE).
