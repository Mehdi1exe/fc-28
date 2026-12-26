(() => {
"use strict";
const canvas=document.getElementById("gl"), overlay=document.getElementById("overlay");
const gl=canvas.getContext("webgl",{antialias:true,alpha:false,powerPreference:"high-performance"});
if(!gl){overlay.style.display="grid";overlay.querySelector(".overlay-title").textContent="WEBGL NICHT VERFÜGBAR";overlay.querySelector(".overlay-sub").textContent="BITTE EINEN BROWSER MIT WEBGL NUTZEN";return;}
const vs=`attribute vec3 aPos; attribute vec3 aNorm; uniform mat4 uMVP; uniform mat4 uModel; uniform vec3 uScale; uniform float uRotation; varying vec3 vNorm; varying vec3 vWorld; varying vec3 vObj; void main(){vec4 world=uModel*vec4(aPos,1.0);gl_Position=uMVP*vec4(aPos,1.0);float c=cos(uRotation),s=sin(uRotation);vec3 n=aNorm/uScale;vNorm=normalize(vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z));vWorld=world.xyz;vObj=aPos;}`;
const fs=`precision mediump float;
uniform vec4 uColor; uniform vec3 uLight; uniform vec3 uEye; uniform float uTime; uniform float uMaterial;
uniform sampler2D uGrassTex; uniform sampler2D uFabricTex; uniform sampler2D uSkinTex; uniform sampler2D uStadiumTex; uniform sampler2D uBallTex;
varying vec3 vNorm; varying vec3 vWorld; varying vec3 vObj;
void main(){
 vec3 N=normalize(vNorm),L=normalize(uLight),V=normalize(uEye-vWorld),H=normalize(L+V);
 float ndl=max(dot(N,L),0.0),wrap=max((dot(N,L)+0.22)/1.22,0.0);
 float roughSpec=pow(max(dot(N,H),0.0),mix(18.0,54.0,ndl))*0.22;
 float fres=pow(1.0-max(dot(N,V),0.0),3.0); vec3 base=uColor.rgb;
 bool turf=uMaterial>0.5&&uMaterial<1.5;
 if(turf){
  vec3 turfTex=texture2D(uGrassTex,vWorld.xz*.15).rgb;
  float grassValue=dot(turfTex,vec3(.30,.58,.12));
  float broad=sin(vWorld.x*0.21+sin(vWorld.z*.12))*0.024;
  float grain=sin(vWorld.x*4.9+sin(vWorld.z*2.1))*sin(vWorld.z*5.2)*0.017;
  float micro=sin(vWorld.x*31.0+vWorld.z*17.0)*sin(vWorld.z*29.0)*0.006;
  float mow=0.976+0.024*sin((vWorld.x+26.0)*0.785);
  base*=mix(.78,1.30,grassValue*1.65)*mow*(1.0+broad+grain+micro);
  base+=vec3(.012,.025,.008)*(grassValue-.25);
 }
 vec3 tri=pow(abs(N),vec3(3.0)); tri/=max(tri.x+tri.y+tri.z,.0001);
 if(uMaterial>1.5&&uMaterial<2.5){
  vec3 fX=texture2D(uFabricTex,vWorld.zy*5.3).rgb;
  vec3 fY=texture2D(uFabricTex,vWorld.xz*5.3).rgb;
  vec3 fZ=texture2D(uFabricTex,vWorld.xy*5.3).rgb;
  vec3 fabric=fX*tri.x+fY*tri.y+fZ*tri.z;
  float weave=dot(fabric,vec3(.30,.59,.11));
  base*=.88+weave*.24;
  base+=(fabric-vec3(.48))*.028;
 }
 if(uMaterial>2.5&&uMaterial<3.5){
  vec3 sX=texture2D(uSkinTex,vWorld.zy*3.8).rgb;
  vec3 sY=texture2D(uSkinTex,vWorld.xz*3.8).rgb;
  vec3 sZ=texture2D(uSkinTex,vWorld.xy*3.8).rgb;
  vec3 pores=sX*tri.x+sY*tri.y+sZ*tri.z;
  float poreValue=dot(pores,vec3(.30,.48,.22));
  base*=.94+poreValue*.12;
  base+=(pores-vec3(.52))*.025;
 }
 if(uMaterial>3.5&&uMaterial<4.5){
  vec3 stX=texture2D(uStadiumTex,vWorld.zy*.34).rgb;
  vec3 stY=texture2D(uStadiumTex,vWorld.xz*.34).rgb;
  vec3 stZ=texture2D(uStadiumTex,vWorld.xy*.34).rgb;
  vec3 seat=stX*tri.x+stY*tri.y+stZ*tri.z;
  base*=.56+seat*.78;
 }
 if(uMaterial>4.5){
  vec3 bX=texture2D(uBallTex,vObj.zy*2.3).rgb;
  vec3 bY=texture2D(uBallTex,vObj.xz*2.3).rgb;
  vec3 bZ=texture2D(uBallTex,vObj.xy*2.3).rgb;
  vec3 leather=bX*tri.x+bY*tri.y+bZ*tri.z;
  base=mix(base,leather,.78);
 }
 vec3 hemi=mix(vec3(.10,.15,.20),vec3(.39,.48,.48),max(N.y,0.0));
 vec3 lit=base*(hemi+wrap*.66)+vec3(roughSpec)+base*fres*.13;
 float brightness=dot(base,vec3(.2126,.7152,.0722));
 float glow=smoothstep(.78,.99,brightness);lit+=base*glow*.34;
 if(!turf){lit+=base*(.018+.012*sin(uTime*1.6+vWorld.x*.1));}
 float fog=smoothstep(1180.0,2550.0,length(uEye-vWorld));
 vec3 fogColor=vec3(.018,.048,.077);vec3 color=mix(lit,fogColor,fog);
 color=pow(max(color,vec3(0.0)),vec3(.90));gl_FragColor=vec4(color,uColor.a);
}`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);
if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
const loc={pos:gl.getAttribLocation(prog,"aPos"),norm:gl.getAttribLocation(prog,"aNorm"),mvp:gl.getUniformLocation(prog,"uMVP"),model:gl.getUniformLocation(prog,"uModel"),color:gl.getUniformLocation(prog,"uColor"),light:gl.getUniformLocation(prog,"uLight"),scale:gl.getUniformLocation(prog,"uScale"),rotation:gl.getUniformLocation(prog,"uRotation"),eye:gl.getUniformLocation(prog,"uEye"),time:gl.getUniformLocation(prog,"uTime"),material:gl.getUniformLocation(prog,"uMaterial"),grassTex:gl.getUniformLocation(prog,"uGrassTex"),fabricTex:gl.getUniformLocation(prog,"uFabricTex"),skinTex:gl.getUniformLocation(prog,"uSkinTex"),stadiumTex:gl.getUniformLocation(prog,"uStadiumTex"),ballTex:gl.getUniformLocation(prog,"uBallTex")};
gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.clearColor(.025,.075,.09,1);gl.uniform3f(loc.light,-.42,1,.34);
// Local material maps are bundled with the PWA and cached for offline play.
function loadMaterialTexture(unit,url,fallback){
 const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array(fallback));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 if(typeof Image!=="undefined"){
  const image=new Image();image.onload=()=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);};
  image.onerror=()=>console.warn("FC 28 texture fallback:",url);image.src=url;
 }
 return texture;
}
const materialTextures=[
 loadMaterialTexture(0,"./textures/stadium-grass.jpg",[30,91,39]),
 loadMaterialTexture(1,"./textures/kit-knit.jpg",[128,132,142]),
 loadMaterialTexture(2,"./textures/skin-microdetail.jpg",[190,132,100]),
 loadMaterialTexture(3,"./textures/stadium-seats.jpg",[25,52,72]),
 loadMaterialTexture(4,"./textures/football-leather.jpg",[232,234,225])
];
gl.uniform1i(loc.grassTex,0);gl.uniform1i(loc.fabricTex,1);gl.uniform1i(loc.skinTex,2);gl.uniform1i(loc.stadiumTex,3);gl.uniform1i(loc.ballTex,4);
// Expanded XL pitch: the playable surface itself is larger; the broadcast camera is intentionally unchanged.
// The field uses the maximum general Laws-of-the-Game dimensions as an arcade-sized venue.
const MEGA_FIELD_W=105,MEGA_FIELD_L=160;
const GOAL_WIDTH=14.64,GOAL_HALF_WIDTH=GOAL_WIDTH/2,GOAL_HEIGHT=4.88,GOAL_DEPTH=4.6;
const WORLD_X=MEGA_FIELD_W/52,WORLD_Z=MEGA_FIELD_L/84,PLAYER_HEIGHT_SCALE=.82,PLAYER_MODEL_SCALE=.5,BALL_RADIUS=.36,BALL_CONTROL_OFFSET=1.05;

