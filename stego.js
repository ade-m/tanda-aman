// Versioned local PNG payload: signature, byte length, CRC-32, UTF-8 message.
const MAGIC = new Uint8Array([84,65,78,68,65,83,71,49]);
const HEADER = 16;
export const MAX_MESSAGE_BYTES = 4096;
function crc32(bytes) {
 let crc = 0xffffffff;
 for (const byte of bytes) { crc ^= byte; for (let bit=0;bit<8;bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0); }
 return (crc ^ 0xffffffff) >>> 0;
}
export function embedMessage(imageData, text) {
 const message = new TextEncoder().encode(text);
 if (!message.length) throw Error('Isi pesan tersembunyi terlebih dahulu.');
 if (message.length > MAX_MESSAGE_BYTES) throw Error('Pesan tersembunyi maksimal 4096 byte UTF-8.');
 const payload = new Uint8Array(HEADER + message.length);
 payload.set(MAGIC);const view = new DataView(payload.buffer);
 view.setUint32(8,message.length);view.setUint32(12,crc32(message));payload.set(message,HEADER);
 const pixels=imageData.data;
 let available=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]===255)available+=3;
 if(available<payload.length*8)throw Error('Gambar terlalu kecil untuk pesan ini. Pendekkan pesannya.');
 let bit=0;
 for(let i=0;i<pixels.length&&bit<payload.length*8;i+=4){if(pixels[i+3]!==255)continue;for(let channel=0;channel<3&&bit<payload.length*8;channel++,bit++)pixels[i+channel]=(pixels[i+channel]&254)|((payload[bit>>3]>>(7-(bit%8)))&1);}
 return imageData;
}
export function extractMessage(imageData) {
 const pixels=imageData.data;let index=0,channel=0;
 function byte(){let value=0;for(let bit=0;bit<8;bit++){while(index<pixels.length&&pixels[index+3]!==255){index+=4;channel=0;}if(index>=pixels.length)throw Error('Pesan tidak lengkap atau gambar telah berubah.');value=(value<<1)|(pixels[index+channel]&1);if(++channel===3){channel=0;index+=4;}}return value;}
 if(pixels.length/4*3<HEADER*8)return null;
 const header=new Uint8Array(HEADER);for(let i=0;i<HEADER;i++)header[i]=byte();
 if(!MAGIC.every((v,i)=>header[i]===v))return null;
 const view=new DataView(header.buffer),length=view.getUint32(8);
 if(!length||length>MAX_MESSAGE_BYTES||((HEADER+length)*8)>pixels.length/4*3)throw Error('Pesan tidak valid atau gambar telah berubah.');
 const message=new Uint8Array(length);for(let i=0;i<length;i++)message[i]=byte();
 if(crc32(message)!==view.getUint32(12))throw Error('Pesan rusak. Gambar mungkin sudah dikompresi atau diedit.');
 return new TextDecoder('utf-8',{fatal:true}).decode(message);
}
