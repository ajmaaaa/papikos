import puppeteer from 'puppeteer';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const base=path.dirname(fileURLToPath(import.meta.url));
const work=path.join(base,'.build');
const browserPath=process.env.BROWSER_PATH || ['/usr/bin/brave','/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome'].find(existsSync);
const browser=await puppeteer.launch({...(browserPath?{executablePath:browserPath}:{}),headless:true,args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu']});
try {
 const page=await browser.newPage();
 for(const file of (await fs.readdir(path.join(work,'uml'))).filter(f=>f.endsWith('.svg')).sort()) {
  const raw=await fs.readFile(path.join(work,'uml',file),'utf8');
  const w=Number(raw.match(/<svg[^>]*\bwidth="([\d.]+)/)[1]);
  const h=Number(raw.match(/<svg[^>]*\bheight="([\d.]+)/)[1]);
  await page.setViewport({width:Math.ceil(w),height:Math.ceil(h),deviceScaleFactor:1.5});
  await page.setContent(`<html><meta charset="utf-8"><style>*{margin:0;padding:0}html,body{background:white}</style><body>${raw}</body></html>`);
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:path.join(work,'uml',file.replace('.svg','.png')),fullPage:true});
 }
 await page.setViewport({width:1200,height:1000,deviceScaleFactor:1});
 await page.goto(pathToFileURL(path.join(work,'LAPORAN_PAPIKOS.html')).href,{waitUntil:'networkidle0'});
 await page.evaluate(()=>document.fonts.ready);
 await page.pdf({path:path.join(work,'LAPORAN_PAPIKOS.pdf'),format:'A4',preferCSSPageSize:true,printBackground:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="width:100%;font-family:Times New Roman;font-size:16px;text-align:center;color:black">PAPIKOS Halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></div>'});
} finally {await browser.close();}
