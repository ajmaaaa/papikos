import puppeteer from 'puppeteer';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.dirname(fileURLToPath(import.meta.url));
const directory=process.argv[2]||'uml';
const browser=await puppeteer.launch({executablePath:'/usr/bin/brave',headless:true,args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const results=[];
try {
 const page=await browser.newPage();
 for(const file of (await fs.readdir(path.join(base,directory))).filter(x=>x.endsWith('.svg')).sort()){
  const raw=await fs.readFile(path.join(base,directory,file),'utf8');
  const w=Number(raw.match(/<svg[^>]*\bwidth="([\d.]+)/)[1]);
  const h=Number(raw.match(/<svg[^>]*\bheight="([\d.]+)/)[1]);
  await page.setViewport({width:Math.ceil(w),height:Math.ceil(h),deviceScaleFactor:1});
  await page.setContent(`<style>*{margin:0;padding:0}</style>${raw}`);
  await page.evaluate(()=>document.fonts.ready);
  const check=await page.evaluate(()=>{
   const texts=[...document.querySelectorAll('svg text')].filter(t=>t.textContent.trim()).map(t=>({el:t,b:t.getBBox(),s:t.textContent}));
   const inside=(p,b,pad=0)=>p.x>b.x-pad&&p.x<b.x+b.width+pad&&p.y>b.y-pad&&p.y<b.y+b.height+pad;
   const intersections=[];
   const paths=[...document.querySelectorAll('g.link path, g.link line, g.link polyline, g.connectors polyline')];
   // Sequence messages and activity connectors are direct geometric elements.
   if(!paths.length)paths.push(...[...document.querySelectorAll('svg path,svg line')].filter(p=>p.getAttribute('fill')==='none'||p.tagName==='line'));
   for(const p of paths){
    if(!p.getTotalLength)continue;
    const len=p.getTotalLength();
    const samples=[];
    for(let d=0;d<=len;d+=3)samples.push(p.getPointAtLength(d));
    for(const t of texts){
     // Ignore edges that have intentionally attached endpoint cardinalities;
     // still report labels that physically meet an edge.
     let hit=false;
     const plate=t.el.previousElementSibling;
     for(const point of samples){
      if(inside(point,t.b)){
       // A label plate paints after the connector and before its own text.
       // Hidden portions are not visible text/edge intersections.
       if(plate?.hasAttribute('data-label-backdrop') && (p.compareDocumentPosition(plate)&Node.DOCUMENT_POSITION_FOLLOWING))continue;
       hit=true;break;
      }
     }
     if(hit)intersections.push(t.s);
    }
   }
   const textOverlaps=[];
   for(let i=0;i<texts.length;i++)for(let j=i+1;j<texts.length;j++){
    const a=texts[i].b,b=texts[j].b;
    if(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>2&&Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>2)textOverlaps.push([texts[i].s,texts[j].s]);
   }
   const outsideNode=[];
   for(const g of document.querySelectorAll('g.entity')){
    const shape=[...g.children].find(e=>['rect','ellipse','polygon'].includes(e.tagName));
    if(!shape)continue;
    const b=shape.getBBox();
    const contains=p=>{
     if(shape.tagName==='ellipse')return ((p.x-(b.x+b.width/2))/(b.width/2))**2+((p.y-(b.y+b.height/2))/(b.height/2))**2<.99;
     if(shape.tagName==='polygon'){
      const pts=[...shape.points];let inside=false;
      for(let i=0,j=pts.length-1;i<pts.length;j=i++){
       const a=pts[i],z=pts[j];
       if(((a.y>p.y)!==(z.y>p.y))&&(p.x<(z.x-a.x)*(p.y-a.y)/(z.y-a.y)+a.x))inside=!inside;
      }
      return inside;
     }
     return p.x>b.x+1&&p.x<b.x+b.width-1&&p.y>b.y+1&&p.y<b.y+b.height-1;
    };
    for(const t of g.querySelectorAll('text')){
     if(!t.textContent.trim())continue;
     const a=t.getBBox();
     if(![{x:a.x,y:a.y},{x:a.x+a.width,y:a.y},{x:a.x,y:a.y+a.height},{x:a.x+a.width,y:a.y+a.height}].every(contains))outsideNode.push(t.textContent);
    }
   }
   return {textEdgeIntersections:[...new Set(intersections)],textOverlaps,outsideNode,fonts:[...new Set(texts.map(t=>getComputedStyle(t.el).fontFamily))],sizes:[...new Set(texts.map(t=>getComputedStyle(t.el).fontSize))]};
  });
  results.push({file,width:w,height:h,...check});
  if(['UCD-PAPIKOS.svg','UCDPAPIKOS.svg','RAT-PAPIKOS.svg','RATPAPIKOS.svg','AD-UC-08.svg','AD01.svg','AD11.svg'].includes(file))await page.screenshot({path:path.join(base,'hasil',file.replace('.svg','-review.png')),fullPage:true});
 }
 await fs.writeFile(path.join(base,'hasil','LAYOUT-AUDIT.json'),JSON.stringify(results,null,2));
 console.log(results.filter(r=>r.textOverlaps.length||r.textEdgeIntersections.length||r.outsideNode.length).map(r=>({file:r.file,overlaps:r.textOverlaps.length,edges:r.textEdgeIntersections.length,outside:r.outsideNode,labels:r.textEdgeIntersections.slice(0,5)})));
}finally{await browser.close();}
