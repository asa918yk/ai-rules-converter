import OpenAI from 'openai';
import matter from 'gray-matter';

interface CursorRuleFrontMatter {
    description?: string;
    globs?: string;
    alwaysApply: boolean;
}

interface VSCodeInstructionFrontMatter {
    applyTo?: string;
}

// 共通の仕様説明
const CURSOR_RULES_SPEC = `## Cursor Rulesの仕様
Cursor Rulesは.cursor/rulesディレクトリに保存される.mdcファイルで、以下の4つのタイプがあります：

1. **Always**: 常にモデルコンテキストに含まれる。プロジェクト全体に適用したいコーディング規約やスタイルガイドに最適
   フォーマット例:
   ---
   alwaysApply: true
   ---

   本文

2. **Auto Attached**: globパターンに一致するファイルが参照された時に含まれる。特定のファイルタイプやディレクトリに対するルールに最適
   フォーマット例:
   ---
   globs: frontend/**
   alwaysApply: false
   ---

   本文

3. **Agent Requested**: AIが必要に応じて参照する補助的なドキュメント
   フォーマット例:
   ---
   description: AIが必要に応じて参照する補助的なドキュメント
   alwaysApply: false
   ---

   本文

4. **Manual**: @ruleNameを明示的に呼び出したときのみ含まれる。特定タスクでのみ必要なルール
   フォーマット例:
   ---
   alwaysApply: false
   ---

   本文`;

const VSCODE_INSTRUCTIONS_SPEC = `## VSCode Custom Instructionsの仕様
VSCode Custom Instructionsは.github/instructionsディレクトリに保存される.instructions.mdファイルです：

フォーマット例:
---
applyTo: 'src/**/*.ts'  # globパターンでファイルを指定（オプション）
---

本文

- applyToフィールドは、特定のファイルパターンに適用する場合に使用
- applyToがない場合は、プロジェクト全体に適用される汎用的な指示として扱われる`;

const COMMON_CONVERSION_PRINCIPLES = `## 変換の原則
1. 内容の意味を保持しながら、適切な形式に調整
2. 技術的な指示内容はそのまま維持
3. 日本語で書かれている場合は日本語を維持
4. マークダウン形式やコードブロックはそのまま保持`;

// OpenAI APIを呼び出す共通関数
async function callOpenAI(
    apiKey: string,
    systemPrompt: string,
    userPrompt: string
): Promise<string> {
    const openai = new OpenAI({ apiKey });
    
    try {
        const completion = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            temperature: 0.3,
            max_tokens: 2000
        });

        const content = completion.choices[0]?.message?.content;
        if (!content) {
            throw new Error('AIからの応答が空でした。もう一度お試しください。');
        }
        return content;
    } catch (error) {
        if (error instanceof Error) {
            throw new Error(`AI変換エラー: ${error.message}`);
        }
        throw new Error('AI変換中に不明なエラーが発生しました。');
    }
}

export async function convertToCursorRules(content: string, apiKey: string): Promise<string> {
    const parsed = matter(content);
    const frontMatter = parsed.data as VSCodeInstructionFrontMatter;
    const body = parsed.content;

    const systemPrompt = `あなたはVSCode Custom InstructionsをCursor Rulesに変換する専門家です。

    ${CURSOR_RULES_SPEC}

    ${VSCODE_INSTRUCTIONS_SPEC}

    ${COMMON_CONVERSION_PRINCIPLES}
    5. VSCodeのapplyToパターンは、globsに変換
    6. applyTo: '**'となっている時は、Alwaysタイプに変換
    7. フロントマターも含めて、完全なCursor Rulesファイルを生成
    8. フロントマターと本文の間は1行空ける`;

    const userPrompt = `以下のVSCode Custom Instructionsを完全なCursor Rulesファイル（フロントマター付き）に変換してください。
    内容に基づいて最適なタイプ（Always, Auto Attached, Agent Requested, Manual）を選択し、適切なフロントマターを生成してください。

    入力のフロントマター:
    ${JSON.stringify(frontMatter, null, 2)}

    入力の本文:
    ${body}

    出力フォーマット:
    ---
    [必要に応じて globs や description]
    alwaysApply: [true | false]
    ---

    [入力の本文]`;

    const converted = await callOpenAI(apiKey, systemPrompt, userPrompt);

    return converted;
}

export async function convertToVSCodeInstructions(content: string, apiKey: string): Promise<string> {
    // YAMLフロントマターの前処理: globsの値をクォートで囲む
    const preprocessedContent = content.replace(
        /^(---\s*\n(?:.*\n)*?globs:\s*)([^\n'"].*?)(\s*\n)/m,
        (match, prefix, globValue, suffix) => {
            // globsの値をシングルクォートで囲む
            return `${prefix}'${globValue}'${suffix}`;
        }
    );
    
    const parsed = matter(preprocessedContent);
    const frontMatter = parsed.data as CursorRuleFrontMatter;
    const body = parsed.content;

    const systemPrompt = `あなたはCursor RulesをVSCode Custom Instructionsに変換する専門家です。

${VSCODE_INSTRUCTIONS_SPEC}

${CURSOR_RULES_SPEC}

${COMMON_CONVERSION_PRINCIPLES}
5. Cursor RulesのAuto AttachedタイプのglobsをVSCodeのapplyToに変換
6. AlwaysタイプはapplyTo: '**'と変換
7. フロントマターも含めて、完全なVSCode Custom Instructionsファイルを生成`;

    const userPrompt = `以下のCursor Rulesを完全なVSCode Custom Instructionsファイル（フロントマター付き）に変換してください。

入力のフロントマター:
${JSON.stringify(frontMatter, null, 2)}

入力の本文:
${body}

出力フォーマット:
---
[applyTo]
---

[入力の本文]

特別な指示:
- Auto AttachedタイプのglobsはapplyToに変換`;

    const converted = await callOpenAI(apiKey, systemPrompt, userPrompt);

    return converted;
}