function mesh(positions,normals,indices){const p=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,p);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(positions),gl.STATIC_DRAW);const n=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,n);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(normals),gl.STATIC_DRAW);const ix=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ix);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);return {p,n,ix,count:indices.length,positions,normals,indices};}
function cube(){const faces=[
[[0,0,1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[0,0,-1],[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],
[[1,0,0],[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,0,0],[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],
[[0,1,0],[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[0,-1,0],[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]];
let p=[],n=[],ix=[];for(const f of faces){let b=p.length/3;for(let i=1;i<5;i++){p.push(...f[i]);n.push(...f[0]);}ix.push(b,b+1,b+2,b,b+2,b+3);}return mesh(p,n,ix);}
function sphere(rows=18,cols=24){let p=[],n=[],ix=[];for(let y=0;y<=rows;y++){let v=y/rows,phi=v*Math.PI;for(let x=0;x<=cols;x++){let u=x/cols,theta=u*Math.PI*2;let nx=-Math.cos(theta)*Math.sin(phi),ny=Math.cos(phi),nz=Math.sin(theta)*Math.sin(phi);p.push(nx,ny,nz);n.push(nx,ny,nz);}}for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){let a=y*(cols+1)+x,b=a+cols+1;ix.push(a,b,a+1,b,b+1,a+1);}return mesh(p,n,ix);}
function cylinder(segments=22){let p=[],n=[],ix=[];for(let y=0;y<2;y++)for(let i=0;i<=segments;i++){let a=i/segments*Math.PI*2,x=Math.cos(a),z=Math.sin(a);p.push(x,y-.5,z);n.push(x,0,z);}for(let i=0;i<segments;i++){let a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);}return mesh(p,n,ix);}
function torsoMesh(){
 const rings=[[-.54,.22,.145],[-.43,.265,.17],[-.19,.255,.158],[.04,.285,.17],[.28,.355,.19],[.46,.34,.175],[.54,.265,.14]],segments=28,p=[],n=[],ix=[];
 for(let r=0;r<rings.length;r++){const [y,rx,rz]=rings[r];for(let i=0;i<=segments;i++){const a=i/segments*Math.PI*2,c=Math.cos(a),sn=Math.sin(a);p.push(c*rx,y,sn*rz);let nn=norm3([c,.10,sn]);n.push(...nn);}}
 for(let r=0;r<rings.length-1;r++)for(let i=0;i<segments;i++){const a=r*(segments+1)+i,b=a+segments+1;ix.push(a,b,a+1,b,b+1,a+1);}
 return mesh(p,n,ix);
}
const M={cube:cube(),sphere:sphere(26,36),cyl:cylinder(),torso:torsoMesh(),crowdSphere:sphere(5,7)};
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
function buildFieldGeometry(){
 const grassA=[],grassB=[],lines=[],nets=[];
 const box=(list,x,y,z,sx,sy,sz,rot=0)=>list.push({shape:"cube",x,y,z,sx,sy,sz,rot});
 const halfW=MEGA_FIELD_W/2,halfL=MEGA_FIELD_L/2,stripe=MEGA_FIELD_W/13;
 for(let i=0;i<13;i++)box(i%2?grassA:grassB,-halfW+stripe*(i+.5),.006,0,stripe/2,.008,halfL);
 // Boundary, halfway line and centre circle are drawn in actual metres.
 box(lines,0,.025,-halfL,halfW,.04,.055);box(lines,0,.025,halfL,halfW,.04,.055);
 box(lines,-halfW,.025,0,.055,.04,halfL);box(lines,halfW,.025,0,.055,.04,halfL);box(lines,0,.03,0,halfW,.04,.055);
 for(let i=0;i<64;i++){let a=i/64*Math.PI*2;box(lines,Math.cos(a)*9.15,.045,Math.sin(a)*9.15,.055,.035,.46,a);}
 lines.push({shape:"sphere",x:0,y:.055,z:0,sx:.18,sy:.045,sz:.18});
 for(const sign of [-1,1]){
  const goalZ=sign*halfL,boxFront=goalZ-sign*16.5;
  box(lines,0,.03,goalZ-sign*16.5,20.16,.04,.055);
  box(lines,-20.16,.03,goalZ-sign*8.25,.055,.04,8.25);box(lines,20.16,.03,goalZ-sign*8.25,.055,.04,8.25);
  const goalFront=goalZ-sign*5.5;
  box(lines,0,.03,goalFront,9.16,.04,.055);
  box(lines,-9.16,.03,goalZ-sign*2.75,.055,.04,2.75);box(lines,9.16,.03,goalZ-sign*2.75,.055,.04,2.75);
  box(lines,0,.05,goalZ-sign*11,.12,.05,.12);
  // Oversized arcade goal: 10.98 m wide × 3.66 m high, with reinforced posts and a deep net.
  for(const x of [-GOAL_HALF_WIDTH,GOAL_HALF_WIDTH])box(lines,x,GOAL_HEIGHT/2,goalZ,.11,GOAL_HEIGHT/2,.11);
  box(lines,0,GOAL_HEIGHT,goalZ,GOAL_HALF_WIDTH,.10,.10);
  for(let n=0;n<=12;n++)box(nets,-GOAL_HALF_WIDTH+.15+n*(GOAL_WIDTH-.30)/12,GOAL_HEIGHT/2,goalZ+sign*GOAL_DEPTH,.028,GOAL_HEIGHT/2-.04,.028);
  for(let n=0;n<=6;n++)box(nets,0,.12+n*(GOAL_HEIGHT-.24)/6,goalZ+sign*GOAL_DEPTH,GOAL_HALF_WIDTH-.15,.025,.025);
  for(let n=0;n<=6;n++)box(nets,-GOAL_HALF_WIDTH+.15+n*(GOAL_WIDTH-.30)/6,GOAL_HEIGHT/2,goalZ+sign*(GOAL_DEPTH*.52),.025,GOAL_HEIGHT/2-.04,.025);
 }
 return {grassA:mergeInstances(grassA),grassB:mergeInstances(grassB),lines:mergeInstances(lines),nets:mergeInstances(nets)};
}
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
function drawMesh(q,color,material=0,scaleXZ=true){let model=I();if(scaleXZ){model[0]=WORLD_X;model[10]=WORLD_Z;}let mvp=matMul(viewProj,model);gl.uniformMatrix4fv(loc.model,false,model);gl.uniformMatrix4fv(loc.mvp,false,mvp);gl.uniform3f(loc.scale,scaleXZ?WORLD_X:1,1,scaleXZ?WORLD_Z:1);gl.uniform1f(loc.rotation,0);gl.uniform4f(loc.color,color[0],color[1],color[2],1);gl.uniform1f(loc.material,material);gl.bindBuffer(gl.ARRAY_BUFFER,q.p);gl.enableVertexAttribArray(loc.pos);gl.vertexAttribPointer(loc.pos,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,q.n);gl.enableVertexAttribArray(loc.norm);gl.vertexAttribPointer(loc.norm,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,q.ix);gl.drawElements(gl.TRIANGLES,q.count,gl.UNSIGNED_SHORT,0);}
function worldYaw(rot){return Math.atan2(Math.sin(rot)*WORLD_X,Math.cos(rot)*WORLD_Z);}
function drawLocalMesh(q,x,y,z,rot,color,material=0){let s=activePlayerRenderScale,model=matMul(matMul(T(x*WORLD_X,y*PLAYER_HEIGHT_SCALE*s,z*WORLD_Z),RY(worldYaw(rot))),S(s,PLAYER_HEIGHT_SCALE*s,s)),mvp=matMul(viewProj,model);gl.uniformMatrix4fv(loc.model,false,model);gl.uniformMatrix4fv(loc.mvp,false,mvp);gl.uniform3f(loc.scale,1,PLAYER_HEIGHT_SCALE,1);gl.uniform1f(loc.rotation,worldYaw(rot));gl.uniform4f(loc.color,color[0],color[1],color[2],1);gl.uniform1f(loc.material,material);gl.bindBuffer(gl.ARRAY_BUFFER,q.p);gl.enableVertexAttribArray(loc.pos);gl.vertexAttribPointer(loc.pos,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,q.n);gl.enableVertexAttribArray(loc.norm);gl.vertexAttribPointer(loc.norm,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,q.ix);gl.drawElements(gl.TRIANGLES,q.count,gl.UNSIGNED_SHORT,0);}
function draw(which,x,y,z,sx,sy,sz,color,rot=0,material=0){let model=matMul(matMul(T(x*WORLD_X,y,z*WORLD_Z),RY(worldYaw(rot))),S(sx,sy,sz)),mvp=matMul(viewProj,model);gl.uniformMatrix4fv(loc.model,false,model);gl.uniformMatrix4fv(loc.mvp,false,mvp);gl.uniform3f(loc.scale,sx,sy,sz);gl.uniform1f(loc.rotation,worldYaw(rot));gl.uniform4f(loc.color,color[0],color[1],color[2],1);gl.uniform1f(loc.material,material);const q=M[which];gl.bindBuffer(gl.ARRAY_BUFFER,q.p);gl.enableVertexAttribArray(loc.pos);gl.vertexAttribPointer(loc.pos,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,q.n);gl.enableVertexAttribArray(loc.norm);gl.vertexAttribPointer(loc.norm,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,q.ix);gl.drawElements(gl.TRIANGLES,q.count,gl.UNSIGNED_SHORT,0);}
let activePlayerRenderScale=1,activePlayerOriginX=0,activePlayerOriginZ=0;
function drawPlayer(which,x,y,z,sx,sy,sz,color,rot=0,material=0){const s=activePlayerRenderScale,px=activePlayerOriginX+(x-activePlayerOriginX)*s,pz=activePlayerOriginZ+(z-activePlayerOriginZ)*s;draw(which,px,y*s*PLAYER_HEIGHT_SCALE,pz,sx*s,sy*s*PLAYER_HEIGHT_SCALE,sz*s,color,rot,material);}
const C={grass:[.045,.34,.17],stripe:[.065,.405,.21],white:[.88,.94,.87],dark:[.10,.17,.19],stand:[.09,.15,.22],roof:[.035,.08,.13],metal:[.26,.36,.43],crowd1:[.78,.82,.86],crowd2:[.10,.35,.64],crowd3:[.82,.20,.16],crowd4:[.89,.68,.22],blue:[.025,.42,.95],blue2:[.10,.62,1],red:[.90,.12,.10],red2:[1,.34,.25],gk:[.95,.73,.10],skin:[.82,.58,.40],skin2:[.56,.34,.23],skin3:[.93,.72,.56],black:[.03,.04,.05],ball:[.95,.96,.90]};
// Player geometry is merged into a few meshes to stay light on older Intel Macs.
const PLAYER_KIT=mergeInstances([
 {shape:"torso",x:0,y:1.21,z:0,sx:1,sy:1,sz:1},
 {shape:"sphere",x:-.315,y:1.48,z:0,sx:.205,sy:.235,sz:.205},{shape:"sphere",x:.315,y:1.48,z:0,sx:.205,sy:.235,sz:.205},
 {shape:"sphere",x:0,y:.77,z:0,sx:.34,sy:.22,sz:.28}
]);
const PLAYER_LEG=mergeInstances([
 {shape:"sphere",x:0,y:-.25,z:0,sx:.13,sy:.34,sz:.135},
 {shape:"sphere",x:0,y:-.58,z:.07,sx:.145,sy:.09,sz:.22}
]);
const PLAYER_BOOT=mergeInstances([{shape:"cube",x:0,y:-.67,z:.18,sx:.15,sy:.055,sz:.17},{shape:"sphere",x:0,y:-.66,z:.29,sx:.13,sy:.045,sz:.095}]);
const PLAYER_SHORTS=mergeInstances([
 {shape:"sphere",x:0,y:.77,z:0,sx:.325,sy:.205,sz:.275},
 {shape:"sphere",x:-.19,y:.66,z:.015,sx:.15,sy:.18,sz:.245},
 {shape:"sphere",x:.19,y:.66,z:.015,sx:.15,sy:.18,sz:.245}
]);
const PLAYER_TRIM=mergeInstances([
 {shape:"sphere",x:0,y:1.48,z:0,sx:.385,sy:.105,sz:.294},
 {shape:"cube",x:0,y:1.16,z:-.305,sx:.035,sy:.36,sz:.018},
 {shape:"cube",x:0,y:1.65,z:-.13,sx:.12,sy:.035,sz:.035},
 {shape:"cube",x:-.10,y:1.16,z:-.321,sx:.022,sy:.17,sz:.016},{shape:"cube",x:.10,y:1.16,z:-.321,sx:.022,sy:.17,sz:.016},
 {shape:"sphere",x:-.305,y:1.48,z:0,sx:.035,sy:.18,sz:.21},{shape:"sphere",x:.305,y:1.48,z:0,sx:.035,sy:.18,sz:.21}
]);
const PLAYER_SKIN=mergeInstances([
 {shape:"cyl",x:0,y:1.765,z:0,sx:.115,sy:.19,sz:.115},
 {shape:"sphere",x:0,y:2.035,z:0,sx:.238,sy:.292,sz:.222},
 {shape:"sphere",x:-.236,y:2.035,z:0,sx:.055,sy:.085,sz:.065},{shape:"sphere",x:.236,y:2.035,z:0,sx:.055,sy:.085,sz:.065},
 {shape:"sphere",x:-.45,y:.85,z:0,sx:.09,sy:.10,sz:.09},{shape:"sphere",x:.45,y:.85,z:0,sx:.09,sy:.10,sz:.09}
]);
const PLAYER_DARK=mergeInstances([
 {shape:"sphere",x:0,y:2.205,z:-.025,sx:.245,sy:.145,sz:.235},
 {shape:"sphere",x:-.12,y:.42,z:0,sx:.025,sy:.035,sz:.025},{shape:"sphere",x:.12,y:.42,z:0,sx:.025,sy:.035,sz:.025}
]);
const PLAYER_FACE_WHITE=mergeInstances([
 {shape:"sphere",x:-.091,y:2.075,z:.226,sx:.048,sy:.034,sz:.024},{shape:"sphere",x:.091,y:2.075,z:.226,sx:.048,sy:.034,sz:.024}
]);
const PLAYER_FACE_DARK=mergeInstances([
 {shape:"sphere",x:-.083,y:2.073,z:.251,sx:.019,sy:.023,sz:.013},{shape:"sphere",x:.099,y:2.073,z:.251,sx:.019,sy:.023,sz:.013},
 {shape:"sphere",x:-.092,y:2.125,z:.228,sx:.052,sy:.014,sz:.018},{shape:"sphere",x:.092,y:2.125,z:.228,sx:.052,sy:.014,sz:.018},
 {shape:"cube",x:0,y:1.928,z:.232,sx:.052,sy:.010,sz:.012}
]);
const PLAYER_FACE_SKIN=mergeInstances([{shape:"sphere",x:0,y:2.005,z:.253,sx:.028,sy:.044,sz:.031}]);
const PLAYER_BADGE=mergeInstances([
 {shape:"cube",x:0,y:1.47,z:.198,sx:.075,sy:.095,sz:.012},
 {shape:"sphere",x:0,y:1.49,z:.214,sx:.026,sy:.034,sz:.010}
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
 draw("cube",0,-.52,0,MEGA_FIELD_W/2,.52,MEGA_FIELD_L/2,C.grass);
 drawMesh(fieldGeometry.grassA,C.grass,1,false);drawMesh(fieldGeometry.grassB,C.stripe,1,false);
 drawMesh(fieldGeometry.lines,C.white,0,false);drawMesh(fieldGeometry.nets,[.62,.76,.76],0,false);
 for(const sx of [-1,1])for(const sz of [-1,1]){draw("cyl",sx*25.6,.45,sz*41.6,.045,.9,.045,C.metal);draw("cube",sx*25.8,.85,sz*41.6,.45,.24,.05,sz>0?C.red2:C.blue2);}
}
function stadium(){
 drawMesh(stadiumGeometry.stands,C.stand,4);drawMesh(stadiumGeometry.roof,C.roof,4);drawMesh(stadiumGeometry.metal,C.metal);
 drawMesh(stadiumGeometry.lights,[.90,.96,1]);drawMesh(stadiumGeometry.ribbon,[.10,.52,.76]);drawMesh(stadiumGeometry.adsBlue,[.025,.18,.32]);drawMesh(stadiumGeometry.adsRed,[.72,.13,.10]);drawMesh(stadiumGeometry.screens,[.015,.19,.31]);drawMesh(stadiumGeometry.tierLines,[.30,.43,.51]);
 for(let i=0;i<crowdGeometry.length;i++)drawMesh(crowdGeometry[i],C[["crowd1","crowd2","crowd3","crowd4"][i]]);
}
function player(p,t){
 if(window.FC28ThreeRendererActive)return;
 activePlayerRenderScale=PLAYER_MODEL_SCALE;activePlayerOriginX=p.x;activePlayerOriginZ=p.z;
 const run=p.anim||0,phase=t*10.8*(p.animRate||1)+p.phase,step=Math.sin(phase)*run*.42;
 const bob=Math.abs(Math.sin(phase))*(.012+.042*run),sway=Math.sin(phase)*(.018+.055*run);
 const action=p.action||"",actionProgress=action&&p.actionTimer>0?1-p.actionTimer/(action==="foul"?1.05:action==="slide"?.62:.82):0;
 const jumpLift=action==="jump"?Math.sin(clamp(actionProgress,0,1)*Math.PI)*.68:0;
 const fallDrop=action==="foul"?Math.sin(clamp(actionProgress,0,1)*Math.PI)*.64:0;
 const poseBob=bob+jumpLift-fallDrop;
 const celebrating=!!(celebration&&celebration.team===p.team&&celebration.timer>0);
 const kit=p.gk?{kit:C.gk,trim:[1,.92,.52],shorts:[.10,.13,.18],socks:C.gk,number:[.08,.10,.13]}:selectedTeams[p.team].colors;
 const team=kit.kit,trim=kit.trim,scale=p.heightScale||1,skin=[C.skin,C.skin2,C.skin3,[.72,.48,.32],[.97,.80,.66]][p.skinTone||0];
 const width=p.bodyWidth||1;
 drawPlayer("sphere",p.x,.035,p.z,.46*scale*width,.028,.33*scale,[.018,.055,.05]);
 // A foul or slide switches to a ground-level pose: torso, head, arms and legs spread across the turf.
 if(action==="foul"||action==="slide"||action==="dive"){
  const progress=clamp(actionProgress,0,1),ease=progress*progress*(3-2*progress);
  const bodyY=action==="dive"?1.02-ease*.20:1.02-ease*.64;
  const travel=action==="slide"?Math.sin(ease*Math.PI)*.48:action==="dive"?Math.sin(ease*Math.PI)*.62:0;
  const px=p.x+Math.sin(p.dir)*travel,pz=p.z+Math.cos(p.dir)*travel;
  const sideX=Math.cos(p.dir),sideZ=-Math.sin(p.dir),frontX=Math.sin(p.dir),frontZ=Math.cos(p.dir);
  drawPlayer("sphere",px,bodyY,pz,.34*scale*width,.17,.67*scale,team,p.dir);
  drawPlayer("sphere",px,bodyY+.055,pz-.02,.35*scale*width,.08,.68*scale,trim,p.dir);
  drawPlayer("sphere",px+frontX*.48,bodyY+.10,pz+frontZ*.48,.18*scale,.18*scale,.18*scale,skin,p.dir,3);
  drawPlayer("sphere",px+frontX*.48,bodyY+.22,pz+frontZ*.48,.18*scale,.085*scale,.18*scale,p.hairColor||C.black,p.dir);
  for(const side of [-1,1]){
   drawPlayer("sphere",px+sideX*side*.40,bodyY+.02,pz+sideZ*side*.40,.12,.13,.34,team,p.dir);
   drawPlayer("sphere",px+sideX*side*.58,bodyY-.015,pz+sideZ*side*.58,.09,.11,.22,skin,p.dir,3);
   drawPlayer("sphere",px-frontX*.34+sideX*side*.15,bodyY-.035,pz-frontZ*.34+sideZ*side*.15,.12,.12,.35,kit.socks,p.dir);
   drawPlayer("cube",px-frontX*.62+sideX*side*.15,bodyY-.04,pz-frontZ*.62+sideZ*side*.15,.13,.07,.19,C.black,p.dir);
  }
  if(p.user){drawPlayer("cyl",px,bodyY+.75,pz,.10,.045,.10,[1,.82,.22]);}
  return;
 }
 // Anatomical player build: shaped torso, separate legs, knees, forearms, hands and boots.
 drawLocalMesh(PLAYER_SHORTS,p.x,poseBob,p.z,p.dir,kit.shorts,2);
 const forwardX=Math.sin(p.dir),forwardZ=Math.cos(p.dir),sideX=Math.cos(p.dir),sideZ=-Math.sin(p.dir);
 const strideA=Math.sin(phase)*run*.34,strideB=-strideA;
 const liftA=Math.max(0,Math.cos(phase))*run*.19,liftB=Math.max(0,-Math.cos(phase))*run*.19;
 for(const leg of [{side:-1,stride:strideA,lift:liftA},{side:1,stride:strideB,lift:liftB}]){
  const lx=p.x+sideX*leg.side*.17*scale*width, lz=p.z+forwardZ*leg.stride+forwardX*leg.stride*.0;
  drawPlayer("sphere",lx,poseBob+.57*scale+leg.lift*.48,lz-forwardZ*.015,.145*scale*width,.245*scale,.15*scale,kit.shorts,p.dir);
  drawPlayer("sphere",lx,poseBob+.285*scale+leg.lift,lz+forwardZ*.07,.105*scale,.255*scale,.115*scale,kit.socks,p.dir);
  drawPlayer("sphere",lx,poseBob+.17*scale+leg.lift,lz+forwardZ*.15,.12*scale,.065*scale,.17*scale,C.black,p.dir);
  drawPlayer("cube",lx,poseBob+.145*scale+leg.lift,lz+forwardZ*.22,.12*scale,.025*scale,.045*scale,trim,p.dir);
  drawPlayer("sphere",lx,poseBob+.39*scale+leg.lift*.65,lz+forwardZ*.08,.112*scale,.105*scale,.12*scale,skin,p.dir,3);
 }
 drawLocalMesh(PLAYER_KIT,p.x,poseBob,p.z,p.dir,team,2);
 drawLocalMesh(PLAYER_TRIM,p.x,poseBob,p.z,p.dir,trim,2);
 drawLocalMesh(getPlayerNumberMesh(p.number),p.x,poseBob,p.z,p.dir,kit.number||trim,2);
 drawLocalMesh(PLAYER_SKIN,p.x,poseBob,p.z+sway*.12,p.dir,skin,3);
 drawLocalMesh(PLAYER_DARK,p.x,poseBob,p.z+sway*.22,p.dir,p.hairColor||C.black);
 drawLocalMesh(PLAYER_FACE_WHITE,p.x,poseBob,p.z,p.dir,[.94,.97,1]);
 drawLocalMesh(PLAYER_FACE_DARK,p.x,poseBob,p.z,p.dir,[.045,.025,.018]);
 drawLocalMesh(PLAYER_FACE_SKIN,p.x,poseBob,p.z,p.dir,skin,3);
 drawLocalMesh(PLAYER_BADGE,p.x,poseBob,p.z,p.dir,trim);
 // Individual grooming: hairline, curls, short crop, longer back hair and facial hair.
 if(p.hairStyle===1){for(let h=0;h<7;h++){const hx=(h-3)*.07;drawPlayer("sphere",p.x+hx,poseBob+2.34*scale,p.z,.064,.075,.075,p.hairColor||C.black);}}
 else if(p.hairStyle===2){drawPlayer("cube",p.x,poseBob+2.39*scale,p.z-.01,.12,.12,.20,p.hairColor||C.black,p.dir);}
 else if(p.hairStyle===3){drawPlayer("sphere",p.x,poseBob+2.17*scale,p.z-.19,.16,.19,.15,p.hairColor||C.black);drawPlayer("sphere",p.x,poseBob+2.34*scale,p.z,.23,.09,.24,p.hairColor||C.black);}
 else if(p.hairStyle===4){drawPlayer("sphere",p.x,poseBob+2.24*scale,p.z,.24,.085,.24,p.hairColor||C.black);}
 if(p.beardStyle){drawPlayer("sphere",p.x,poseBob+1.91*scale,p.z+forwardZ*.205,.15,.085,.045,p.beardColor||p.hairColor||C.black,p.dir);if(p.beardStyle>1){drawPlayer("sphere",p.x-sideX*.16,poseBob+1.98*scale,p.z+forwardZ*.13,.06,.10,.06,p.beardColor||p.hairColor||C.black,p.dir);drawPlayer("sphere",p.x+sideX*.16,poseBob+1.98*scale,p.z+forwardZ*.13,.06,.10,.06,p.beardColor||p.hairColor||C.black,p.dir);}}
 // Animated upper arms, forearms and hands counter-swing with each stride.
 for(const side of [-1,1]){
  const swing=action==="jump"?0:celebrating?0:Math.sin(phase+side*2.35)*run*.30;
  const lift=celebrating?.62:action==="jump"?1.00:0;
  const upperX=p.x+sideX*side*(.36*scale*width+(celebrating?.06:0))+forwardX*swing*.20;
  const upperZ=p.z+sideZ*side*(.36*scale*width+(celebrating?.06:0))+forwardZ*swing*.20;
  const elbowY=poseBob+1.20*scale+lift*.42;
  const handY=poseBob+.96*scale+lift;
  drawPlayer("sphere",upperX,poseBob+1.39*scale+lift*.25,upperZ,.125*scale*width,.205*scale,.13*scale,team,p.dir);
  drawPlayer("sphere",p.x+sideX*side*.43*scale*width+forwardX*swing*.65,elbowY,p.z+sideZ*side*.43*scale*width+forwardZ*swing*.65,.084*scale,.19*scale,.085*scale,skin,p.dir,3);
  drawPlayer("sphere",p.x+sideX*side*.45*scale*width+forwardX*swing,handY,p.z+sideZ*side*.45*scale*width+forwardZ*swing,.073*scale,.105*scale,.078*scale,skin,p.dir,3);
 }
 if(action==="slide"){drawPlayer("sphere",p.x+.48,poseBob+.28,p.z+.22,.36,.13,.56,kit.socks,p.dir);}
 if(p.captain){drawPlayer("cube",p.x-.405,poseBob+1.39,p.z,.045,.115,.16,[1,.79,.12],p.dir);}
 if(p.card){drawPlayer("cube",p.x+.52,poseBob+1.36,p.z,.11,.16,.025,[1,.82,.08],p.dir);}
 if(p.gk){drawPlayer("sphere",p.x-.48,poseBob+1.02,p.z,.12,.10,.12,C.gk);drawPlayer("sphere",p.x+.48,poseBob+1.02,p.z,.12,.10,.12,C.gk);}
 if(p.user){drawPlayer("cyl",p.x,2.75+poseBob,p.z,.10,.045,.10,[1,.82,.22]);drawPlayer("cube",p.x,2.92+poseBob,p.z,.045,.18,.045,[1,.88,.32]);}
}
// FC 28 custom fantasy squads. Ratings are prototype balance values, not official EA ratings.
const TEAM_CATALOG=[
 {id:"madrid",kitTexture:"./textures/kits/madrid.jpg",name:"REAL MADRID",short:"RMA",badge:"#dce8f4",formation:"4-3-3",rating:94,style:"KONTROLLE · TEMPO",colors:{kit:[.88,.91,.96],trim:[.25,.62,.94],shorts:[.08,.12,.23],socks:[.88,.91,.96],number:[.06,.12,.25]},players:[
  ["Courtois","TW",91,54,30,78],["Mendy","LV",86,88,48,78],["Rüdiger","IV",90,76,45,72],["Militão","IV",88,84,47,75],["Valverde","RV",91,92,79,86],["Tchouaméni","ZM",89,73,71,86],["Camavinga","ZM",90,88,72,88],["Bellingham","ZM",95,87,91,90],["Vinícius Jr.","LF",96,98,88,89],["Rodrygo","RF",92,91,89,90],["Mbappé","ST",98,99,97,88]]},
 {id:"bayern",kitTexture:"./textures/kits/bayern.jpg",name:"FC BAYERN",short:"FCB",badge:"#d51f35",formation:"4-2-3-1",rating:93,style:"POWER · PRESSING",colors:{kit:[.78,.035,.095],trim:[.97,.91,.88],shorts:[.12,.025,.055],socks:[.82,.05,.10],number:[1,.94,.88]},players:[
  ["Neuer","TW",90,52,32,82],["Davies","LV",92,98,58,82],["Upamecano","IV",89,85,47,78],["Tah","IV",88,68,42,76],["Kimmich","RV",91,72,75,94],["Pavlović","ZM",88,70,69,87],["Goretzka","ZM",89,79,77,82],["Musiala","ZM",96,93,91,94],["Luis Díaz","LF",93,96,86,87],["Olise","RF",94,88,91,94],["Kane","ST",97,73,98,91]]},
 {id:"barca",kitTexture:"./textures/kits/barca.jpg",name:"FC BARCELONA",short:"BAR",badge:"#173d80",formation:"4-3-3",rating:93,style:"BALLBESITZ · TECHNIK",colors:{kit:[.055,.16,.48],trim:[.73,.035,.10],shorts:[.035,.10,.30],socks:[.06,.16,.48],number:[1,.78,.20]},players:[
  ["Ter Stegen","TW",90,54,30,84],["Balde","LV",89,94,58,82],["Araújo","IV",91,82,48,76],["Cubarsí","IV",89,72,42,86],["Koundé","RV",91,88,55,83],["De Jong","ZM",92,80,73,94],["Gavi","ZM",90,84,76,89],["Pedri","ZM",96,78,84,97],["Raphinha","LF",94,91,91,89],["Lamine Yamal","RF",98,96,92,97],["Lewandowski","ST",93,69,97,86]]},
 {id:"city",kitTexture:"./textures/kits/city.jpg",name:"MANCHESTER CITY",short:"MCI",badge:"#79c9e8",formation:"4-3-3",rating:94,style:"PASS-SPIEL · DOMINANZ",colors:{kit:[.30,.72,.91],trim:[.94,.97,.99],shorts:[.055,.22,.38],socks:[.28,.70,.90],number:[.04,.18,.30]},players:[
  ["Ederson","TW",90,66,34,91],["Gvardiol","LV",91,86,62,83],["Rúben Dias","IV",92,65,48,84],["Stones","IV",89,70,62,91],["Walker","RV",88,94,52,78],["Rodri","ZM",97,68,82,96],["Bernardo Silva","ZM",94,79,83,96],["Foden","ZM",94,90,92,91],["Doku","LF",92,99,82,87],["Savinho","RF",91,96,81,89],["Haaland","ST",98,96,99,79]]},
 {id:"liverpool",kitTexture:"./textures/kits/liverpool.jpg",name:"LIVERPOOL",short:"LIV",badge:"#d51b30",formation:"4-3-3",rating:93,style:"GEGENPRESSING · SPEED",colors:{kit:[.73,.025,.07],trim:[.98,.93,.87],shorts:[.10,.035,.06],socks:[.75,.035,.08],number:[1,.94,.88]},players:[
  ["Alisson","TW",92,58,34,83],["Robertson","LV",89,83,65,87],["Van Dijk","IV",94,75,66,86],["Konaté","IV",91,86,48,77],["Bradley","RV",88,88,55,82],["Mac Allister","ZM",93,71,82,94],["Gravenberch","ZM",91,86,75,89],["Szoboszlai","ZM",92,87,87,90],["Gakpo","LF",91,87,88,86],["Salah","RF",96,91,96,90],["Isak","ST",95,94,94,87]]},
 {id:"arsenal",kitTexture:"./textures/kits/arsenal.jpg",name:"ARSENAL",short:"ARS",badge:"#df2637",formation:"4-2-3-1",rating:93,style:"KOMPAKT · KREATIV",colors:{kit:[.76,.035,.07],trim:[.96,.96,.93],shorts:[.94,.94,.91],socks:[.76,.035,.07],number:[1,.94,.88]},players:[
  ["Raya","TW",91,54,31,86],["Calafiori","LV",89,82,61,86],["Gabriel","IV",92,72,50,78],["Saliba","IV",95,86,53,86],["Timber","RV",91,88,64,88],["Rice","ZM",95,84,82,90],["Merino","ZM",89,68,74,87],["Ødegaard","ZM",94,75,88,97],["Martinelli","LF",92,96,88,86],["Saka","RF",97,94,93,94],["Havertz","ST",92,80,90,87]]},
 {id:"psg",kitTexture:"./textures/kits/psg.jpg",name:"PARIS SG",short:"PSG",badge:"#26336b",formation:"4-3-3",rating:93,style:"TEMPO · DRIBBLING",colors:{kit:[.035,.07,.24],trim:[.86,.055,.28],shorts:[.025,.04,.16],socks:[.035,.07,.24],number:[.78,.87,1]},players:[
  ["Chevalier","TW",90,58,32,81],["Nuno Mendes","LV",94,96,64,86],["Pacho","IV",90,81,42,78],["Marquinhos","IV",91,77,53,86],["Hakimi","RV",96,98,72,83],["João Neves","ZM",93,83,77,94],["Vitinha","ZM",95,76,82,97],["Fabián Ruiz","ZM",91,68,84,92],["Kvaratskhelia","LF",95,94,91,92],["Dembélé","RF",96,97,90,93],["Doué","ST",93,93,88,89]]},
 {id:"dortmund",kitTexture:"./textures/kits/dortmund.jpg",name:"BORUSSIA DORTMUND",short:"BVB",badge:"#f4d322",formation:"4-2-3-1",rating:90,style:"KONTER · LAUFTEMPO",colors:{kit:[.96,.75,.035],trim:[.055,.07,.09],shorts:[.055,.07,.09],socks:[.96,.75,.035],number:[.035,.045,.055]},players:[
  ["Kobel","TW",92,60,30,78],["Bensebaini","LV",87,75,55,78],["Schlotterbeck","IV",91,78,59,86],["Anton","IV",88,70,47,81],["Ryerson","RV",89,91,61,83],["Sabitzer","ZM",90,78,82,89],["Nmecha","ZM",88,82,75,84],["Brandt","ZM",92,79,88,93],["Adeyemi","LF",94,99,84,82],["Beier","RF",90,95,85,83],["Guirassy","ST",94,78,96,82]]}
 ];

// Twenty additional selectable clubs. Player ratings are custom FC 28 fantasy balance values.
function kitColors(home,trim,shorts,socks){const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);return {kit:rgb(home),trim:rgb(trim),shorts:rgb(shorts),socks:rgb(socks),number:rgb(trim)};}
const EXTRA_CLUB_CONFIG=[
  {id:"inter",name:"INTER MILAN",short:"INT",badge:"#0b1d3a",formation:"3-5-2",rating:91,style:"KONTROLLE · KONTER",colors:kitColors("#0b1d3a","#1598d5","#07111f","#f4f7fb"),kitTexture:"./textures/kits/inter.jpg",rosterText:"Yann Sommer|TW;Federico Dimarco|LV;Alessandro Bastoni|IV;Benjamin Pavard|IV;Denzel Dumfries|RV;Nicolò Barella|ZM;Hakan Çalhanoğlu|ZM;Henrikh Mkhitaryan|ZM;Marcus Thuram|LF;Lautaro Martínez|ST;Mehdi Taremi|ST"},
  {id:"milan",name:"AC MILAN",short:"MIL",badge:"#b5122b",formation:"4-2-3-1",rating:89,style:"TEMPO · TECHNIK",colors:kitColors("#b5122b","#f4f4f0","#111820","#f8f6f1"),kitTexture:"./textures/kits/milan.jpg",rosterText:"Mike Maignan|TW;Theo Hernández|LV;Fikayo Tomori|IV;Strahinja Pavlović|IV;Davide Calabria|RV;Tijjani Reijnders|ZM;Youssouf Fofana|ZM;Ruben Loftus-Cheek|ZM;Rafael Leão|LF;Christian Pulisic|RF;Álvaro Morata|ST"},
  {id:"juventus",name:"JUVENTUS",short:"JUV",badge:"#f5f5f2",formation:"4-3-3",rating:89,style:"DISZIPLIN · PRESSING",colors:kitColors("#f5f5f2","#111820","#111820","#f5f5f2"),kitTexture:"./textures/kits/juventus.jpg",rosterText:"Michele Di Gregorio|TW;Andrea Cambiaso|LV;Bremer|IV;Federico Gatti|IV;Pierre Kalulu|RV;Manuel Locatelli|ZM;Khéphren Thuram|ZM;Teun Koopmeiners|ZM;Kenan Yıldız|LF;Francisco Conceição|RF;Dušan Vlahović|ST"},
  {id:"atleti",name:"ATLÉTICO MADRID",short:"ATM",badge:"#c51c32",formation:"4-4-2",rating:89,style:"KAMPFGEIST · KOMPAKT",colors:kitColors("#c51c32","#f5f5f1","#17243d","#f5f5f1"),kitTexture:"./textures/kits/atleti.jpg",rosterText:"Jan Oblak|TW;Samuel Lino|LV;José Giménez|IV;Robin Le Normand|IV;Nahuel Molina|RV;Rodrigo De Paul|ZM;Koke|ZM;Marcos Llorente|ZM;Julián Álvarez|LF;Antoine Griezmann|RF;Alexander Sørloth|ST"},
  {id:"chelsea",name:"CHELSEA",short:"CHE",badge:"#0752a0",formation:"4-2-3-1",rating:88,style:"JUNG · SCHNELL",colors:kitColors("#0752a0","#f4f7fb","#062a56","#f5f8fc"),kitTexture:"./textures/kits/chelsea.jpg",rosterText:"Robert Sánchez|TW;Marc Cucurella|LV;Levi Colwill|IV;Wesley Fofana|IV;Reece James|RV;Moisés Caicedo|ZM;Enzo Fernández|ZM;Cole Palmer|ZM;Pedro Neto|LF;Noni Madueke|RF;Nicolas Jackson|ST"},
  {id:"manutd",name:"MANCHESTER UNITED",short:"MUN",badge:"#b70d20",formation:"4-2-3-1",rating:87,style:"DIREKT · KONTER",colors:kitColors("#b70d20","#f5f0e9","#101820","#f4eee5"),kitTexture:"./textures/kits/manutd.jpg",rosterText:"André Onana|TW;Diogo Dalot|LV;Lisandro Martínez|IV;Matthijs de Ligt|IV;Noussair Mazraoui|RV;Kobbie Mainoo|ZM;Casemiro|ZM;Bruno Fernandes|ZM;Alejandro Garnacho|LF;Marcus Rashford|RF;Rasmus Højlund|ST"},
  {id:"spurs",name:"TOTTENHAM",short:"TOT",badge:"#f4f7fb",formation:"4-3-3",rating:86,style:"BALLBESITZ · TEMPO",colors:kitColors("#f4f7fb","#13274b","#13274b","#f4f7fb"),kitTexture:"./textures/kits/spurs.jpg",rosterText:"Guglielmo Vicario|TW;Destiny Udogie|LV;Micky van de Ven|IV;Cristian Romero|IV;Pedro Porro|RV;Yves Bissouma|ZM;Rodrigo Bentancur|ZM;James Maddison|ZM;Son Heung-min|LF;Dejan Kulusevski|RF;Dominic Solanke|ST"},
  {id:"newcastle",name:"NEWCASTLE UNITED",short:"NEW",badge:"#111a23",formation:"4-3-3",rating:86,style:"POWER · PRESSING",colors:kitColors("#111a23","#f2f4f5","#101820","#f5f5f5"),kitTexture:"./textures/kits/newcastle.jpg",rosterText:"Nick Pope|TW;Lewis Hall|LV;Sven Botman|IV;Fabian Schär|IV;Kieran Trippier|RV;Bruno Guimarães|ZM;Sandro Tonali|ZM;Joelinton|ZM;Anthony Gordon|LF;Harvey Barnes|RF;Alexander Isak|ST"},
  {id:"leverkusen",name:"BAYER LEVERKUSEN",short:"B04",badge:"#d51d26",formation:"3-4-2-1",rating:90,style:"DYNAMIK · BALLBESITZ",colors:kitColors("#d51d26","#171b20","#14191e","#f4f3ef"),kitTexture:"./textures/kits/leverkusen.jpg",rosterText:"Lukáš Hrádecký|TW;Alejandro Grimaldo|LV;Jonathan Tah|IV;Edmond Tapsoba|IV;Jeremie Frimpong|RV;Granit Xhaka|ZM;Exequiel Palacios|ZM;Florian Wirtz|ZM;Amine Adli|LF;Patrik Schick|ST;Victor Boniface|ST"},
  {id:"leipzig",name:"RB LEIPZIG",short:"RBL",badge:"#e32636",formation:"4-2-2-2",rating:86,style:"JUNG · HOHES PRESSING",colors:kitColors("#e32636","#f6f6f6","#e32636","#f8f8f8"),kitTexture:"./textures/kits/leipzig.jpg",rosterText:"Péter Gulácsi|TW;David Raum|LV;Castello Lukeba|IV;Willi Orbán|IV;Benjamin Henrichs|RV;Xaver Schlager|ZM;Amadou Haidara|ZM;Xavi Simons|ZM;Loïs Openda|LF;Antonio Nusa|RF;Benjamin Šeško|ST"},
  {id:"sevilla",name:"SEVILLA FC",short:"SEV",badge:"#d51b30",formation:"4-2-3-1",rating:84,style:"ERFAHRUNG · KONTER",colors:kitColors("#d51b30","#f4f4f0","#d21a31","#f4f4f0"),kitTexture:"./textures/kits/sevilla.jpg",rosterText:"Ørjan Nyland|TW;Marcos Acuña|LV;Loïc Badé|IV;Sergio Ramos|IV;Jesús Navas|RV;Boubakary Soumaré|ZM;Ivan Rakitić|ZM;Óliver Torres|ZM;Lucas Ocampos|LF;Dodi Lukébakio|RF;Youssef En-Nesyri|ST"},
  {id:"napoli",name:"SSC NAPOLI",short:"NAP",badge:"#1689d2",formation:"4-3-3",rating:88,style:"TECHNIK · ANGRIFF",colors:kitColors("#1689d2","#f8fbff","#1689d2","#f8fbff"),kitTexture:"./textures/kits/napoli.jpg",rosterText:"Alex Meret|TW;Mathías Olivera|LV;Amir Rrahmani|IV;Alessandro Buongiorno|IV;Giovanni Di Lorenzo|RV;Stanislav Lobotka|ZM;Frank Anguissa|ZM;Scott McTominay|ZM;Khvicha Kvaratskhelia|LF;Matteo Politano|RF;Romelu Lukaku|ST"},
  {id:"roma",name:"AS ROMA",short:"ROM",badge:"#8f1936",formation:"3-4-2-1",rating:86,style:"KREATIV · KAMPF",colors:kitColors("#8f1936","#e6b54d","#5f1227","#e7c56e"),kitTexture:"./textures/kits/roma.jpg",rosterText:"Mile Svilar|TW;Angeliño|LV;Gianluca Mancini|IV;Evan Ndicka|IV;Zeki Çelik|RV;Leandro Paredes|ZM;Bryan Cristante|ZM;Lorenzo Pellegrini|ZM;Paulo Dybala|LF;Stephan El Shaarawy|RF;Artem Dovbyk|ST"},
  {id:"benfica",name:"SL BENFICA",short:"BEN",badge:"#d51d2a",formation:"4-2-3-1",rating:88,style:"FLÜGEL · TECHNIK",colors:kitColors("#d51d2a","#f7f4ed","#d51d2a","#f7f4ed"),kitTexture:"./textures/kits/benfica.jpg",rosterText:"Anatoliy Trubin|TW;Álvaro Carreras|LV;Nicolás Otamendi|IV;António Silva|IV;Alexander Bah|RV;Florentino Luís|ZM;Orkun Kökçü|ZM;João Mário|ZM;Ángel Di María|LF;Rafa Silva|RF;Vangelis Pavlidis|ST"},
  {id:"porto",name:"FC PORTO",short:"FCP",badge:"#0758a8",formation:"4-3-3",rating:87,style:"DUELLE · TEMPO",colors:kitColors("#0758a8","#f4f7fb","#0758a8","#f4f7fb"),kitTexture:"./textures/kits/porto.jpg",rosterText:"Diogo Costa|TW;Wendell|LV;Pepe|IV;Otávio|IV;João Mário|RV;Alan Varela|ZM;Nico González|ZM;Pepê|ZM;Galeno|LF;Francisco Conceição|RF;Evanilson|ST"},
  {id:"sporting",name:"SPORTING CP",short:"SCP",badge:"#087a4c",formation:"3-4-3",rating:88,style:"FLÜGEL · PRESSING",colors:kitColors("#087a4c","#f4f4f0","#087a4c","#f4f4f0"),kitTexture:"./textures/kits/sporting.jpg",rosterText:"Franco Israel|TW;Nuno Santos|LV;Gonçalo Inácio|IV;Ousmane Diomande|IV;Geny Catamo|RV;Morten Hjulmand|ZM;Hidemasa Morita|ZM;Pedro Gonçalves|ZM;Francisco Trincão|LF;Marcus Edwards|RF;Viktor Gyökeres|ST"},
  {id:"ajax",name:"AJAX AMSTERDAM",short:"AJA",badge:"#d51e2b",formation:"4-3-3",rating:85,style:"JUGEND · BALLBESITZ",colors:kitColors("#d51e2b","#f4f4f0","#d51e2b","#f4f4f0"),kitTexture:"./textures/kits/ajax.jpg",rosterText:"Remko Pasveer|TW;Jorrel Hato|LV;Josip Šutalo|IV;Devyne Rensch|IV;Anton Gaaei|RV;Kenneth Taylor|ZM;Jordan Henderson|ZM;Steven Berghuis|ZM;Steven Bergwijn|LF;Brian Brobbey|RF;Chuba Akpom|ST"},
  {id:"feyenoord",name:"FEYENOORD",short:"FEY",badge:"#e31d32",formation:"4-3-3",rating:85,style:"INTENSITÄT · PRESSING",colors:kitColors("#e31d32","#f4f4f0","#111820","#f4f4f0"),kitTexture:"./textures/kits/feyenoord.jpg",rosterText:"Justin Bijlow|TW;Quilindschy Hartman|LV;Dávid Hancko|IV;Gernot Trauner|IV;Lutsharel Geertruida|RV;Mats Wieffer|ZM;Quinten Timber|ZM;Calvin Stengs|ZM;Igor Paixão|LF;Yankuba Minteh|RF;Santiago Giménez|ST"},
  {id:"marseille",name:"OLYMPIQUE MARSEILLE",short:"OM",badge:"#1f67c1",formation:"4-3-3",rating:86,style:"TEMPO · DIREKT",colors:kitColors("#1f67c1","#f5f7fb","#f5f7fb","#1f67c1"),kitTexture:"./textures/kits/marseille.jpg",rosterText:"Gerónimo Rulli|TW;Quentin Merlin|LV;Leonardo Balerdi|IV;Chancel Mbemba|IV;Jonathan Clauss|RV;Jordan Veretout|ZM;Geoffrey Kondogbia|ZM;Amine Harit|ZM;Pierre-Emerick Aubameyang|LF;Ismaïla Sarr|RF;Mason Greenwood|ST"},
  {id:"monaco",name:"AS MONACO",short:"ASM",badge:"#c51c30",formation:"4-2-3-1",rating:85,style:"KONTER · TECHNIK",colors:kitColors("#c51c30","#f5f5f5","#d01e35","#f5f5f5"),kitTexture:"./textures/kits/monaco.jpg",rosterText:"Philipp Köhn|TW;Caio Henrique|LV;Wilfried Singo|IV;Guillermo Maripán|IV;Vanderson|RV;Youssouf Fofana|ZM;Denis Zakaria|ZM;Aleksandr Golovin|ZM;Takumi Minamino|LF;Folarin Balogun|RF;Wissam Ben Yedder|ST"}
];
function makeFantasyRoster(team,seed){
 const names=team.rosterText.split(';').map(v=>{const [name,pos]=v.split('|');return {name,pos};});
 const nums=[1,3,4,5,2,6,8,10,11,7,9];
 return names.map((p,i)=>{
  const wobble=((seed*13+i*7)%7)-3;
  const pos=p.pos,base=team.rating;
  const role=pos==='TW'?'gk':(['LV','IV','RV'].includes(pos)?'def':(['ZM','DM','OM'].includes(pos)?'mid':(['LF','RF','LA','RA'].includes(pos)?'wing':'str')));
  let overall=base+(role==='gk'?-1:role==='def'?-4:role==='mid'?0:role==='wing'?1:2)+wobble;
  let pace=role==='gk'?52+((seed+i*3)%10):role==='def'?70+((seed+i*9)%21):role==='mid'?69+((seed+i*7)%22):role==='wing'?87+((seed+i*5)%12):77+((seed+i*4)%18);
  let shooting=role==='gk'?28+((seed+i)%9):role==='def'?48+((seed+i*3)%23):role==='mid'?68+((seed+i*5)%20):role==='wing'?79+((seed+i*6)%15):89+((seed+i*3)%10);
  let passing=role==='gk'?69+((seed+i*7)%20):role==='def'?67+((seed+i*5)%20):role==='mid'?82+((seed+i*7)%15):role==='wing'?76+((seed+i*9)%17):72+((seed+i*4)%16);
  let dribbling=role==='gk'?46+((seed+i)%13):role==='def'?57+((seed+i*5)%22):role==='mid'?78+((seed+i*3)%18):role==='wing'?87+((seed+i*4)%12):76+((seed+i*7)%18);
  let defending=role==='gk'?22+((seed+i*3)%14):role==='def'?79+((seed+i*2)%17):role==='mid'?59+((seed+i*5)%23):role==='wing'?32+((seed+i*4)%20):25+((seed+i*3)%18);
  let physical=role==='gk'?72+((seed+i*5)%18):role==='def'?78+((seed+i*3)%18):role==='mid'?69+((seed+i*7)%23):role==='wing'?63+((seed+i*5)%21):76+((seed+i*2)%20);
  
  const clampStat=v=>Math.max(25,Math.min(99,Math.round(v)));
  return [p.name,pos,clampStat(overall),clampStat(pace),clampStat(shooting),clampStat(passing),nums[i],clampStat(dribbling),clampStat(defending),clampStat(physical)];
 });
}
for(let i=0;i<EXTRA_CLUB_CONFIG.length;i++){const t=EXTRA_CLUB_CONFIG[i];TEAM_CATALOG.push({...t,players:makeFantasyRoster(t,i+11)});}

let selectedTeams=[TEAM_CATALOG[0],TEAM_CATALOG[1]];
let selectedLegendRonaldo=false;
const FORMATION_COORDS={
 // Expanded, pitch-wide formations. Players use nearly the full width and keep clearer lanes.
 // Coordinates remain inside the regulation pitch; the teams are spread out rather than stacked.
 "4-3-3":[[-23,-33],[-8,-35],[8,-35],[23,-33],[-20,-19],[0,-21],[20,-19],[-23,-5],[0,-3.8],[23,-5]],
 "4-2-3-1":[[-23,-33],[-8,-35],[8,-35],[23,-33],[-11,-19],[11,-19],[-23,-9],[0,-11],[23,-9],[0,-3.8]]
};
function playerSkillProfile(meta,role="mid"){
 const o=Number(meta[2])||75,pace=Number(meta[3])||75,shoot=Number(meta[4])||70,pass=Number(meta[5])||75;
 const isGK=role==="gk"||meta[1]==="TW",isDef=["DEF","LV","IV","RV"].includes(role)||["LV","IV","RV"].includes(meta[1]);
 return {
  dribbling:Math.round(meta[7]??(isGK?48:pace*.28+pass*.34+shoot*.20+o*.18)),
  defending:Math.round(meta[8]??(isGK?28:isDef?o*.74+18:o*.38+12)),
  physical:Math.round(meta[9]??(isGK?76:isDef?o*.45+pace*.16+34:o*.46+pace*.20+25))
 };
}
function makeTeam(team){
 const data=selectedTeams[team],coords=FORMATION_COORDS[data.formation]||FORMATION_COORDS["4-3-3"],roster=data.players;
 const fieldPlayers=roster.slice(1).map(player=>player.slice());
 if(team===0&&selectedLegendRonaldo){fieldPlayers[9]=["Cristiano Ronaldo","ST",99,94,99,88,7];}
 const arr=coords.map((v,i)=>{
  const meta=fieldPlayers[i],z=team===0?v[1]:-v[1];
  const role=i<4?"DEF":(i<7?"MID":"FWD");
  const skills=playerSkillProfile(meta,role);
  return {x:v[0],z,team,dir:team===0?0:Math.PI,user:team===0&&i===9,phase:i*1.73+team*.6,
   role,position:meta[1],name:meta[0],number:meta[6]||[3,4,5,2,8,6,10,11,7,9][i],overall:meta[2],pace:meta[3],shooting:meta[4],passing:meta[5],dribbling:skills.dribbling,defending:skills.defending,physical:skills.physical,
   homeX:v[0],homeZ:z,heightScale:.94+((i*7+team*3)%7)*.018,skinTone:(i*3+team)%5,
   hairColor:[[.045,.032,.025],[.12,.065,.028],[.025,.022,.02],[.23,.12,.045],[.075,.075,.075]][(i+team*2)%5],
   hairStyle:(i*2+team)%5,beardStyle:(i+team)%4,beardColor:[[.045,.032,.025],[.12,.065,.028],[.025,.022,.02],[.23,.12,.045]][(i+team*2)%4],bodyWidth:.94+((i*3+team)%5)*.035,captain:i===6,anim:0};
 });
 const keeper=roster[0];
 arr.push({x:0,z:team===0?-41.2:41.2,team,dir:team===0?0:Math.PI,gk:true,role:"GK",position:"TW",name:keeper[0],number:keeper[6]||1,overall:keeper[2],pace:keeper[3],shooting:keeper[4],passing:keeper[5],dribbling:playerSkillProfile(keeper,"gk").dribbling,defending:playerSkillProfile(keeper,"gk").defending,physical:playerSkillProfile(keeper,"gk").physical,homeX:0,homeZ:team===0?-41.2:41.2,phase:13+team,heightScale:1.02,skinTone:(team+1)%5,hairColor:[.04,.03,.02],hairStyle:team+1,beardStyle:(team+1)%3,beardColor:[.04,.03,.02],bodyWidth:1.02,anim:0});
 return arr;
}
let blue=makeTeam(0),red=makeTeam(1),user=blue.find(p=>p.user);
function refreshTeams(){blue.splice(0,blue.length,...makeTeam(0));red.splice(0,red.length,...makeTeam(1));user=blue.find(p=>p.user);}

let ball={x:0,y:BALL_RADIUS+.01,z:0,vx:0,vy:0,vz:0},scores=[0,0],time=180,paused=true,ended=false,keys={},stamina=100,toastTimer=0;
let ballOwner=null,celebration=null,aiActionCooldown=0,aiStealCooldown=0,keeperCooldown=0;
let setPiece=null,lastTouchTeam=0,fouls=[0,0],setPieceCooldown=0;
let currentMode="menu",menuOpen=true,difficultyScale=1,penaltyAttempts=0,penaltyInFlight=false,penaltyFlightTimer=0,tournamentRound=0;
let touchAxisX=0,touchAxisY=0;
let gamepadAxisX=0,gamepadAxisY=0,gamepadSprint=false;
function pitchDistance(x1,z1,x2,z2){return Math.hypot((x2-x1)*WORLD_X,(z2-z1)*WORLD_Z);}
// Pace and overall rating control animation cadence, while actual movement speed
// controls whether the clip is in idle, walk or run mode.
function statAnimationRate(p,movementSpeed=0){
 const pace=clamp(Number(p.pace)||75,35,99),overall=clamp(Number(p.overall)||75,40,99);
 const dribbling=clamp(Number(p.dribbling)||75,30,99),physical=clamp(Number(p.physical)||75,30,99);
 const ratingRate=.66+pace*.0039+overall*.0010+dribbling*.00055+physical*.00035;
 const activity=movementSpeed>6?1.12:movementSpeed>2?.98:.70;
 return clamp(ratingRate*activity,.68,1.48);
}
function moveToward(p,tx,tz,speed,dt){const dx=(tx-p.x)*WORLD_X,dz=(tz-p.z)*WORLD_Z,d=Math.hypot(dx,dz);if(d>.12){const step=Math.min(d,speed*dt);p.x+=(dx/d*step)/WORLD_X;p.z+=(dz/d*step)/WORLD_Z;p.dir=Math.atan2(dx,dz);const actualSpeed=step/Math.max(.001,dt);p.anim=clamp(actualSpeed/5.5,.12,1);p.animRate=statAnimationRate(p,actualSpeed);}else{p.anim=.03;p.animRate=statAnimationRate(p,0);}return d;}
function nearestFieldPlayer(team,x,z){let best=null,bd=Infinity;for(const p of team){if(p.gk)continue;const d=pitchDistance(p.x,p.z,x,z);if(d<bd){bd=d;best=p;}}return {player:best,distance:bd};}
function resetFormations(){for(const p of [...blue,...red]){p.x=p.homeX;p.z=p.homeZ;p.anim=0;p.animRate=statAnimationRate(p,0);p.dir=p.team===0?0:Math.PI;}}
function resetBall(){ball={x:user.x,y:BALL_RADIUS+.01,z:user.z+BALL_CONTROL_OFFSET/WORLD_Z,vx:0,vy:0,vz:0};ballOwner=null;}
const modeNames={kickoff:"ANSTOSS",career:"KARRIERE",tournament:"TURNIER",training:"TRAINING",penalty:"ELFMETER",skills:"SKILL-CHALLENGE"};
const mainMenu=document.getElementById("main-menu"),modeLabel=document.getElementById("mode-label");
const homeTeamSelect=document.getElementById("home-team-select"),awayTeamSelect=document.getElementById("away-team-select");
function teamPreviewMarkup(team){
 const fullRoster=team.players.map(player=>player.slice());
 const roster=fullRoster.slice(1);
 if(team===selectedTeams[0]&&selectedLegendRonaldo){roster[9]=["Cristiano Ronaldo","ST",99,94,99,88,7];fullRoster[10]=roster[9].slice();}
 const stars=roster.slice().sort((a,b)=>b[2]-a[2]).slice(0,3);
 const starHtml=stars.map(p=>`<div class="team-star-row"><span>${p[0]}</span><b>${p[2]}</b></div>`).join("");
 const squadRows=fullRoster.map((p,i)=>{const s=playerSkillProfile(p,p[1]==="TW"?"gk":p[1]);return `<div class="squad-player-row"><span class="squad-number">${p[6]||[1,3,4,5,2,6,8,10,11,7,9][i]}</span><span class="squad-name">${p[0]}<small>${p[1]}</small></span><b>${p[2]}</b><span>${p[3]}</span><span>${p[4]}</span><span>${p[5]}</span><span>${s.dribbling}</span><span>${s.defending}</span><span>${s.physical}</span></div>`;}).join("");
 const crestText=(team.id==="barca"||team.id==="psg"||team.id==="bayern"||team.id==="liverpool"||team.id==="arsenal"||team.id==="inter")?"#ffffff":"#101c29";
 return `<div class="team-preview-head"><div class="team-crest" style="--crest:${team.badge};color:${crestText}">${team.short}</div><div class="team-preview-title"><strong>${team.name}</strong><small>${team.formation} · ${team.style}</small></div><div class="team-ovr"><b>${team.rating}</b><small>OVR</small></div></div><div class="team-stars-label">TOP-SPIELER</div><div class="team-stars">${starHtml}</div><details class="squad-details"><summary>ALLE 11 SPIELER & STATS</summary><div class="squad-table-head"><span>#</span><span>SPIELER</span><span>GES</span><span>TEM</span><span>SCH</span><span>PAS</span><span>DRI</span><span>DEF</span><span>PHY</span></div>${squadRows}</details>`;
}
function updateLegendCardState(){
 const card=document.getElementById("cr7-feature"),button=document.getElementById("cr7-toggle"),status=document.getElementById("cr7-status");
 if(!card||!button||!status)return;
 card.classList.toggle("is-selected",selectedLegendRonaldo);
 button.setAttribute("aria-pressed",String(selectedLegendRonaldo));
 button.textContent=selectedLegendRonaldo?"✓ CR7 IN DER STARTELF · ENTFERNEN":"CR7 ALS STÜRMER EINSETZEN";
 status.textContent=selectedLegendRonaldo?`IN DER HEIMELF · #7 · ST · ${selectedTeams[0].short}`:"LEGENDEN-SLOT · NOCH NICHT IN DER STARTELF";
}
function updateTeamPicker(){
 if(!homeTeamSelect||!awayTeamSelect)return;
 homeTeamSelect.innerHTML=TEAM_CATALOG.map(t=>`<option value="${t.id}">${t.name}</option>`).join("");
 awayTeamSelect.innerHTML=TEAM_CATALOG.map(t=>`<option value="${t.id}">${t.name}</option>`).join("");
 homeTeamSelect.value=selectedTeams[0].id;awayTeamSelect.value=selectedTeams[1].id;
 document.getElementById("home-team-preview").innerHTML=teamPreviewMarkup(selectedTeams[0]);
 document.getElementById("away-team-preview").innerHTML=teamPreviewMarkup(selectedTeams[1]);
 updateLegendCardState();
}
function updateMatchTeamLabels(){
 const home=selectedTeams[0],away=selectedTeams[1];
 const homeLabel=document.querySelector(".blue-team"),awayLabel=document.querySelector(".red-team");
 homeLabel.textContent=home.short;awayLabel.textContent=away.short;
 homeLabel.style.color=home.badge;awayLabel.style.color=away.badge;
 document.getElementById("playerName").textContent=`${user.name} · ${home.short}`;
 document.querySelector("#player-card .player-main small").textContent=`${user.position} · ${home.formation} · #${user.number||10}`;
 document.querySelector("#player-card .player-avatar").textContent=String(user.number||10);
 const stats={statOverall:user.overall,statPace:user.pace,statShoot:user.shooting,statPass:user.passing,statDribble:user.dribbling,statDefence:user.defending,statPhysical:user.physical};
 for(const [id,value] of Object.entries(stats)){const el=document.getElementById(id);if(el)el.textContent=String(Math.round(value||0));}
}
function bindTeamPicker(){
 if(!homeTeamSelect||!awayTeamSelect)return;
 homeTeamSelect.addEventListener("change",()=>{
  const next=TEAM_CATALOG.find(t=>t.id===homeTeamSelect.value)||TEAM_CATALOG[0];selectedTeams[0]=next;
  if(selectedTeams[0].id===selectedTeams[1].id){selectedTeams[1]=TEAM_CATALOG[(TEAM_CATALOG.indexOf(next)+1)%TEAM_CATALOG.length];awayTeamSelect.value=selectedTeams[1].id;}
  refreshTeams();resetFormations();resetBall();updateTeamPicker();updateMatchTeamLabels();
 });
 awayTeamSelect.addEventListener("change",()=>{
  const next=TEAM_CATALOG.find(t=>t.id===awayTeamSelect.value)||TEAM_CATALOG[1];selectedTeams[1]=next;
  if(selectedTeams[0].id===selectedTeams[1].id){selectedTeams[1]=TEAM_CATALOG[(TEAM_CATALOG.indexOf(next)+1)%TEAM_CATALOG.length];awayTeamSelect.value=selectedTeams[1].id;}
  refreshTeams();resetFormations();resetBall();updateTeamPicker();updateMatchTeamLabels();
 });
 const cr7Button=document.getElementById("cr7-toggle");
 if(cr7Button)cr7Button.addEventListener("click",()=>{selectedLegendRonaldo=!selectedLegendRonaldo;refreshTeams();updateTeamPicker();updateMatchTeamLabels();});
 const cr7Image=document.querySelector("#cr7-feature .legend-photo img");
 if(cr7Image)cr7Image.addEventListener("error",()=>document.getElementById("cr7-feature")?.classList.add("photo-unavailable"),{once:true});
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
 resetFormations();
 const spotZ=(MEGA_FIELD_L/2-11)/WORLD_Z;
 user.x=0;user.z=(MEGA_FIELD_L/2-12.8)/WORLD_Z;user.dir=0;user.anim=0;
 const keeper=red.find(p=>p.gk);if(keeper){keeper.x=0;keeper.z=(MEGA_FIELD_L/2-.5)/WORLD_Z;keeper.dir=Math.PI;}
 ball={x:0,y:BALL_RADIUS+.01,z:spotZ,vx:0,vy:0,vz:0};ballOwner=null;penaltyInFlight=false;penaltyFlightTimer=0;setPiece=null;hideSetPiecePanel();
}
function finishPenaltyAttempt(){
 penaltyInFlight=false;
 if(penaltyAttempts>=5){
  ended=true;paused=true;showOverlay("ELFMETERSCHIESSEN BEENDET",`ERGEBNIS ${scores[0]} : ${scores[1]} · ${penaltyAttempts} VERSUCHE`,"finish");
 }else{setupPenaltyAttempt();showToast("NÄCHSTER ELFMETER · F ZUM SCHIESSEN");}
}
function startMode(mode){
 window.dispatchEvent(new CustomEvent("fc28:game-event",{detail:{type:"mode",mode}}));
 refreshTeams();updateMatchTeamLabels();try{canvas.focus({preventScroll:true});}catch{canvas.focus();}
 currentMode=mode;menuOpen=false;mainMenu.classList.remove("visible");
 paused=false;ended=false;celebration=null;setPiece=null;hideSetPiecePanel();penaltyAttempts=0;penaltyInFlight=false;fouls=[0,0];lastTouchTeam=0;
 scores=[0,0];document.getElementById("blueScore").textContent="0";document.getElementById("redScore").textContent="0";
 time=mode==="training"||mode==="penalty"?0:mode==="skills"?120:180;
 resetFormations();stamina=100;aiActionCooldown=.5;aiStealCooldown=0;keeperCooldown=0;
 if(mode==="penalty")setupPenaltyAttempt();else resetBall();
 modeLabel.textContent=modeNames[mode]||"ANSTOSS";
 document.getElementById("match-format").textContent=mode==="penalty"?"5 ELFMETER":mode==="training"?"FREIES TRAINING":mode==="skills"?"SKILL-CHALLENGE":"11 VS 11";
 hideOverlay();showToast((modeNames[mode]||"ANSTOSS")+" · MATCH START!");
}
function returnToMenu(){paused=true;ended=false;menuOpen=true;setPiece=null;hideSetPiecePanel();mainMenu.classList.add("visible");hideOverlay();}
function togglePause(){if(menuOpen||ended)return;paused=!paused;window.dispatchEvent(new CustomEvent("fc28:game-event",{detail:{type:paused?"pause":"resume"}}));if(paused)showOverlay("PAUSE","ESC ODER WEITER ZUM FORTSETZEN","pause");else hideOverlay();}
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
function showToast(message){toast.textContent=message;toast.classList.add("show");toastTimer=1.9;}
const setPiecePanel=document.getElementById("setpiece-panel");
function hideSetPiecePanel(){if(setPiecePanel)setPiecePanel.classList.remove("active");}
function showSetPiecePanel(type,team){
 if(!setPiecePanel)return;
 const labels={freekick:"FREISTOSS",penalty:"ELFMETER",throwin:"EINWURF",corner:"ECKBALL",goalkick:"ABSTOSS"};
 document.getElementById("setpiece-title").textContent=labels[type]||"SPIELFORTSETZUNG";
 document.getElementById("setpiece-copy").textContent=team===0?(type==="penalty"?"Du hast einen Elfmeter. F zum Schuss.":"Dein Standard. F direkt · SPACE kurz spielen."):"Der Gegner führt den Standard aus.";
 const button=document.getElementById("take-setpiece");button.textContent=type==="penalty"?"ELFMETER SCHIESSEN · F":type==="throwin"?"EINWERFEN · F":"AUSFÜHREN · F";
 button.style.display=team===0?"inline-flex":"none";setPiecePanel.classList.add("active");
}
function updateRadar(){if(!radarCtx)return;const c=radarCtx,w=radar.width,h=radar.height;c.clearRect(0,0,w,h);c.fillStyle="#0b4a32";c.fillRect(0,0,w,h);for(let i=0;i<8;i++){c.fillStyle=i%2?"#0d5138":"#0a472f";c.fillRect(i*w/8,0,w/8,h);}c.strokeStyle="#d4f1dc";c.lineWidth=2;c.strokeRect(5,5,w-10,h-10);c.beginPath();c.moveTo(w/2,5);c.lineTo(w/2,h-5);c.stroke();c.beginPath();c.arc(w/2,h/2,17,0,Math.PI*2);c.stroke();c.beginPath();c.arc(w/2,h/2,2,0,Math.PI*2);c.fillStyle="#e4f2e7";c.fill();
 const px=x=>8+(x+26)/52*(w-16),py=z=>8+(z+42)/84*(h-16);for(const p of blue){c.beginPath();c.arc(px(p.x),py(p.z),p.user?5:3.3,0,Math.PI*2);c.fillStyle=p.user?"#ffe17b":"#4bc5ff";c.fill();}for(const p of red){c.beginPath();c.arc(px(p.x),py(p.z),3.3,0,Math.PI*2);c.fillStyle="#ff746b";c.fill();}c.beginPath();c.arc(px(ball.x),py(ball.z),3.5,0,Math.PI*2);c.fillStyle="#fff";c.fill();}

function horizontalInputAxis(keys){return (keys.d?1:0)-(keys.a?1:0)+touchAxisX+gamepadAxisX;}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function closestTeamMate(){let best=null,bestScore=Infinity;for(const p of blue){if(p===user||p.gk)continue;const d=pitchDistance(p.x,p.z,user.x,user.z);const forward=(p.z-user.z)*WORLD_Z;const score=d-(forward>0?Math.min(forward,12)*.28:0);if(score<bestScore){bestScore=score;best=p;}}return best;}
function tickPlayerActions(dt){for(const p of [...blue,...red])if(p.actionTimer>0){p.actionTimer=Math.max(0,p.actionTimer-dt);if(p.actionTimer===0)p.action="";}if(setPieceCooldown>0)setPieceCooldown=Math.max(0,setPieceCooldown-dt);}
function inAttackingPenaltyArea(team,x,z){
 const halfLength=MEGA_FIELD_L/2,halfWidth=MEGA_FIELD_W/2;
 return Math.abs(x*WORLD_X)<20.16&&(team===0?z*WORLD_Z>halfLength-16.5:z*WORLD_Z< -halfLength+16.5);
}
function startSetPiece(type,x,z,team,reason="FOUL"){
 window.dispatchEvent(new CustomEvent("fc28:game-event",{detail:{type:"set-piece",team,typeOfSetPiece:type,reason}}));
 if(setPiece)return;
 const maxX=(MEGA_FIELD_W/2-.25)/WORLD_X,maxZ=(MEGA_FIELD_L/2-.25)/WORLD_Z;
 setPiece={type,x:clamp(x,-maxX,maxX),z:clamp(z,-maxZ,maxZ),team,timer:0,reason,shooter:null};
 if(type==="penalty"){
  setPiece.x=0;
  setPiece.z=(team===0?1:-1)*(MEGA_FIELD_L/2-11)/WORLD_Z;
 }
 ball={x:setPiece.x,y:BALL_RADIUS+.01,z:setPiece.z,vx:0,vy:0,vz:0};ballOwner=null;
 for(const p of [...blue,...red]){p.anim=0;if(p.action!=="foul"&&p.action!=="slide")p.action="";}
 if(team===0){user.x=setPiece.x;user.z=setPiece.z-(type==="penalty"?1.8:1.65)/WORLD_Z;user.dir=0;setPiece.shooter=user;}
 else{const attacker=nearestFieldPlayer(red,setPiece.x,setPiece.z).player||red[8];attacker.x=setPiece.x;attacker.z=setPiece.z+(type==="penalty"?1.8:1.65)/WORLD_Z;attacker.dir=Math.PI;setPiece.shooter=attacker;}
 if(type==="penalty"){
  const keeper=team===0?red.find(p=>p.gk):blue.find(p=>p.gk);
  if(keeper){keeper.x=0;keeper.z=(team===0?1:-1)*(MEGA_FIELD_L/2-.5)/WORLD_Z;}
 }else{
  const defenders=team===0?red:blue;
  const wall=defenders.filter(p=>!p.gk).sort((a,b)=>pitchDistance(a.x,a.z,setPiece.x,setPiece.z)-pitchDistance(b.x,b.z,setPiece.x,setPiece.z)).slice(0,3);
  wall.forEach((p,i)=>{p.x=clamp(setPiece.x+((i-1)*1.0)/WORLD_X,-maxX,maxX);p.z=clamp(setPiece.z+(team===0?4.8:-4.8)/WORLD_Z,-maxZ,maxZ);p.dir=team===0?Math.PI:0;});
 }
 showSetPiecePanel(type,team);showToast(type==="penalty"?"FOUL IM STRAFRAUM · ELFMETER!":type==="freekick"?"FOUL · FREISTOSS":type==="throwin"?"BALL IM AUS · EINWURF":type==="corner"?"ECKBALL":"ABSTOSS");
}
function callFoul(victim,tackler){
 window.dispatchEvent(new CustomEvent("fc28:game-event",{detail:{type:"foul",team:tackler?.team??0,victim:victim?.name||"Spieler"}}));
 if(!victim||!tackler||setPiece||setPieceCooldown>0)return;
 fouls[tackler.team]++;tackler.action="slide";tackler.actionTimer=.62;victim.action="foul";victim.actionTimer=1.05;
 tackler.card=fouls[tackler.team]>=3;const x=victim.x,z=victim.z,awarded=victim.team;
 const penalty=inAttackingPenaltyArea(awarded,x,z);
 startSetPiece(penalty?"penalty":"freekick",x,z,awarded,"FOUL");
 if(tackler.card)showToast("FOUL · GELBE KARTE!");
}
function takeSetPiece(method="shoot"){
 if(!setPiece)return;
 const sp=setPiece,team=sp.team,attack=team===0?1:-1;
 let vx=0,vz=0,power=sp.type==="penalty"?27:sp.type==="throwin"?10:21;
 let loft=sp.type==="penalty"?3.2:sp.type==="throwin"?3.7:5.0;
 if(method==="pass"&&team===0&&sp.type!=="penalty"){
  const mate=closestTeamMate();
  if(mate){const dx=(mate.x-sp.x)*WORLD_X,dz=(mate.z-sp.z)*WORLD_Z,len=Math.hypot(dx,dz)||1;vx=dx/len*10;vz=dz/len*10;power=0;loft=1.6;}
 }
 if(power!==0){
  const originXM=sp.x*WORLD_X;
  const aimX=team===0?clamp(-originXM*.10+horizontalInputAxis(keys)*2.1,-3.2,3.2):clamp(-originXM*.10,-3.2,3.2);
  const targetZ=attack*(MEGA_FIELD_L/2),wx=aimX-originXM,wz=targetZ-sp.z*WORLD_Z,len=Math.hypot(wx,wz)||1;
  vx=wx/len*(sp.type==="penalty"?2.3:5.0);
  vz=wz/len*power;
 }
 ball.x=sp.x;ball.z=sp.z;ball.y=BALL_RADIUS+.01;ball.vx=vx;ball.vz=vz;ball.vy=loft;ballOwner=null;lastTouchTeam=team;
 if(currentMode==="penalty"&&sp.type==="penalty"){penaltyAttempts++;penaltyInFlight=true;penaltyFlightTimer=3.2;}
 setPiece=null;setPieceCooldown=.65;hideSetPiecePanel();showToast(sp.type==="penalty"?"ELFMETER AUSGEFÜHRT":sp.type==="freekick"?"FREISTOSS AUSGEFÜHRT":"SPIEL FORTGESETZT");
}
function tackle(){
 if(setPiece)return;
 window.dispatchEvent(new CustomEvent("fc28:game-event",{detail:{type:"action",action:"tackle",team:0}}));
 if(ballOwner&&ballOwner.team===1&&pitchDistance(ballOwner.x,ballOwner.z,user.x,user.z)<3.2){
   const rival=ballOwner,d=pitchDistance(rival.x,rival.z,user.x,user.z);
   if(d>1.25&&Math.random()<(d>2.0?.42:.20)){callFoul(rival,user);return;}
   user.action="slide";user.actionTimer=.62;ballOwner=null;ball.x=rival.x;ball.z=rival.z;ball.y=BALL_RADIUS+.01;
   const tdx=(user.x-rival.x)*WORLD_X,tdz=(user.z-rival.z)*WORLD_Z,td=Math.hypot(tdx,tdz)||1;ball.vx=tdx/td*6.2;ball.vz=tdz/td*6.2;ball.vy=1.4;lastTouchTeam=0;showToast("SAUBERER ZWEIKAMPF!");
 }else if(pitchDistance(ball.x,ball.z,user.x,user.z)<2.8){
   user.action="slide";user.actionTimer=.45;ballOwner=user;ball.x=user.x;ball.z=user.z+BALL_CONTROL_OFFSET/WORLD_Z;ball.y=BALL_RADIUS+.01;ball.vx=ball.vy=ball.vz=0;lastTouchTeam=0;showToast("BALL EROBERT!");
 }
}
function jumpPlayer(){if(menuOpen||paused||ended||setPiece)return;window.dispatchEvent(new CustomEvent("fc28:game-event",{detail:{type:"action",action:"jump",team:0}}));user.action="jump";user.actionTimer=.82;user.anim=Math.max(user.anim||0,.7);showToast("SPRUNG!");}
function kick(power,loft=0){
 window.dispatchEvent(new CustomEvent("fc28:game-event",{detail:{type:"action",action:power<14?"pass":"shoot",team:ballOwner?.team??0,power}}));
 if(setPiece){takeSetPiece(power<14?"pass":"shoot");return;}
 const d=pitchDistance(ball.x,ball.z,user.x,user.z);
 if(d>3.6&&ballOwner!==user){showToast("GEH NÄHER AN DEN BALL!");return;}
 const target=closestTeamMate();
 if(power<14&&target){
  const dx=(target.x-user.x)*WORLD_X,dz=(target.z-user.z)*WORLD_Z,l=Math.hypot(dx,dz)||1;
  const passPower=9.4+(user.passing||75)*.024;
  ballOwner=null;ball.x=user.x;ball.z=user.z+BALL_CONTROL_OFFSET/WORLD_Z;ball.y=BALL_RADIUS+.01;
  ball.vx=dx/l*passPower;ball.vz=dz/l*passPower;ball.vy=1.85;
  lastTouchTeam=0;showToast("PASS · MITNEHMEN!");return;
 }
 const keyboardAim=(keys.arrowright?1:0)-(keys.arrowleft?1:0);
 const stickAim=Math.abs(touchAxisX)>.18?touchAxisX:0;
 const aimInput=keyboardAim||stickAim;
 const defaultCorner=user.x<-.8?2.25:-2.25;
 const targetX=clamp(aimInput?aimInput*4.25:defaultCorner*1.68,-4.75,4.75);
 const targetZ=(MEGA_FIELD_L/2)/WORLD_Z;
 const originX=currentMode==="penalty"?ball.x:user.x;
 const originZ=currentMode==="penalty"?ball.z:user.z;
 const dx=targetX-originX*WORLD_X,dz=(targetZ-originZ)*WORLD_Z,len=Math.hypot(dx,dz)||1;
 const fx=dx/len,fz=dz/len;
 user.dir=Math.atan2(fx,fz);
 ballOwner=null;
 ball.x=currentMode==="penalty"?ball.x:user.x+fx*BALL_CONTROL_OFFSET/WORLD_X;
 ball.z=currentMode==="penalty"?ball.z:user.z+fz*BALL_CONTROL_OFFSET/WORLD_Z;
 ball.y=BALL_RADIUS+.01;lastTouchTeam=0;
 const shooting=user.shooting||75;
 const shotSpeed=27.0+shooting*.075;
 ball.vx=fx*shotSpeed;ball.vz=fz*shotSpeed;
 ball.vy=keys.arrowup?4.8:keys.arrowdown?.55:Math.min(loft||1.9,2.25);
 showToast(aimInput?"ABSCHLUSS · GEZIELT!":"ABSCHLUSS · FERNER PFOSTEN!");
 if(currentMode==="penalty"){
  penaltyAttempts++;penaltyInFlight=true;penaltyFlightTimer=3.0;
 }
}
function updateKeeper(p,dt){
 const defendZ=(p.team===0?-1:1)*(MEGA_FIELD_L/2-.8)/WORLD_Z;
 const goalZ=(p.team===0?-1:1)*(MEGA_FIELD_L/2)/WORLD_Z;
 const ballThreat=p.team===0?ball.z< -22:ball.z>22;
 const keeperSkill=p.overall||85;
 // React to the approximate shot path instead of magnetically following the ball.
 let predictedX=ball.x;
 if(ballOwner===null&&Math.abs(ball.vz)>.15){
  const flight=((goalZ-ball.z)*WORLD_Z)/ball.vz;
  if(flight>0&&flight<2.6)predictedX=ball.x+ball.vx*flight/WORLD_X;
 }
 const targetX=clamp(predictedX*WORLD_X*.34,-GOAL_HALF_WIDTH+.65,GOAL_HALF_WIDTH-.65)/WORLD_X;
 const keeperSpeed=(ballThreat?2.35+keeperSkill*.012:1.25+keeperSkill*.006)*difficultyScale;
 moveToward(p,targetX,defendZ,keeperSpeed,dt);
 p.dir=Math.atan2((ball.x-p.x)*WORLD_X,(ball.z-p.z)*WORLD_Z);
 const difficultyFactor=difficultyScale;
 const reachX=(1.35+Math.max(0,keeperSkill-70)*.014)*difficultyFactor;
 const reachZ=1.35*difficultyFactor;
 if(ballOwner===null&&keeperCooldown<=0&&Math.abs((ball.z-p.z)*WORLD_Z)<reachZ&&Math.abs((ball.x-p.x)*WORLD_X)<reachX&&ball.y<2.28){
  ball.vx=clamp((ball.x-p.x)*WORLD_X*(2.2+keeperSkill*.006),-5.8,5.8);
  ball.vz=p.team===0?9.5:-9.5;ball.vy=1.65;lastTouchTeam=p.team;ballOwner=null;keeperCooldown=.92;
  p.action="dive";p.actionTimer=.48;showToast("TORWART-PARADE!");
 }
}
function getAttackDirection(team){return team===0?1:-1;}
function getGoalLocalZ(team){return getAttackDirection(team)*(MEGA_FIELD_L/2)/WORLD_Z;}
function updateAttackSupport(team,carrier,dt){
 const mates=(team===0?blue:red).filter(p=>!p.gk&&p!==carrier);
 const dir=getAttackDirection(team),goalZ=getGoalLocalZ(team),progress=dir*carrier.z*WORLD_Z;
 const finalThird=progress>MEGA_FIELD_L/2-48;
 for(const p of mates){
  const pace=p.pace||75,role=p.role||"MID",lane=p.homeX<0?-1:1;
  let tx=p.homeX*.58+carrier.x*.42,tz=p.homeZ;
  if(role==="FWD"){
   const runMeters=finalThird?17:12+(pace-70)*.13;
   tx=clamp(carrier.x*.30+p.homeX*.70+lane*1.1,-MEGA_FIELD_W/(2*WORLD_X)+3,MEGA_FIELD_W/(2*WORLD_X)-3);
   tz=carrier.z+dir*runMeters/WORLD_Z;
   p.intent="ATTACK_RUN";
  }else if(role==="MID"){
   tx=clamp(carrier.x*.42+p.homeX*.58+lane*1.2,-MEGA_FIELD_W/(2*WORLD_X)+4,MEGA_FIELD_W/(2*WORLD_X)-4);
   tz=carrier.z+dir*(finalThird?10:6)/WORLD_Z;
   p.intent="PASS_SUPPORT";
  }else{
   tx=p.homeX*.72+carrier.x*.28;
   tz=carrier.z-dir*(finalThird?17:11)/WORLD_Z;
   p.intent="OVERLAP_SUPPORT";
  }
  tz=clamp(tz,-(MEGA_FIELD_L/2-5)/WORLD_Z,(MEGA_FIELD_L/2-5)/WORLD_Z);
  moveToward(p,tx,tz,(3.35+pace*.018)*difficultyScale,dt);
 }
}
function findForwardPassOption(team,carrier){
 const direction=getAttackDirection(team),mates=(team===0?blue:red).filter(p=>!p.gk&&p!==carrier);
 const opponents=(team===0?red:blue).filter(p=>!p.gk);
 return mates.map(p=>{
  const dx=(p.x-carrier.x)*WORLD_X,dz=(p.z-carrier.z)*WORLD_Z,d=Math.hypot(dx,dz);
  const forward=(p.z-carrier.z)*WORLD_Z*direction;
  const pressure=opponents.reduce((best,o)=>Math.min(best,pitchDistance(p.x,p.z,o.x,o.z)),99);
  return {p,d,forward,pressure,score:forward*.65+Math.min(pressure,14)*.9-Math.abs(dx)*.08};
 }).filter(o=>o.forward>3&&o.d<34&&o.pressure>1.8).sort((a,b)=>b.score-a.score)[0]?.p||null;
}
function runAIShot(carrier,team){
 const direction=getAttackDirection(team),goalZ=direction*(MEGA_FIELD_L/2),originX=carrier.x*WORLD_X,originZ=carrier.z*WORLD_Z;
 const aimX=clamp(-originX*.18,-GOAL_HALF_WIDTH*.78,GOAL_HALF_WIDTH*.78),dx=aimX-originX,dz=goalZ-originZ,len=Math.hypot(dx,dz)||1;
 const shotSpeed=(18+(carrier.shooting||75)*.055)*difficultyScale;
 ballOwner=null;ball.x=carrier.x;ball.z=carrier.z+direction*BALL_CONTROL_OFFSET/WORLD_Z;ball.y=BALL_RADIUS+.01;
 ball.vx=dx/len*shotSpeed;ball.vz=dz/len*shotSpeed;ball.vy=3.5+(carrier.shooting||75)*.009;
 lastTouchTeam=team;aiActionCooldown=1.25;showToast(team===1?"GEGNER SCHIESST!":"TEAM SCHIESST!");
}
function runAIPass(carrier,mate,team){
 const dx=(mate.x-carrier.x)*WORLD_X,dz=(mate.z-carrier.z)*WORLD_Z,len=Math.hypot(dx,dz)||1;
 const quality=carrier.passing||75,speed=7.8+quality*.025;
 ballOwner=null;ball.x=carrier.x;ball.z=carrier.z+getAttackDirection(team)*BALL_CONTROL_OFFSET/WORLD_Z;ball.y=BALL_RADIUS+.01;
 ball.vx=dx/len*speed;ball.vz=dz/len*speed;ball.vy=1.3+quality*.012;lastTouchTeam=team;aiActionCooldown=.85;
 showToast("KOMBINATIONS-PASS!");
}
function updateRedAI(dt){
 const redOut=red.filter(p=>!p.gk),blueOut=blue.filter(p=>!p.gk);
 const nearest=nearestFieldPlayer(red,ball.x,ball.z);
 if(currentMode==="penalty")return;
 if(!ballOwner&&ball.y<1.1&&Math.hypot(ball.vx,ball.vz)<7&&nearest.player&&nearest.distance<1.7){ballOwner=nearest.player;ball.vx=ball.vy=ball.vz=0;}
 if(ballOwner&&ballOwner.team===1){
  const carrier=ballOwner,defenders=blueOut.map(p=>({p,d:pitchDistance(p.x,p.z,carrier.x,carrier.z)})).sort((a,b)=>a.d-b.d);
  const pressure=defenders[0]?.d??30,goalLocal=getGoalLocalZ(1),goalDistance=pitchDistance(carrier.x,carrier.z,0,goalLocal);
  const dir=getAttackDirection(1),targetX=clamp(carrier.x*.36,-15,15),targetZ=goalLocal-dir*(8/WORLD_Z);
  if(pressure<3.0){carrier.dir=Math.atan2((carrier.x<0?1:-1)*.7*WORLD_X,dir*WORLD_Z);}
  moveToward(carrier,targetX,targetZ,(3.1+(carrier.pace||75)*.019)*difficultyScale,dt);
  carrier.intent="BALL_CARRIER";
  ball.x=carrier.x+Math.sin(carrier.dir)*BALL_CONTROL_OFFSET/WORLD_X;ball.z=carrier.z+Math.cos(carrier.dir)*BALL_CONTROL_OFFSET/WORLD_Z;ball.y=BALL_RADIUS+.01;ball.vx=ball.vy=ball.vz=0;
  updateAttackSupport(1,carrier,dt);
  aiActionCooldown-=dt;
  if(aiActionCooldown<=0){
   const mate=findForwardPassOption(1,carrier);
   if(goalDistance<34||(goalDistance<48&&(carrier.shooting||75)>84&&pressure>2.8))runAIShot(carrier,1);
   else if(mate&&(pressure<7.0||mate.passing>82))runAIPass(carrier,mate,1);
   else aiActionCooldown=.24;
  }
 }else{
  const target=ballOwner&&ballOwner.team===0?ballOwner:{x:ball.x,z:ball.z};
  const ordered=redOut.map(p=>({p,d:pitchDistance(p.x,p.z,target.x,target.z)})).sort((a,b)=>a.d-b.d);
  redOut.forEach((p,i)=>{
   if(i<3||(!ballOwner&&i===0)){
    moveToward(p,target.x,target.z,(3.2+(p.pace||75)*.022)*difficultyScale,dt);p.intent="PRESS";
   }else{
    const shiftX=clamp(target.x*.14,-6,6),shiftZ=clamp((target.z-p.homeZ)*.16,-7,7);
    moveToward(p,p.homeX*.84+shiftX,p.homeZ+shiftZ,(2.65+(p.pace||75)*.012)*difficultyScale,dt);p.intent="DEFEND_SHAPE";
   }
  });
  if(ballOwner&&ballOwner.team===0&&aiStealCooldown<=0){
   const press=ordered[0];if(press&&press.d<1.45){
    if(Math.random()<.10){callFoul(ballOwner,press.p);aiStealCooldown=1.25;return;}
    ballOwner=press.p;ball.x=press.p.x;ball.z=press.p.z;ball.y=BALL_RADIUS+.01;ball.vx=ball.vy=ball.vz=0;lastTouchTeam=1;aiStealCooldown=1.0;showToast("BALLVERLUST!");
   }
  }
 }
 const redGK=red.find(p=>p.gk);if(redGK)updateKeeper(redGK,dt);
}
function separatePlayers(){
 const active=[...blue,...red].filter(p=>!p.gk);
 const minGap=2.8;
 for(let pass=0;pass<3;pass++){
  for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
   const a=active[i],b=active[j];
   if(a.team!==b.team)continue;
   const dx=(b.x-a.x)*WORLD_X,dz=(b.z-a.z)*WORLD_Z,d=Math.hypot(dx,dz);
   if(d<.001||d>=minGap)continue;
   const push=(minGap-d)*.34,nx=dx/d,nz=dz/d;
   if(a.user||a===ballOwner){b.x=clamp(b.x+nx*push/WORLD_X,-25.5,25.5);b.z=clamp(b.z+nz*push/WORLD_Z,-40.5,40.5);}
   else if(b.user||b===ballOwner){a.x=clamp(a.x-nx*push/WORLD_X,-25.5,25.5);a.z=clamp(a.z-nz*push/WORLD_Z,-40.5,40.5);}
   else{
    const half=push*.5;a.x=clamp(a.x-nx*half/WORLD_X,-25.5,25.5);a.z=clamp(a.z-nz*half/WORLD_Z,-40.5,40.5);
    b.x=clamp(b.x+nx*half/WORLD_X,-25.5,25.5);b.z=clamp(b.z+nz*half/WORLD_Z,-40.5,40.5);
   }
  }
 }
}
function updateBlueSupport(dt){
 const field=blue.filter(p=>!p.gk&&!p.user),redOut=red.filter(p=>!p.gk);
 const nearest=nearestFieldPlayer(blue,ball.x,ball.z);
 if(ballOwner&&ballOwner.team===0){
  updateAttackSupport(0,ballOwner,dt);
  return;
 }
 if(ballOwner&&ballOwner.team===1){
  const carrier=ballOwner,ordered=field.map(p=>({p,d:pitchDistance(p.x,p.z,carrier.x,carrier.z)})).sort((a,b)=>a.d-b.d);
  field.forEach((p,i)=>{
   if(i<2){moveToward(p,carrier.x,carrier.z,(3.0+(p.pace||75)*.02)*difficultyScale,dt);p.intent="PRESS";}
   else{const shift=clamp((carrier.x-p.homeX)*.18,-5,5);moveToward(p,p.homeX*.78+shift,p.homeZ+clamp((carrier.z-p.homeZ)*.14,-6,6),2.15+(p.pace||75)*.01,dt);p.intent="DEFEND_SHAPE";}
  });
  return;
 }
 // Loose ball: closest blue player contests it, the next supports, and the rest keep a playable shape.
 const ordered=field.map(p=>({p,d:pitchDistance(p.x,p.z,ball.x,ball.z)})).sort((a,b)=>a.d-b.d);
 field.forEach((entry,i)=>{
  const p=entry.p;
  if(i===0){moveToward(p,ball.x,ball.z,(3.1+(p.pace||75)*.02)*difficultyScale,dt);p.intent="CHASE_LOOSE_BALL";}
  else if(i===1){moveToward(p,ball.x+(p.homeX<0?-3:3),ball.z+2/WORLD_Z,(2.7+(p.pace||75)*.014)*difficultyScale,dt);p.intent="SECOND_BALL_SUPPORT";}
  else{moveToward(p,p.homeX*.90+ball.x*.1,p.homeZ*.9+ball.z*.1,2.05+(p.pace||75)*.009,dt);p.intent="HOLD_SHAPE";}
 });
}
function goal(team){
 if(celebration)return;window.dispatchEvent(new CustomEvent("fc28:game-event",{detail:{type:"goal",team,club:selectedTeams[team].name}}));setPiece=null;hideSetPiecePanel();scores[team]++;document.getElementById(team===0?"blueScore":"redScore").textContent=scores[team];
 const side=selectedTeams[team].name;const banner=document.getElementById("goal-celebration");banner.querySelector(".goal-main").textContent="GOOOOOOL!";banner.querySelector(".goal-sub").textContent=side+" · WAS FÜR EIN TREFFER";banner.classList.add("active");
 showToast("⚽ TOR FÜR "+side);celebration={team,timer:3.1};ballOwner=null;ball.vx=ball.vy=ball.vz=0;
}
function update(dt){
 if(paused||ended)return;
 tickPlayerActions(dt);
 if(setPiece){setPiece.timer+=dt;if(setPiece.team===1&&setPiece.timer>1.2)takeSetPiece("shoot");return;}
 if(celebration){celebration.timer-=dt;if(celebration.timer<=0){document.getElementById("goal-celebration").classList.remove("active");celebration=null;if(currentMode==="penalty")finishPenaltyAttempt();else{resetFormations();user.x=0;user.z=-2.8/WORLD_Z;resetBall();aiActionCooldown=.6;}}return;}
 if(currentMode!=="training"&&currentMode!=="penalty")time=Math.max(0,time-dt);if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)toast.classList.remove("show");}
 if(aiStealCooldown>0)aiStealCooldown-=dt;if(keeperCooldown>0)keeperCooldown-=dt;
 if(time===0&&currentMode!=="training"&&currentMode!=="penalty"){finishMatch();return;}
 const inputX=horizontalInputAxis(keys),inputZ=(keys.w?1:0)-(keys.s?1:0)+touchAxisY+gamepadAxisY,dx=inputX*WORLD_X,dz=inputZ*WORLD_Z,l=Math.hypot(dx,dz)||1;
 const moving=Math.hypot(inputX,inputZ)>.01,sprinting=(!!keys.shift||gamepadSprint)&&moving&&stamina>1,playerPace=(user.pace||75),baseSpeed=5.9+playerPace*.017+(user.overall||85)*.012,speed=sprinting?baseSpeed*1.48:baseSpeed;
 stamina=clamp(stamina+(sprinting?-25:12)*dt,0,100);staminaFill.style.width=stamina.toFixed(0)+"%";staminaValue.textContent=Math.round(stamina)+"%";staminaFill.style.background=stamina<22?"linear-gradient(90deg,#ff665f,#ffbd62)":"linear-gradient(90deg,#50e0a1,#c8f76a)";
 user.x=clamp(user.x+(dx/l*speed*dt)/WORLD_X,currentMode==="penalty"?-4/WORLD_X:-25.6,currentMode==="penalty"?4/WORLD_X:25.6);user.z=clamp(user.z+(dz/l*speed*dt)/WORLD_Z,currentMode==="penalty"?((MEGA_FIELD_L/2-13.2)/WORLD_Z):-(MEGA_FIELD_L/2-8)/WORLD_Z,currentMode==="penalty"?((MEGA_FIELD_L/2-10.2)/WORLD_Z):(MEGA_FIELD_L/2-8)/WORLD_Z);user.anim=moving?(sprinting?1:.72):.025;user.animRate=statAnimationRate(user,moving?(sprinting?speed*1.48:speed):0);if(moving)user.dir=Math.atan2(dx,dz);
 // The player can win a loose ball and keep close control while dribbling.
 if(!ballOwner&&ball.y<1.25&&pitchDistance(ball.x,ball.z,user.x,user.z)<1.5&&Math.hypot(ball.vx,ball.vz)<5){ballOwner=user;ball.vx=ball.vy=ball.vz=0;}
 if(ballOwner===user){lastTouchTeam=0;ball.x=user.x+Math.sin(user.dir)*BALL_CONTROL_OFFSET/WORLD_X;ball.z=user.z+Math.cos(user.dir)*BALL_CONTROL_OFFSET/WORLD_Z;ball.y=BALL_RADIUS+.01;ball.vx=ball.vy=ball.vz=0;}
 if(ballOwner&&ballOwner.team===1)lastTouchTeam=1;
 updateBlueSupport(dt);if(currentMode==="penalty"){const keeper=red.find(p=>p.gk);if(keeper)updateKeeper(keeper,dt);}else if(currentMode!=="training")updateRedAI(dt);
 separatePlayers();
 if(ballOwner&&ballOwner.team===1){const stealDist=pitchDistance(ballOwner.x,ballOwner.z,user.x,user.z);if(stealDist<1.15&&aiStealCooldown<=0){ballOwner=null;ball.x=user.x;ball.z=user.z+BALL_CONTROL_OFFSET/WORLD_Z;ball.y=BALL_RADIUS+.01;ballOwner=user;aiStealCooldown=.8;showToast("BALL EROBERT!");}}
 if(currentMode==="penalty"&&penaltyInFlight&&!celebration){penaltyFlightTimer-=dt;if(penaltyFlightTimer<=0)finishPenaltyAttempt();}
 if(ballOwner===null){ball.vy-=18*dt;ball.x+=ball.vx*dt/WORLD_X;ball.y+=ball.vy*dt;ball.z+=ball.vz*dt/WORLD_Z;if(ball.y<BALL_RADIUS+.01){ball.y=BALL_RADIUS+.01;if(ball.vy<0)ball.vy*=-.28;ball.vx*=.985;ball.vz*=.985;}}
 if(ball.y>1.65){for(const p of [...blue,...red])if(!p.action&&pitchDistance(p.x,p.z,ball.x,ball.z)<1.8){p.action="jump";p.actionTimer=.72;}}
 const ballWorldX=ball.x*WORLD_X,ballWorldZ=ball.z*WORLD_Z;
 if(Math.abs(ballWorldZ)>MEGA_FIELD_L/2&&Math.abs(ballWorldX)<(GOAL_HALF_WIDTH-BALL_RADIUS)&&ball.y<GOAL_HEIGHT-BALL_RADIUS){goal(ballWorldZ>0?0:1);return;}
 if(Math.abs(ballWorldX)>MEGA_FIELD_W/2&&Math.abs(ballWorldZ)<MEGA_FIELD_L/2){startSetPiece("throwin",Math.sign(ballWorldX)*(MEGA_FIELD_W/2-.5)/WORLD_X,clamp(ball.z,-(MEGA_FIELD_L/2-1)/WORLD_Z,(MEGA_FIELD_L/2-1)/WORLD_Z),1-lastTouchTeam,"OUT");return;}
 if(Math.abs(ballWorldZ)>MEGA_FIELD_L/2){const defending=ballWorldZ>0?1:0,attacking=1-defending,award=lastTouchTeam===defending?attacking:defending;const restart=award===attacking?"corner":"goalkick";const sx=Math.sign(ballWorldX||1);const restartZ=Math.sign(ballWorldZ)*(restart==="corner"?MEGA_FIELD_L/2-.5:MEGA_FIELD_L/2-5.5);startSetPiece(restart,restart==="corner"?sx*(MEGA_FIELD_W/2-.5)/WORLD_X:0,restartZ/WORLD_Z,award,"OUT");return;}
}

