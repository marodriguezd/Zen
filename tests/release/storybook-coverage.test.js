import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { PROJECT_ROOT, readProjectFile } from '../helpers/test-utils.js';

describe('Storybook preview coverage (@PREVIEW pass)', () => {
  it('R52. every app screen and main modal has a colocated Storybook story', () => {
    // Fleet standard (21 Dec 2026): visual prototypes are real renders of
    // the code — on web, Storybook. The maintainer must be able to see
    // EVERY screen without building the app, so coverage is a mechanism,
    // not discipline: the screen list is derived by scanning the three
    // component directories, and a new *Screen.tsx (or a renamed main
    // modal) without its colocated *.stories.tsx breaks this test.
    const componentsDir = path.join(PROJECT_ROOT, 'src', 'components');
    const screenDirs = [componentsDir, path.join(componentsDir, 'breathing'), path.join(componentsDir, 'hydro')];
    const missing = [];
    let screens = 0;
    for (const dir of screenDirs) {
      for (const file of fs.readdirSync(dir)) {
        if (!file.endsWith('Screen.tsx')) continue;
        screens++;
        const storyPath = path.join(dir, file.replace(/\.tsx$/, '.stories.tsx'));
        if (!fs.existsSync(storyPath)) {
          missing.push(path.relative(PROJECT_ROOT, storyPath));
        }
      }
    }
    // The hub predates the *Screen naming: it is a root screen too and is
    // named explicitly so its story is covered by the same rule.
    const dashboardStory = path.join(componentsDir, 'Dashboard.stories.tsx');
    if (!fs.existsSync(dashboardStory)) {
      missing.push(path.relative(PROJECT_ROOT, dashboardStory));
    }
    // The main modals are catalog entries too (they are screens Miguel
    // opens): the four modal components at the components root.
    let modals = 0;
    for (const file of fs.readdirSync(componentsDir)) {
      if (!file.endsWith('Modal.tsx')) continue;
      modals++;
      const storyPath = path.join(componentsDir, file.replace(/\.tsx$/, '.stories.tsx'));
      if (!fs.existsSync(storyPath)) {
        missing.push(path.relative(PROJECT_ROOT, storyPath));
      }
    }
    assert.ok(screens > 0, 'the directory scan must find screens (a moved folder must not silence the rule)');
    assert.ok(modals > 0, 'the directory scan must find the main modals');
    assert.deepStrictEqual(
      missing,
      [],
      `screens/modals without a colocated Storybook story: ${missing.join(', ')} — add the .stories.tsx next to the component`,
    );

    // The catalog must stay wired: Storybook is a devDependency on the
    // react-vite framework and package.json exposes both entry points.
    const pkg = JSON.parse(readProjectFile('package.json') || '{}');
    assert.ok(pkg.devDependencies?.['@storybook/react-vite'], 'package.json must carry @storybook/react-vite');
    assert.ok(pkg.devDependencies?.storybook, 'package.json must carry the storybook CLI');
    assert.match(pkg.scripts?.storybook ?? '', /storybook dev/, 'the `storybook` script must start the dev catalog');
    assert.match(
      pkg.scripts?.['build-storybook'] ?? '',
      /storybook build/,
      'the `build-storybook` script must build the static catalog',
    );
    const main = readProjectFile('.storybook/main.ts') || '';
    assert.match(main, /@storybook\/react-vite/, '.storybook/main.ts must use the react-vite framework');
    assert.match(main, /src\/\*\*\/\*\.stories/, '.storybook/main.ts must collect the colocated stories under src/');
  });
});
