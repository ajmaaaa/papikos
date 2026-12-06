import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'/usr/bin/brave',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];const root='http://127.0.0.1:8000';let savedId=null;let originallySaved=false;let page;
try {
 page=await browser.newPage({viewport:{width:390,height:844}});page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/saved-kos/*',async route=>{ if(route.request().method()==='PUT') { savedId=route.request().url().split('/').pop(); const before=await page.request.get(root+'/api/bootstrap'); originallySaved=(await before.json()).savedKosIds.includes(savedId); } await route.continue(); });
 await page.goto(root);await page.getByRole('button',{name:'Daftar',exact:true}).first().click();
 await page.locator('#register-name').waitFor();
 if(await page.locator('#register-nik,#register-phone').count())throw new Error('Registration still asks for identity');
 await page.screenshot({path:'docs/internal/browser/register-minimal-mobile.png',fullPage:true});
 await page.keyboard.press('Escape');await page.goto(root+'/cari');
 await page.getByRole('button',{name:'Simpan kos',exact:true}).first().click();
 await page.getByPlaceholder('contoh: rian.pratama@umrah.ac.id').fill('rian.pratama@mhs.umrah.ac.id');
 await page.getByPlaceholder('Masukkan kata sandi akun').fill('password123');
 const question=await page.locator('label[for="captcha-answer"]').innerText();await page.locator('#captcha-answer').fill(String(question.match(/\d+/g).map(Number).reduce((a,b)=>a+b,0)));
 await page.getByRole('button',{name:'Masuk ke Akun',exact:true}).click();await page.waitForURL(root+'/penyewa');
 await page.getByRole('button',{name:/Kos Tersimpan/}).click();await page.getByRole('button',{name:'Hapus kos tersimpan',exact:true}).first().waitFor();
 const data=await page.evaluate(()=>fetch('/api/bootstrap',{headers:{Accept:'application/json'}}).then(r=>r.json()));if(!data.savedKosIds.includes(savedId))throw new Error('Requested kos was not saved');
 await page.reload();await page.getByRole('button',{name:/Kos Tersimpan/}).click();await page.getByRole('button',{name:'Hapus kos tersimpan',exact:true}).first().waitFor();
 await page.screenshot({path:'docs/internal/browser/saved-kos-mobile.png',fullPage:true});
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw new Error('Saved kos mobile overflow');
 const menu=page.getByRole('button').filter({has:page.locator('img')}).first();await menu.click();await page.getByRole('button',{name:'Pengaturan Akun',exact:true}).click();
 await page.getByRole('heading',{name:'Pengaturan Akun',exact:true}).waitFor();await page.getByText('Lengkapi akun untuk pengajuan',{exact:true}).waitFor();
 await page.screenshot({path:'docs/internal/browser/account-settings-mobile.png',fullPage:true});
 if(errors.length)throw new Error(errors.join('\n'));console.log('Minimal registration, guest save followed by login, saved list after reload, account settings and mobile layout passed.');
} finally {
 if(savedId && !originallySaved)await page.evaluate(async id=>fetch('/api/saved-kos/'+id,{method:'DELETE',headers:{Accept:'application/json','X-CSRF-TOKEN':document.querySelector('meta[name="csrf-token"]').content}}),savedId);
 await browser.close();
}
