# Custom Snippets — Team Sharing

**Desenvolvido por L. A. Leandro — São José dos Campos, SP — 19/05/2026**

Extensão para Microsoft Visual Studio Code que permite cadastrar, organizar e injetar snippets de código personalizados diretamente no editor, com suporte completo para exportação e importação de blocos entre desenvolvedores de uma mesma equipe.

---

## Objetivo

Eliminar a repetição de código-fonte no dia a dia do desenvolvimento de software, oferecendo um mecanismo rápido e padronizado para que times de engenharia compartilhem blocos recorrentes — como boilerplates de funções, padrões arquiteturais, configurações de componentes, estruturas de teste e trechos utilitários — sem depender de arquivos de snippet globais do VS Code ou de soluções externas.

---

## Requisitos

### Requisitos Funcionais

| ID | Requisito | Prioridade |
|---|---|---|
| RF01 | O sistema deve permitir que o usuário selecione um trecho de código no editor e o salve como snippet personalizado. | Alta |
| RF02 | O usuário deve informar um nome e um prefixo de atalho para cada snippet salvo. | Alta |
| RF03 | O sistema deve exibir snippets como sugestões de autocompletar (Completion Items) quando o prefixo for digitado no editor. | Alta |
| RF04 | O sistema deve permitir listar todos os snippets salvos com prévia do conteúdo. | Média |
| RF05 | O sistema deve permitir deletar snippets individuais. | Média |
| RF06 | O sistema deve exportar todos os snippets para um arquivo JSON intercambiável. | Alta |
| RF07 | O sistema deve importar snippets de um arquivo JSON externo, mesclando com a coleção local. | Alta |
| RF08 | O sistema deve validar a estrutura do arquivo JSON durante a importação, rejeitando dados malformados. | Alta |
| RF09 | O sistema deve armazenar os snippets de forma persistente entre sessões do VS Code. | Alta |

### Requisitos Não Funcionais

| ID | Requisito | Prioridade |
|---|---|---|
| RNF01 | A interface deve ser nativa do VS Code (Command Palette, InputBox, QuickPick), sem webviews. | Alta |
| RNF02 | O autocompletar deve funcionar em qualquer linguagem suportada pelo editor. | Alta |
| RNF03 | O armazenamento deve utilizar o `ExtensionContext.globalState` para persistência embutida. | Alta |
| RNF04 | O tempo de resposta do autocompletar não deve exceder 200ms. | Média |
| RNF05 | A extensão não deve depender de serviços externos ou APIs remotas. | Alta |
| RNF06 | A extensão deve ser empacotável no formato `.vsix` para distribuição offline. | Média |

---

## Especificações Técnicas

### Arquitetura

A extensão segue o modelo de ativação sob demanda do VS Code. O ponto de entrada é o arquivo `extension.ts`, que registra os comandos e o provedor de autocompletar durante a ativação. A lógica de negócio (CRUD de snippets, importação e exportação) está encapsulada na classe `SnippetManager`, que recebe uma interface de armazenamento (`IStorage`) por injeção de dependência. O armazenamento concreto em produção é o `ExtensionContext.globalState`; nos testes, um `InMemoryStorage` substituto é utilizado.

### Fluxograma da Arquitetura

