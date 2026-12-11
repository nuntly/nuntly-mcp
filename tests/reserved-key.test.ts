import { describe, expect, it } from 'bun:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createMcpServer } from '../src/ai';

const refusal = {
  error: {
    status: 422,
    code: 'invalid_body',
    title: 'The body is invalid',
    details: "The field 'columnMapping.__proto__' is invalid or missing.",
  },
};

// The MCP client sends JSON, so the server receives `__proto__` as an own key, like JSON.parse here.
async function createImport(columnMapping: string) {
  const sent: string[] = [];
  const server = createMcpServer({
    apiKey: 'test_key',
    baseUrl: 'https://api.test.com',
    retry: 'none',
    fetch: (async (input: RequestInfo, init?: RequestInit) => {
      const body = await new Request(input, init).text();
      sent.push(body);
      const mapping = (JSON.parse(body) as { columnMapping: object }).columnMapping;
      return Object.hasOwn(mapping, '__proto__')
        ? Response.json(refusal, { status: 422 })
        : Response.json({ error: { status: 404, code: 'not_found', title: 'Not found' } }, { status: 404 });
    }) as typeof fetch,
  });
  const client = new Client({ name: 'test', version: '0.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  const result = await client.callTool({
    name: 'create-contact-import',
    arguments: { columnMapping: JSON.parse(columnMapping) },
  });
  const [content] = result.content as { type: string; text: string }[];
  return { sent, isError: result.isError, text: content?.text ?? '' };
}

describe('create-contact-import with a reserved __proto__ header', () => {
  it('advertises the column mapping, like every input map, as a plain object map', async () => {
    const server = createMcpServer({ apiKey: 'test_key', baseUrl: 'https://api.test.com' });
    const client = new Client({ name: 'test', version: '0.0.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
    const { tools } = await client.listTools();
    const tool = tools.find((t) => t.name === 'create-contact-import');
    const columnMapping = (tool?.inputSchema.properties as Record<string, Record<string, unknown>>).columnMapping;

    expect(columnMapping?.type).toBe('object');
    expect(columnMapping?.additionalProperties).toHaveProperty('anyOf');
    expect(tools.filter((t) => JSON.stringify(t.inputSchema).includes('"allOf"')).map((t) => t.name)).toEqual([]);
  });

  it('sends the __proto__ key to the API and returns its 422', async () => {
    const result = await createImport('{"__proto__":{"type":"email"},"Plan":{"type":"property","name":"plan"}}');

    expect(result.sent).toHaveLength(1);
    const mapping = (JSON.parse(result.sent[0] ?? '{}') as { columnMapping: object }).columnMapping;
    expect(Object.hasOwn(mapping, '__proto__')).toBe(true);
    expect(result.isError).toBe(true);
    expect(result.text).toContain('HTTP 422');
    expect(result.text).toContain('columnMapping.__proto__');
  });

  it('sends a mapping without that header unchanged', async () => {
    const mapping = { Email: { type: 'email' }, Plan: { type: 'property', name: 'plan' } };
    const result = await createImport(JSON.stringify(mapping));

    expect(result.sent).toHaveLength(1);
    expect((JSON.parse(result.sent[0] ?? '{}') as { columnMapping: object }).columnMapping).toEqual(mapping);
  });
});
