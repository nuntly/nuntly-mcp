import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type {
  CreateTemplateRequest,
  CreateTemplateVersionRequest,
  CursorPageParams,
  Nuntly,
  UpdateTemplateRequest,
} from '@nuntly/sdk';
import { z } from 'zod';
import { formatError, formatStructuredResult } from '../helpers.js';
import {
  contentOutcomeOutput,
  idResponseOutput,
  templateResponseOutput,
  templateVersionResponseOutput,
} from '../schemas.js';

export function registerTemplatesTools(server: McpServer, nuntly: Nuntly): void {
  // POST /templates
  server.registerTool(
    'create-template',
    {
      title: 'Create Template',
      description:
        'Creates a template for a broadcast or a transactional email, with a name and an optional alias. Write its content as versions, then publish one.',
      inputSchema: z
        .object({
          name: z.string().describe('A name for the template, shown only to your team.'),
          type: z.enum(['transactional', 'broadcast']).describe('What the template is sent as.').optional(),
          alias: z
            .string()
            .describe('A unique name within the organization, usable in place of the template id.')
            .optional(),
        })
        .strict(),
      outputSchema: templateResponseOutput(),
      annotations: { openWorldHint: true, destructiveHint: false },
    },
    async (args) => {
      try {
        const body = args;
        const result = await nuntly.templates.create(body as CreateTemplateRequest);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // POST /templates/{templateId}/versions
  server.registerTool(
    'create-template-version',
    {
      title: 'Create Template Version',
      description:
        'Writes new content for a template as a draft version: subject, HTML, optional text and the variables it uses. Publish it when it is ready.',
      inputSchema: z
        .object({
          templateId: z.string().describe('The templateId'),
          subject: z.string(),
          html: z.string(),
          text: z.string().describe('The plain-text body.').optional(),
          variables: z
            .array(
              z
                .object({
                  name: z.string().describe('The variable name, case-sensitive.'),
                  type: z.enum(['string', 'number', 'boolean']).describe('The variable type.'),
                  default: z
                    .union([z.string(), z.number(), z.boolean()])
                    .describe('Used when a broadcast sets no value.')
                    .optional(),
                })
                .strict(),
            )
            .describe('Variables the content may reference, at most 20. Immutable once created.')
            .optional(),
        })
        .strict(),
      outputSchema: templateVersionResponseOutput(),
      annotations: { openWorldHint: true, destructiveHint: false },
    },
    async (args) => {
      try {
        const templateId = String(args.templateId);
        const { templateId: _templateId, ...body } = args;
        const result = await nuntly.templates.versions.create(templateId, body as CreateTemplateVersionRequest);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // DELETE /templates/{templateId}
  server.registerTool(
    'delete-template',
    {
      title: 'Delete Template',
      description:
        'Deletes a template and all its versions. Refused once any broadcast, sent ones included, uses the template or one of its versions.',
      inputSchema: z
        .object({
          templateId: z.string().describe('The templateId'),
        })
        .strict(),
      outputSchema: idResponseOutput(),
      annotations: { openWorldHint: true, destructiveHint: true },
    },
    async (args) => {
      try {
        const templateId = String(args.templateId);
        const result = await nuntly.templates.delete(templateId);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // GET /templates/{templateId}/versions
  server.registerTool(
    'list-template-versions',
    {
      title: 'List Template Versions',
      description:
        'Lists the versions of a template, newest first, to compare drafts with the published version and see when each one was published.',
      inputSchema: z
        .object({
          templateId: z.string().describe('The templateId'),
          cursor: z.string().describe('Pagination cursor from a previous response').optional(),
          limit: z
            .number()
            .int()
            .min(1)
            .max(30)
            .describe('The maximum number of results to return, from 1 to 30. Defaults to 30.')
            .optional(),
        })
        .strict(),
      outputSchema: z
        .object({
          data: z.array(templateVersionResponseOutput()),
          nextCursor: z.string().nullable().optional(),
        })
        .passthrough(),
      annotations: { openWorldHint: true, readOnlyHint: true },
    },
    async (args) => {
      try {
        const templateId = String(args.templateId);
        const page = await nuntly.templates.versions.list(templateId, {
          cursor: args.cursor,
          limit: args.limit,
        } as CursorPageParams);
        return formatStructuredResult({ data: page.data, nextCursor: page.nextCursor });
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // GET /templates
  server.registerTool(
    'list-templates',
    {
      title: 'List Templates',
      description:
        'Lists the templates of your organization, newest first, with their name, type, alias and whether a version has been published yet.',
      inputSchema: z
        .object({
          cursor: z.string().describe('Pagination cursor from a previous response').optional(),
          limit: z
            .number()
            .int()
            .min(1)
            .max(30)
            .describe('The maximum number of results to return, from 1 to 30. Defaults to 30.')
            .optional(),
        })
        .strict(),
      outputSchema: z
        .object({
          data: z.array(templateResponseOutput()),
          nextCursor: z.string().nullable().optional(),
        })
        .passthrough(),
      annotations: { openWorldHint: true, readOnlyHint: true },
    },
    async (args) => {
      try {
        const page = await nuntly.templates.list({ cursor: args.cursor, limit: args.limit } as CursorPageParams);
        return formatStructuredResult({ data: page.data, nextCursor: page.nextCursor });
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // PATCH /templates/{templateId}/versions/{versionId}/publish
  server.registerTool(
    'publish-template-version',
    {
      title: 'Publish Template Version',
      description:
        'Publishes a draft version so new broadcasts and new sends of the template use it. Its content is checked first, and a version that fails is refused.',
      inputSchema: z
        .object({
          templateId: z.string().describe('The templateId'),
          versionId: z.string().describe('The versionId'),
        })
        .strict(),
      outputSchema: z
        .object({
          id: z.string().describe('The id of the template.'),
          templateVersionId: z.string().describe('The id of the version that was published.'),
        })
        .passthrough(),
      annotations: { openWorldHint: true, destructiveHint: false },
    },
    async (args) => {
      try {
        const templateId = String(args.templateId);
        const versionId = String(args.versionId);
        const result = await nuntly.templates.versions.publish(templateId, versionId);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // GET /templates/{templateId}
  server.registerTool(
    'retrieve-template',
    {
      title: 'Retrieve Template',
      description:
        'Retrieves a template with its name, its type, broadcast or transactional, its optional alias, and whether a version has been published yet.',
      inputSchema: z
        .object({
          templateId: z.string().describe('The templateId'),
        })
        .strict(),
      outputSchema: templateResponseOutput(),
      annotations: { openWorldHint: true, readOnlyHint: true },
    },
    async (args) => {
      try {
        const templateId = String(args.templateId);
        const result = await nuntly.templates.retrieve(templateId);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // GET /templates/{templateId}/versions/{versionId}
  server.registerTool(
    'retrieve-template-version',
    {
      title: 'Retrieve Template Version',
      description:
        'Retrieves a template version with its subject, its status, its variables and the date it was published. Download its HTML and text separately.',
      inputSchema: z
        .object({
          templateId: z.string().describe('The templateId'),
          versionId: z.string().describe('The versionId'),
        })
        .strict(),
      outputSchema: templateVersionResponseOutput(),
      annotations: { openWorldHint: true, readOnlyHint: true },
    },
    async (args) => {
      try {
        const templateId = String(args.templateId);
        const versionId = String(args.versionId);
        const result = await nuntly.templates.versions.retrieve(templateId, versionId);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // GET /templates/{templateId}/versions/{versionId}/content
  server.registerTool(
    'retrieve-template-version-content',
    {
      title: 'Retrieve Template Version Content',
      description:
        'Gives temporary links to download the HTML and text content of a template version, with the time each link expires or why it is missing.',
      inputSchema: z
        .object({
          templateId: z.string().describe('The templateId'),
          versionId: z.string().describe('The versionId'),
        })
        .strict(),
      outputSchema: z
        .object({
          html: contentOutcomeOutput(),
          text: contentOutcomeOutput(),
        })
        .passthrough(),
      annotations: { openWorldHint: true, readOnlyHint: true },
    },
    async (args) => {
      try {
        const templateId = String(args.templateId);
        const versionId = String(args.versionId);
        const result = await nuntly.templates.versions.content.retrieve(templateId, versionId);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // PATCH /templates/{templateId}
  server.registerTool(
    'update-template',
    {
      title: 'Update Template',
      description:
        'Renames a template, or sets, changes or removes the alias you use to send it. An alias already used by another template is refused.',
      inputSchema: z
        .object({
          templateId: z.string().describe('The templateId'),
          name: z.string().describe('A name for the template, shown only to your team.').optional(),
          alias: z.string().nullable().describe('Set to null to remove the alias.').optional(),
        })
        .strict(),
      outputSchema: idResponseOutput(),
      annotations: { openWorldHint: true, destructiveHint: false },
    },
    async (args) => {
      try {
        const templateId = String(args.templateId);
        const { templateId: _templateId, ...body } = args;
        const result = await nuntly.templates.update(templateId, body as UpdateTemplateRequest);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );
}
