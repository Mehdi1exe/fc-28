(() => {
"use strict";
const canvas=document.getElementById("gl"), overlay=document.getElementById("overlay");
const gl=canvas.getContext("webgl",{antialias:true,alpha:false,powerPreference:"high-performance"});
if(!gl){overlay.style.display="grid";overlay.querySelector(".overlay-title").textContent="WEBGL NICHT VERFÜGBAR";overlay.querySelector(".overlay-sub").textContent="BITTE EINEN BROWSER MIT WEBGL NUTZEN";return;}
const vs=`attribute vec3 aPos; attribute vec3 aNorm; uniform mat4 uMVP; uniform mat4 uModel; uniform vec3 uScale; uniform float uRotation; varying vec3 vNorm; varying vec3 vWorld; varying vec3 vObj; void main(){vec4 world=uModel*vec4(aPos,1.0);gl_Position=uMVP*vec4(aPos,1.0);float c=cos(uRotation),s=sin(uRotation);vec3 n=aNorm/uScale;vNorm=normalize(vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z));vWorld=world.xyz;vObj=aPos;}`;
const fs=`precision mediump float; uniform vec4 uColor; uniform vec3 uLight; uniform vec3 uEye; uniform float uTime; varying vec3 vNorm; varying vec3 vWorld; varying vec3 vObj; void main(){vec3 N=normalize(vNorm);vec3 L=normalize(uLight);vec3 V=normalize(uEye-vWorld);vec3 H=normalize(L+V);float ndl=max(dot(N,L),0.0);float wrap=max((dot(N,L)+0.22)/1.22,0.0);float roughSpec=pow(max(dot(N,H),0.0),mix(18.0,54.0,ndl))*0.22;float fres=pow(1.0-max(dot(N,V),0.0),3.0);vec3 base=uColor.rgb;bool turf=base.g>base.r*1.55&&base.g>base.b*1.25;if(turf){float broad=sin(vWorld.x*0.21+sin(vWorld.z*.12))*0.024;float grain=sin(vWorld.x*4.9+sin(vWorld.z*2.1))*sin(vWorld.z*5.2)*0.017;float micro=sin(vWorld.x*31.0+vWorld.z*17.0)*sin(vWorld.z*29.0)*0.006;float mow=0.976+0.024*sin((vWorld.x+26.0)*0.785);base*=1.0+broad+grain+micro;base*=mow;}vec3 hemi=mix(vec3(.10,.15,.20),vec3(.39,.48,.48),max(N.y,0.0));vec3 lit=base*(hemi+wrap*.66)+vec3(roughSpec)+base*fres*.13;float brightness=dot(base,vec3(.2126,.7152,.0722));float glow=smoothstep(.78,.99,brightness);lit+=base*glow*.34;if(!turf){lit+=base*(.018+.012*sin(uTime*1.6+vWorld.x*.1));}float fog=smoothstep(86.0,155.0,length(uEye-vWorld));vec3 fogColor=vec3(.018,.048,.077);vec3 color=mix(lit,fogColor,fog);color=pow(max(color,vec3(0.0)),vec3(.90));gl_FragColor=vec4(color,uColor.a);}`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);
if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
const loc={pos:gl.getAttribLocation(prog,"aPos"),norm:gl.getAttribLocation(prog,"aNorm"),mvp:gl.getUniformLocation(prog,"uMVP"),model:gl.getUniformLocation(prog,"uModel"),color:gl.getUniformLocation(prog,"uColor"),light:gl.getUniformLocation(prog,"uLight"),scale:gl.getUniformLocation(prog,"uScale"),rotation:gl.getUniformLocation(prog,"uRotation"),eye:gl.getUniformLocation(prog,"uEye"),time:gl.getUniformLocation(prog,"uTime")};
gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.clearColor(.025,.075,.09,1);gl.uniform3f(loc.light,-.42,1,.34);

function mesh(positions,normals,indices){const p=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,p);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(positions),gl.STATIC_DRAW);const n=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,n);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(normals),gl.STATIC_DRAW);const ix=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ix);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);return {p,n,ix,count:indices.length,positions,normals,indices};}
function cube(){const faces=[
[[0,0,1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[0,0,-1],[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],
[[1,0,0],[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,0,0],[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],
[[0,1,0],[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[0,-1,0],[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]];
let p=[],n=[],ix=[];for(const f of faces){let b=p.length/3;for(let i=1;i<5;i++){p.push(...f[i]);n.push(...f[0]);}ix.push(b,b+1,b+2,b,b+2,b+3);}return mesh(p,n,ix);}
function sphere(rows=18,cols=24){let p=[],n=[],ix=[];for(let y=0;y<=rows;y++){let v=y/rows,phi=v*Math.PI;for(let x=0;x<=cols;x++){let u=x/cols,theta=u*Math.PI*2;let nx=-Math.cos(theta)*Math.sin(phi),ny=Math.cos(phi),nz=Math.sin(theta)*Math.sin(phi);p.push(nx,ny,nz);n.push(nx,ny,nz);}}for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){let a=y*(cols+1)+x,b=a+cols+1;ix.push(a,b,a+1,b,b+1,a+1);}return mesh(p,n,ix);}
function cylinder(segments=18){let p=[],n=[],ix=[];for(let y=0;y<2;y++)for(let i=0;i<=segments;i++){let a=i/segments*Math.PI*2,x=Math.cos(a),z=Math.sin(a);p.push(x,y-.5,z);n.push(x,0,z);}for(let i=0;i<segments;i++){let a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);}return mesh(p,n,ix);}
const M={cube:cube(),sphere:sphere(22,30),cyl:cylinder(),crowdSphere:sphere(4,5)};
function mergeInstances(instances){let ps=[],ns=[],ids=[],offset=0;for(const it of instances){const src=M[it.shape],x=it.x,y=it.y,z=it.z,sx=it.sx,sy=it.sy,sz=it.sz,c=Math.cos(it.rot||0),sn=Math.sin(it.rot||0);for(let i=0;i<src.positions.length;i+=3){let px=src.positions[i]*sx,pz=src.positions[i+2]*sz;ps.push(x+c*px+sn*pz,y+src.positions[i+1]*sy,z-sn*px+c*pz);let nx=src.normals[i]/sx,ny=src.normals[i+1]/sy,nz=src.normals[i+2]/sz;let nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;ns.push(c*nx+sn*nz,ny,-sn*nx+c*nz);}for(const id of src.indices)ids.push(offset+id);offset+=src.positions.length/3;}return mesh(ps,ns,ids);}
function buildCrowdGeometry(){const groups=[[],[],[],[]],palette=[0,1,2,3];let seed=37;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const addFan=(x,y,z)=>{let g=Math.floor(rnd()*4),lean=(rnd()-.5)*.10;groups[g].push({shape:"cube",x,y:y-.12,z,sx:.15,sy:.34,sz:.12,rot:lean});groups[g].push({shape:"crowdSphere",x:x+lean*.2,y:y+.13,z,sx:.115,sy:.115,sz:.115,rot:0});};
for(const side of [-1,1])for(let row=0;row<7;row++)for(let j=0;j<48;j++)addFan(side*(29.2+row*1.05),2.45+row*.52,-40+j*1.68);
for(const end of [-1,1])for(let row=0;row<5;row++)for(let j=0;j<28;j++)addFan(-24+j*1.78,2.4+row*.52,end*(43.4+row*.9));
return groups.map(g=>mergeInstances(g));}
const crowdGeometry=buildCrowdGeometry();
function buildStadiumGeometry(){const stands=[],roof=[],metal=[],lights=[],adsBlue=[],adsRed=[],ribbon=[],screens=[],tierLines=[];const box=(list,x,y,z,sx,sy,sz,rot=0)=>list.push({shape:"cube",x,y,z,sx,sy,sz,rot});
 for(const side of [-1,1]){
  box(stands,side*31.6,1.65,0,3.4,1.8,46);box(stands,side*33.1,3.65,0,2.8,1.0,46);box(stands,side*34.4,5.25,0,2.2,.65,46);
  box(metal,side*31.0,.48,0,3.0,.20,45);
  box(roof,side*34.7,7.0,0,2.5,.28,47);box(roof,side*35.1,7.45,0,2.1,.10,45);
  for(let z=-40;z<=40;z+=20)box(metal,side*34.4,4.7,z,.28,4.4,.32);
  box(adsBlue,side*27.3,.52,0,.18,.48,37);
  box(ribbon,side*34.35,6.28,0,.34,.15,43);
  for(let tier=0;tier<5;tier++)box(tierLines,side*(32.1+tier*.82),2.75+tier*.78,0,.13,.075,45);
  for(let rail=-1;rail<=1;rail++)box(metal,side*33.2,4.35,rail*22,.45,.16,.28);
  for(let k=0;k<8;k++)box(k%2?adsBlue:adsRed,side*27.08,.56,-32+k*9,.08,.30,6);
 }
 for(const end of [-1,1]){
  box(stands,0,1.6,end*45.7,27,1.8,3.1);box(stands,0,3.6,end*47.5,27,1.0,2.3);box(stands,0,5.2,end*48.8,27,.65,1.6);
  box(roof,0,7.0,end*48.8,27,.28,2.4);box(ribbon,0,6.28,end*48.1,25,.15,.28);
  box(screens,0,6.10,end*43.9,8.7,1.35,.20);box(metal,0,6.10,end*43.75,9.0,1.52,.12);
  box(tierLines,0,2.65,end*46.6,25,.075,.22);box(tierLines,0,4.48,end*48.0,24,.075,.20);
 }
 for(const side of [-1,1])for(const z of [-35,35]){box(lights,side*35.7,8.0,z,.17,3.2,.17);box(lights,side*35.7,9.7,z,1.8,.3,1.1);for(let a=0;a<3;a++)lights.push({shape:"sphere",x:side*35.15+a*.5,y:9.72,z,sx:.12,sy:.10,sz:.12});}
 return {stands:mergeInstances(stands),roof:mergeInstances(roof),metal:mergeInstances(metal),lights:mergeInstances(lights),adsBlue:mergeInstances(adsBlue),adsRed:mergeInstances(adsRed),ribbon:mergeInstances(ribbon),screens:mergeInstances(screens),tierLines:mergeInstances(tierLines)};}
const stadiumGeometry=buildStadiumGeometry();
function buildFieldGeometry(){const grassA=[],grassB=[],lines=[],nets=[];const box=(list,x,y,z,sx,sy,sz,rot=0)=>list.push({shape:"cube",x,y,z,sx,sy,sz,rot});
 for(let i=0;i<13;i++)box(i%2?grassA:grassB,-24+i*4,.006,0,2,.008,42.8);
 box(lines,0,.025,-42,.12,.04,26);box(lines,0,.025,42,.12,.04,26);box(lines,-26,.025,0,.12,.04,42);box(lines,26,.025,0,.12,.04,42);box(lines,0,.03,0,26,.04,.12);
 for(let i=0;i<40;i++){let a=i/40*Math.PI*2;box(lines,Math.cos(a)*9,.045,Math.sin(a)*9,.11,.035,.43,a);}
 lines.push({shape:"sphere",x:0,y:.055,z:0,sx:.18,sy:.045,sz:.18});
 for(const sign of [-1,1]){
  box(lines,0,.03,sign*34,17,.04,.11);box(lines,-17,.03,sign*38,.11,.04,4);box(lines,17,.03,sign*38,.11,.04,4);
  box(lines,0,.03,sign*38,7,.04,.11);box(lines,-7,.03,sign*40,.11,.04,2);box(lines,7,.03,sign*40,.11,.04,2);box(lines,0,.05,sign*30,.22,.05,.22);
  box(lines,-3.7,2,sign*42,.18,2,.18);box(lines,3.7,2,sign*42,.18,2,.18);box(lines,0,4,sign*42,3.8,.18,.18);
  for(let n=0;n<=8;n++)box(nets,-3.6+n*.9,2,sign*44.6,.035,1.9,.035);
  for(let n=0;n<=4;n++)box(nets,0,.2+n*.9,sign*44.6,3.65,.025,.025);
  for(let n=0;n<=4;n++)box(nets,-3.6+n*1.8,2,sign*43.3,.025,2,.025);
 }
 return {grassA:mergeInstances(grassA),grassB:mergeInstances(grassB),lines:mergeInstances(lines),nets:mergeInstances(nets)};}
const fieldGeometry=buildFieldGeometry();
function matMul(a,b){let o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
function T(x,y,z){let m=I();m[12]=x;m[13]=y;m[14]=z;return m;}
function S(x,y,z){let m=I();m[0]=x;m[5]=y;m[10]=z;return m;}
function RY(a){let m=I(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m;}
function I(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);}
function perspective(fovy,aspect,near,far){let f=1/Math.tan(fovy/2),nf=1/(near-far),m=new Float32Array(16);m[0]=f/aspect;m[5]=f;m[10]=(far+near)*nf;m[11]=-1;m[14]=2*far*near*nf;return m;}
function norm3(a){let l=Math.hypot(...a)||1;return a.map(v=>v/l);}
function lookAt(eye,center,up){let z=norm3([eye[0]-center[0],eye[1]-center[1],eye[2]-center[2]]),x=norm3([up[1]*z[2]-up[2]*z[1],up[2]*z[0]-up[0]*z[2],up[0]*z[1]-up[1]*z[0]]),y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]],m=I();m[0]=x[0];m[1]=y[0];m[2]=z[0];m[4]=x[1];m[5]=y[1];m[6]=z[1];m[8]=x[2];m[9]=y[2];m[10]=z[2];m[12]=-(x[0]*eye[0]+x[1]*eye[1]+x[2]*eye[2]);m[13]=-(y[0]*eye[0]+y[1]*eye[1]+y[2]*eye[2]);m[14]=-(z[0]*eye[0]+z[1]*eye[1]+z[2]*eye[2]);return m;}
let view=I(),proj=I(),viewProj=I();
function drawMesh(q,color){let model=I(),mvp=matMul(viewProj,model);gl.uniformMatrix4fv(loc.model,false,model);gl.uniformMatrix4fv(loc.mvp,false,mvp);gl.uniform3f(loc.scale,1,1,1);gl.uniform1f(loc.rotation,0);gl.uniform4f(loc.color,color[0],color[1],color[2],1);gl.bindBuffer(gl.ARRAY_BUFFER,q.p);gl.enableVertexAttribArray(loc.pos);gl.vertexAttribPointer(loc.pos,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,q.n);gl.enableVertexAttribArray(loc.norm);gl.vertexAttribPointer(loc.norm,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,q.ix);gl.drawElements(gl.TRIANGLES,q.count,gl.UNSIGNED_SHORT,0);}
function drawLocalMesh(q,x,y,z,rot,color){let model=matMul(T(x,y,z),RY(rot)),mvp=matMul(viewProj,model);gl.uniformMatrix4fv(loc.model,false,model);gl.uniformMatrix4fv(loc.mvp,false,mvp);gl.uniform3f(loc.scale,1,1,1);gl.uniform1f(loc.rotation,rot);gl.uniform4f(loc.color,color[0],color[1],color[2],1);gl.bindBuffer(gl.ARRAY_BUFFER,q.p);gl.enableVertexAttribArray(loc.pos);gl.vertexAttribPointer(loc.pos,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,q.n);gl.enableVertexAttribArray(loc.norm);gl.vertexAttribPointer(loc.norm,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,q.ix);gl.drawElements(gl.TRIANGLES,q.count,gl.UNSIGNED_SHORT,0);}
function draw(which,x,y,z,sx,sy,sz,color,rot=0){let model=matMul(matMul(T(x,y,z),RY(rot)),S(sx,sy,sz)),mvp=matMul(viewProj,model);gl.uniformMatrix4fv(loc.model,false,model);gl.uniformMatrix4fv(loc.mvp,false,mvp);gl.uniform3f(loc.scale,sx,sy,sz);gl.uniform1f(loc.rotation,rot);gl.uniform4f(loc.color,color[0],color[1],color[2],1);const q=M[which];gl.bindBuffer(gl.ARRAY_BUFFER,q.p);gl.enableVertexAttribArray(loc.pos);gl.vertexAttribPointer(loc.pos,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,q.n);gl.enableVertexAttribArray(loc.norm);gl.vertexAttribPointer(loc.norm,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,q.ix);gl.drawElements(gl.TRIANGLES,q.count,gl.UNSIGNED_SHORT,0);}
const C={grass:[.045,.34,.17],stripe:[.065,.405,.21],white:[.88,.94,.87],dark:[.10,.17,.19],stand:[.09,.15,.22],roof:[.035,.08,.13],metal:[.26,.36,.43],crowd1:[.78,.82,.86],crowd2:[.10,.35,.64],crowd3:[.82,.20,.16],crowd4:[.89,.68,.22],blue:[.025,.42,.95],blue2:[.10,.62,1],red:[.90,.12,.10],red2:[1,.34,.25],gk:[.95,.73,.10],skin:[.82,.58,.40],skin2:[.56,.34,.23],skin3:[.93,.72,.56],black:[.03,.04,.05],ball:[.95,.96,.90]};
// Player geometry is merged into a few meshes to stay light on older Intel Macs.
const PLAYER_KIT=mergeInstances([
 {shape:"sphere",x:0,y:1.23,z:0,sx:.36,sy:.54,sz:.275},
 {shape:"sphere",x:-.30,y:1.46,z:0,sx:.20,sy:.22,sz:.22},{shape:"sphere",x:.30,y:1.46,z:0,sx:.20,sy:.22,sz:.22},
 {shape:"sphere",x:-.43,y:1.18,z:0,sx:.115,sy:.34,sz:.125},{shape:"sphere",x:.43,y:1.18,z:0,sx:.115,sy:.34,sz:.125},
 {shape:"sphere",x:0,y:.77,z:0,sx:.34,sy:.22,sz:.28}
]);
const PLAYER_LEG=mergeInstances([
 {shape:"sphere",x:0,y:-.27,z:0,sx:.135,sy:.37,sz:.145},
 {shape:"sphere",x:0,y:-.62,z:.075,sx:.15,sy:.105,sz:.25}
]);
const PLAYER_BOOT=mergeInstances([{shape:"cube",x:0,y:-.69,z:.19,sx:.15,sy:.055,sz:.16},{shape:"sphere",x:0,y:-.68,z:.29,sx:.13,sy:.045,sz:.095}]);
const PLAYER_SHORTS=mergeInstances([
 {shape:"sphere",x:0,y:.77,z:0,sx:.325,sy:.205,sz:.275},
 {shape:"sphere",x:-.19,y:.66,z:.015,sx:.15,sy:.18,sz:.245},
 {shape:"sphere",x:.19,y:.66,z:.015,sx:.15,sy:.18,sz:.245}
]);
const PLAYER_TRIM=mergeInstances([
 {shape:"sphere",x:0,y:1.47,z:0,sx:.395,sy:.16,sz:.302},
 {shape:"cube",x:0,y:1.15,z:-.305,sx:.045,sy:.40,sz:.018},
 {shape:"cube",x:0,y:1.61,z:-.13,sx:.14,sy:.045,sz:.04},
 {shape:"cube",x:-.10,y:1.15,z:-.321,sx:.028,sy:.19,sz:.016},{shape:"cube",x:.10,y:1.15,z:-.321,sx:.028,sy:.19,sz:.016}
]);
const PLAYER_SKIN=mergeInstances([
 {shape:"cyl",x:0,y:1.73,z:0,sx:.12,sy:.22,sz:.12},
 {shape:"sphere",x:0,y:2.02,z:0,sx:.265,sy:.29,sz:.26},
 {shape:"sphere",x:-.46,y:.84,z:0,sx:.115,sy:.15,sz:.12},{shape:"sphere",x:.46,y:.84,z:0,sx:.115,sy:.15,sz:.12}
]);
const PLAYER_DARK=mergeInstances([
 {shape:"sphere",x:0,y:2.19,z:-.025,sx:.27,sy:.15,sz:.27},
 {shape:"sphere",x:-.09,y:2.04,z:.244,sx:.022,sy:.018,sz:.012},{shape:"sphere",x:.09,y:2.04,z:.244,sx:.022,sy:.018,sz:.012},
 {shape:"sphere",x:-.12,y:.42,z:0,sx:.025,sy:.035,sz:.025},{shape:"sphere",x:.12,y:.42,z:0,sx:.025,sy:.035,sz:.025}
]);
const NUMBER_SEGMENTS={0:[1,1,1,1,1,1,0],1:[0,1,1,0,0,0,0],2:[1,1,0,1,1,0,1],3:[1,1,1,1,0,0,1],4:[0,1,1,0,0,1,1],5:[1,0,1,1,0,1,1],6:[1,0,1,1,1,1,1],7:[1,1,1,0,0,0,0],8:[1,1,1,1,1,1,1],9:[1,1,1,1,0,1,1]};
const playerNumberMeshes=new Map();
function getPlayerNumberMesh(number){
 const value=String(number||10).slice(-2);if(playerNumberMeshes.has(value))return playerNumberMeshes.get(value);
 const parts=[],digits=value.split(""),offset=digits.length===2?.095:0;
 const segmentDefs=[ [0,1.39,0,.050,.014,.014],[.043,1.335,0,.014,.050,.014],[.043,1.235,0,.014,.050,.014],[0,1.18,0,.050,.014,.014],[-.043,1.235,0,.014,.050,.014],[-.043,1.335,0,.014,.050,.014],[0,1.285,0,.050,.014,.014] ];
 for(let d=0;d<digits.length;d++){const pattern=NUMBER_SEGMENTS[Number(digits[d])]||NUMBER_SEGMENTS[0],dx=(d-(digits.length-1)/2)*offset*2;for(let i=0;i<7;i++)if(pattern[i]){const q=segmentDefs[i];for(const side of [-1,1])parts.push({shape:"cube",x:q[0]+dx,y:q[1],z:side*.309,sx:q[3],sy:q[4],sz:q[5]});}}
 const meshResult=mergeInstances(parts);playerNumberMeshes.set(value,meshResult);return meshResult;
}

function line(x,z,sx,sz){draw("cube",x,.015,z,sx,.025,sz,C.white);}
function field(){
 draw("cube",0,-.52,0,27,.52,43,C.grass);
 drawMesh(fieldGeometry.grassA,C.grass);drawMesh(fieldGeometry.grassB,C.stripe);
 drawMesh(fieldGeometry.lines,C.white);drawMesh(fieldGeometry.nets,[.62,.76,.76]);
 for(const sx of [-1,1])for(const sz of [-1,1]){draw("cyl",sx*25.6,.45,sz*41.6,.045,.9,.045,C.metal);draw("cube",sx*25.8,.85,sz*41.6,.45,.24,.05,sz>0?C.red2:C.blue2);}
}
function stadium(){
 drawMesh(stadiumGeometry.stands,C.stand);drawMesh(stadiumGeometry.roof,C.roof);drawMesh(stadiumGeometry.metal,C.metal);
 drawMesh(stadiumGeometry.lights,[.90,.96,1]);drawMesh(stadiumGeometry.ribbon,[.10,.52,.76]);drawMesh(stadiumGeometry.adsBlue,[.025,.18,.32]);drawMesh(stadiumGeometry.adsRed,[.72,.13,.10]);drawMesh(stadiumGeometry.screens,[.015,.19,.31]);drawMesh(stadiumGeometry.tierLines,[.30,.43,.51]);
 for(let i=0;i<crowdGeometry.length;i++)drawMesh(crowdGeometry[i],C[["crowd1","crowd2","crowd3","crowd4"][i]]);
}
function player(p,t){
 const run=p.anim||0,phase=t*10.8+p.phase,step=Math.sin(phase)*run*.42;
 const bob=Math.abs(Math.sin(phase))*(.012+.042*run),sway=Math.sin(phase)*(.018+.055*run);
 const celebrating=!!(celebration&&celebration.team===p.team&&celebration.timer>0);
 const kit=p.gk?{kit:C.gk,trim:[1,.92,.52],shorts:[.10,.13,.18],socks:C.gk,number:[.08,.10,.13]}:selectedTeams[p.team].colors;
 const team=kit.kit,trim=kit.trim,scale=p.heightScale||1,skin=p.skinTone===0?C.skin:(p.skinTone===1?C.skin2:C.skin3);
 draw("sphere",p.x,.035,p.z,.46*scale,.028,.33*scale,[.018,.055,.05]);
 // Shorts, socks and boots are separate meshes so each club has a readable full kit.
 drawLocalMesh(PLAYER_SHORTS,p.x,bob,p.z,p.dir,kit.shorts);
 drawLocalMesh(PLAYER_LEG,p.x-.17*scale,bob+.88*scale,p.z+step,p.dir,kit.socks);
 drawLocalMesh(PLAYER_LEG,p.x+.17*scale,bob+.88*scale,p.z-step,p.dir,kit.socks);
 drawLocalMesh(PLAYER_BOOT,p.x-.17*scale,bob+.88*scale,p.z+step,p.dir,C.black);
 drawLocalMesh(PLAYER_BOOT,p.x+.17*scale,bob+.88*scale,p.z-step,p.dir,C.black);
 drawLocalMesh(PLAYER_KIT,p.x,bob,p.z,p.dir,team);
 drawLocalMesh(PLAYER_TRIM,p.x,bob,p.z,p.dir,trim);
 drawLocalMesh(getPlayerNumberMesh(p.number),p.x,bob,p.z,p.dir,kit.number||trim);
 drawLocalMesh(PLAYER_SKIN,p.x,bob,p.z+sway*.12,p.dir,skin);
 drawLocalMesh(PLAYER_DARK,p.x,bob,p.z+sway*.22,p.dir,p.hairColor||C.black);
 // Animated sleeves and forearms give each stride a visible upper-body counter-swing.
 for(const side of [-1,1]){
  const swing=celebrating?0:Math.sin(phase+side*.8)*run*.34;
  const lift=celebrating?.60:0;
  const shoulderX=p.x+side*(.36*scale+(celebrating?.07:0));
  draw("sphere",shoulderX,bob+1.33*scale+lift*.28,p.z+swing*.55,.135*scale,.245*scale,.145*scale,team,p.dir);
  draw("sphere",p.x+side*(.43*scale+(celebrating?.12:0)),bob+1.06*scale+lift,p.z+swing*1.25,.092*scale,.235*scale,.10*scale,skin,p.dir);
 }
 if(p.gk){draw("sphere",p.x-.48,1.02,p.z,.12,.10,.12,C.gk);draw("sphere",p.x+.48,1.02,p.z,.12,.10,.12,C.gk);}
 if(p.user){draw("cyl",p.x,2.75+bob,p.z,.10,.045,.10,[1,.82,.22]);draw("cube",p.x,2.92+bob,p.z,.045,.18,.045,[1,.88,.32]);}
}
// FC 28 custom fantasy squads. Ratings are prototype balance values, not official EA ratings.
const TEAM_CATALOG=[
 {id:"madrid",name:"REAL MADRID",short:"RMA",badge:"#dce8f4",formation:"4-3-3",rating:94,style:"KONTROLLE · TEMPO",colors:{kit:[.88,.91,.96],trim:[.25,.62,.94],shorts:[.08,.12,.23],socks:[.88,.91,.96],number:[.06,.12,.25]},players:[
  ["Courtois","TW",91,54,30,78],["Mendy","LV",86,88,48,78],["Rüdiger","IV",90,76,45,72],["Militão","IV",88,84,47,75],["Valverde","RV",91,92,79,86],["Tchouaméni","ZM",89,73,71,86],["Camavinga","ZM",90,88,72,88],["Bellingham","ZM",95,87,91,90],["Vinícius Jr.","LF",96,98,88,89],["Rodrygo","RF",92,91,89,90],["Mbappé","ST",98,99,97,88]]},
 {id:"bayern",name:"FC BAYERN",short:"FCB",badge:"#d51f35",formation:"4-2-3-1",rating:93,style:"POWER · PRESSING",colors:{kit:[.78,.035,.095],trim:[.97,.91,.88],shorts:[.12,.025,.055],socks:[.82,.05,.10],number:[1,.94,.88]},players:[
  ["Neuer","TW",90,52,32,82],["Davies","LV",92,98,58,82],["Upamecano","IV",89,85,47,78],["Tah","IV",88,68,42,76],["Kimmich","RV",91,72,75,94],["Pavlović","ZM",88,70,69,87],["Goretzka","ZM",89,79,77,82],["Musiala","ZM",96,93,91,94],["Luis Díaz","LF",93,96,86,87],["Olise","RF",94,88,91,94],["Kane","ST",97,73,98,91]]},
 {id:"barca",name:"FC BARCELONA",short:"BAR",badge:"#173d80",formation:"4-3-3",rating:93,style:"BALLBESITZ · TECHNIK",colors:{kit:[.055,.16,.48],trim:[.73,.035,.10],shorts:[.035,.10,.30],socks:[.06,.16,.48],number:[1,.78,.20]},players:[
  ["Ter Stegen","TW",90,54,30,84],["Balde","LV",89,94,58,82],["Araújo","IV",91,82,48,76],["Cubarsí","IV",89,72,42,86],["Koundé","RV",91,88,55,83],["De Jong","ZM",92,80,73,94],["Gavi","ZM",90,84,76,89],["Pedri","ZM",96,78,84,97],["Raphinha","LF",94,91,91,89],["Lamine Yamal","RF",98,96,92,97],["Lewandowski","ST",93,69,97,86]]},
 {id:"city",name:"MANCHESTER CITY",short:"MCI",badge:"#79c9e8",formation:"4-3-3",rating:94,style:"PASS-SPIEL · DOMINANZ",colors:{kit:[.30,.72,.91],trim:[.94,.97,.99],shorts:[.055,.22,.38],socks:[.28,.70,.90],number:[.04,.18,.30]},players:[
  ["Ederson","TW",90,66,34,91],["Gvardiol","LV",91,86,62,83],["Rúben Dias","IV",92,65,48,84],["Stones","IV",89,70,62,91],["Walker","RV",88,94,52,78],["Rodri","ZM",97,68,82,96],["Bernardo Silva","ZM",94,79,83,96],["Foden","ZM",94,90,92,91],["Doku","LF",92,99,82,87],["Savinho","RF",91,96,81,89],["Haaland","ST",98,96,99,79]]},
 {id:"liverpool",name:"LIVERPOOL",short:"LIV",badge:"#d51b30",formation:"4-3-3",rating:93,style:"GEGENPRESSING · SPEED",colors:{kit:[.73,.025,.07],trim:[.98,.93,.87],shorts:[.10,.035,.06],socks:[.75,.035,.08],number:[1,.94,.88]},players:[
  ["Alisson","TW",92,58,34,83],["Robertson","LV",89,83,65,87],["Van Dijk","IV",94,75,66,86],["Konaté","IV",91,86,48,77],["Bradley","RV",88,88,55,82],["Mac Allister","ZM",93,71,82,94],["Gravenberch","ZM",91,86,75,89],["Szoboszlai","ZM",92,87,87,90],["Gakpo","LF",91,87,88,86],["Salah","RF",96,91,96,90],["Isak","ST",95,94,94,87]]},
 {id:"arsenal",name:"ARSENAL",short:"ARS",badge:"#df2637",formation:"4-2-3-1",rating:93,style:"KOMPAKT · KREATIV",colors:{kit:[.76,.035,.07],trim:[.96,.96,.93],shorts:[.94,.94,.91],socks:[.76,.035,.07],number:[1,.94,.88]},players:[
  ["Raya","TW",91,54,31,86],["Calafiori","LV",89,82,61,86],["Gabriel","IV",92,72,50,78],["Saliba","IV",95,86,53,86],["Timber","RV",91,88,64,88],["Rice","ZM",95,84,82,90],["Merino","ZM",89,68,74,87],["Ødegaard","ZM",94,75,88,97],["Martinelli","LF",92,96,88,86],["Saka","RF",97,94,93,94],["Havertz","ST",92,80,90,87]]},
 {id:"psg",name:"PARIS SG",short:"PSG",badge:"#26336b",formation:"4-3-3",rating:93,style:"TEMPO · DRIBBLING",colors:{kit:[.035,.07,.24],trim:[.86,.055,.28],shorts:[.025,.04,.16],socks:[.035,.07,.24],number:[.78,.87,1]},players:[
  ["Chevalier","TW",90,58,32,81],["Nuno Mendes","LV",94,96,64,86],["Pacho","IV",90,81,42,78],["Marquinhos","IV",91,77,53,86],["Hakimi","RV",96,98,72,83],["João Neves","ZM",93,83,77,94],["Vitinha","ZM",95,76,82,97],["Fabián Ruiz","ZM",91,68,84,92],["Kvaratskhelia","LF",95,94,91,92],["Dembélé","RF",96,97,90,93],["Doué","ST",93,93,88,89]]},
 {id:"dortmund",name:"BORUSSIA DORTMUND",short:"BVB",badge:"#f4d322",formation:"4-2-3-1",rating:90,style:"KONTER · LAUFTEMPO",colors:{kit:[.96,.75,.035],trim:[.055,.07,.09],shorts:[.055,.07,.09],socks:[.96,.75,.035],number:[.035,.045,.055]},players:[
  ["Kobel","TW",92,60,30,78],["Bensebaini","LV",87,75,55,78],["Schlotterbeck","IV",91,78,59,86],["Anton","IV",88,70,47,81],["Ryerson","RV",89,91,61,83],["Sabitzer","ZM",90,78,82,89],["Nmecha","ZM",88,82,75,84],["Brandt","ZM",92,79,88,93],["Adeyemi","LF",94,99,84,82],["Beier","RF",90,95,85,83],["Guirassy","ST",94,78,96,82]]}
];
let selectedTeams=[TEAM_CATALOG[0],TEAM_CATALOG[1]];
const FORMATION_COORDS={
 "4-3-3":[[-16,-29],[-5,-32],[5,-32],[16,-29],[-13,-17],[0,-20],[13,-17],[-12,-7],[12,-7],[0,-2.8]],
 "4-2-3-1":[[-16,-29],[-5,-32],[5,-32],[16,-29],[-8,-18],[8,-18],[-14,-9],[0,-11],[14,-9],[0,-2.8]]
};
function makeTeam(team){
 const data=selectedTeams[team],coords=FORMATION_COORDS[data.formation]||FORMATION_COORDS["4-3-3"],roster=data.players;
 const fieldPlayers=roster.slice(1);
 const arr=coords.map((v,i)=>{
  const meta=fieldPlayers[i],z=team===0?v[1]:-v[1];
  const role=i<4?"DEF":(i<7?"MID":"FWD");
  return {x:v[0],z,team,dir:team===0?0:Math.PI,user:team===0&&i===9,phase:i*1.73+team*.6,
   role,position:meta[1],name:meta[0],number:meta[6]||[3,4,5,2,8,6,10,11,7,9][i],overall:meta[2],pace:meta[3],shooting:meta[4],passing:meta[5],
   homeX:v[0],homeZ:z,heightScale:.94+((i*7+team*3)%7)*.018,skinTone:(i+team)%3,
   hairColor:(i%4===0?[.06,.045,.035]:C.black),anim:0};
 });
 const keeper=roster[0];
 arr.push({x:0,z:team===0?-39:39,team,dir:team===0?0:Math.PI,gk:true,role:"GK",position:"TW",name:keeper[0],number:keeper[6]||1,overall:keeper[2],pace:keeper[3],shooting:keeper[4],passing:keeper[5],homeX:0,homeZ:team===0?-39:39,phase:13+team,heightScale:1.02,skinTone:(team+1)%3,anim:0});
 return arr;
}
let blue=makeTeam(0),red=makeTeam(1),user=blue.find(p=>p.user);
function refreshTeams(){blue.splice(0,blue.length,...makeTeam(0));red.splice(0,red.length,...makeTeam(1));user=blue.find(p=>p.user);}

let ball={x:0,y:.55,z:0,vx:0,vy:0,vz:0},scores=[0,0],time=180,paused=true,ended=false,keys={},stamina=100,toastTimer=0;
let ballOwner=null,celebration=null,aiActionCooldown=0,aiStealCooldown=0,keeperCooldown=0;
let currentMode="menu",menuOpen=true,difficultyScale=1,penaltyAttempts=0,penaltyInFlight=false,penaltyFlightTimer=0,tournamentRound=0;
let touchAxisX=0,touchAxisY=0;
function moveToward(p,tx,tz,speed,dt){const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(d>.08){const step=Math.min(d,speed*dt);p.x+=dx/d*step;p.z+=dz/d*step;p.dir=Math.atan2(dx,dz);p.anim=clamp(step/(Math.max(.001,dt)*5.5),.12,1);}else p.anim=.03;return d;}
function nearestFieldPlayer(team,x,z){let best=null,bd=Infinity;for(const p of team){if(p.gk)continue;const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best=p;}}return {player:best,distance:bd};}
function resetFormations(){for(const p of [...blue,...red]){p.x=p.homeX;p.z=p.homeZ;p.anim=0;p.dir=p.team===0?0:Math.PI;}}
function resetBall(){ball={x:user.x,y:.48,z:user.z+.8,vx:0,vy:0,vz:0};ballOwner=null;}
const modeNames={kickoff:"ANSTOSS",career:"KARRIERE",tournament:"TURNIER",training:"TRAINING",penalty:"ELFMETER",skills:"SKILL-CHALLENGE"};
const mainMenu=document.getElementById("main-menu"),modeLabel=document.getElementById("mode-label");
const homeTeamSelect=document.getElementById("home-team-select"),awayTeamSelect=document.getElementById("away-team-select");
function teamPreviewMarkup(team){
 const stars=team.players.slice(1).slice().sort((a,b)=>b[2]-a[2]).slice(0,3);
 const starHtml=stars.map(p=>`<div class="team-star-row"><span>${p[0]}</span><b>${p[2]}</b></div>`).join("");
 const crestText=(team.id==="barca"||team.id==="psg"||team.id==="bayern"||team.id==="liverpool"||team.id==="arsenal")?"#ffffff":"#101c29";
 return `<div class="team-preview-head"><div class="team-crest" style="--crest:${team.badge};color:${crestText}">${team.short}</div><div class="team-preview-title"><strong>${team.name}</strong><small>${team.formation} · ${team.style}</small></div><div class="team-ovr"><b>${team.rating}</b><small>OVR</small></div></div><div class="team-stars-label">TOP-SPIELER</div><div class="team-stars">${starHtml}</div>`;
}
function updateTeamPicker(){
 if(!homeTeamSelect||!awayTeamSelect)return;
 homeTeamSelect.innerHTML=TEAM_CATALOG.map(t=>`<option value="${t.id}">${t.name}</option>`).join("");
 awayTeamSelect.innerHTML=TEAM_CATALOG.map(t=>`<option value="${t.id}">${t.name}</option>`).join("");
 homeTeamSelect.value=selectedTeams[0].id;awayTeamSelect.value=selectedTeams[1].id;
 document.getElementById("home-team-preview").innerHTML=teamPreviewMarkup(selectedTeams[0]);
 document.getElementById("away-team-preview").innerHTML=teamPreviewMarkup(selectedTeams[1]);
}
function updateMatchTeamLabels(){
 const home=selectedTeams[0],away=selectedTeams[1];
 const homeLabel=document.querySelector(".blue-team"),awayLabel=document.querySelector(".red-team");
 homeLabel.textContent=home.short;awayLabel.textContent=away.short;
 homeLabel.style.color=home.badge;awayLabel.style.color=away.badge;
 document.getElementById("playerName").textContent=`${user.name} · ${home.short}`;
 document.querySelector("#player-card .player-main small").textContent=`${user.position} · GES ${user.overall} · ${user.pace} TEMPO`;
 document.querySelector("#player-card .player-avatar").textContent=String(user.number||10);
}
function bindTeamPicker(){
 if(!homeTeamSelect||!awayTeamSelect)return;
 homeTeamSelect.addEventListener("change",()=>{
  const next=TEAM_CATALOG.find(t=>t.id===homeTeamSelect.value)||TEAM_CATALOG[0];selectedTeams[0]=next;
  if(selectedTeams[0].id===selectedTeams[1].id){selectedTeams[1]=TEAM_CATALOG[(TEAM_CATALOG.indexOf(next)+1)%TEAM_CATALOG.length];awayTeamSelect.value=selectedTeams[1].id;}
  updateTeamPicker();updateMatchTeamLabels();
 });
 awayTeamSelect.addEventListener("change",()=>{
  const next=TEAM_CATALOG.find(t=>t.id===awayTeamSelect.value)||TEAM_CATALOG[1];selectedTeams[1]=next;
  if(selectedTeams[0].id===selectedTeams[1].id){selectedTeams[1]=TEAM_CATALOG[(TEAM_CATALOG.indexOf(next)+1)%TEAM_CATALOG.length];awayTeamSelect.value=selectedTeams[1].id;}
  updateTeamPicker();updateMatchTeamLabels();
 });
 updateTeamPicker();updateMatchTeamLabels();
}
function showOverlay(title,sub,kind="pause"){
 overlay.style.display="grid";
 overlay.querySelector(".overlay-title").textContent=title;
 overlay.querySelector(".overlay-sub").textContent=sub;
 document.getElementById("resume-btn").style.display=kind==="pause"?"inline-flex":"none";
 document.getElementById("overlay-next").style.display=kind==="next"?"inline-flex":"none";
 document.getElementById("overlay-home").style.display="inline-flex";
}
function hideOverlay(){overlay.style.display="none";}
function setupPenaltyAttempt(){
 resetFormations();user.x=0;user.z=28.2;user.dir=0;user.anim=0;
 const keeper=red.find(p=>p.gk);if(keeper){keeper.x=0;keeper.z=39.0;keeper.dir=Math.PI;}
 ball={x:0,y:.48,z:29.15,vx:0,vy:0,vz:0};ballOwner=null;penaltyInFlight=false;penaltyFlightTimer=0;
}
function finishPenaltyAttempt(){
 penaltyInFlight=false;
 if(penaltyAttempts>=5){
  ended=true;paused=true;showOverlay("ELFMETERSCHIESSEN BEENDET",`ERGEBNIS ${scores[0]} : ${scores[1]} · ${penaltyAttempts} VERSUCHE`,"finish");
 }else{setupPenaltyAttempt();showToast("NÄCHSTER ELFMETER · F ZUM SCHIESSEN");}
}
function startMode(mode){
 refreshTeams();updateMatchTeamLabels();
 currentMode=mode;menuOpen=false;mainMenu.classList.remove("visible");
 paused=false;ended=false;celebration=null;penaltyAttempts=0;penaltyInFlight=false;
 scores=[0,0];document.getElementById("blueScore").textContent="0";document.getElementById("redScore").textContent="0";
 time=mode==="training"||mode==="penalty"?0:mode==="skills"?120:180;
 resetFormations();stamina=100;aiActionCooldown=.5;aiStealCooldown=0;keeperCooldown=0;
 if(mode==="penalty")setupPenaltyAttempt();else resetBall();
 modeLabel.textContent=modeNames[mode]||"ANSTOSS";
 document.getElementById("match-format").textContent=mode==="penalty"?"5 ELFMETER":mode==="training"?"FREIES TRAINING":mode==="skills"?"SKILL-CHALLENGE":"11 VS 11";
 hideOverlay();showToast((modeNames[mode]||"ANSTOSS")+" · MATCH START!");
}
function returnToMenu(){paused=true;ended=false;menuOpen=true;mainMenu.classList.add("visible");hideOverlay();}
function togglePause(){if(menuOpen||ended)return;paused=!paused;if(paused)showOverlay("PAUSE","ESC ODER WEITER ZUM FORTSETZEN","pause");else hideOverlay();}
function finishMatch(){
 ended=true;paused=true;
 const result=scores[0]>scores[1]?"SIEG":scores[0]<scores[1]?"NIEDERLAGE":"UNENTSCHIEDEN";
 let sub=`${selectedTeams[0].short} ${scores[0]} : ${scores[1]} ${selectedTeams[1].short} · ${result}`;
 if(currentMode==="career"){
  try{const save=JSON.parse(localStorage.getItem("fc28-career")||'{"played":0,"wins":0}');save.played++;if(scores[0]>scores[1])save.wins++;localStorage.setItem("fc28-career",JSON.stringify(save));sub+=` · SAISON: ${save.wins} SIEGE AUS ${save.played} SPIELEN`;}catch{}
 }
 if(currentMode==="tournament")sub+=` · ${["ACHTELFINALE","VIERTELFINALE","HALBFINALE","FINALE"][Math.min(tournamentRound,3)]}`;
 showOverlay("SPIEL BEENDET",sub,currentMode==="tournament"?"next":"finish");
}

const radar=document.getElementById("radar"),radarCtx=radar.getContext("2d"),staminaFill=document.getElementById("staminaFill"),staminaValue=document.getElementById("staminaValue"),toast=document.getElementById("event-toast");
function showToast(message){toast.textContent=message;toast.classList.add("show");toastTimer=1.65;}
function updateRadar(){if(!radarCtx)return;const c=radarCtx,w=radar.width,h=radar.height;c.clearRect(0,0,w,h);c.fillStyle="#0b4a32";c.fillRect(0,0,w,h);for(let i=0;i<8;i++){c.fillStyle=i%2?"#0d5138":"#0a472f";c.fillRect(i*w/8,0,w/8,h);}c.strokeStyle="#d4f1dc";c.lineWidth=2;c.strokeRect(5,5,w-10,h-10);c.beginPath();c.moveTo(w/2,5);c.lineTo(w/2,h-5);c.stroke();c.beginPath();c.arc(w/2,h/2,17,0,Math.PI*2);c.stroke();c.beginPath();c.arc(w/2,h/2,2,0,Math.PI*2);c.fillStyle="#e4f2e7";c.fill();
 const px=x=>8+(x+26)/52*(w-16),py=z=>8+(z+42)/84*(h-16);for(const p of blue){c.beginPath();c.arc(px(p.x),py(p.z),p.user?5:3.3,0,Math.PI*2);c.fillStyle=p.user?"#ffe17b":"#4bc5ff";c.fill();}for(const p of red){c.beginPath();c.arc(px(p.x),py(p.z),3.3,0,Math.PI*2);c.fillStyle="#ff746b";c.fill();}c.beginPath();c.arc(px(ball.x),py(ball.z),3.5,0,Math.PI*2);c.fillStyle="#fff";c.fill();}

function horizontalInputAxis(keys){return (keys.a?1:0)-(keys.d?1:0)+touchAxisX;}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function closestTeamMate(){let best=null,bestScore=Infinity;for(const p of blue){if(p===user||p.gk)continue;const d=Math.hypot(p.x-user.x,p.z-user.z);const forward=p.z-user.z;const score=d-(forward>0?Math.min(forward,12)*.28:0);if(score<bestScore){bestScore=score;best=p;}}return best;}
function tackle(){
 if(ballOwner&&ballOwner.team===1&&Math.hypot(ballOwner.x-user.x,ballOwner.z-user.z)<3.2){
   const rival=ballOwner;ballOwner=null;ball.x=rival.x;ball.z=rival.z;ball.y=.5;
   ball.vx=(user.x-rival.x)*2.4;ball.vz=(user.z-rival.z)*2.4;ball.vy=1.4;showToast("ZWEIKAMPF GEWONNEN!");
 }else if(Math.hypot(ball.x-user.x,ball.z-user.z)<2.8){
   ballOwner=user;ball.x=user.x;ball.z=user.z+.7;ball.y=.48;ball.vx=ball.vy=ball.vz=0;showToast("BALL EROBERT!");
 }
}
function kick(power,loft=0){
 const d=Math.hypot(ball.x-user.x,ball.z-user.z);
 if(d>3.4&&ballOwner!==user){showToast("BALL AUSSER REICHWEITE");return;}
 const target=closestTeamMate();ballOwner=null;ball.x=user.x;ball.z=user.z+.72;ball.y=.48;
 if(power<14&&target){let dx=target.x-user.x,dz=target.z-user.z,l=Math.hypot(dx,dz)||1,passPower=8.5+(user.passing||75)*.018;ball.vx=dx/l*passPower;ball.vz=dz/l*passPower;ball.vy=2.6;showToast("PASS · GUTER ÜBERBLICK");}
 else{let dx=horizontalInputAxis(keys)*.35,dz=1,l=Math.hypot(dx,dz)||1,shotPower=16.5+(user.shooting||75)*.045;ball.vx=dx/l*6.2;ball.vz=dz/l*shotPower;ball.vy=loft||4.8;showToast("ABSCHLUSS!");
  if(currentMode==="penalty"){penaltyAttempts++;penaltyInFlight=true;penaltyFlightTimer=3.0;}
 }
}
function updateKeeper(p,dt){
 const defendZ=p.team===0?-38.6:38.6;
 const ballThreat=p.team===0?ball.z< -24:ball.z>24;
 const keeperSkill=p.overall||85,targetX=clamp(ball.x*.55,-3.0,3.0);
 moveToward(p,targetX,defendZ,ballThreat?4.3+keeperSkill*.018:2.0+keeperSkill*.007,dt);
 p.dir=Math.atan2(ball.x-p.x,ball.z-p.z);
 const reach=2.0+Math.max(0,keeperSkill-85)*.025;
 if(ballOwner===null&&keeperCooldown<=0&&Math.abs(ball.z-p.z)<reach&&Math.abs(ball.x-p.x)<reach+0.5&&ball.y<3.4){
   ball.vx=clamp((ball.x-p.x)*(3.1+keeperSkill*.009),-7.5,7.5);ball.vz=p.team===0?11:-11;ball.vy=2.8;ballOwner=null;keeperCooldown=.72;showToast("STARK GEHALTEN!");
 }
}
function updateRedAI(dt){
 const redOut=red.filter(p=>!p.gk),blueOut=blue.filter(p=>!p.gk);
 const nearest=nearestFieldPlayer(red,ball.x,ball.z);
 if(currentMode==="penalty")return;
 if(!ballOwner&&ball.y<1.1&&Math.hypot(ball.vx,ball.vz)<7&&nearest.player&&nearest.distance<1.35){ballOwner=nearest.player;ball.vx=ball.vy=ball.vz=0;}
 if(ballOwner&&ballOwner.team===1){
   const carrier=ballOwner;const defenders=blueOut.map(p=>({p,d:Math.hypot(p.x-carrier.x,p.z-carrier.z)})).sort((a,b)=>a.d-b.d);
   const pressure=defenders[0]?.d??30;const targetX=clamp(-carrier.x*.22,-4,4);
   let dodgeX=0;if(pressure<3.2){dodgeX=carrier.x<0?-1.8:1.8;}
   const carrierSpeed=3.0+(carrier.pace||75)*.015;
   moveToward(carrier,targetX+dodgeX,-39.5,carrierSpeed*difficultyScale,dt);carrier.anim=.9;
   const facing=Math.atan2(targetX+dodgeX-carrier.x,-39.5-carrier.z);carrier.dir=facing;
   ball.x=carrier.x+Math.sin(carrier.dir)*.82;ball.z=carrier.z+Math.cos(carrier.dir)*.82;ball.y=.46;ball.vx=ball.vy=ball.vz=0;
   // Teammates make forward runs and occupy passing lanes instead of standing in formation.
   redOut.forEach(p=>{if(p===carrier)return;const lane=(p.homeX<0?-1:1);let tx,tz;if(p.role==="FWD"){tx=carrier.x+lane*5;tz=Math.max(-31,carrier.z-8);}else if(p.role==="MID"){tx=carrier.x+lane*8;tz=carrier.z-2;}else{tx=p.homeX*.72;tz=Math.max(9,carrier.z+9);}moveToward(p,tx,tz,3.3,dt);});
   aiActionCooldown-=dt;
   if(aiActionCooldown<=0){
     const goalDistance=Math.hypot(carrier.x,carrier.z+42);
     const forwardMate=redOut.filter(p=>p!==carrier&&!p.gk&&p.z<carrier.z-3).sort((a,b)=>Math.hypot(a.x-carrier.x,a.z-carrier.z)-Math.hypot(b.x-carrier.x,b.z-carrier.z))[0];
     if(goalDistance<23|| (carrier.z< -22&&pressure>5)){
       const aimX=clamp(-carrier.x*.22,-2.8,2.8);ballOwner=null;ball.x=carrier.x;ball.z=carrier.z-.72;ball.y=.48;ball.vx=clamp((aimX-carrier.x)*.34,-4.5,4.5);ball.vz=-(14.5+(carrier.shooting||75)*.045)*difficultyScale;ball.vy=3.8;aiActionCooldown=1.35;showToast("GEGNER SCHIESST!");
     }else if(forwardMate&&pressure<4.2){
       const dx=forwardMate.x-carrier.x,dz=forwardMate.z-carrier.z,l=Math.hypot(dx,dz)||1;ballOwner=null;ball.x=carrier.x;ball.z=carrier.z-.5;ball.y=.5;const passQuality=(carrier.passing||75);ball.vx=dx/l*(7.8+passQuality*.018);ball.vz=dz/l*(7.8+passQuality*.018);ball.vy=1.8;aiActionCooldown=1.05;showToast("GEGNERISCHER PASS");
     }else aiActionCooldown=.3;
   }
 }else{
   // Nearest two opponents press the ball; the rest hold a compact defensive shape.
   const target=ballOwner&&ballOwner.team===0?ballOwner:{x:ball.x,z:ball.z};
   const ordered=redOut.map(p=>({p,d:Math.hypot(p.x-target.x,p.z-target.z)})).sort((a,b)=>a.d-b.d);
   redOut.forEach((p,i)=>{
     if(i<2||(!ballOwner&&p===nearest.player))moveToward(p,target.x,target.z,(3.0+(p.pace||75)*.024)*difficultyScale,dt);
     else{const tx=p.homeX+clamp(target.x*.10,-2.5,2.5),tz=clamp(p.homeZ+clamp((target.z-10)*.18,-5,5),-34,35);moveToward(p,tx,tz,2.5*difficultyScale,dt);}
   });
   if(ballOwner&&ballOwner.team===0&&aiStealCooldown<=0){
     const press=ordered[0];if(press&&press.d<1.05){ballOwner=null;ball.x=press.p.x;ball.z=press.p.z;ball.y=.48;ballOwner=press.p;aiStealCooldown=1.0;showToast("BALLVERLUST!");}
   }
 }
 const redGK=red.find(p=>p.gk);if(redGK)updateKeeper(redGK,dt);
}
function updateBlueSupport(dt){
 for(const p of blue){if(p.user)continue;if(p.gk){updateKeeper(p,dt);continue;}
   let tx=p.homeX,tz=p.homeZ;
   if(ballOwner&&ballOwner.team===0){tx=p.homeX*.6+ballOwner.x*.32;tz=clamp(p.homeZ+(ballOwner.z-p.homeZ)*.30,-32,33);}
   else if(ballOwner&&ballOwner.team===1){tx=p.homeX*.78;tz=clamp(p.homeZ+(ballOwner.z-p.homeZ)*.22,-34,34);}
   else{tx=p.homeX*.86+ball.x*.08;tz=p.homeZ*.90+ball.z*.08;}
   moveToward(p,tx,tz,2.45+(p.pace||75)*.008,dt);
 }
}
function goal(team){
 if(celebration)return;scores[team]++;document.getElementById(team===0?"blueScore":"redScore").textContent=scores[team];
 const side=selectedTeams[team].name;const banner=document.getElementById("goal-celebration");banner.querySelector(".goal-main").textContent="GOOOOOOL!";banner.querySelector(".goal-sub").textContent=side+" · WAS FÜR EIN TREFFER";banner.classList.add("active");
 showToast("⚽ TOR FÜR "+side);celebration={team,timer:3.1};ballOwner=null;ball.vx=ball.vy=ball.vz=0;
}
function update(dt){
 if(paused||ended)return;
 if(celebration){celebration.timer-=dt;if(celebration.timer<=0){document.getElementById("goal-celebration").classList.remove("active");celebration=null;if(currentMode==="penalty")finishPenaltyAttempt();else{resetFormations();user.x=0;user.z=-2.8;resetBall();aiActionCooldown=.6;}}return;}
 if(currentMode!=="training"&&currentMode!=="penalty")time=Math.max(0,time-dt);if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)toast.classList.remove("show");}
 if(aiStealCooldown>0)aiStealCooldown-=dt;if(keeperCooldown>0)keeperCooldown-=dt;
 if(time===0&&currentMode!=="training"&&currentMode!=="penalty"){finishMatch();return;}
 const dx=horizontalInputAxis(keys),dz=(keys.w?1:0)-(keys.s?1:0)+touchAxisY,l=Math.hypot(dx,dz)||1;
 const moving=Math.hypot(dx,dz)>.01,sprinting=!!keys.shift&&moving&&stamina>1,playerPace=(user.pace||75),baseSpeed=5.9+playerPace*.017+(user.overall||85)*.012,speed=sprinting?baseSpeed*1.48:baseSpeed;
 stamina=clamp(stamina+(sprinting?-25:12)*dt,0,100);staminaFill.style.width=stamina.toFixed(0)+"%";staminaValue.textContent=Math.round(stamina)+"%";staminaFill.style.background=stamina<22?"linear-gradient(90deg,#ff665f,#ffbd62)":"linear-gradient(90deg,#50e0a1,#c8f76a)";
 user.x=clamp(user.x+dx/l*speed*dt,currentMode==="penalty"?-4:-24,currentMode==="penalty"?4:24);user.z=clamp(user.z+dz/l*speed*dt,currentMode==="penalty"?25:-39,currentMode==="penalty"?33:39);user.anim=moving?(sprinting?1:.72):.025;if(moving)user.dir=Math.atan2(dx,dz);
 // The player can win a loose ball and keep close control while dribbling.
 if(!ballOwner&&ball.y<1.25&&Math.hypot(ball.x-user.x,ball.z-user.z)<1.45&&Math.hypot(ball.vx,ball.vz)<5){ballOwner=user;ball.vx=ball.vy=ball.vz=0;}
 if(ballOwner===user){ball.x=user.x+Math.sin(user.dir)*.82;ball.z=user.z+Math.cos(user.dir)*.82;ball.y=.46;ball.vx=ball.vy=ball.vz=0;}
 updateBlueSupport(dt);if(currentMode==="penalty"){const keeper=red.find(p=>p.gk);if(keeper)updateKeeper(keeper,dt);}else if(currentMode!=="training")updateRedAI(dt);
 if(ballOwner&&ballOwner.team===1){const stealDist=Math.hypot(ballOwner.x-user.x,ballOwner.z-user.z);if(stealDist<1.15&&aiStealCooldown<=0){ballOwner=null;ball.x=user.x;ball.z=user.z+.6;ball.y=.48;ballOwner=user;aiStealCooldown=.8;showToast("BALL EROBERT!");}}
 if(currentMode==="penalty"&&penaltyInFlight&&!celebration){penaltyFlightTimer-=dt;if(penaltyFlightTimer<=0)finishPenaltyAttempt();}
 if(ballOwner===null){ball.vy-=18*dt;ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;ball.z+=ball.vz*dt;if(ball.y<.35){ball.y=.35;if(ball.vy<0)ball.vy*=-.28;ball.vx*=.985;ball.vz*=.985;}if(Math.abs(ball.x)>25.5){ball.x=clamp(ball.x,-25.5,25.5);ball.vx*=-.5;}if(Math.abs(ball.z)>43&&!(Math.abs(ball.x)<3.8&&ball.y<4.2)){ball.z=Math.sign(ball.z)*43;ball.vz*=-.45;}}
 if(Math.abs(ball.z)>42&&Math.abs(ball.x)<3.8&&ball.y<4.2){goal(ball.z>0?0:1);}
}

