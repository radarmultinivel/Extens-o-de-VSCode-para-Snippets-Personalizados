// Desenvolvido por L. A. Leandro São José dos Campos- SP | Data: 19/05/2026

import * as fs from 'fs';

export interface Snippet {
  name: string;
  prefix: string;
  body: string;
}

export interface IStorage {
  get<T>(key: string, defaultValue: T): T;
  update(key: string, value: unknown): Thenable<void>;
}

const STORAGE_KEY = 'customSnippets';

export class SnippetManager {
  constructor(private storage: IStorage) {}

  getSnippets(): Snippet[] {
    return this.storage.get<Snippet[]>(STORAGE_KEY, []);
  }

  async saveSnippet(name: string, prefix: string, body: string): Promise<void> {
    const snippets = this.getSnippets();
    const existing = snippets.findIndex(s => s.name === name);
    const entry: Snippet = { name, prefix, body };

    if (existing >= 0) {
      snippets[existing] = entry;
    } else {
      snippets.push(entry);
    }

    await this.storage.update(STORAGE_KEY, snippets);
  }

  deleteSnippet(name: string): void {
    const snippets = this.getSnippets().filter(s => s.name !== name);
    this.storage.update(STORAGE_KEY, snippets);
  }

  exportSnippets(filePath: string): void {
    const snippets = this.getSnippets();
    const data = JSON.stringify(snippets, null, 2);
    fs.writeFileSync(filePath, data, 'utf-8');
  }

  importSnippets(filePath: string): number {
    const raw = fs.readFileSync(filePath, 'utf-8');
    let imported: unknown[];

    try {
      imported = JSON.parse(raw);
    } catch {
      throw new Error('Arquivo JSON inválido.');
    }

    if (!Array.isArray(imported)) {
      throw new Error('Formato inválido: o arquivo deve conter um array de snippets.');
    }

    for (const s of imported) {
      const obj = s as Record<string, unknown>;
      if (
        !obj.name || !obj.prefix || !obj.body ||
        typeof obj.name !== 'string' ||
        typeof obj.prefix !== 'string' ||
        typeof obj.body !== 'string'
      ) {
        throw new Error(
          'Estrutura inválida: cada snippet deve conter "name", "prefix" e "body" como strings.'
        );
      }
    }

    const existing = this.getSnippets();
    for (const s of imported) {
      const entry = s as Snippet;
      const idx = existing.findIndex(e => e.name === entry.name);
      if (idx >= 0) {
        existing[idx] = entry;
      } else {
        existing.push(entry);
      }
    }

    this.storage.update(STORAGE_KEY, existing);
    return imported.length;
  }
}
