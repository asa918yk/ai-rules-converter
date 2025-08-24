import * as vscode from 'vscode';
import { convertToCursorRules, convertToVSCodeInstructions } from './converter';
import * as path from 'path';
import * as fs from 'fs/promises';

export function activate(context: vscode.ExtensionContext) {
    console.log('AI Rules Converter is now active!');

    const convertToCursorRulesCommand = vscode.commands.registerCommand(
        'ai-rules-converter.convertToCursorRules',
        async (uri: vscode.Uri) => {
            try {
                await handleConvertToCursorRules(uri);
            } catch (error) {
                vscode.window.showErrorMessage(`変換に失敗しました: ${error}`);
            }
        }
    );

    const convertToVSCodeInstructionsCommand = vscode.commands.registerCommand(
        'ai-rules-converter.convertToVSCodeInstructions',
        async (uri: vscode.Uri) => {
            try {
                await handleConvertToVSCodeInstructions(uri);
            } catch (error) {
                vscode.window.showErrorMessage(`変換に失敗しました: ${error}`);
            }
        }
    );
    context.subscriptions.push(convertToCursorRulesCommand);
    context.subscriptions.push(convertToVSCodeInstructionsCommand);
}

async function handleConvertToCursorRules(uri: vscode.Uri) {
    const apiKey = await getApiKey();
    if (!apiKey) {
        return;
    }

    const content = await fs.readFile(uri.fsPath, 'utf-8');
    const converted = await convertToCursorRules(content, apiKey);

    const workspaceFolder = vscode.workspace.getWorkspaceFolder(uri);
    if (!workspaceFolder) {
        throw new Error('ワークスペースフォルダが見つかりません');
    }

    const cursorRulesDir = path.join(workspaceFolder.uri.fsPath, '.cursor', 'rules');
    await fs.mkdir(cursorRulesDir, { recursive: true });

    const originalFileName = path.basename(uri.fsPath, '.instructions.md');
    const newFileName = `${originalFileName}.mdc`;
    const newFilePath = path.join(cursorRulesDir, newFileName);

    await fs.writeFile(newFilePath, converted);
    
    vscode.window.showInformationMessage(`Cursor Rulesに変換しました: ${newFileName}`);
    
    const doc = await vscode.workspace.openTextDocument(newFilePath);
    await vscode.window.showTextDocument(doc);
}

async function handleConvertToVSCodeInstructions(uri: vscode.Uri) {
    const apiKey = await getApiKey();
    if (!apiKey) {
        return;
    }

    const content = await fs.readFile(uri.fsPath, 'utf-8');
    const converted = await convertToVSCodeInstructions(content, apiKey);

    const workspaceFolder = vscode.workspace.getWorkspaceFolder(uri);
    if (!workspaceFolder) {
        throw new Error('ワークスペースフォルダが見つかりません');
    }

    const instructionsDir = path.join(workspaceFolder.uri.fsPath, '.github', 'instructions');
    await fs.mkdir(instructionsDir, { recursive: true });

    const originalFileName = path.basename(uri.fsPath, '.mdc');
    const newFileName = `${originalFileName}.instructions.md`;
    const newFilePath = path.join(instructionsDir, newFileName);

    await fs.writeFile(newFilePath, converted);
    
    vscode.window.showInformationMessage(`VSCode Custom Instructionsに変換しました: ${newFileName}`);
    
    const doc = await vscode.workspace.openTextDocument(newFilePath);
    await vscode.window.showTextDocument(doc);
}

async function getApiKey(): Promise<string | undefined> {
    let apiKey = vscode.workspace.getConfiguration('ai-rules-converter').get<string>('openaiApiKey');
    
    if (!apiKey) {
        apiKey = await vscode.window.showInputBox({
            prompt: 'OpenAI API Keyを入力してください',
            password: true,
            placeHolder: 'sk-...'
        });
        
        if (!apiKey) {
            return undefined;
        }
        
        await vscode.workspace.getConfiguration('ai-rules-converter').update('openaiApiKey', apiKey, true);
    }
    
    return apiKey;
}

export function deactivate() {}