let lastRender=0;function render(t){if(t-lastRender<33){requestAnimationFrame(render);return;}lastRender=t;const sceneTime=t*.001;let w=canvas.clientWidth,h=canvas.clientHeight;const pixelRatio=Math.min(window.devicePixelRatio||1,(window.innerWidth||1200)<700?1.55:2.0);if(canvas.width!==Math.floor(w*pixelRatio)||canvas.height!==Math.floor(h*pixelRatio)){canvas.width=Math.floor(w*pixelRatio);canvas.height=Math.floor(h*pixelRatio);}gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const eye=[user.x*.22+4.0,12.6,user.z-24.5],target=[user.x*.08,0.15,user.z+12.0];view=lookAt(eye,target,[0,1,0]);gl.uniform3f(loc.eye,eye[0],eye[1],eye[2]);gl.uniform1f(loc.time,sceneTime);proj=perspective(canvas.width<canvas.height?Math.PI/2.82:Math.PI/3.55,canvas.width/canvas.height,.1,190);viewProj=matMul(proj,view);stadium();field();for(const p of blue){if(currentMode!=="penalty"||p.user)player(p,sceneTime);}for(const p of red){if(currentMode!=="penalty"||p.gk)player(p,sceneTime); }
 draw("sphere",ball.x,ball.y,ball.z,.48,.48,.48,C.ball);
 draw("sphere",ball.x-.22,ball.y+.18,ball.z+.12,.105,.105,.105,C.black);draw("sphere",ball.x+.22,ball.y+.18,ball.z-.12,.105,.105,.105,C.black);draw("sphere",ball.x+.05,ball.y-.25,ball.z+.30,.09,.09,.09,C.black);draw("sphere",ball.x-.30,ball.y-.06,ball.z-.16,.085,.085,.085,C.black);
 document.getElementById("clock").textContent=currentMode==="training"?"TRAINING":currentMode==="skills"?`SKILLS ${String(Math.floor(time/60)).padStart(2,"0")}:${String(Math.floor(time%60)).padStart(2,"0")}`:currentMode==="penalty"?`${Math.min(penaltyAttempts+1,5)}/5`:String(Math.floor(time/60)).padStart(2,"0")+":"+String(Math.floor(time%60)).padStart(2,"0");updateRadar();
 requestAnimationFrame(render);}
