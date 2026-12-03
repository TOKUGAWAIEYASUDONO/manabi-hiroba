#!/usr/bin/env node
// Playwright MCP（microsoft/playwright-mcp、Apache-2.0）を 立ち上げる 小さな 入口。.mcp.json から よばれる。
// 版は 固定（0.0.86）。クラウドの 作業場では 入っている Chromium を 使い、PC では その PC の Chrome を 使う。
// 画面は 出さない（--headless）・毎回 まっさらな 状態（--isolated）。
const cp = require('child_process'), fs = require('fs');
const args = ['-y', '@playwright/mcp@0.0.86', '--headless', '--isolated'];
const cloud = '/opt/pw-browsers/chromium';
if (fs.existsSync(cloud)) args.push('--executable-path', cloud, '--no-sandbox');
const p = cp.spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', args, { stdio: 'inherit', shell: process.platform === 'win32' });
p.on('exit', c => process.exit(c == null ? 1 : c));
