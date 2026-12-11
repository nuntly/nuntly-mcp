import { describe, expect, it } from 'bun:test';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { Nuntly } from '@nuntly/sdk';
import type { AnyZodObject } from 'zod';
import { registerContactsTools } from '../src/tools/contacts';

function registeredOutputSchemas(): Record<string, AnyZodObject> {
  const schemas: Record<string, AnyZodObject> = {};
  const server = {
    registerTool: (name: string, config: { outputSchema: AnyZodObject }) => {
      schemas[name] = config.outputSchema;
    },
  } as unknown as McpServer;
  registerContactsTools(server, {} as Nuntly);
  return schemas;
}

// A new import, as the API returns it before its file arrives.
const pendingImport = {
  id: 'ctimp_01kabn43yqyxn2bx4ve84mczd3',
  status: 'awaiting_upload',
  failureReason: null,
  onConflict: 'upsert',
  format: 'csv',
  declaredFileSize: null,
  columnMapping: null,
  segments: [],
  topics: [],
  file: null,
  rows: { total: null, created: 0, updated: 0, skipped: 0, failed: 0 },
  unresolvedReferences: [],
  initiator: { type: 'api_key', id: 'apk_01kabn43yqyxn2bx4ve84mczd3' },
  consentConfirmedAt: null,
  processingStartedAt: null,
  finishedAt: null,
  createdAt: '2026-11-23T10:00:00.000Z',
  updatedAt: '2026-11-23T10:00:00.000Z',
};

describe('contact import tools output schema', () => {
  const schemas = registeredOutputSchemas();

  it('accepts an import whose file has not arrived', () => {
    expect(schemas['retrieve-contact-import']?.safeParse(pendingImport).success).toBe(true);
    expect(schemas['list-contact-imports']?.safeParse({ data: [pendingImport], nextCursor: null }).success).toBe(true);
    const created = {
      ...pendingImport,
      uploadUrl: 'https://example.com/upload',
      uploadFormFields: {},
      expiresAt: '2026-11-23T11:00:00.000Z',
    };
    expect(schemas['create-contact-import']?.safeParse(created).success).toBe(true);
  });
});