let last=performance.now();function loop(now){let dt=Math.min(.04,(now-last)/1000);last=now;update(dt);requestAnimationFrame(loop);} 
window.addEventListener("keydown",e=>{let k=e.key.toLowerCase();if([" ","arrowup","arrowdown","arrowleft","arrowright"].includes(k))e.preventDefault();if(k==="escape"){togglePause();return;}if(menuOpen||ended)return;if(k===" "&&!e.repeat)kick(8,2.5);if(k==="f"&&!e.repeat)kick(23,5);if(k==="e"&&!e.repeat)tackle();keys[k]=true;});
window.addEventListener("keyup",e=>{keys[e.key.toLowerCase()]=false;});
document.getElementById("pass").onclick=()=>kick(8,2.5);document.getElementById("shoot").onclick=()=>kick(23,5);document.getElementById("pause").onclick=togglePause;
// Mobile controls: a virtual analogue stick plus context-sensitive action buttons.
const joystick=document.getElementById("joystick"),joystickKnob=document.getElementById("joystick-knob");
let joystickPointer=null;
function updateJoystick(event){
 const rect=joystick.getBoundingClientRect();
 const radius=Math.min(rect.width,rect.height)*.34;
 const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
 let dx=(event.clientX-cx)/radius,dy=(cy-event.clientY)/radius;
 const mag=Math.hypot(dx,dy);if(mag>1){dx/=mag;dy/=mag;}
 touchAxisX=-dx;touchAxisY=dy;
 joystickKnob.style.transform=`translate(calc(-50% + ${dx*radius*.78}px),calc(-50% - ${dy*radius*.78}px))`;
}
if(joystick){
 joystick.addEventListener("pointerdown",e=>{e.preventDefault();joystickPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);updateJoystick(e);});
 joystick.addEventListener("pointermove",e=>{if(e.pointerId===joystickPointer)updateJoystick(e);});
 const endStick=e=>{if(e.pointerId!==joystickPointer)return;joystickPointer=null;touchAxisX=touchAxisY=0;joystickKnob.style.transform="translate(-50%,-50%)";};
 joystick.addEventListener("pointerup",endStick);joystick.addEventListener("pointercancel",endStick);joystick.addEventListener("lostpointercapture",()=>{joystickPointer=null;touchAxisX=touchAxisY=0;joystickKnob.style.transform="translate(-50%,-50%)";});
}
document.querySelectorAll("[data-touch-action]").forEach(button=>{
 const action=button.dataset.touchAction;
 if(action==="sprint"){
   const down=e=>{e.preventDefault();if(button.setPointerCapture)button.setPointerCapture(e.pointerId);keys.shift=true;};
   const up=()=>{keys.shift=false;};
   button.addEventListener("pointerdown",down);button.addEventListener("pointerup",up);button.addEventListener("pointercancel",up);button.addEventListener("lostpointercapture",up);
 }else button.addEventListener("click",()=>{if(action==="pass")kick(8,2.5);if(action==="shoot")kick(23,5);if(action==="tackle")tackle();if(action==="pause")document.getElementById("pause").click();});
});
document.querySelectorAll("[data-mode]").forEach(card=>card.addEventListener("click",()=>startMode(card.dataset.mode)));
bindTeamPicker();
document.getElementById("resume-btn").addEventListener("click",()=>{paused=false;hideOverlay();});
document.getElementById("overlay-home").addEventListener("click",returnToMenu);
document.getElementById("overlay-next").addEventListener("click",()=>{if(currentMode==="tournament")tournamentRound=(tournamentRound+1)%4;startMode(currentMode);});
document.getElementById("home-button").addEventListener("click",returnToMenu);
document.getElementById("difficulty").addEventListener("change",e=>{difficultyScale=e.target.value==="easy"?.82:e.target.value==="hard"?1.22:1;});
window.addEventListener("resize",()=>{});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&!menuOpen&&!ended&&!paused)togglePause();});
try{updateRadar();requestAnimationFrame(render);requestAnimationFrame(loop);}catch(err){overlay.style.display="grid";overlay.querySelector(".overlay-title").textContent="STARTFEHLER";overlay.querySelector(".overlay-sub").textContent=err.message;}
})();
