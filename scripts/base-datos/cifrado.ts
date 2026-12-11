import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
const cabecera=Buffer.from('ENSAYAYA1');
export function cifrarRespaldo(dump:Buffer,key:Buffer):Buffer{
  if(key.length!==32)throw new Error('La clave debe contener 32 bytes.');
  if(dump.subarray(0,5).toString()!=='PGDMP')throw new Error('Formato de respaldo inválido.');
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
  const encrypted=Buffer.concat([cipher.update(dump),cipher.final()]);
  return Buffer.concat([cabecera,iv,cipher.getAuthTag(),encrypted]);
}
export function descifrarRespaldo(archive:Buffer,key:Buffer):Buffer{
  if(key.length!==32||archive.length<42||!archive.subarray(0,9).equals(cabecera))throw new Error('Respaldo cifrado inválido.');
  const decipher=createDecipheriv('aes-256-gcm',key,archive.subarray(9,21));
  decipher.setAuthTag(archive.subarray(21,37));
  const dump=Buffer.concat([decipher.update(archive.subarray(37)),decipher.final()]);
  if(dump.subarray(0,5).toString()!=='PGDMP'){dump.fill(0);throw new Error('Formato de respaldo inválido.');}
  return dump;
}
