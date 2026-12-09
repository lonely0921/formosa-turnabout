import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const outArg = process.argv.find((arg) => arg.startsWith('--out='));
const outDirName = outArg ? outArg.slice('--out='.length) : 'dist';

const rootDir = process.cwd();
const outDir = join(rootDir, outDirName);
const outAssetsDir = join(outDir, 'assets');

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outAssetsDir, { recursive: true });

const buildResult = await Bun.build({
  entrypoints: [join(rootDir, 'src/main.ts')],
  outdir: outDir,
  target: 'browser',
  naming: 'app.js',
  sourcemap: 'inline',
  minify: false,
});

if (!buildResult.success) {
  console.error('Bun build failed:');
  for (const log of buildResult.logs) {
    console.error(log);
  }
  process.exit(1);
}

const tokensCss = readFileSync(join(rootDir, 'src/styles/tokens.css'), 'utf8');
const courtroomCss = readFileSync(join(rootDir, 'src/styles/courtroom.css'), 'utf8');
writeFileSync(join(outDir, 'styles.css'), `${tokensCss}\n\n${courtroomCss}`, 'utf8');

cpSync(join(rootDir, 'index.html'), join(outDir, 'index.html'));
cpSync(join(rootDir, 'public/assets'), outAssetsDir, { recursive: true });
writeFileSync(join(outDir, '.nojekyll'), '', 'utf8');

console.log(`Build completed successfully -> ${outDirName}/ (app.js, styles.css, index.html, .nojekyll, assets/)`);
