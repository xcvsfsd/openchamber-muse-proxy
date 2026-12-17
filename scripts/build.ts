// 构建：状态区 + 管理面板都是 IIFE；service 直接手写 ESM，不需要构建。
// OpenChamber 装扩展不构建，status/main.js、panel/main.js、service/main.js 必须提交。
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

await mkdir(resolve('status'), { recursive: true });
await mkdir(resolve('panel'), { recursive: true });

const build = async (entry: string, out: string, html: string): Promise<void> => {
  const r = await Bun.build({ entrypoints: [resolve(entry)], format: 'iife', target: 'browser', minify: true });
  if (!r.success) {
    console.error(r.logs.map((log) => log.message).join('\n') || `build failed: ${entry}`);
    process.exit(1);
  }
  await writeFile(resolve(out), await r.outputs[0]!.text());
  if (html) await writeFile(resolve(out.replace(/main\.js$/, 'index.html')), html);
  console.log(`${out} ${((await Bun.file(resolve(out)).size) / 1024).toFixed(1)} KB`);
};

const page = (title: string): string => `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
</head>
<body>
<div id="root"></div>
<script src="main.js"></script>
</body>
</html>
`;

await build('src/status/main.ts', 'status/main.js', page('网络代理'));
await build('src/panel/main.ts', 'panel/main.js', page('网络代理管理'));
