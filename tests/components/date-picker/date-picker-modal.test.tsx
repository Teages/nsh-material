import { expect, open, test } from 'nsh/test'

for (const component of ['dialog', 'input']) {
  test(`the ${component} backdrop covers the viewport and dismisses from outside the card`, async () => {
    const width = 1280
    const height = 900
    const app = await open('../../../playgrounds/date-pickers/App.tsx', {
      platform: 'web',
      clock: {},
      width,
      height,
      host: {
        params: { view: 'props', scheme: 'light', component },
      },
    })
    const dialog = 'id:subject-dialog'
    const scrim = `${dialog}-scrim`
    await app.press('id:subject')
    await app.waitFor(dialog)

    expect(app.layout(scrim)).toMatchObject({ x: 0, y: 0, width, height })
    const card = app.layout(dialog)!
    expect(Math.abs(card.x + card.width / 2 - width / 2)).toBeLessThan(1)
    expect(Math.abs(card.y + card.height / 2 - height / 2)).toBeLessThan(1)
    await app.press(scrim, {
      position: { x: 100, y: 100 },
    })
    await app.waitFor(dialog, { state: 'gone' })
    await app.waitFor('id:events >> text:onDismiss')
  })
}
