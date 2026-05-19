// Desenvolvido por L. A. Leandro São José dos Campos- SP | Data: 19/05/2026

import * as vscode from 'vscode';
import { SnippetManager, Snippet } from './snippetManager';

const triggerChars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-';

function buildCompletionItems(snippets: Snippet[], document: vscode.TextDocument, position: vscode.Position): vscode.CompletionItem[] {
  const linePrefix = document.lineAt(position).text.slice(0, position.character);

  return snippets
    .filter(s => {
      if (!s.prefix) return false;
      return linePrefix.endsWith(s.prefix) || linePrefix.endsWith(s.prefix + ' ');
    })
    .map(s => {
      const item = new vscode.CompletionItem(s.name, vscode.CompletionItemKind.Snippet);
      item.insertText = new vscode.SnippetString(s.body);
      item.detail = `Custom Snippet: ${s.name}`;
      item.filterText = s.prefix;
      item.range = new vscode.Range(
        position.translate(0, -s.prefix.length),
        position
      );
      return item;
    });
}

export function activate(context: vscode.ExtensionContext) {
  const manager = new SnippetManager(context.globalState);

  const saveCmd = vscode.commands.registerCommand('customSnippets.saveSnippet', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showWarningMessage('Nenhum editor ativo. Selecione um trecho de código primeiro.');
      return;
    }

    const selection = editor.document.getText(editor.selection);
    if (!selection) {
      vscode.window.showWarningMessage('Nenhum texto selecionado. Selecione um trecho de código primeiro.');
      return;
    }

    const name = await vscode.window.showInputBox({
      prompt: 'Nome do snippet',
      placeHolder: 'Ex: Função HTTP Handler',
      validateInput: (value: string) => (value.trim() ? null : 'O nome não pode estar vazio.'),
    });
    if (!name) return;

    const prefix = await vscode.window.showInputBox({
      prompt: 'Prefixo de atalho (digite no editor para autocompletar)',
      placeHolder: 'Ex: hdl',
      validateInput: (value: string) => (value.trim() ? null : 'O prefixo não pode estar vazio.'),
    });
    if (!prefix) return;

    await manager.saveSnippet(name.trim(), prefix.trim(), selection);
    vscode.window.showInformationMessage(`Snippet "${name}" salvo com sucesso! Use o prefixo "${prefix}" para autocompletar.`);
  });

  const listCmd = vscode.commands.registerCommand('customSnippets.listSnippets', async () => {
    const snippets = manager.getSnippets();
    if (snippets.length === 0) {
      vscode.window.showInformationMessage('Nenhum snippet salvo ainda. Use o comando "Salvar Seleção como Snippet" para criar um.');
      return;
    }

    const items = snippets.map(s => ({
      label: s.name,
      detail: `Prefixo: ${s.prefix}`,
      description: s.body.length > 80 ? s.body.slice(0, 80) + '...' : s.body,
    }));

    await vscode.window.showQuickPick(items, {
      placeHolder: `${snippets.length} snippet(s) salvo(s). Selecione para ver detalhes.`,
      matchOnDetail: true,
    });
  });

  const deleteCmd = vscode.commands.registerCommand('customSnippets.deleteSnippet', async () => {
    const snippets = manager.getSnippets();
    if (snippets.length === 0) {
      vscode.window.showInformationMessage('Nenhum snippet para deletar.');
      return;
    }

    const pick = await vscode.window.showQuickPick(
      snippets.map(s => ({ label: s.name, detail: `Prefixo: ${s.prefix}` })),
      { placeHolder: 'Selecione o snippet para deletar' }
    );

    if (!pick) return;

    const confirm = await vscode.window.showQuickPick(['Sim, deletar', 'Cancelar'], {
      placeHolder: `Deletar o snippet "${pick.label}"? Esta ação não pode ser desfeita.`,
    });

    if (confirm === 'Sim, deletar') {
      manager.deleteSnippet(pick.label);
      vscode.window.showInformationMessage(`Snippet "${pick.label}" deletado.`);
    }
  });

  const exportCmd = vscode.commands.registerCommand('customSnippets.exportSnippets', async () => {
    const snippets = manager.getSnippets();
    if (snippets.length === 0) {
      vscode.window.showWarningMessage('Nenhum snippet para exportar.');
      return;
    }

    const uri = await vscode.window.showSaveDialog({
      filters: { JSON: ['json'] },
      defaultUri: vscode.Uri.file('snippets-time.json'),
    });

    if (!uri) return;

    try {
      manager.exportSnippets(uri.fsPath);
      vscode.window.showInformationMessage(`${snippets.length} snippets exportados para ${uri.fsPath}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro desconhecido';
      vscode.window.showErrorMessage(`Erro ao exportar: ${msg}`);
    }
  });

  const importCmd = vscode.commands.registerCommand('customSnippets.importSnippets', async () => {
    const uris = await vscode.window.showOpenDialog({
      canSelectMany: false,
      filters: { JSON: ['json'] },
      title: 'Selecione o arquivo JSON de snippets para importar',
    });

    if (!uris || uris.length === 0) return;

    try {
      const count = manager.importSnippets(uris[0].fsPath);
      vscode.window.showInformationMessage(`${count} snippets importados e mesclados com sucesso!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro desconhecido';
      vscode.window.showErrorMessage(`Erro ao importar: ${msg}`);
    }
  });

  const completionProvider = vscode.languages.registerCompletionItemProvider(
    { pattern: '**' },
    {
      provideCompletionItems(document, position) {
        const snippets = manager.getSnippets();
        if (snippets.length === 0) return undefined;
        return buildCompletionItems(snippets, document, position);
      },
    },
    ...triggerChars.split('')
  );

  context.subscriptions.push(
    saveCmd,
    listCmd,
    deleteCmd,
    exportCmd,
    importCmd,
    completionProvider
  );
}
