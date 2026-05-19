// Desenvolvido por L. A. Leandro São José dos Campos- SP | Data: 19/05/2026

import * as path from 'path';
import { runTests } from '@vscode/test-electron';

async function main() {
  try {
    const extensionDevelopmentPath = path.resolve(__dirname, '../../');
    const extensionTestsPath = path.resolve(__dirname, './suite/index');
    await runTests({ extensionDevelopmentPath, extensionTestsPath });
  } catch (err) {
    console.error('Falha ao executar os testes:', err);
    process.exit(1);
  }
}

main();
