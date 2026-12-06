import puppeteer from 'puppeteer';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.dirname(fileURLToPath(import.meta.url));
const directory=process.argv[2]||'uml';
const browser=await puppeteer.launch({executablePath:'/usr/bin/brave',headless:true,args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu']});
try{
 const page=await browser.newPage();
 for(const file of (await fs.readdir(path.join(base,directory))).filter(x=>x.endsWith('.svg'))){
  const raw=await fs.readFile(path.join(base,directory,file),'utf8');
  await page.setContent(raw);await page.evaluate(()=>document.fonts.ready);
  const cleaned=await page.evaluate((isSequence)=>{
   const svg=document.querySelector('svg');
   svg.querySelectorAll('[data-label-backdrop]').forEach(e=>e.remove());
   const labels=document.createElementNS('http://www.w3.org/2000/svg','g');labels.setAttribute('data-opaque-labels','true');
   for(const t of [...svg.querySelectorAll('text')]){
    t.setAttribute('textLength',t.getComputedTextLength());
    if(!isSequence||!t.textContent.trim())continue;
    // Opaque label plates keep lifelines and fragment borders visually clear.
    // They are part of the label, as in common UML editors, not new UML nodes.
    const b=t.getBBox();const rect=document.createElementNS('http://www.w3.org/2000/svg','rect');
    rect.setAttribute('x',b.x-2);rect.setAttribute('y',b.y-1);rect.setAttribute('width',b.width+4);rect.setAttribute('height',b.height+2);rect.setAttribute('fill','#FFFFFF');rect.setAttribute('data-label-backdrop','true');
    labels.append(rect,t);
   }
   if(isSequence){svg.querySelectorAll('[data-opaque-labels]').forEach(e=>e.remove());svg.append(labels);}
   return new XMLSerializer().serializeToString(svg);
  },file.startsWith('SD-')||file.startsWith('SQ'));
  await fs.writeFile(path.join(base,directory,file),cleaned);
 }
 console.log('Measured text widths for editable export; applied opaque sequence labels.');
}finally{await browser.close();}
