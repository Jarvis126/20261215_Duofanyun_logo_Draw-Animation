import fs from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PW_PATH||'playwright')
export async function launch(){
 const executablePath=[process.env.CHROME_PATH,'/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&fs.existsSync(p))
 return chromium.launch({executablePath,headless:true,args:['--no-sandbox','--no-proxy-server','--disable-background-networking','--disable-gpu'],env:{...Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.toLowerCase().includes('proxy'))),LANG:process.env.LANG||'C.UTF-8'}})
}
