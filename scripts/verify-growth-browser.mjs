import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

export async function verifyShare(page, trade, context, viewport) {
  await trade.getByRole('button',{name:/Share This Trade/}).click()
  const dialog=page.getByRole('dialog')
  await dialog.waitFor()
  assert.equal(await dialog.locator('a').count(),0)
  assert.equal(await dialog.getByLabel('Public report link').count(),0)
  for(const [name,w,h] of [['Social',1200,630],['Square',1080,1080],['Story',1080,1920]]) {
    const file=page.waitForEvent('download')
    await dialog.getByRole('button',{name:new RegExp(name+' PNG')}).click()
    const png=await readFile(await (await file).path())
    assert.equal(png.readUInt32BE(16),w)
    assert.equal(png.readUInt32BE(20),h)
  }
  await dialog.getByText('Create public link').click()
  const url=await dialog.getByLabel('Public report link').inputValue()
  assert.match(url,/^http:\/\/127\.0\.0\.1:4173\/reports\/#v1\./)
  const report=await context.newPage()
  const events=[]
  report.on('request',req=>{
    assert.ok(!req.url().includes('#v1.'))
    if(req.url().endsWith('/analytics_events'))events.push(req.postDataJSON())
  })
  await report.goto(url)
  await report.getByRole('link',{name:'CeeDee Lamb'}).waitFor()
  assert.match(await report.locator('meta[name=robots]').getAttribute('content'),/noindex/)
  assert.doesNotMatch(await report.locator('body').innerText(),/paid-browser-test|fixture|Browser test/)
  assert.equal(await report.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await report.waitForLoadState('networkidle')
  assert.ok(events.some(e=>e.event_type==='growth_report_visit'))
  assert.doesNotMatch(JSON.stringify(events),/CeeDee|#v1|fixture|Wilson/)
  await report.screenshot({path:'browser-evidence/'+viewport+'-report.png'})
  await report.close()
  await page.keyboard.press('Escape')
}
