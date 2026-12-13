import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { firstPublishedLesson, signsOnDisk } from './content-on-disk';
import { fakeYouTube, setVideoTime, takeCalls } from './fake-youtube';

const lesson = firstPublishedLesson('bisindo');
const QUIZ = lesson ? `${lesson.path}/kuis` : '';
const LETTERS = new Map(signsOnDisk('bisindo').map((sign) => [sign.gloss, sign]));

const heading = (page: Page) => page.getByRole('heading', { name: /^Soal \d+ dari 10$/ });

/** Presses Tab until the focused element matches, the way a keyboard user moves through the page. */
async function tabTo(page: Page, matches: (element: { tag: string; type: string; name: string }) => boolean) {
  for (let presses = 0; presses < 30; presses += 1) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => {
      const element = document.activeElement as HTMLInputElement | null;
      return { tag: element?.tagName.toLowerCase() ?? '', type: element?.type ?? '', name: element?.textContent?.trim() ?? '' };
    });
    if (matches(focused)) return;
  }
  throw new Error('focus never reached the element');
}

/** Answers the question on screen with the keyboard only: the first choice or a typed word, then Periksa. */
async function answerWithKeyboard(page: Page) {
  await tabTo(page, ({ tag, type }) => tag === 'input' && (type === 'radio' || type === 'text'));
  const type = await page.evaluate(() => (document.activeElement as HTMLInputElement).type);
  if (type === 'radio') await page.keyboard.press('Space');
  else await page.keyboard.type('abc');
  await tabTo(page, ({ name }) => name === 'Periksa');
  await page.keyboard.press('Enter');
}

test.describe('quiz', () => {
  test.skip(lesson === null, 'no published lesson yet');

  test('the lesson page starts the quiz', async ({ page }) => {
    await page.goto(lesson!.path);
    await page.getByRole('link', { name: 'Mulai kuis' }).click();
    await expect(page).toHaveURL(QUIZ);
    await expect(heading(page)).toHaveText('Soal 1 dari 10');
  });

  test('a whole quiz can be finished with the keyboard alone, with answers locked after checking', async ({ page }) => {
    await fakeYouTube(page);
    await page.goto(QUIZ);
    for (let number = 1; number <= 10; number += 1) {
      await expect(heading(page)).toHaveText(`Soal ${number} dari 10`);
      const options = await page.getByRole('radio').evaluateAll((inputs) => inputs.map((input) => input.parentElement?.textContent?.trim()));
      // US-06: no two choices are the same.
      expect(new Set(options).size).toBe(options.length);

      await answerWithKeyboard(page);
      await expect(page.getByText(/^(Benar\.|Salah\. Jawaban yang benar: .+\.)$/)).toBeVisible();
      for (const radio of await page.getByRole('radio').all()) await expect(radio).toBeDisabled();
      // Focus is on the next step already, so Enter moves on.
      await page.keyboard.press('Enter');
    }
    await expect(page.getByRole('heading', { name: 'Hasil kuis' })).toBeVisible();
    await expect(page.getByText(/^Skor \d+ dari 10\.$/)).toBeVisible();
    await expect(page.getByText(/^(Lulus\.|Belum lulus\. Butuh minimal 8 benar\.)$/)).toBeVisible();
    // The finished attempt is saved once in this browser (F2-03).
    const quizzes = await page.evaluate(() => JSON.parse(window.localStorage.getItem('isyarat:v1:progress') ?? '{}').quizzes);
    expect(quizzes).toHaveLength(1);
  });

  test('there is never more than one video player on screen', async ({ page }) => {
    await fakeYouTube(page);
    await page.goto(QUIZ);
    for (let number = 1; number <= 10; number += 1) {
      const pickSign = page.getByRole('radio', { name: 'Isyarat A' });
      if (await pickSign.count()) {
        for (const letter of ['A', 'B', 'C', 'D']) await page.getByRole('radio', { name: `Isyarat ${letter}` }).check();
      }
      const play = page.getByRole('button', { name: /^Putar video / });
      if (await play.count()) await play.click();
      expect(await page.locator('iframe').count()).toBeLessThanOrEqual(1);
      await answerWithKeyboard(page);
      await page.keyboard.press('Enter');
    }
  });

  test('a fingerspelling question plays its letters one after another', async ({ page }) => {
    await fakeYouTube(page);
    await page.goto(QUIZ);
    // The quiz is random; retry until a fingerspelling question shows up.
    for (let attempt = 0; attempt < 30; attempt += 1) {
      if (await page.getByRole('textbox', { name: 'Jawaban' }).count()) break;
      if (await page.getByRole('heading', { name: 'Hasil kuis' }).count()) {
        await page.getByRole('button', { name: 'Ulangi', exact: true }).click();
        continue;
      }
      await answerWithKeyboard(page);
      await page.keyboard.press('Enter');
    }
    test.skip((await page.getByRole('textbox', { name: 'Jawaban' }).count()) === 0, 'no fingerspelling question in this lesson');

    await page.getByRole('button', { name: 'Putar video ejaan' }).click();
    await expect(page.getByRole('button', { name: 'Ulang', exact: true })).toBeVisible();
    const calls = await takeCalls(page);
    const firstSeek = calls.find(([name]) => name === 'seekTo')?.[1] as number;
    const first = [...LETTERS.values()].find((sign) => sign.video.startSec === firstSeek);
    expect(first, 'the first clip is a letter of this system').toBeDefined();

    // At the end of the first letter's cut, the player moves to another letter's cut.
    // Jumping straight to the end also covers a position that skips past the clip before any poll sees it.
    await setVideoTime(page, first!.video.endSec!);
    await expect.poll(async () => (await takeCalls(page)).find(([name]) => name === 'seekTo')?.[1]).not.toBeUndefined();
  });

  test('leaving mid-quiz asks first, and staying keeps the quiz', async ({ page }) => {
    await fakeYouTube(page);
    await page.goto(QUIZ);
    await answerWithKeyboard(page);

    page.once('dialog', (dialog) => dialog.dismiss());
    await page.getByRole('link', { name: lesson!.title, exact: true }).click();
    await expect(page).toHaveURL(QUIZ);
    await expect(heading(page)).toHaveText('Soal 1 dari 10');

    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Keluar' }).click();
    await expect(page).toHaveURL(lesson!.path);
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`${scheme}: a checked question has no serious or critical axe violations`, async ({ page }) => {
      await fakeYouTube(page);
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(QUIZ);
      await answerWithKeyboard(page);
      const results = await new AxeBuilder({ page }).analyze();
      const blocking = results.violations
        .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
        .map((violation) => `${violation.id}: ${violation.help}`);
      expect(blocking).toEqual([]);
    });
  }
});
