import { readFileSync } from 'fs';
import { createRequire } from 'module';
import { join } from 'path';

import * as ts from 'typescript';
import { Schema } from 'mongoose';

import { ConnectorSchema } from './connector.schema';

/**
 * Loads the schema with the isolated decorator metadata that `nx serve` emits.
 * Jest resolves `DonationConnectorKey` to string literals; ts-loader does not.
 */
function loadSchemaWithServeDecoratorMetadata(): Schema {
  const filename = join(__dirname, 'connector.schema.ts');
  const source = readFileSync(filename, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2021,
      emitDecoratorMetadata: true,
      experimentalDecorators: true,
      esModuleInterop: true,
    },
    fileName: filename,
  });

  const nodeRequire = createRequire(filename);
  const isolatedRequire = (id: string): unknown => {
    if (id === '@supremegaming/common/interfaces') {
      return {};
    }

    return nodeRequire(id);
  };

  const compiledModule = { exports: {} as { ConnectorSchema: Schema } };
  const evaluate = new Function('require', 'module', 'exports', outputText);
  evaluate(isolatedRequire, compiledModule, compiledModule.exports);

  return compiledModule.exports.ConnectorSchema;
}

describe('Connector schema', () => {
  it('stores shop connection fields on the connectors collection', () => {
    expect(ConnectorSchema.get('collection')).toBe('connectors');
    expect(ConnectorSchema.get('timestamps')).toBe(true);
    expect(ConnectorSchema.path('key').options.unique).toBe(true);
    expect(ConnectorSchema.path('type')).toBeDefined();
    expect(ConnectorSchema.path('host')).toBeDefined();
    expect(ConnectorSchema.path('port')).toBeDefined();
    expect(ConnectorSchema.path('username')).toBeDefined();
    expect(ConnectorSchema.path('secretCiphertext')).toBeDefined();
    expect(ConnectorSchema.path('database')).toBeDefined();
  });

  it('declares explicit string types for union key and type fields', () => {
    const serveSchema = loadSchemaWithServeDecoratorMetadata();

    expect(serveSchema.path('key').instance).toBe('String');
    expect(serveSchema.path('type').instance).toBe('String');
    expect(ConnectorSchema.path('key').instance).toBe('String');
    expect(ConnectorSchema.path('type').instance).toBe('String');
  });
});
