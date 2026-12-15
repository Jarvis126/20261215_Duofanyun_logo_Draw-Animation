import assert from 'node:assert/strict'
import fs from 'node:fs'
const orig=fs.readFileSync(new URL('../assets/logo.svg',import.meta.url),'utf8')
assert(fs.existsSync(new URL('../src/model.js',import.meta.url)), '缺少原稿几何模型')
const {sails,circles,logoSVG,mark,inner}=await import('../src/model.js')
assert.equal(logoSVG().trim(),orig.trim())
assert.deepEqual(sails.map(s=>s.tip[1]),[31.96,62.2695,90])
assert.deepEqual(sails.map(s=>s.right[0]),[165,141.462,125.017])
assert.equal(sails.length,3)
assert.equal(circles.length,6)
for(const c of circles){
 assert(c.r>25&&c.r<59)
 for(const [x,y] of c.samples)assert(Math.abs(Math.hypot(x-c.x,y-c.y)-c.r)<1e-6)
 assert(c.err<1.02&&c.err>0.04)
}
assert.deepEqual(circles.map(c=>+c.r.toFixed(2)),[58.28,55.78,43.29,37.86,32.41,26.16])
assert.equal((mark('q').match(/Gradient id=/g)||[]).length,5)
assert.equal((mark('q').match(/stroke-width=/g)||[]).length,2)
assert.equal(mark('q').replaceAll('q-paint','paint').replace(/\s/g,''), inner.replace(/\s/g,''))
console.log('PASS · 三帆路径、两道高光、五个渐变、六个辅助圆')