let cameraMode="broadcast",cameraState={eye:[-78,54,-4],target:[0,.8,0]},lastCameraTime=0;
const cameraNames={broadcast:"TV-KAMERA",player:"PRO-KAMERA",wide:"WEITWINKEL"};
function cycleCamera(){cameraMode=cameraMode==="broadcast"?"player":cameraMode==="player"?"wide":"broadcast";const b=document.getElementById("camera-cycle");if(b){b.innerHTML=`◉ <span>${cameraNames[cameraMode]}</span>`;b.setAttribute("aria-label",`Kamera: ${cameraNames[cameraMode]}`);b.title=`Kamera wechseln · ${cameraNames[cameraMode]}`;}showToast("KAMERA · "+cameraNames[cameraMode]);}
let lastRender=0;function render(t){if(t-lastRender<33){requestAnimationFrame(render);return;}lastRender=t;const sceneTime=t*.001;let w=canvas.clientWidth,h=canvas.clientHeight;const qualityScale=window.FC28QualityScale||1;const pixelRatio=Math.min(window.devicePixelRatio||1,((window.innerWidth||1200)<700?1.55:2.0)*qualityScale);if(canvas.width!==Math.floor(w*pixelRatio)||canvas.height!==Math.floor(h*pixelRatio)){canvas.width=Math.floor(w*pixelRatio);canvas.height=Math.floor(h*pixelRatio);}gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const portrait=canvas.width<canvas.height;
 const aspect=canvas.width/canvas.height,ballWorldX=ball.x*WORLD_X,ballWorldZ=ball.z*WORLD_Z;
 // Broadcast camera: elevated halfway-line sideline angle, matching a live football TV feed.
 // It follows the play gently without changing players, team shape, or their positions.
 const centreZ=clamp(ballWorldZ*.22,-12,12);
 let eye,target,fov;
 if(cameraMode==="player"&&user){
  const fx=Math.sin(user.dir),fz=Math.cos(user.dir),px=user.x*WORLD_X,pz=user.z*WORLD_Z;
  eye=[px-fx*7.0+Math.cos(user.dir)*1.5,4.7,pz-fz*7.0-Math.sin(user.dir)*1.5];
  target=[px+fx*5.3,1.25,pz+fz*5.3];fov=portrait?Math.PI/2.35:Math.PI/3.05;
 }
 else if(cameraMode==="wide"){
  // Optional high overview. This is an ordinary regulation pitch, not a 1 km square.
  if(portrait){eye=[0,132,0];target=[ballWorldX*.06,0,centreZ*.06];fov=Math.PI/2.22;}
  else{eye=[0,122,0];target=[ballWorldX*.06,0,centreZ*.06];fov=Math.PI/3.0;}
 }
 else if(portrait){
  // Portrait devices keep the touchline perspective and tighten the follow region.
  eye=[-104,48,centreZ-4];target=[0,.8,centreZ];fov=Math.PI/2.25;
 }
 else{
  // Clear elevated TV broadcast view from the camera-side touchline.
  // The near-side roof is removed from the camera sightline in real-engine.js.
  // This tighter framing makes the whole 105 x 68 m pitch fill the game window.
  eye=[-78,54,centreZ-4];
  target=[0,.8,centreZ];
  fov=Math.PI/4.5; // 40 degrees vertical FOV: full pitch stays in frame on wide desktop screens.
 }
 const cameraDt=lastCameraTime?Math.min(.12,(t-lastCameraTime)/1000):.033;lastCameraTime=t;const smooth=1-Math.exp(-cameraDt*(cameraMode==="player"?6.2:3.4));
 for(let i=0;i<3;i++){cameraState.eye[i]+=(eye[i]-cameraState.eye[i])*smooth;cameraState.target[i]+=(target[i]-cameraState.target[i])*smooth;}
 eye=cameraState.eye;target=cameraState.target;
 const visiblePlayers=[...blue,...red].filter(p=>currentMode!=="penalty"||p.user||p.gk).map(p=>({
  x:p.x,y:0,z:p.z,dir:p.dir||0,anim:p.anim||0,action:p.action||"",actionTimer:p.actionTimer||0,
  team:p.team,teamColor:p.gk?C.gk:selectedTeams[p.team].colors.kit,pace:p.pace||75,overall:p.overall||75,animationRate:p.animRate||statAnimationRate(p,0),
  teamKit:p.gk?{kit:C.gk,trim:[1,.96,.72],shorts:[.08,.12,.17],socks:C.gk,number:[.05,.08,.12]}:{...selectedTeams[p.team].colors,texture:selectedTeams[p.team].kitTexture},kitTexture:selectedTeams[p.team].kitTexture,
  name:p.name||"Spieler",number:p.number||10,dribbling:p.dribbling||75,defending:p.defending||75,physical:p.physical||75,user:!!p.user,gk:!!p.gk,
  heightScale:p.heightScale||1,bodyWidth:p.bodyWidth||1,intent:p.intent||"HOLD",skinTone:p.skinTone||0,
  celebrating:!!(celebration&&celebration.team===p.team&&celebration.timer>0)
 }));
 window.FC28RenderState={players:visiblePlayers,ball:{x:ball.x,y:ball.y,z:ball.z,vx:ball.vx,vy:ball.vy,vz:ball.vz},camera:{eye:Array.from(eye),target:Array.from(target),fov,aspect,up:cameraMode==="wide"?[0,0,-1]:[0,1,0]},time:sceneTime,mode:currentMode};
 if(window.FC28ThreeRendererActive){
  document.getElementById("clock").textContent=currentMode==="training"?"TRAINING":currentMode==="skills"?`SKILLS ${String(Math.floor(time/60)).padStart(2,"0")}:${String(Math.floor(time%60)).padStart(2,"0")}`:currentMode==="penalty"?`${Math.min(penaltyAttempts+1,5)}/5`:String(Math.floor(time/60)).padStart(2,"0")+":"+String(Math.floor(time%60)).padStart(2,"0");
  updateRadar();requestAnimationFrame(render);return;
 }
 view=lookAt(eye,target,cameraMode==="wide"?[0,0,-1]:[0,1,0]);gl.uniform3f(loc.eye,eye[0],eye[1],eye[2]);gl.uniform1f(loc.time,sceneTime);proj=perspective(fov,aspect,.1,3500);viewProj=matMul(proj,view);stadium();field();for(const p of blue){if(currentMode!=="penalty"||p.user)player(p,sceneTime);}for(const p of red){if(currentMode!=="penalty"||p.gk)player(p,sceneTime); }
 draw("sphere",ball.x,Math.max(BALL_RADIUS+.01,ball.y),ball.z,BALL_RADIUS,BALL_RADIUS,BALL_RADIUS,C.ball,0,5);
 draw("sphere",ball.x-.156,ball.y+.075,ball.z+.165,.078,.078,.078,C.black);draw("sphere",ball.x+.156,ball.y+.075,ball.z-.165,.078,.078,.078,C.black);draw("sphere",ball.x+.045,ball.y-.135,ball.z+.225,.066,.066,.066,C.black);draw("sphere",ball.x-.225,ball.y-.045,ball.z-.12,.066,.066,.066,C.black);
 document.getElementById("clock").textContent=currentMode==="training"?"TRAINING":currentMode==="skills"?`SKILLS ${String(Math.floor(time/60)).padStart(2,"0")}:${String(Math.floor(time%60)).padStart(2,"0")}`:currentMode==="penalty"?`${Math.min(penaltyAttempts+1,5)}/5`:String(Math.floor(time/60)).padStart(2,"0")+":"+String(Math.floor(time%60)).padStart(2,"0");updateRadar();
 requestAnimationFrame(render);}
