import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'/usr/bin/brave',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const root='http://127.0.0.1:8000';const errors=[];const results=[];
await fs.mkdir('docs/internal/browser',{recursive:true});
try{
 const publicContext=await browser.newContext({viewport:{width:1440,height:960}});const publicPage=await publicContext.newPage();publicPage.on('pageerror',e=>errors.push(e.message));
 await publicPage.goto(root);await publicPage.getByRole('heading',{level:1}).waitFor();await publicPage.screenshot({path:'docs/internal/browser/home-desktop.png',fullPage:true});
 await publicPage.goto(root+'/cari');await publicPage.getByText('Filter Pencarian',{exact:true}).waitFor();
 await publicPage.screenshot({path:'docs/internal/browser/search-desktop.png',fullPage:true});results.push('Pencarian publik desktop');
 const data=await publicPage.evaluate(()=>fetch('/api/bootstrap',{headers:{Accept:'application/json'}}).then(r=>r.json()));if(data.currentUser||data.bookings.length||data.transactions.length)throw new Error('Guest received private transactions');
 await publicPage.goto(root+'/kos/'+data.kostList[0].id);await publicPage.getByRole('heading',{name:data.kostList[0].name,exact:true}).waitFor();results.push('Detail kos publik');
 await publicPage.setViewportSize({width:390,height:844});await publicPage.goto(root+'/cari');await publicPage.getByRole('heading',{level:1}).waitFor();await publicPage.screenshot({path:'docs/internal/browser/search-mobile.png',fullPage:true});
 const overflow=await publicPage.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);if(overflow)throw new Error('Mobile search horizontal overflow');results.push('Pencarian mobile tanpa overflow');await publicContext.close();
 for(const [role,email,path,heading]of[['tenant','rian.pratama@mhs.umrah.ac.id','/penyewa','Sewa Aktif & Manajemen Hunian'],['owner','haji.mansyur@gmail.com','/pemilik',null],['admin','admin@papikos.id','/admin',null]]){
  const context=await browser.newContext({viewport:{width:1440,height:960}});const page=await context.newPage();page.on('pageerror',e=>errors.push(role+': '+e.message));await page.goto(root);await page.getByRole('button',{name:'Masuk',exact:true}).click();await page.getByPlaceholder('contoh: rian.pratama@umrah.ac.id').fill(email);await page.getByPlaceholder('Masukkan kata sandi akun').fill('password123');
  await page.locator('label[for="captcha-answer"]').filter({hasText:/\d/}).waitFor();const question=await page.locator('label[for="captcha-answer"]').innerText();const nums=question.match(/\d+/g).map(Number);await page.locator('#captcha-answer').fill(String(nums.reduce((a,b)=>a+b,0)));await page.getByRole('button',{name:'Masuk ke Akun',exact:true}).click();await page.waitForURL(root+path);await page.getByRole('heading',{level:1}).waitFor();
  if(heading)await page.getByRole('heading',{name:heading}).waitFor();const state=await page.evaluate(()=>fetch('/api/bootstrap',{headers:{Accept:'application/json'}}).then(r=>r.json()));if(state.currentUser.role!==role)throw new Error('Role mismatch');await page.screenshot({path:`docs/internal/browser/${role}-desktop.png`,fullPage:true});
  if(role==='tenant'){await page.getByRole('button',{name:/Tagihan/}).first().click();await page.getByText('Tagihan belum lunas',{exact:true}).waitFor({timeout:5000}).catch(()=>{});}
  if(role==='owner'){await page.getByRole('button',{name:'Daftar Kos dan Kamar',exact:true}).click();await page.getByRole('button',{name:'Daftarkan Kos Baru',exact:true}).first().click();await page.getByRole('heading',{name:'Pendaftaran Properti Kos Baru',exact:true}).waitFor();results.push('Form tambah kos pemilik');}
  await page.setViewportSize({width:390,height:844});await page.goto(root+path);await page.getByRole('heading',{level:1}).waitFor();await page.screenshot({path:`docs/internal/browser/${role}-mobile.png`,fullPage:true});if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw new Error(role+' mobile horizontal overflow');results.push('Login, dashboard dan mobile '+role);await context.close();
 }
 if(errors.length)throw new Error(errors.join('\n'));console.log(JSON.stringify({passed:results,pageErrors:errors},null,2));
}finally{await browser.close();}
