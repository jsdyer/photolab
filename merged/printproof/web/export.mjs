import { limits } from './config.mjs';

// Canvas encoders often default to 96 dpi. Stamp the intended JFIF density.
// Browser re-encoding starts from pixels and carries no source EXIF through.
export function withDensity(data, dpi) {
  if (data[0] !== 255 || data[1] !== 216) throw new Error('JPEG output unavailable.');
  let result = data;
  if (!(data[2] === 255 && data[3] === 224 && data[5] >= 16 &&
        String.fromCharCode(...data.subarray(6,11)) === 'JFIF\0')) {
    const header = [255,224,0,16,74,70,73,70,0,1,1,1,0,0,0,0,0,0];
    result = new Uint8Array(data.length + header.length);
    result.set([255,216,...header]);
    result.set(data.subarray(2), 20);
  }
  result[13] = 1;
  const view = new DataView(result.buffer, result.byteOffset, result.byteLength);
  view.setUint16(14, dpi);
  view.setUint16(16, dpi);
  return result;
}
export async function jpeg(canvas) {
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', limits.quality));
  if (!blob) throw new Error('Cannot encode this size. Try a smaller print.');
  return withDensity(new Uint8Array(await blob.arrayBuffer()), limits.ppi);
}

// ZIP method 0 (store). JPEGs are already compressed. Batches are capped far below ZIP64.
const table = Uint32Array.from({length:256}, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
  return n;
});
export function crc32(data) {
  let n = 0xffffffff;
  for (const byte of data) n = (n >>> 8) ^ table[(n ^ byte) & 255];
  return (n ^ 0xffffffff) >>> 0;
}
export function zip(files) {
  const entries = [], directory = [];
  let offset = 0, length = 0;
  for (const { name, data } of files) {
    const bytes = new TextEncoder().encode(name);
    const checksum = crc32(data);
    for (const central of [false, true]) {
      const header = new Uint8Array((central ? 46 : 30) + bytes.length);
      const view = new DataView(header.buffer);
      const short = (at, n) => view.setUint16(at, n, true);
      const long = (at, n) => view.setUint32(at, n, true);
      long(0, central ? 0x02014b50 : 0x04034b50);
      if (central) { short(4, 20); long(42, offset); }
      const base = central ? 6 : 4;
      short(base,20);
      short(base+2,0x800); // UTF-8
      short(base+8,33); // 1980-01-01, no personal timestamps
      long(base+10,checksum);
      long(base+14,data.length);
      long(base+18,data.length);
      short(base+22,bytes.length);
      header.set(bytes, header.length - bytes.length);
      if (central) {
        directory.push(header);
        length += header.length;
      } else entries.push(header,data);
    }
    offset += 30 + bytes.length + data.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);
  end.setUint16(8,files.length,true);
  end.setUint16(10,files.length,true);
  end.setUint32(12,length,true);
  end.setUint32(16,offset,true);
  return new Blob([...entries,...directory,end], { type:'application/zip' });
}
