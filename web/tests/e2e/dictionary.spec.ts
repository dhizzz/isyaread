import { expect, test, type Page } from '@playwright/test';
import { modulesOnDisk, signsOnDisk } from './content-on-disk';

const SIGNS = ['bisindo', 'sibi'].flatMap((system) => signsOnDisk(system).map((sign) => ({ ...sign, system })));
const FIRST = SIGNS.find((sign) => sign.gloss.length > 0);

const searchBox = (page: Page) => page.getByRole('searchbox', { name: 'Cari isyarat' });

/** The live dictionary has replaced the prerendered shell once the search box can be used. */
async function openDictionary(page: Page, path = '/kamus') {
  await page.goto(path);
  await expect(searchBox(page)).toBeEnabled();
}

test.describe('dictionary', () => {
  test.skip(FIRST === undefined, 'no signs in content/ yet');

  test('the search box has focus when the dictionary opens', async ({ page }) => {
    await openDictionary(page);
    await expect(searchBox(page)).toBeFocused();
  });

  test('the header links to the dictionary', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Utama' }).getByRole('link', { name: 'Kamus' }).click();
    await expect(page).toHaveURL('/kamus');
    await expect(page.getByRole('heading', { level: 1, name: 'Kamus' })).toBeVisible();
  });

  test('browsing lists every sign under its initial, with a link per initial', async ({ page }) => {
    await openDictionary(page);
    await expect(page.getByRole('status')).toHaveText(`${SIGNS.length} isyarat`);
    const initials = new Set(
      SIGNS.map((sign) => {
        const first = sign.gloss.normalize('NFD').charAt(0).toUpperCase();
        return /[A-Z]/.test(first) ? first : '#';
      }),
    );
    await expect(page.getByRole('navigation', { name: 'Daftar abjad' }).getByRole('link')).toHaveCount(initials.size);
    await page.getByRole('navigation', { name: 'Daftar abjad' }).getByRole('link').first().click();
    await expect(page).toHaveURL(/#abjad-/);
  });

  test('results appear while typing, best match first, linking to the detail page', async ({ page }) => {
    const sign = FIRST!;
    await openDictionary(page);
    await searchBox(page).fill(sign.gloss);

    const first = page.getByRole('region', { name: 'Hasil pencarian' }).getByRole('listitem').first();
    await expect(first.getByRole('link')).toHaveText(sign.gloss);
    await expect(first.getByRole('link')).toHaveAttribute('href', `/kamus/${sign.system}/${sign.slug}`);
    await expect(first.getByText(/^(BISINDO|SIBI)$/)).toBeVisible();
  });

  test('results show within 200 ms of a keystroke (brief §12)', async ({ page }) => {
    await openDictionary(page);
    // Timed inside the page, from the real keystroke's input event to the result list being in the document, so
    // Playwright's own round trips are not counted.
    await page.evaluate(() => {
      const timing = { typed: 0, shown: 0 };
      (window as unknown as { __timing: typeof timing }).__timing = timing;
      document.querySelector('input[type="search"]')?.addEventListener('input', () => {
        timing.typed ||= performance.now();
      });
      const observer = new MutationObserver(() => {
        if (document.getElementById('hasil')) {
          timing.shown = performance.now();
          observer.disconnect();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
    await searchBox(page).pressSequentially(FIRST!.gloss.charAt(0));
    await expect(page.getByRole('region', { name: 'Hasil pencarian' })).toBeVisible();

    const { typed, shown } = await page.evaluate(() => (window as unknown as { __timing: { typed: number; shown: number } }).__timing);
    expect(typed, 'the keystroke reached the search box').toBeGreaterThan(0);
    expect(shown - typed).toBeLessThan(200);
  });

  test('the search and filters are kept in the address and survive a reload', async ({ page }) => {
    await openDictionary(page);
    await searchBox(page).fill('a');
    await page.getByRole('combobox', { name: 'Jenis' }).selectOption({ label: 'Huruf' });
    await expect(page).toHaveURL('/kamus?q=a&jenis=letter');

    await page.reload();
    await expect(searchBox(page)).toHaveValue('a');
    await expect(page.getByRole('combobox', { name: 'Jenis' })).toHaveValue('letter');

    await page.getByRole('button', { name: 'Hapus saringan' }).click();
    await expect(page).toHaveURL('/kamus?q=a');
    await expect(page.getByRole('button', { name: 'Hapus saringan' })).toHaveCount(0);
  });

  test('typing does not add a history entry per keystroke', async ({ page }) => {
    await page.goto('/');
    await page.goto('/kamus');
    await expect(searchBox(page)).toBeEnabled();
    await searchBox(page).pressSequentially('abc');
    await expect(page).toHaveURL('/kamus?q=abc');
    await page.goBack();
    await expect(page).toHaveURL('/');
  });

  test('a shared address with an unknown filter still shows results', async ({ page }) => {
    await openDictionary(page, '/kamus?sistem=asl&jenis=huruf');
    await expect(page.getByRole('combobox', { name: 'Sistem' })).toHaveValue('');
    await expect(page.getByRole('status')).toHaveText(`${SIGNS.length} isyarat`);
  });

  test('a word with no sign says so', async ({ page }) => {
    await openDictionary(page, '/kamus?q=zzzzqq');
    await expect(page.getByText('Belum ada isyarat untuk kata ini')).toBeVisible();
    await expect(page.getByRole('status')).toHaveText('Tidak ada hasil');
  });

  test('the header link resets a search in progress', async ({ page }) => {
    await openDictionary(page, '/kamus?q=zzzzqq');
    await page.getByRole('navigation', { name: 'Utama' }).getByRole('link', { name: 'Kamus' }).click();
    await expect(page).toHaveURL('/kamus');
    await expect(searchBox(page)).toHaveValue('');
    await expect(page.getByRole('status')).toHaveText(`${SIGNS.length} isyarat`);
  });
});

test.describe('sign detail', () => {
  test.skip(FIRST === undefined, 'no signs in content/ yet');

  test('a result card opens the sign page with its label, info card, and video', async ({ page }) => {
    const sign = FIRST!;
    await openDictionary(page, `/kamus?q=${encodeURIComponent(sign.gloss)}`);
    await page.getByRole('region', { name: 'Hasil pencarian' }).getByRole('link', { name: sign.gloss, exact: true }).first().click();

    await expect(page).toHaveURL(`/kamus/${sign.system}/${sign.slug}`);
    await expect(page.getByRole('heading', { level: 1, name: sign.gloss })).toBeVisible();
    await expect(page.getByText('Status tinjauan')).toBeVisible();
    if (sign.source.channel !== null) await expect(page.getByText(`oleh ${sign.source.channel}`)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Kembali ke kamus' })).toHaveAttribute('href', '/kamus');
  });

  test('the comparison button shows only when the other system has the same gloss', async ({ page }) => {
    const sign = FIRST!;
    const other = sign.system === 'bisindo' ? 'sibi' : 'bisindo';
    const hasPair = SIGNS.some((candidate) => candidate.system === other && candidate.gloss.toLowerCase() === sign.gloss.toLowerCase());
    await page.goto(`/kamus/${sign.system}/${sign.slug}`);
    await expect(page.getByRole('heading', { level: 1, name: sign.gloss })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Bandingkan dengan/ })).toHaveCount(hasPair ? 1 : 0);
  });

  test('other signs of the same module link to their pages', async ({ page }) => {
    const sign = FIRST!;
    const taught = modulesOnDisk(sign.system).find((entry) => entry.lessons.some((lesson) => lesson.signs.includes(sign.slug)));
    test.skip(taught === undefined, 'the sign is not taught in a module');
    await page.goto(`/kamus/${sign.system}/${sign.slug}`);
    const section = page.getByRole('region', { name: new RegExp(`^Isyarat lain di ${taught!.code.toUpperCase()}`) });
    const sibling = [...new Set(taught!.lessons.flatMap((lesson) => lesson.signs))].find((slug) => slug !== sign.slug);
    if (sibling) await expect(section.locator(`a[href="/kamus/${sign.system}/${sibling}"]`)).toHaveCount(1);
  });

  // F3-04. Nothing is sent here: a local run may have the secret key, and a test report would land in the real table.
  test('the report form opens with the four reasons and asks for one before sending', async ({ page }) => {
    const sign = FIRST!;
    await page.goto(`/kamus/${sign.system}/${sign.slug}`);
    const section = page.getByRole('region', { name: 'Lapor isyarat ini' });
    await section.getByRole('button', { name: `Lapor isyarat ${sign.gloss}` }).click();
    await expect(section.getByRole('radio')).toHaveCount(4);
    await section.getByRole('button', { name: 'Kirim laporan' }).click();
    await expect(section.getByText('Pilih salah satu alasan dulu.')).toBeVisible();
  });

  test('the broken-video link from a player opens the form with that reason chosen', async ({ page }) => {
    const sign = FIRST!;
    await page.goto(`/kamus/${sign.system}/${sign.slug}#lapor-video-rusak`);
    await expect(page.getByRole('radio', { name: 'Video rusak atau tidak bisa diputar' })).toBeChecked();
  });

  test('an unknown sign, or a sign under the wrong system, shows the not-found page', async ({ page }) => {
    const sign = FIRST!;
    const other = sign.system === 'bisindo' ? 'sibi' : 'bisindo';
    for (const path of [`/kamus/${sign.system}/tidak-ada`, `/kamus/${other}/${sign.slug}`]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: 'Halaman tidak ditemukan' })).toBeVisible();
    }
  });
});
