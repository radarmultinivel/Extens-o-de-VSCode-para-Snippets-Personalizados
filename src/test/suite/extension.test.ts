// Desenvolvido por L. A. Leandro São José dos Campos- SP | Data: 19/05/2026

import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import { SnippetManager, IStorage } from '../../snippetManager';

class InMemoryStorage implements IStorage {
  private store = new Map<string, unknown>();

  get<T>(key: string, defaultValue: T): T {
    return (this.store.get(key) as T) ?? defaultValue;
  }

  update(key: string, value: unknown): Thenable<void> {
    this.store.set(key, value);
    return Promise.resolve();
  }
}

suite('SnippetManager', () => {
  let manager: SnippetManager;
  let storage: InMemoryStorage;

  setup(() => {
    storage = new InMemoryStorage();
    manager = new SnippetManager(storage);
  });

  test('deve iniciar com lista vazia', () => {
    assert.strictEqual(manager.getSnippets().length, 0);
  });

  test('deve salvar e recuperar um snippet', async () => {
    await manager.saveSnippet('HTTP Handler', 'hdl', 'app.get("/", (req, res) => {})');
    const snippets = manager.getSnippets();
    assert.strictEqual(snippets.length, 1);
    assert.strictEqual(snippets[0].name, 'HTTP Handler');
    assert.strictEqual(snippets[0].prefix, 'hdl');
    assert.strictEqual(snippets[0].body, 'app.get("/", (req, res) => {})');
  });

  test('deve sobrescrever snippet com mesmo nome', async () => {
    await manager.saveSnippet('Foo', 'f', 'versao 1');
    await manager.saveSnippet('Foo', 'f', 'versao 2');
    const snippets = manager.getSnippets();
    assert.strictEqual(snippets.length, 1);
    assert.strictEqual(snippets[0].body, 'versao 2');
  });

  test('deve deletar um snippet por nome', async () => {
    await manager.saveSnippet('A', 'a', 'body a');
    await manager.saveSnippet('B', 'b', 'body b');
    manager.deleteSnippet('A');
    const snippets = manager.getSnippets();
    assert.strictEqual(snippets.length, 1);
    assert.strictEqual(snippets[0].name, 'B');
  });

  test('deve persistir multiplos snippets', async () => {
    await manager.saveSnippet('Snippet 1', 's1', 'body1');
    await manager.saveSnippet('Snippet 2', 's2', 'body2');
    await manager.saveSnippet('Snippet 3', 's3', 'body3');
    assert.strictEqual(manager.getSnippets().length, 3);
  });
});

suite('SnippetManager - Import/Export', () => {
  let manager: SnippetManager;
  let storage: InMemoryStorage;
  const testFile = path.resolve(__dirname, '__test_snippets_import.json');

  setup(() => {
    storage = new InMemoryStorage();
    manager = new SnippetManager(storage);
    if (fs.existsSync(testFile)) {
      fs.unlinkSync(testFile);
    }
  });

  teardown(() => {
    if (fs.existsSync(testFile)) {
      fs.unlinkSync(testFile);
    }
  });

  test('deve exportar snippets para JSON valido', () => {
    const snippets = [
      { name: 'A', prefix: 'a', body: 'body a' },
      { name: 'B', prefix: 'b', body: 'body b' },
    ];

    storage.update('customSnippets', snippets);
    manager.exportSnippets(testFile);

    const raw = fs.readFileSync(testFile, 'utf-8');
    const parsed = JSON.parse(raw);
    assert.ok(Array.isArray(parsed));
    assert.strictEqual(parsed.length, 2);
    assert.strictEqual(parsed[0].name, 'A');
  });

  test('deve importar snippets de arquivo JSON valido', () => {
    fs.writeFileSync(testFile, JSON.stringify([
      { name: 'Imported', prefix: 'imp', body: 'console.log("imported");' },
    ]), 'utf-8');

    const count = manager.importSnippets(testFile);
    assert.strictEqual(count, 1);
    assert.strictEqual(manager.getSnippets()[0].name, 'Imported');
  });

  test('deve rejeitar JSON malformado', () => {
    fs.writeFileSync(testFile, 'not-json', 'utf-8');
    assert.throws(() => manager.importSnippets(testFile), /JSON inválido/);
  });

  test('deve rejeitar JSON que nao seja array', () => {
    fs.writeFileSync(testFile, JSON.stringify({ name: 'foo', prefix: 'f', body: 'bar' }), 'utf-8');
    assert.throws(() => manager.importSnippets(testFile), /array/);
  });

  test('deve rejeitar snippet com campos faltando', () => {
    fs.writeFileSync(testFile, JSON.stringify([
      { name: 'Incomplete', prefix: 'inc' },
    ]), 'utf-8');
    assert.throws(() => manager.importSnippets(testFile), /Estrutura inválida/);
  });

  test('deve rejeitar snippet com campos com tipo errado', () => {
    fs.writeFileSync(testFile, JSON.stringify([
      { name: 'Bad', prefix: 'b', body: 123 },
    ]), 'utf-8');
    assert.throws(() => manager.importSnippets(testFile), /Estrutura inválida/);
  });

  test('deve mesclar snippets importados com os existentes', async () => {
    await manager.saveSnippet('Existing', 'e', 'console.log("existente");');

    fs.writeFileSync(testFile, JSON.stringify([
      { name: 'Existing', prefix: 'e', body: 'console.log("atualizado");' },
      { name: 'New', prefix: 'n', body: 'console.log("novo");' },
    ]), 'utf-8');

    const count = manager.importSnippets(testFile);
    assert.strictEqual(count, 2);

    const snippets = manager.getSnippets();
    assert.strictEqual(snippets.length, 2);
    assert.strictEqual(
      snippets.find(s => s.name === 'Existing')!.body,
      'console.log("atualizado");'
    );
  });
});
