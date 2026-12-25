import b64 from './src/core/words-data.js';import{inflateRawSync}from'zlib';import fs from 'fs';const data=JSON.parse(inflateRawSync(Buffer.from(b64,'base64')).toString());
const W=data.words,o=[];let prev='';for(const e of W.split(' ')){prev=prev.slice(0,parseInt(e[0],36))+e.slice(1);o.push(prev)}
const v=new Set(o);const c=new Set();for(const f of['index.noun','index.adj'])for(const l of fs.readFileSync('package/dict/'+f,'utf8').split('\n')){const w=l.split(' ')[0];if(!/^[a-z]+(_[a-z]+){1,2}$/.test(w))continue;const p=w.split('_');if(p.every(x=>v.has(x)))c.add(p.join(' '))}
fs.writeFileSync('vocab.json',JSON.stringify({words:o,pairs:[...c]}));console.log(o.length,c.size,[...c].filter((_,i)=>i%900==0).join(', '))
