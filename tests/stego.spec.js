import { test, expect } from '@playwright/test';
import {embedMessage,extractMessage} from '../stego.js';
const pixels=()=>({data:new Uint8ClampedArray(200*100*4).fill(255)});
test('payload rusak, kapasitas, dan batas pesan ditangani',()=>{
 const data=embedMessage(pixels(),'Tujuan: verifikasi');expect(extractMessage(data)).toBe('Tujuan: verifikasi');
 const channel=16*8;data.data[Math.floor(channel/3)*4+channel%3]^=1;expect(()=>extractMessage(data)).toThrow('Pesan rusak');
 expect(()=>embedMessage({data:new Uint8ClampedArray(4).fill(255)},'test')).toThrow('Gambar terlalu kecil');expect(()=>embedMessage(pixels(),'x'.repeat(4097))).toThrow('maksimal');
 expect(extractMessage(pixels())).toBeNull();
});
