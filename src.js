import './style.css';
import {embedMessage, extractMessage} from './stego.js';
import { PDFDocument } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjs.GlobalWorkerOptions.workerSrc = worker;
const $ = id => document.getElementById(id);
let source = null, pdf = null, image = null, page = 1, generation = 0, loadGeneration = 0, busy = false;
const status = text => { $('status').textContent = text; };
const settings = () => ({ text: $('text').value.trim() + ($('date').checked ? ` · ${new Date().toLocaleDateString('id-ID')}` : ''), opacity: +$('opacity').value/100, size: +$('size').value/100, angle: +$('angle').value * Math.PI/180, color: $('color').value, density: +$('density').value });
function mark(ctx,w,h){
 const s=settings(); if(!s.text.trim()) return;
 let fs=Math.max(12,Math.min(w,h)*s.size);
 ctx.save();ctx.globalAlpha=s.opacity;ctx.fillStyle=s.color;
 ctx.font=`600 ${fs}px Arial, sans-serif`;
 // Keep even long labels within a tile so multiple copies remain visible.
 const maxTextWidth=Math.min(w,h)*0.65;
 if(ctx.measureText(s.text).width>maxTextWidth){fs*=maxTextWidth/ctx.measureText(s.text).width;ctx.font=`600 ${fs}px Arial, sans-serif`;}
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.translate(w/2,h/2);ctx.rotate(s.angle);
 const extent=Math.hypot(w,h), stepX=ctx.measureText(s.text).width+Math.min(w,h)*0.06, stepY=Math.min(w,h)/s.density;
 const rows=Math.ceil(extent/stepY), columns=Math.ceil(extent/stepX);
 for(let row=-rows;row<=rows;row++)for(let column=-columns;column<=columns;column++)ctx.fillText(s.text,column*stepX+(Math.abs(row)%2)*stepX/2,row*stepY);
 ctx.restore();
}
async function baseCanvas(number=page){
 const c=document.createElement('canvas');
 if(pdf){const p=await pdf.getPage(number);const original=p.getViewport({scale:1});const scale=Math.min(2,2600/Math.max(original.width,original.height));const v=p.getViewport({scale});c.width=Math.round(v.width);c.height=Math.round(v.height);await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;}
 else {const scale=Math.min(1,5000/Math.max(image.width,image.height));c.width=Math.round(image.width*scale);c.height=Math.round(image.height*scale);c.getContext('2d').drawImage(image,0,0,c.width,c.height);}
 return c;
}
function finishCanvas(c, embed=false){
 const ctx=c.getContext('2d');
 // Flatten transparency to white before grayscale and hidden-bit encoding.
 ctx.save();ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#ffffff';ctx.fillRect(0,0,c.width,c.height);ctx.restore();
 if($('outputMode').value==='grayscale'){
 const pixels=ctx.getImageData(0,0,c.width,c.height);for(let i=0;i<pixels.data.length;i+=4){const gray=Math.round(.299*pixels.data[i]+.587*pixels.data[i+1]+.114*pixels.data[i+2]);pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=gray;}ctx.putImageData(pixels,0,0);
 }
 if(embed&&$('stegoEnabled').checked){ctx.putImageData(embedMessage(ctx.getImageData(0,0,c.width,c.height),$('stegoMessage').value.trim()),0,0);}
}
function syncStego(){
 $('stegoEnabled').disabled=!!pdf||busy;
 $('stegoFields').hidden=!$('stegoEnabled').checked||!!pdf;
 $('stegoHint').textContent=pdf?'Steganografi tersedia untuk gambar dengan hasil PNG. PDF tetap mendapat watermark visual.':'Untuk hasil PNG. Pesan disembunyikan, bukan dienkripsi. Jangan isi kata sandi atau rahasia sensitif.';
}
$('stegoEnabled').addEventListener('change',syncStego);
async function render(){if(!source)return;const token=++generation;try{const c=await baseCanvas();if(token!==generation)return;mark(c.getContext('2d'),c.width,c.height);finishCanvas(c);const target=$('canvas');target.width=c.width;target.height=c.height;target.getContext('2d').drawImage(c,0,0);$('pageinfo').textContent=`${page} / ${pdf?.numPages||1}`;$('prev').disabled=page===1;$('next').disabled=page===(pdf?.numPages||1);}catch(e){status('Pratinjau gagal ditampilkan. Coba dokumen lain.');}}
function clear(){++loadGeneration;++generation;source?.task?.destroy();image?.close();source=pdf=image=null;page=1;syncStego();$('file').value='';$('canvas').hidden=true;$('empty').hidden=false;$('pagination').hidden=true;$('fileinfo').hidden=true;$('download').disabled=true;$('previewmeta').textContent='Contoh dokumen';status('Dokumen dilepas dari aplikasi.');}
async function load(file){if(!file||busy)return;clear();const token=++loadGeneration;if(file.size>25*1024*1024){status('Ukuran file maksimal 25 MB.');return;}if(!['image/jpeg','image/png','image/webp','application/pdf'].includes(file.type)){status('Gunakan JPG, PNG, WebP, atau PDF.');return;}
 status('Membuka dokumen di perangkat Anda…');
 try{const bytes=await file.arrayBuffer();let nextPdf=null,nextImage=null,task=null;if(file.type==='application/pdf'){task=pdfjs.getDocument({data:new Uint8Array(bytes.slice(0)),isEvalSupported:false});nextPdf=await task.promise;if(nextPdf.numPages>100){await task.destroy();throw Error('PDF maksimal 100 halaman.');}}else{nextImage=await createImageBitmap(file);if(nextImage.width*nextImage.height>60000000){nextImage.close();throw Error('Resolusi gambar terlalu besar. Maksimal 60 megapiksel.');}}
 if(token!==loadGeneration){task?.destroy();nextImage?.close();return;}source={file,bytes,task};pdf=nextPdf;image=nextImage;syncStego();$('filename').textContent=file.name;$('fileinfo').hidden=false;$('canvas').hidden=false;$('empty').hidden=true;$('pagination').hidden=!pdf;$('previewmeta').textContent=pdf?`${pdf.numPages} halaman · PDF`:'Gambar · ekspor PNG';$('download').disabled=false;await render();status('Siap. Sesuaikan watermark, lalu unduh salinannya.');
 }catch(e){if(token!==loadGeneration)return;clear();status(e.name==='PasswordException'?'PDF terkunci. Buka kunci PDF sebelum menambah watermark.':e.message?.startsWith('PDF maksimal')||e.message?.startsWith('Resolusi')?e.message:'File tidak dapat dibuka. Pastikan file valid dan PDF tidak terkunci.');}}
