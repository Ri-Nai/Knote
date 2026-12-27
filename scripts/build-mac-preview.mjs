import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// File Provider can add Finder metadata to bundles inside Documents, breaking codesign.
// Sign in a fresh local directory, then bring only the verified archive back to the project.
const staging = mkdtempSync(join(tmpdir(), 'knote-preview-'));
const bundle = join(staging, 'mac-arm64', 'Knote Preview.app');
const run = (tool, args) => execFileSync(tool, args, { stdio: 'inherit' });
try {
  run('electron-builder', [
    '--config',
    'electron-builder.preview.yml',
    '--mac',
    '--arm64',
    '--dir',
    '--publish=never',
    '--config.directories.output=' + staging
  ]);
  run('codesign', ['--verify', '--deep', '--strict', bundle]);
  mkdirSync('dist', { recursive: true });
  run('ditto', ['-c', '-k', '--norsrc', '--keepParent', bundle, 'dist/Knote-Preview-arm64.zip']);
} finally {
  rmSync(staging, { recursive: true, force: true });
}
