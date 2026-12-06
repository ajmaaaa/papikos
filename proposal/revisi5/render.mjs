import puppeteer from 'puppeteer';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const base=path.dirname(fileURLToPath(import.meta.url));
const out=path.resolve(base,'..','hasil');await fs.mkdir(out,{recursive:true});
const browser=await puppeteer.launch({executablePath:'/usr/bin/brave',headless:true,args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu']});
try{
 const page=await browser.newPage();
 const files=process.argv.includes('--report-only')?[]:(await fs.readdir(path.join(base,'presentation-uml'))).filter(x=>x.endsWith('.svg')&&!x.startsWith('UCD-0')).sort();
 await fs.mkdir(path.join(out,'atlas-pages'),{recursive:true});
 for(const file of files){
  const raw=await fs.readFile(path.join(base,'presentation-uml',file),'utf8');
  const w=Number(raw.match(/<svg[^>]*\bwidth="([\d.]+)/)[1]);
  const h=Number(raw.match(/<svg[^>]*\bheight="([\d.]+)/)[1]);
  await page.setViewport({width:Math.ceil(w),height:Math.ceil(h),deviceScaleFactor:1.5});
  await page.setContent(`<html><meta charset="utf-8"><style>*{margin:0;padding:0}html,body{background:white}</style><body>${raw}</body></html>`);
  await page.screenshot({path:path.join(base,'presentation-uml',file.replace('.svg','.png')),fullPage:true});
  await page.pdf({path:path.join(out,'atlas-pages',file.replace('.svg','.pdf')),width:`${Math.ceil(w)+32}px`,height:`${Math.ceil(h)+32}px`,margin:{top:'16px',right:'16px',bottom:'16px',left:'16px'},printBackground:true});
 }
 await page.setViewport({width:1200,height:1000,deviceScaleFactor:1});
 await page.goto(pathToFileURL(path.join(base,'LAPORAN_PAPIKOS.html')).href,{waitUntil:'networkidle0'});
 await page.pdf({path:path.join(out,'LAPORAN_PAPIKOS.pdf'),format:'A4',preferCSSPageSize:true,printBackground:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="width:100%;font-family:Times New Roman;font-size:16px;text-align:center;color:black">PAPIKOS Halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></div>'});
 console.log(`Rendered ${files.length} SVGs to PNG, full-size PDF pages, and report PDF.`);
} finally {await browser.close();}
