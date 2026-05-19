// Desenvolvido por L. A. Leandro São José dos Campos- SP | Data: 19/05/2026

import * as path from 'path';
import * as fs from 'fs';
import Mocha from 'mocha';

export function run(): Promise<void> {
  const mocha = new Mocha({
    ui: 'tdd',
    color: true,
    timeout: 10000,
  });

  const testsRoot = path.resolve(__dirname, '.');

  const files = fs.readdirSync(testsRoot)
    .filter(f => f.endsWith('.test.js'))
    .map(f => path.resolve(testsRoot, f));

  files.forEach(f => mocha.addFile(f));

  return new Promise((resolve, reject) => {
    try {
      mocha.run((failures: number) => {
        if (failures > 0) {
          reject(new Error(`${failures} teste(s) falharam.`));
        } else {
          resolve();
        }
      });
    } catch (err) {
      reject(err);
    }
  });
}