$('file').addEventListener('change',e=>load(e.target.files[0]));$('clear').onclick=clear;
$('drop').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('file').click();}});
for(const event of ['dragover','dragleave','drop'])$('drop').addEventListener(event,e=>{e.preventDefault();$('drop').classList.toggle('drag',event==='dragover');if(event==='drop')load(e.dataTransfer.files[0]);});
for(const id of ['text','opacity','size','angle','color','date','density','outputMode'])$(id).addEventListener('input',()=>{$('opacityValue').value=`${$('opacity').value}%`;$('sizeValue').value=+$('size').value<3?'Kecil':+$('size').value>5?'Besar':'Sedang';render();});
document.querySelectorAll('[data-text]').forEach(b=>b.onclick=()=>{$('text').value=b.dataset.text;render();});
$('prev').onclick=()=>{if(page>1){page--;render();}};$('next').onclick=()=>{if(pdf&&page<pdf.numPages){page++;render();}};
const blobOf=c=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Gagal membuat gambar.')),'image/png'));
$('download').onclick=async()=>{if(!source||busy)return;if(!$('text').value.trim()){status('Isi teks watermark terlebih dahulu.');$('text').focus();return;}if(!pdf&&$('stegoEnabled').checked&&!$('stegoMessage').value.trim()){status('Isi pesan tersembunyi terlebih dahulu.');$('stegoMessage').focus();return;}busy=true;document.querySelectorAll('aside input,aside button,aside textarea,aside select').forEach(e=>e.disabled=true);$('drop').style.pointerEvents='none';
 try{let blob,extension;if(pdf){const out=await PDFDocument.create();for(let n=1;n<=pdf.numPages;n++){status(`Menyiapkan halaman ${n} dari ${pdf.numPages}…`);const c=await baseCanvas(n);mark(c.getContext('2d'),c.width,c.height);finishCanvas(c);const png=await out.embedPng(await(await blobOf(c)).arrayBuffer());const original=await pdf.getPage(n);const v=original.getViewport({scale:1});out.addPage([v.width,v.height]).drawImage(png,{x:0,y:0,width:v.width,height:v.height});}blob=new Blob([await out.save()],{type:'application/pdf'});extension='pdf';}else{const c=await baseCanvas();mark(c.getContext('2d'),c.width,c.height);finishCanvas(c,true);blob=await blobOf(c);extension='png';}
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`${source.file.name.replace(/\.[^.]+$/,'')}-watermark.${extension}`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status('Salinan ber-watermark berhasil dibuat. File asli tidak berubah.');
 }catch(e){status(e.message?.startsWith('Pesan')||e.message?.startsWith('Gambar terlalu')?e.message:'Unduhan gagal dibuat. Coba file yang lebih kecil.');}finally{busy=false;document.querySelectorAll('aside input,aside button,aside textarea,aside select').forEach(e=>e.disabled=false);$('drop').style.pointerEvents='';syncStego();}};

