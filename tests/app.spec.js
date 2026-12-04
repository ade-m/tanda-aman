import { test, expect } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
test('gambar dan PDF diproses lokal, ekspor valid, hapus dan seluler',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));const requests=[];page.on('request',r=>requests.push(r));
 await page.goto('/');await expect(page.locator('#readerPanel')).toBeHidden();
 const png=await page.evaluate(async()=>{const c=document.createElement('canvas');c.width=900;c.height=600;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,900,600);x.fillStyle='black';x.fillText('DOKUMEN UJI SINTETIS',100,100);return c.toDataURL().split(',')[1]});
 await page.locator('#file').setInputFiles({name:'contoh.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await expect(page.locator('#canvas')).toBeVisible();await expect(page.locator('#status')).toContainText('Siap');
 await page.locator('#text').fill('KHUSUS BANK CONTOH');const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);expect(download.suggestedFilename()).toBe('contoh-watermark.png');
 const doc=await PDFDocument.create();doc.addPage([600,400]);doc.addPage([400,600]);await page.locator('#file').setInputFiles({name:'uji.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())});await expect(page.locator('#status')).toContainText('Siap');await expect(page.locator('#pageinfo')).toHaveText('1 / 2');await page.locator('#next').click();await expect(page.locator('#pageinfo')).toHaveText('2 / 2');
 const [pdfDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);const fs=await import('node:fs/promises');const exported=await PDFDocument.load(await fs.readFile(await pdfDownload.path()));expect(exported.getPageCount()).toBe(2);
 await page.locator('#clear').click();await expect(page.locator('#canvas')).toBeHidden();await expect(page.locator('#download')).toBeDisabled();
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 expect(requests.filter(r=>r.method()!=='GET')).toEqual([]);expect(requests.every(r=>r.url().startsWith('http://127.0.0.1:4173/')||r.url().startsWith('blob:'))).toBeTruthy();expect(errors).toEqual([]);
 await page.screenshot({path:'test-results/mobile.png',fullPage:true});
});

test('steganografi UTF-8 tetap terbaca dari PNG unduhan dan mode hitam putih',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');
 const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=640;c.height=400;const ctx=c.getContext('2d');ctx.fillStyle='#e3396b';ctx.fillRect(0,0,640,400);return c.toDataURL().split(',')[1];});
 await page.locator('#file').setInputFiles({name:'warna.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await expect(page.locator('#status')).toContainText('Siap');
 const colored=await page.locator('#canvas').evaluate(c=>{const p=c.getContext('2d').getImageData(0,0,1,1).data;return p[0]!==p[1];});expect(colored).toBe(true);
 await page.locator('#outputMode').selectOption('grayscale');await expect.poll(()=>page.locator('#canvas').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=0;i<d.length;i+=4)if(d[i]!==d[i+1]||d[i]!==d[i+2])return false;return true;})).toBe(true);
 await page.locator('#stegoEnabled').check();const message='Untuk PT Contoh · 私密 🔒 <script>alert(1)</script>';await page.locator('#stegoMessage').fill(message);
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);
 await page.getByRole('tab',{name:'Baca pesan tersembunyi'}).click();await expect(page.locator('#watermarkPanel')).toBeHidden();const fs=await import('node:fs/promises');const downloaded=await fs.readFile(await download.path());await page.locator('#readFile').setInputFiles({name:'hasil.png',mimeType:'image/png',buffer:downloaded});await expect(page.locator('#readResult')).toHaveText(message);expect(await page.locator('#readResult script').count()).toBe(0);
 await page.locator('#clearRead').click();await expect(page.locator('#readResult')).toBeHidden();
 await page.locator('#readFile').setInputFiles({name:'gagal.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await expect(page.locator('#readStatus')).toContainText('Tidak ditemukan');
 await page.getByRole('tab',{name:'Buat watermark'}).click();await expect(page.locator('#readerPanel')).toBeHidden();const doc=await PDFDocument.create();doc.addPage([400,600]);await page.locator('#file').setInputFiles({name:'contoh.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())});await expect(page.locator('#status')).toContainText('Siap');await expect(page.locator('#stegoEnabled')).toBeDisabled();await expect(page.locator('#stegoHint')).toContainText('PDF tetap mendapat watermark visual');
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();expect(errors).toEqual([]);
});
