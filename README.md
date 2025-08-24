# AI Rules Converter

Cursor RulesとVSCode Custom Instructionsを相互変換するVSCode拡張機能です。

## 機能

- 🔄 **Cursor Rules → VSCode Custom Instructions変換**: `.mdc`ファイルを右クリックして変換
- 🔄 **VSCode Custom Instructions → Cursor Rules変換**: `.instructions.md`ファイルを右クリックして変換
- 🤖 **OpenAI APIによる自動変換**: 内容を適切に変換

## インストール

1. このリポジトリをクローン
2. 依存関係をインストール
   ```bash
   npm install
   ```
4. vsixファイルを作成
   ```bash
   npx vsce package
   ```
5. CursorあるいはVSCodeのコマンドパレットから「拡張機能：VSIXからのインストール」を選択
6. 5で作成したvsixファイルを選択する

## 使い方

### 初期設定

1. 拡張機能の設定でOpenAI API Keyを設定
   - VSCodeの設定を開く（Cmd/Ctrl + ,）
   - 「AI Rules Converter」を検索
   - API Keyを入力

### Cursor Rules → VSCode Custom Instructions

1. `.mdc`ファイルを右クリック
2. 「Convert to VSCode Custom Instructions」を選択
3. 変換されたファイルが`.github/instructions/`に作成される

### VSCode Custom Instructions → Cursor Rules

1. `.instructions.md`ファイルを右クリック
2. 「Convert to Cursor Rules」を選択
3. 変換されたファイルが`.cursor/rules/`に作成される

## ファイル形式

### Cursor Rules (`.mdc`)

```markdown
---
globs: *.ts",*.tsx  # Auto Attachedの場合
description: 説明  # Agent Requestedの場合
alwaysApply: true
---

ルール本文
```

### VSCode Custom Instructions (`.instructions.md`)

```markdown
---
applyTo: 'src/**/*.ts'
---

指示本文
```

## 開発

### ビルド

```bash
npm run compile
```