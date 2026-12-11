import type { Nuntly } from '@nuntly/sdk';
import type { ToolServer } from './helpers.js';
import { registerAgentsTools } from './tools/agents.js';
import { registerApiKeysTools } from './tools/api-keys.js';
import { registerBroadcastsTools } from './tools/broadcasts.js';
import { registerContactPropertiesTools } from './tools/contact-properties.js';
import { registerContactsTools } from './tools/contacts.js';
import { registerDomainsTools } from './tools/domains.js';
import { registerEmailsTools } from './tools/emails.js';
import { registerInboxesTools } from './tools/inboxes.js';
import { registerMessagesTools } from './tools/messages.js';
import { registerNamespacesTools } from './tools/namespaces.js';
import { registerOrganizationsTools } from './tools/organizations.js';
import { registerSegmentMembershipsTools } from './tools/segment-memberships.js';
import { registerSegmentsTools } from './tools/segments.js';
import { registerTemplatesTools } from './tools/templates.js';
import { registerThreadsTools } from './tools/threads.js';
import { registerTopicMembershipsTools } from './tools/topic-memberships.js';
import { registerTopicsTools } from './tools/topics.js';
import { registerWebhooksTools } from './tools/webhooks.js';
import { registerWebhooksEventsTools } from './tools/webhooks-events.js';

/** An MCP server to register the tools on: `McpServer` from `@modelcontextprotocol/sdk` v1 or `@modelcontextprotocol/server` v2, or any object with its `registerTool` method. */
export interface ToolRegistrar {
  registerTool(name: string, config: never, cb: never): unknown;
}

export function registerTools(server: ToolRegistrar, nuntly: Nuntly): void {
  const tools = server as ToolServer;
  registerAgentsTools(tools, nuntly);
  registerApiKeysTools(tools, nuntly);
  registerBroadcastsTools(tools, nuntly);
  registerContactPropertiesTools(tools, nuntly);
  registerContactsTools(tools, nuntly);
  registerDomainsTools(tools, nuntly);
  registerEmailsTools(tools, nuntly);
  registerInboxesTools(tools, nuntly);
  registerMessagesTools(tools, nuntly);
  registerNamespacesTools(tools, nuntly);
  registerOrganizationsTools(tools, nuntly);
  registerSegmentMembershipsTools(tools, nuntly);
  registerSegmentsTools(tools, nuntly);
  registerTemplatesTools(tools, nuntly);
  registerThreadsTools(tools, nuntly);
  registerTopicMembershipsTools(tools, nuntly);
  registerTopicsTools(tools, nuntly);
  registerWebhooksTools(tools, nuntly);
  registerWebhooksEventsTools(tools, nuntly);
}