```
+-------------------+       +--------------------+       +------------------+
|  VS Code Editor   |       |   extension.ts     |       | SnippetManager   |
|                   |       |   (activate)       |       | (business logic) |
|  - activeEditor   |------>|                    |------>|                  |
|  - document       |       |  registerCommand() |       |  saveSnippet()   |
|  - selection      |       |  registerCompletion|       |  getSnippets()   |
|                   |       |    ItemProvider()   |       |  deleteSnippet() |
+-------------------+       +--------------------+       |  exportSnippets()|
         |                          |                    |  importSnippets()|
         |                          |                    +--------+---------+
         |   +------------------+   |                             |
         +-->| CompletionItem   |   |                             |
             | Provider         |   |                             |
             |                  |   |                             |
             |  on type: check  |   |                             |
             |  prefix -> show  |   |                             |
             |  suggestion      |   |                             |
             +------------------+   |                             |
                                    |              +--------------v--------+
                                    |              |   IStorage Interface  |
                                    +--------------|                      |
                                                   |  get() / update()     |
                                                   +------+----------+----+
                                                          |          |
                                              +-----------v-+  +----v-----------+
                                              | globalState |  | InMemoryStorage|
                                              | (produção)  |  | (testes)      |
                                              +-------------+  +----------------+

Fluxo de Dados (Salvar Snippet):
  1. Usuário seleciona texto no editor
  2. Ativa comando "Salvar Seleção como Snippet"
  3. extension.ts lê selection do activeEditor
  4. InputBox coleta nome e prefixo
  5. SnippetManager.saveSnippet() armazena via IStorage
  6. Dados persistem no globalState

Fluxo de Dados (Autocompletar):
  1. Usuário digita caracteres no editor
  2. CompletionItemProvider é invocado com documento e posição
  3. Verifica se o texto antes do cursor termina com algum prefixo
  4. Se sim, retorna CompletionItem com SnippetString
  5. VS Code exibe a sugestão; usuário confirma com Enter/Tab
```

### Fluxo de Importação

```
Arquivo JSON externo
       |
       v
  SnippetManager.importSnippets()
       |
       v
  Validação:
  1. JSON.parse()         -> rejeita se malformado
  2. Array.isArray()      -> rejeita se não for array
  3. Campos obrigatórios  -> rejeita se faltar name/prefix/body
  4. Tipos corretos       -> rejeita se não forem string
       |
       v
  Mesclagem com coleção local:
  - Se name já existe -> sobrescreve
  - Se name é novo    -> adiciona
       |
       v
  Atualização do globalState
```

---

## Stack e Tecnologias

### Stack Principal

| Camada | Tecnologia | Versão Mínima |
|---|---|---|
| Ambiente de Execução | VS Code Extension API | ^1.85.0 |
| Linguagem | TypeScript | ^5.3.0 |
| Compilador | tsc (TypeScript Compiler) | — |
| Formato de Distribuição | .vsix (via `vsce`) | — |

### Dependências de Desenvolvimento

| Pacote | Versão | Finalidade |
|---|---|---|
| `@types/mocha` | ^10.0.6 | Tipos TypeScript para Mocha |
| `@types/node` | ^20.10.0 | Tipos TypeScript para Node.js |
| `@types/vscode` | ^1.85.0 | Tipos TypeScript para API do VS Code |
| `@vscode/test-electron` | ^2.3.8 | Orquestrador de testes com VS Code headless |
| `mocha` | ^10.2.0 | Framework de testes |
| `typescript` | ^5.3.0 | Compilador TypeScript |

### API do VS Code Utilizada

| API | Finalidade |
|---|---|
| `vscode.commands.registerCommand` | Registro dos 5 comandos da extensão |
| `vscode.window.activeTextEditor` | Obter o editor ativo e o texto selecionado |
| `vscode.window.showInputBox` | Coleta de nome e prefixo do snippet |
| `vscode.window.showQuickPick` | Listagem e seleção de snippets |
| `vscode.window.showSaveDialog` | Diálogo para exportar arquivo JSON |
| `vscode.window.showOpenDialog` | Diálogo para importar arquivo JSON |
| `vscode.languages.registerCompletionItemProvider` | Provedor de autocompletar |
| `vscode.CompletionItem` / `vscode.SnippetString` | Item de autocompletar com suporte a placeholders |
| `vscode.ExtensionContext.globalState` | Armazenamento persistente de snippets |
| `vscode.window.showInformationMessage` | Notificações de sucesso |
| `vscode.window.showWarningMessage` | Notificações de aviso |
| `vscode.window.showErrorMessage` | Notificações de erro |

---

## Instalação

### Pré-requisitos

- Node.js >= 18.x
- npm >= 9.x
- VS Code >= 1.85.0

### Via Código-Fonte (desenvolvimento local)

```bash
# Clone o repositório
git clone https://github.com/L-A-Leandro/custom-snippets-team.git
cd custom-snippets-team

# Instale as dependências
npm install

# Compile o TypeScript
npm run compile

# Abra o VS Code na pasta do projeto
code .

# Pressione F5 para abrir uma nova janela com a extensão carregada
```

