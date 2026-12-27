import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { author, bugs, homepage, preview, releaseNotes, repository, urls } from '../../../package.json';

const read = (file: string) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

describe('Knote distribution metadata', () => {
  it('keeps source, feedback and update URLs on the same fork', () => {
    expect(homepage).toBe('https://github.com/Ri-Nai/Knote');
    expect(repository.url).toBe(homepage);
    expect(author.url).toBe(`https://github.com/${author.name}`);
    expect(homepage).toBe(`${author.url}/Knote`);
    expect(bugs.url).toBe(`${homepage}/blob/${preview.branch}/.github/contributing.md`);
    expect(read('.github/contributing.md')).toContain(homepage);
    expect(urls.raw_repository_url).toBe(`https://raw.githubusercontent.com/${author.name}/Knote/`);
    expect(releaseNotes.md).toBe(`${urls.raw_repository_url}main/CHANGELOG.md`);
  });

  it('keeps package identifiers consistent and preview data isolated', () => {
    const id = `io.github.${author.name.toLowerCase()}.knote`;
    expect(read('electron-builder.yml')).toContain(`appId: ${id}\n`);
    expect(read('electron-builder.preview.yml')).toContain(`appId: ${id}.preview\n`);
    expect(JSON.parse(read(`flatpak/${id}.json`))['app-id']).toBe(id);
    expect(read(`flatpak/${id}.desktop`)).toContain(`Icon=${id}`);
    expect(read(`flatpak/${id}.metainfo.xml`)).toContain(bugs.url);
    expect(preview.build).toBeGreaterThan(0);
  });

  const locales = 'src/renderer/src/assets/locales';
  for (const lang of readdirSync(locales, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    it(`has localized project and link labels in ${lang.name}`, () => {
      const dict = JSON.parse(read(`${locales}/${lang.name}/${lang.name}.json`));
      expect(dict.settingsPage.projectRepository).toBeTruthy();
      expect(dict.settingsPage.feedbackGuide).toBeTruthy();
      expect(dict.settingsPage.forkCredits).toContain('{{maintainer}}');
      expect(dict.openLinkConfirmPrompt.destination).toBeTruthy();
    });
  }
});
