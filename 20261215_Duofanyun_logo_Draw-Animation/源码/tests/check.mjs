import assert from 'node:assert/strict'
import fs from 'node:fs'
const doc=new URL('../../规范制图/多帆云-Logo规范制图.html',import.meta.url)
assert(fs.existsSync(doc),'未生成制图页')
const {launch}=await import('../scripts/browser.mjs')
const b=await launch()
try{
  for(const w of [1440,390,320]){
    const p=await b.newPage({viewport:{width:w,height:930},offline:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(doc.href)
    await p.waitForSelector('[data-view="circle"]',{timeout:3000})
    assert.equal(await p.locator('#views button').count(),5)
    const valid=async()=>{
      const result=await p.evaluate(()=>{
        const root=document.querySelector('#canvas svg')
        const ids=[...document.querySelectorAll('[id]')].map(e=>e.id)
        return [!!root,new Set(ids).size===ids.length,[...root.innerHTML.matchAll(/url\(#([^)]+)\)/g)].every(m=>root.querySelector('[id="'+m[1]+'"]')),document.documentElement.scrollWidth<=innerWidth+1,!/NaN|undefined|Infinity/.test(root.outerHTML)]
      })
      assert(result.every(Boolean),JSON.stringify([w,result]))
    }
    for(const id of ['grid','light','board','logo','circle']){
      await p.click('[data-view="'+id+'"]')
      await valid()
    }
    const before=await p.getAttribute('#canvas svg','viewBox')
    await p.click('#zoom-in')
    assert.notEqual(before,await p.getAttribute('#canvas svg','viewBox'))
    await p.click('#zoom-fit')
    assert.equal(before,await p.getAttribute('#canvas svg','viewBox'))
    await p.getByRole('checkbox',{name:'原稿对照'}).check()
    await p.locator('.overlay-ctl input[type=range]').fill('80')
    await p.locator('.overlay-ctl input[type=checkbox]').check()
    await valid()
    assert(await p.locator('#canvas [data-heat]').count()>0)
    for(let i=1;i<=6;i++){
      await p.click('[data-step="'+i+'"]')
      await valid()
      assert((await p.textContent('#caption')).includes('第 '+i+' 步'))
    }
    await p.click('#step-exit')
    for(const tab of ['spec','fixes','measure','layers']){await p.click('[data-tab="'+tab+'"]');await valid()}
    await p.click('#btn-download')
    const [dl]=await Promise.all([p.waitForEvent('download'),p.locator('#dl-rows button').first().click()])
    assert(dl.suggestedFilename().endsWith('.svg'))
    await p.click('#dl-close')
    assert.deepEqual(errors,[])
    await p.close()
    console.log('PASS · 制图交互与导出 '+w)
  }
}finally{await b.close()}
