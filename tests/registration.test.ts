import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { McpServer as McpServerV2 } from '@modelcontextprotocol/server';
import { Nuntly } from '@nuntly/sdk';
import { z } from 'zod/v4';
import { inputMap } from '../src/helpers';
import { MCP_VERSION, registerTools, SERVER_INSTRUCTIONS } from '../src/index';

const TOOL_COUNT = 104;
const key = { id: 'ak_1', shortToken: 'abc123', status: 'enabled', createdAt: '2026-10-21T00:00:00Z' };
const page = { data: [key], nextCursor: null };

function apiAnswering(body: unknown) {
  return new Nuntly({
    apiKey: 'test_key',
    baseUrl: 'https://api.test.com',
    retry: 'none',
    fetch: (async () => Response.json(body)) as typeof fetch,
  });
}

describe('the stdio server on @modelcontextprotocol/sdk 1.x', () => {
  let api: ReturnType<typeof Bun.serve>;
  beforeAll(() => {
    api = Bun.serve({ port: 0, fetch: () => Response.json(page) });
  });
  afterAll(() => api.stop(true));

  it('lists and calls the tools', async () => {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: ['src/server.ts'],
      cwd: resolve(import.meta.dir, '..'),
      env: { PATH: process.env.PATH ?? '', NUNTLY_API_KEY: 'test_key', NUNTLY_BASE_URL: api.url.origin },
      stderr: 'pipe',
    });
    const client = new Client({ name: 'test', version: '0.0.0' });
    await client.connect(transport);
    try {
      const { tools } = await client.listTools();
      expect(tools).toHaveLength(TOOL_COUNT);
      expect(tools.find((t) => t.name === 'create-domain')?.inputSchema.properties).toHaveProperty('name');

      const result = await client.callTool({ name: 'list-api-keys', arguments: {} });
      expect(result.isError).toBeFalsy();
      expect(result.structuredContent).toEqual(page);
    } finally {
      await client.close();
    }
  }, 30_000);
});

describe('registerTools', () => {
  it('registers every tool on a @modelcontextprotocol/server 2.x McpServer', async () => {
    const server = new McpServerV2(
      { name: 'nuntly-hosted-mcp', version: MCP_VERSION },
      { instructions: SERVER_INSTRUCTIONS },
    );
    registerTools(server, apiAnswering(page));
    const client = new Client({ name: 'test', version: '0.0.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    const { tools } = await client.listTools();
    expect(tools).toHaveLength(TOOL_COUNT);
    expect(client.getInstructions()).toBe(SERVER_INSTRUCTIONS);

    const result = await client.callTool({ name: 'list-api-keys', arguments: {} });
    expect(result.isError).toBeFalsy();
    expect(result.structuredContent).toEqual(page);
  });

  it('registers every tool on any object with a registerTool method', () => {
    const names: string[] = [];
    registerTools({ registerTool: (name: string) => names.push(name) }, apiAnswering(page));

    expect(names).toHaveLength(TOOL_COUNT);
    expect(new Set(names).size).toBe(TOOL_COUNT);
  });
});

describe('the package index', () => {
  it('exports the version and the server instructions', () => {
    expect(MCP_VERSION.length).toBeGreaterThan(0);
    expect(SERVER_INSTRUCTIONS).toContain('Nuntly is an email platform');
  });
});

describe('inputMap under zod 4', () => {
  // The MCP client sends JSON, so the server receives `__proto__` as an own key, like JSON.parse here.
  it('keeps a __proto__ key as an own key without changing the prototype', () => {
    const parsed = inputMap(z.string()).parse(JSON.parse('{"__proto__":"x","Plan":"pro"}'));

    expect(Object.hasOwn(parsed, '__proto__')).toBe(true);
    expect(Object.getPrototypeOf(parsed)).toBe(Object.prototype);
    expect(Object.entries(parsed).sort()).toEqual([
      ['Plan', 'pro'],
      ['__proto__', 'x'],
    ]);
  });

  it('still validates the other values of a map with a __proto__ key', () => {
    expect(inputMap(z.string()).safeParse(JSON.parse('{"__proto__":"x","Count":1}')).success).toBe(false);
  });

  it('advertises a plain object map', () => {
    const json = z.toJSONSchema(inputMap(z.string()), { io: 'input' });

    expect(json).toMatchObject({ type: 'object', additionalProperties: { type: 'string' } });
  });
});