### Via VSIX (distribuição para equipe)

```bash
# Após clonar e instalar as dependências:
npm install
npm run compile

# Empacote a extensão
npx vsce package

# Será gerado o arquivo: custom-snippets-team-1.0.0.vsix

# Para instalar no VS Code:
# 1. Abra a paleta de comandos (Ctrl+Shift+P)
# 2. Escolha "Extensions: Install from VSIX..."
# 3. Selecione o arquivo .vsix gerado
```

---

## Manual do Usuário

### 1. Comandos Disponíveis

Todos os comandos são acessados via Command Palette (`Ctrl+Shift+P` ou `F1`).

| Comando | Descrição | Atalho Sugerido |
|---|---|---|
| `Custom Snippets: Salvar Seleção como Snippet` | Salva o trecho selecionado como snippet | — |
| `Custom Snippets: Listar Snippets Salvos` | Exibe todos os snippets cadastrados | — |
| `Custom Snippets: Deletar Snippet` | Remove um snippet específico | — |
| `Custom Snippets: Exportar Snippets para JSON` | Gera arquivo `snippets-time.json` | — |
| `Custom Snippets: Importar Snippets de JSON` | Importa snippets de um arquivo JSON | — |

### 2. Salvando um Snippet (Passo a Passo)

1. No editor, selecione com o mouse ou teclado o trecho de código que deseja reutilizar.
2. Pressione `Ctrl+Shift+P` para abrir a paleta de comandos.
3. Digite `Salvar Seleção como Snippet` e pressione `Enter`.
4. Uma caixa de texto será exibida solicitando o **nome do snippet**.
   - Exemplo: `Função HTTP Handler com validação`
5. Após confirmar, informe o **prefixo de atalho**.
   - Exemplo: `hdl`
6. Pronto. Uma mensagem de confirmação será exibida: *"Snippet 'Função HTTP Handler com validação' salvo com sucesso!"*

### 3. Usando o Autocompletar

1. Em qualquer arquivo aberto no editor, digite o prefixo definido (ex: `hdl`).
2. O VS Code exibirá automaticamente uma janela de sugestões com o nome do snippet e o ícone de snippet (ladrilho).
3. Pressione `Enter` ou `Tab` para confirmar.
4. O bloco de código completo será inserido na posição do cursor.

> **Nota:** Se as sugestões automáticas não aparecerem, pressione `Ctrl+Space` para forçar a abertura do autocompletar. Verifique também se a configuração `editor.quickSuggestions` está habilitada.

O provedor de autocompletar escuta em **todas as linguagens** (`{ pattern: '**' }`), portanto snippets de JavaScript podem ser usados em arquivos Python, HTML, TypeScript, etc.

### 4. Gerenciando Snippets

**Listar:** Execute `Custom Snippets: Listar Snippets Salvos`. Uma lista será exibida com nome, prefixo e prévia do conteúdo de cada snippet.

**Deletar:** Execute `Custom Snippets: Deletar Snippet`. Selecione o snippet desejado na lista e confirme a exclusão.

### 5. Compartilhando com a Equipe

**Exportar:**
1. Execute `Custom Snippets: Exportar Snippets para JSON`.
2. Escolha o local e o nome do arquivo (sugestão: `snippets-time.json`).
3. O arquivo será gerado com todos os snippets salvos.
4. Distribua o arquivo para sua equipe via Git, Slack, e-mail, drive compartilhado, etc.

**Importar:**
1. Receba o arquivo `snippets-time.json` de um colega ou faça o download do repositório de snippets do time.
2. Execute `Custom Snippets: Importar Snippets de JSON`.
3. Selecione o arquivo recebido.
4. Os snippets serão mesclados com sua coleção local:
   - Snippets com nomes novos serão adicionados.
   - Snippets com nomes já existentes serão sobrescritos pelos dados do arquivo importado.

### 6. Formato do Arquivo de Intercâmbio