let last=performance.now();function loop(now){let dt=Math.min(.04,(now-last)/1000);last=now;update(dt);requestAnimationFrame(loop);} 
function handleGameKeyDown(e){
 const k=(e.key||"").toLowerCase();
 if(k==="c"||e.code==="KeyC"){
  if(!e.repeat){e.preventDefault();e.stopPropagation();cycleCamera();}
  return;
 }
 if([" ","arrowup","arrowdown","arrowleft","arrowright"].includes(k))e.preventDefault();
 if(e.altKey&&k==="s")return;
 if(document.getElementById("fc28-settings-panel")?.classList.contains("visible")){if(k==="escape")return;if(e.altKey)return;}
 if(k==="escape"){togglePause();return;}
 if(menuOpen||paused||ended)return;
 if(k===" "&&!e.repeat)kick(8,1.85);
 if(k==="f"&&!e.repeat)kick(30,1.9);
 if(k==="e"&&!e.repeat)tackle();
 if(k==="j"&&!e.repeat)jumpPlayer();
 keys[k]=true;
}
document.addEventListener("keydown",handleGameKeyDown,true);
window.addEventListener("keyup",e=>{keys[(e.key||"").toLowerCase()]=false;});
document.getElementById("pass").onclick=()=>kick(8,2.5);document.getElementById("shoot").onclick=()=>kick(23,5);document.getElementById("pause").onclick=togglePause;const cameraButton=document.getElementById("camera-cycle");if(cameraButton){cameraButton.onclick=cycleCamera;cameraButton.innerHTML=`◉ <span>${cameraNames[cameraMode]}</span>`;cameraButton.title=`Kamera wechseln · ${cameraNames[cameraMode]}`;}
document.getElementById("take-setpiece").addEventListener("click",()=>takeSetPiece("shoot"));
// Mobile controls: a virtual analogue stick plus context-sensitive action buttons.
const joystick=document.getElementById("joystick"),joystickKnob=document.getElementById("joystick-knob");
let joystickPointer=null;
function updateJoystick(event){
 const rect=joystick.getBoundingClientRect();
 const radius=Math.min(rect.width,rect.height)*.34;
 const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
 const sensitivity=window.FC28Systems?.settings?.get("touchSensitivity")||1;
 let dx=(event.clientX-cx)/radius*sensitivity,dy=(cy-event.clientY)/radius*sensitivity;
 const mag=Math.hypot(dx,dy);
 const deadzone=window.FC28Systems?.settings?.get("joystickDeadzone")??.12;
 if(mag<deadzone){dx=0;dy=0;}else if(mag>1){dx/=mag;dy/=mag;}else{const adjusted=(mag-deadzone)/(1-deadzone),factor=adjusted/Math.max(.0001,mag);dx*=factor;dy*=factor;}
 touchAxisX=dx;touchAxisY=dy;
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
 }else button.addEventListener("click",()=>{if(action==="pass")kick(8,1.85);if(action==="shoot")kick(30,1.9);if(action==="tackle")tackle();if(action==="jump")jumpPlayer();if(action==="pause")document.getElementById("pause").click();});
});
document.querySelectorAll("[data-mode]").forEach(card=>card.addEventListener("click",()=>startMode(card.dataset.mode)));
bindTeamPicker();
document.getElementById("resume-btn").addEventListener("click",()=>{paused=false;hideOverlay();});
document.getElementById("overlay-home").addEventListener("click",returnToMenu);
document.getElementById("overlay-next").addEventListener("click",()=>{if(currentMode==="tournament")tournamentRound=(tournamentRound+1)%4;startMode(currentMode);});
document.getElementById("home-button").addEventListener("click",returnToMenu);
document.getElementById("difficulty").addEventListener("change",e=>{difficultyScale=e.target.value==="easy"?.82:e.target.value==="hard"?1.22:1;});
window.addEventListener("resize",()=>{});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&!menuOpen&&!ended&&!paused&&window.FC28Systems?.settings?.get("autoPauseWhenHidden")!==false)togglePause();});
window.FC28GameAPI={
 version:"2.3.0",
 getSnapshot(){
  const all=[...blue,...red];
  return {
   mode:currentMode,paused,ended,score:scores.slice(),time,
   ball:{x:ball.x,y:ball.y,z:ball.z,vx:ball.vx,vy:ball.vy,vz:ball.vz},
   ballOwnerTeam:ballOwner?ballOwner.team:null,
   player:user?{x:user.x,y:0,z:user.z,dir:user.dir,pace:user.pace,overall:user.overall,sprinting:!!(keys.shift||gamepadSprint),name:user.name,number:user.number}:null,
   players:all.map(p=>({x:p.x,z:p.z,team:p.team,name:p.name,number:p.number,role:p.role,overall:p.overall,pace:p.pace,user:!!p.user,gk:!!p.gk,intent:p.intent||"HOLD"})),
   teams:selectedTeams.map(team=>({name:team.name,short:team.short,colors:team.colors})),
   stamina,mode:currentMode
  };
 },
 setMovement(x=0,y=0,sprint=false){gamepadAxisX=clamp(Number(x)||0,-1,1);gamepadAxisY=clamp(Number(y)||0,-1,1);gamepadSprint=!!sprint;},
 action(action){
  if(menuOpen||paused||ended)return false;
  if(action==="pass"){kick(8,2.5);return true;}
  if(action==="shoot"){kick(23,5);return true;}
  if(action==="tackle"){tackle();return true;}
  if(action==="jump"){jumpPlayer();return true;}
  if(action==="pause"){togglePause();return true;}
  if(action==="camera"){cycleCamera();return true;}
  if(action==="menu"){returnToMenu();return true;}
  if(action==="setpiece"){takeSetPiece("shoot");return true;}
  return false;
 },
 getTeams(){return selectedTeams.map(team=>({name:team.name,short:team.short,players:team.players.map(player=>player.slice())}));},
 getCamera(){return {mode:cameraMode,names:{...cameraNames}};}
};
window.dispatchEvent(new CustomEvent("fc28:ready",{detail:{api:window.FC28GameAPI}}));
try{updateRadar();requestAnimationFrame(render);requestAnimationFrame(loop);window.FC28GameReady=true;import("./real-engine.js").catch(err=>console.warn("FC 28 Real 3D Engine konnte nicht gestartet werden:",err));}catch(err){overlay.style.display="grid";overlay.querySelector(".overlay-title").textContent="STARTFEHLER";overlay.querySelector(".overlay-sub").textContent=err.message;}
})();