let readGeneration=0;
$('clearRead').onclick=()=>{++readGeneration;$('readFile').value='';$('readResult').textContent='';$('readResult').hidden=true;$('readStatus').textContent='Hasil pemeriksaan dihapus.';$('clearRead').hidden=true;};
$('readFile').addEventListener('change',async e=>{
 const token=++readGeneration,file=e.target.files[0];$('readResult').textContent='';$('readResult').hidden=true;$('readStatus').textContent='';if(!file)return;$('clearRead').hidden=false;
 if(file.type!=='image/png'||file.size>25*1024*1024){$('readStatus').textContent='Pilih PNG maksimal 25 MB.';return;}
 let bitmap;
 try{bitmap=await createImageBitmap(file);if(token!==readGeneration)return;if(bitmap.width*bitmap.height>60000000)throw Error('Resolusi gambar terlalu besar. Maksimal 60 megapiksel.');const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);const message=extractMessage(ctx.getImageData(0,0,c.width,c.height));$('readStatus').textContent=message===null?'Tidak ditemukan pesan Tanda Aman. Pesan mungkin tidak ada atau sudah hilang setelah gambar diubah.':'Pesan ditemukan. Pesan ini tidak memverifikasi identitas pengirim.';if(message!==null){$('readResult').textContent=message;$('readResult').hidden=false;}}
 catch(e){if(token===readGeneration)$('readStatus').textContent=e.message?.startsWith('Pesan')||e.message?.startsWith('Resolusi')?e.message:'PNG tidak dapat diperiksa.';}finally{bitmap?.close();}
});

const toolTabs=[$('watermarkTab'),$('readerTab')];
function selectToolTab(tab){
 for(const item of toolTabs){const active=item===tab;item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;$(item.getAttribute('aria-controls')).hidden=!active;}
}
for(const tab of toolTabs){
 tab.addEventListener('click',()=>selectToolTab(tab));
 tab.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();
 const index=e.key==='Home'?0:e.key==='End'?toolTabs.length-1:(toolTabs.indexOf(tab)+(e.key==='ArrowRight'?1:-1)+toolTabs.length)%toolTabs.length;
 selectToolTab(toolTabs[index]);toolTabs[index].focus();
 });
}