```json
[
  {
    "name": "Função HTTP Handler",
    "prefix": "hdl",
    "body": "async function handler(req, res) {\n  try {\n    const data = await req.json();\n    res.status(200).json({ success: true });\n  } catch (error) {\n    res.status(500).json({ error: error.message });\n  }\n}"
  },
  {
    "name": "Describe/It (Jest)",
    "prefix": "desc",
    "body": "describe('${1:describe}', () => {\n  it('${2:should}', () => {\n    ${3}\n  });\n});"
  }
]
```

O campo `body` suporta a sintaxe de `SnippetString` do VS Code:
- `$1`, `$2`, `$3` — tab-stops para navegação sequencial
- `${1:placeholder}` — tab-stop com valor padrão
- `\n` — quebra de linha (JSON escape)

---

## Estrutura do Projeto

```
custom-snippets-team/
├── src/
│   ├── extension.ts              # Ponto de ativação, registro de comandos, CompletionItemProvider
│   ├── snippetManager.ts         # Classe SnippetManager: CRUD + import/export + interface IStorage
│   └── test/
│       ├── runTest.ts            # Script de inicialização dos testes (@vscode/test-electron)
│       └── suite/
│           ├── index.ts          # Runner Mocha com descoberta automática de testes
│           └── extension.test.ts # 12 casos de teste (CRUD + import/export + validação)
├── package.json                  # Manifesto da extensão (comandos, dependências, scripts)
├── tsconfig.json                 # Configuração do compilador TypeScript
├── .vscodeignore                 # Arquivos ignorados no empacotamento .vsix
├── .gitignore                    # Arquivos ignorados pelo Git
└── README.md                     # Documentação (este arquivo)
```

---

## Scripts

| Comando | Descrição |
|---|---|
| `npm run compile` | Compila TypeScript (`src/` -> `out/`) |
| `npm run watch` | Compila em modo watch |
| `npm test` | Executa a suíte de testes |

---

## Testes

### Executando os Testes

```bash
npm install
npm run compile
npm test
```

O comando `npm test` executa o script `src/test/runTest.ts`, que faz o seguinte:
1. Baixa uma instância portátil do VS Code (via `@vscode/test-electron`).
2. Inicializa o VS Code com a extensão carregada.
3. Executa os testes definidos em `src/test/suite/extension.test.ts` utilizando o framework Mocha.

### Casos de Teste (12 testes)

**Suite: SnippetManager**
| # | Teste | Descrição |
|---|---|---|
| 1 | deve iniciar com lista vazia | Verifica que `getSnippets()` retorna array vazio inicialmente |
| 2 | deve salvar e recuperar um snippet | Salva um snippet e confirma nome, prefixo e body |
| 3 | deve sobrescrever snippet com mesmo nome | Salva duas vezes o mesmo nome; verifica que o body foi atualizado |
| 4 | deve deletar um snippet por nome | Adiciona dois snippets, deleta um, confirma que apenas o outro permanece |
| 5 | deve persistir múltiplos snippets | Salva três snippets e verifica o total |

**Suite: SnippetManager - Import/Export**
| # | Teste | Descrição |
|---|---|---|
| 6 | deve exportar snippets para JSON válido | Exporta snippets e valida o JSON gerado |
| 7 | deve importar snippets de arquivo JSON válido | Importa um arquivo JSON bem formado |
| 8 | deve rejeitar JSON malformado | Arquivo com texto inválido dispara erro "JSON inválido" |
| 9 | deve rejeitar JSON que não seja array | Objeto JSON não-array dispara erro de formato |
| 10 | deve rejeitar snippet com campos faltando | Snippet sem campo `body` dispara erro de estrutura |
| 11 | deve rejeitar snippet com campos com tipo errado | Campo `body` numérico dispara erro de estrutura |
| 12 | deve mesclar snippets importados com os existentes | Importação sobrescreve duplicata e adiciona novo |

### Estratégia de Teste

Os testes utilizam `InMemoryStorage`, uma implementação simulada da interface `IStorage` que mantém os dados em memória. Isso elimina a dependência do `ExtensionContext.globalState` real, permitindo que os testes sejam rápidos, determinísticos e isolados entre si.

---

## Licença

MIT License

Copyright (c) 2026 L. A. Leandro

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

---

**Custom Snippets — Team Sharing** | Desenvolvido por L. A. Leandro | São José dos Campos, SP | 2026
