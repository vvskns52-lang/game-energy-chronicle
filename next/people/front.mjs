import fs from 'fs';const D=JSON.parse(fs.readFileSync('/tmp/built.json')),A=JSON.parse(fs.readFileSync('w/ask.json')),o={};
for(const [n,x,z] of A){let y=0;for(const b of D.bodies){const f=b.file.replace('.part','');if(!f.startsWith(n+'_')||/metal|hands|legs/.test(f))continue;const u=Buffer.from(D.shapes[b.shape].positions,'base64'),P=new Float32Array(u.buffer.slice(u.byteOffset,u.byteOffset+u.length));for(let i=0;i<P.length;i+=3)if(Math.hypot(P[i]-x,P[i+2]-z)<13&&P[i+1]<y)y=P[i+1]}o[`${n},${x.toFixed(0)},${Math.round(z)}`]=y}
fs.writeFileSync('w/front.json',JSON.stringify(o));console.log(o)
