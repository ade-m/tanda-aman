import { test, expect } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
test('gambar dan PDF diproses lokal, ekspor valid, hapus dan seluler',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));const requests=[];page.on('request',r=>requests.push(r));
 await page.goto('/');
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
