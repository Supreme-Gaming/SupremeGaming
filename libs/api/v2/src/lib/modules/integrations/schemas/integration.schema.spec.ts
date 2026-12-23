import { readFileSync } from 'fs';
import { createRequire } from 'module';
import { join } from 'path';

import * as ts from 'typescript';
import { Schema } from 'mongoose';

import { IntegrationSchema } from './integration.schema';

/**
 * Loads the schema with the isolated decorator metadata that `nx serve` emits.
 * Jest resolves `DonationIntegrationKey` to string literals; ts-loader does not.
 */
function loadSchemaWithServeDecoratorMetadata(): Schema {
  const filename = join(__dirname, 'integration.schema.ts');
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

  const compiledModule = { exports: {} as { IntegrationSchema: Schema } };
  const evaluate = new Function('require', 'module', 'exports', outputText);
  evaluate(isolatedRequire, compiledModule, compiledModule.exports);

  return compiledModule.exports.IntegrationSchema;
}

describe('Integration schema', () => {
  it('stores shop connection fields on the integrations collection', () => {
    expect(IntegrationSchema.get('collection')).toBe('integrations');
    expect(IntegrationSchema.get('timestamps')).toBe(true);
    expect(IntegrationSchema.path('key').options.unique).toBe(true);
    expect(IntegrationSchema.path('type')).toBeDefined();
    expect(IntegrationSchema.path('host')).toBeDefined();
    expect(IntegrationSchema.path('port')).toBeDefined();
    expect(IntegrationSchema.path('username')).toBeDefined();
    expect(IntegrationSchema.path('passwordEncrypted')).toBeDefined();
    expect(IntegrationSchema.path('database')).toBeDefined();
  });

  it('declares explicit string types for union key and type fields', () => {
    const serveSchema = loadSchemaWithServeDecoratorMetadata();

    expect(serveSchema.path('key').instance).toBe('String');
    expect(serveSchema.path('type').instance).toBe('String');
    expect(IntegrationSchema.path('key').instance).toBe('String');
    expect(IntegrationSchema.path('type').instance).toBe('String');
  });
});
