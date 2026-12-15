import fs from 'node:fs'
const svg=fs.readFileSync(new URL('../assets/logo.svg',import.meta.url),'utf8')
fs.writeFileSync(new URL('../src/original.js',import.meta.url),'// Generated from assets/logo.svg\nexport const original='+JSON.stringify(svg)+'\n')
