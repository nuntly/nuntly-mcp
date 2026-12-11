import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type {
  CreateContactImportRequest,
  CreateContactRequest,
  CursorPageParams,
  Nuntly,
  UpdateContactRequest,
} from '@nuntly/sdk';
import { z } from 'zod';
import { formatError, formatStructuredResult, inputMap } from '../helpers.js';
import {
  contactImportFailureReasonOutput,
  contactImportFileOutput,
  contactImportFormatOutput,
  contactImportInitiatorOutput,
  contactImportOnConflictOutput,
  contactImportResponseOutput,
  contactImportRowsOutput,
  contactImportSegmentOutput,
  contactImportStatusOutput,
  contactImportTopicOutput,
  contactResponseOutput,
  idResponseOutput,
  topicMembershipStateInput,
} from '../schemas.js';

export function registerContactsTools(server: McpServer, nuntly: Nuntly): void {
  // POST /contacts
  server.registerTool(
    'create-contact',
    {
      title: 'Create Contact',
      description:
        'Adds a contact to your audience from an email address, with optional property values to personalize your broadcasts. Each address is unique.',
      inputSchema: z
        .object({
          email: z.string().describe('The contact email address. Stored lowercased and trimmed.'),
          properties: inputMap(z.union([z.string(), z.number()]).nullable())
            .describe('Contact properties keyed by name. A null value means not supplied.')
            .optional(),
        })
        .strict(),
      outputSchema: contactResponseOutput(),
      annotations: { openWorldHint: true, destructiveHint: false },
    },
    async (args) => {
      try {
        const body = args;
        const result = await nuntly.contacts.create(body as CreateContactRequest);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // POST /contacts/imports
  server.registerTool(
    'create-contact-import',
    {
      title: 'Create Contact Import',
      description:
        'Starts a contact import from a CSV file and returns where to upload it. Post the upload form fields, then the file of up to 20 MB, before the link expires.',
      inputSchema: z
        .object({
          onConflict: z
            .enum(['upsert', 'skip'])
            .describe(
              'What to do with a row whose address matches an existing contact: update it (upsert) or leave it unchanged (skip). Defaults to upsert.',
            )
            .optional(),
          format: z.enum(['csv']).describe('The file format. Defaults to csv.').optional(),
          declaredFileSize: z
            .number()
            .describe(
              'The size of the file you will upload, in bytes, at most 20971520. The upload accepts no larger file.',
            )
            .optional(),
          columnMapping: inputMap(
            z.union([
              z.object({ type: z.enum(['email']) }).strict(),
              z.object({ type: z.enum(['unsubscribed']) }).strict(),
              z.object({ type: z.enum(['property']), name: z.string() }).strict(),
            ]),
          )
            .describe(
              'Maps a header of the file to its target. Headers are compared after removing surrounding whitespace, letter case significant. Exactly one header maps to the email. Unmapped columns are ignored.',
            )
            .optional(),
          segments: z
            .array(z.object({ id: z.string().describe('The id of a segment.') }).strict())
            .describe('Segments every imported contact is added to, at most 25. Duplicates are collapsed.')
            .optional(),
          topics: z
            .array(
              z
                .object({
                  id: z.string().describe('The id of a topic.'),
                  state: topicMembershipStateInput().describe('The subscribe/unsubscribe state.'),
                })
                .strict(),
            )
            .describe(
              'Topic states applied to every imported contact, at most 25. Identical entries are collapsed; a topic listed with two states is refused.',
            )
            .optional(),
        })
        .strict(),
      outputSchema: z
        .object({
          id: z.string().describe('The id of the contact import.'),
          status: contactImportStatusOutput().describe('The lifecycle state of the import.'),
          failureReason: contactImportFailureReasonOutput().nullable().describe('Why the import failed.'),
          onConflict: contactImportOnConflictOutput().describe(
            'What to do with a row whose address matches an existing contact: update it (upsert) or leave it unchanged (skip).',
          ),
          format: contactImportFormatOutput().describe('The file format.'),
          declaredFileSize: z
            .number()
            .nullable()
            .describe(
              'The size of the file you will upload, in bytes, at most 20971520. The upload accepts no larger file.',
            ),
          columnMapping: z
            .record(z.string(), z.unknown())
            .nullable()
            .describe(
              'Maps a header of the file to its target. Headers are compared after removing surrounding whitespace, letter case significant. Exactly one header maps to the email. Unmapped columns are ignored.',
            ),
          segments: z.array(contactImportSegmentOutput()),
          topics: z.array(contactImportTopicOutput()),
          file: contactImportFileOutput().nullable().describe('The received file. Null until processing starts.'),
          rows: contactImportRowsOutput(),
          unresolvedReferences: z
            .array(
              z.union([
                z.object({ type: z.enum(['segment']).or(z.string()), id: z.string() }).passthrough(),
                z.object({ type: z.enum(['topic']).or(z.string()), id: z.string() }).passthrough(),
                z.object({ type: z.enum(['property']).or(z.string()), name: z.string() }).passthrough(),
              ]),
            )
            .describe(
              'Requested segments, topics or properties that no longer existed while the import was processed. They were skipped.',
            ),
          initiator: contactImportInitiatorOutput().describe('Who created the import.'),
          consentConfirmedAt: z.string().nullable().describe('When consent for the imported contacts was confirmed.'),
          processingStartedAt: z.string().nullable().describe('When processing started.'),
          finishedAt: z.string().nullable().describe('When the import reached its final state.'),
          createdAt: z.string().describe('Date at which the object was created (ISO 8601 format)'),
          updatedAt: z.string().describe('Date at which the object was updated (ISO 8601 format)'),
          uploadUrl: z.string().describe('Where to post the file, as a multipart form.'),
          uploadFormFields: z
            .record(z.string(), z.unknown())
            .describe('Form fields to post before the file, unchanged. The file must be the last field.'),
          expiresAt: z.string().describe('After this time the upload is refused.'),
        })
        .passthrough(),
      annotations: { openWorldHint: true, destructiveHint: false },
    },
    async (args) => {
      try {
        const body = args;
        const result = await nuntly.contacts.imports.create(body as CreateContactImportRequest);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // DELETE /contacts/{contactId}
  server.registerTool(
    'delete-contact',
    {
      title: 'Delete Contact',
      description:
        'Removes a contact from your audience for good. Past broadcasts keep its address in their recipient list until your retention window ends.',
      inputSchema: z
        .object({
          contactId: z.string().describe('The contactId'),
        })
        .strict(),
      outputSchema: idResponseOutput(),
      annotations: { openWorldHint: true, destructiveHint: true },
    },
    async (args) => {
      try {
        const contactId = String(args.contactId);
        const result = await nuntly.contacts.delete(contactId);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // GET /contacts/imports
  server.registerTool(
    'list-contact-imports',
    {
      title: 'List Contact Imports',
      description:
        'Lists your contact imports, most recent first, with the status, the file and how many rows were added, updated, skipped or failed in each.',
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
          data: z.array(contactImportResponseOutput()),
          nextCursor: z.string().nullable().optional(),
        })
        .passthrough(),
      annotations: { openWorldHint: true, readOnlyHint: true },
    },
    async (args) => {
      try {
        const page = await nuntly.contacts.imports.list({ cursor: args.cursor, limit: args.limit } as CursorPageParams);
        return formatStructuredResult({ data: page.data, nextCursor: page.nextCursor });
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // GET /contacts
  server.registerTool(
    'list-contacts',
    {
      title: 'List Contacts',
      description:
        'Lists the contacts of your organization, newest first, with their email address and dates. Retrieve a contact to read its property values.',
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
          data: z.array(
            z
              .object({
                id: z.string().describe('The id of the contact.'),
                email: z.string().describe('The contact email address. Stored lowercased and trimmed.'),
                createdAt: z.string().describe('Date at which the object was created (ISO 8601 format)'),
                updatedAt: z.string().describe('Date at which the object was updated (ISO 8601 format)'),
              })
              .passthrough(),
          ),
          nextCursor: z.string().nullable().optional(),
        })
        .passthrough(),
      annotations: { openWorldHint: true, readOnlyHint: true },
    },
    async (args) => {
      try {
        const page = await nuntly.contacts.list({ cursor: args.cursor, limit: args.limit } as CursorPageParams);
        return formatStructuredResult({ data: page.data, nextCursor: page.nextCursor });
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // GET /contacts/{contactId}
  server.registerTool(
    'retrieve-contact',
    {
      title: 'Retrieve Contact',
      description:
        'Retrieves a contact with its email address, the dates it was added and last changed, and the property values used to personalize your broadcasts.',
      inputSchema: z
        .object({
          contactId: z.string().describe('The contactId'),
        })
        .strict(),
      outputSchema: contactResponseOutput(),
      annotations: { openWorldHint: true, readOnlyHint: true },
    },
    async (args) => {
      try {
        const contactId = String(args.contactId);
        const result = await nuntly.contacts.retrieve(contactId);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // GET /contacts/imports/{importId}
  server.registerTool(
    'retrieve-contact-import',
    {
      title: 'Retrieve Contact Import',
      description:
        'Retrieves a contact import to follow its progress: its status, its file, and how many rows were added, updated, skipped or failed.',
      inputSchema: z
        .object({
          importId: z.string().describe('The importId'),
        })
        .strict(),
      outputSchema: contactImportResponseOutput(),
      annotations: { openWorldHint: true, readOnlyHint: true },
    },
    async (args) => {
      try {
        const importId = String(args.importId);
        const result = await nuntly.contacts.imports.retrieve(importId);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );

  // PATCH /contacts/{contactId}
  server.registerTool(
    'update-contact',
    {
      title: 'Update Contact',
      description:
        'Changes the property values of a contact, or removes one with a null value. The email address of a contact cannot change after it is added.',
      inputSchema: z
        .object({
          contactId: z.string().describe('The contactId'),
          email: z
            .string()
            .describe(
              "The contact's current address, in any letter case. The address cannot be changed: a different address is refused with the error code contact_email_immutable.",
            )
            .optional(),
          properties: inputMap(z.union([z.string(), z.number()]).nullable())
            .describe('Contact properties keyed by name, matched exactly. A null value removes the property.')
            .optional(),
        })
        .strict(),
      outputSchema: idResponseOutput(),
      annotations: { openWorldHint: true, destructiveHint: false },
    },
    async (args) => {
      try {
        const contactId = String(args.contactId);
        const { contactId: _contactId, ...body } = args;
        const result = await nuntly.contacts.update(contactId, body as UpdateContactRequest);
        return formatStructuredResult(result);
      } catch (error) {
        return formatError(error);
      }
    },
  );
}
