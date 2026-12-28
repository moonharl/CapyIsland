(() => {
  'use strict';
  const root = document.querySelector('[data-depths-3d]');
  if (!root) return;
  const canvas = root.querySelector('canvas');
  const error = root.querySelector('[data-error]');
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'low-power' });
  if (!gl) { error.hidden = false; return; }
  const vertex = `
    precision mediump float;
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    attribute vec4 aMaterial;
    uniform vec3 uCamera, uRight, uUp, uForward;
    uniform vec2 uScale;
    varying vec3 vPosition, vNormal;
    varying vec4 vMaterial;
    void main() {
      vec3 p = aPosition - uCamera;
      float z = dot(p, uForward);
      gl_Position = vec4(dot(p,uRight)*uScale.x, dot(p,uUp)*uScale.y, z*1.005-0.121, z);
      vPosition = aPosition;
      vNormal = aNormal;
      vMaterial = aMaterial;
    }`;
  const fragment = `
    precision mediump float;
    uniform vec3 uCamera, uForward;
    varying vec3 vPosition, vNormal;
    varying vec4 vMaterial;
    float hash(vec3 p) { return fract(sin(dot(p,vec3(17.13,47.77,83.31)))*4375.87); }
    float lamp(vec3 p) {
      vec3 d = p-vPosition; float r = length(d);
      return max(0.1,dot(normalize(d),vNormal)) / (1.0 + r*r*0.22);
    }
    void main() {
      vec3 p=vPosition, n=abs(vNormal);
      vec2 uv=n.y>0.5?p.xz:(n.x>0.5?p.zy:p.xy);
      vec2 cell=fract(uv);
      float noise=hash(floor(p*16.0+vNormal*0.01));
      float patch=hash(floor(p*4.0+vNormal*0.01));
      float tile=hash(floor(p+vNormal*0.01));
      float edge=step(0.055,min(min(cell.x,1.0-cell.x),min(cell.y,1.0-cell.y)));
      vec3 base=vMaterial.rgb;
      if(vMaterial.a<1.5) {
        base *= 0.79+noise*0.21+patch*0.18+tile*0.16;
        base *= mix(0.65,1.0,edge);
      } else if(vMaterial.a<2.5) {
        base *= 0.82+noise*0.28;
      }
      vec3 d=p-uCamera;
      float r=length(d);
      float cone=smoothstep(0.54,0.95,dot(normalize(d),uForward));
      float torch=cone*(0.58/(1.0+r*r*0.045));
      vec3 light=vec3(0.33,0.37,0.35) + vec3(0.92,0.96,0.84)*torch;
      light+=vec3(1.0,0.63,0.27)*1.15*(lamp(vec3(-1.1,2.3,4.1))+lamp(vec3(-3.4,2.5,-1.0))+lamp(vec3(4.6,2.4,0.0))+lamp(vec3(-0.9,2.4,-4.1)));
      vec3 color=base*light*(0.82+0.18*vNormal.y);
      if(vMaterial.a>2.5) color=base*1.2;
      color=mix(color,vec3(0.025,0.045,0.043),1.0-exp(-r*0.048));
      gl_FragColor=vec4(color,1.0);
    }`;
  function shader(type, source) {
    const s=gl.createShader(type); gl.shaderSource(s,source); gl.compileShader(s);
    if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  let program;
  try {
    program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  } catch (e) { console.error(e); error.hidden=false; return; }
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.025,.045,.043,1);
  const uniforms=Object.fromEntries(['Camera','Right','Up','Forward','Scale'].map(k=>[k,gl.getUniformLocation(program,'u'+k)]));
  const palette={stone:[.34,.39,.37,1], dark:[.24,.29,.28,1], floor:[.31,.35,.31,1], ceiling:[.26,.29,.27,1], brick:[.37,.42,.37,1], wood:[.40,.23,.11,2], trim:[.19,.15,.1,2], gold:[.86,.66,.26,2], iron:[.42,.49,.46,2], glow:[1,.68,.25,3], moss:[.20,.35,.22,1]};
  const map=[
    '###############',
    '#####.....#####',
    '#####.....#####',
    '######...######',
    '#######.#######',
    '####.......####',
    '###.........###',
    '###..........##',
    '###..........##',
    '###..........##',
    '####.......####',
    '######...######',
    '######...######',
    '######...######',
    '######...######',
    '###############',
    '###############'
  ];
  const walkable=(x,z)=>map[Math.floor(z)+8]?.[Math.floor(x)+7]==='.';
  let vertices=[];
  function quad(points,n,material) {
    for (const i of [0,1,2,0,2,3]) vertices.push(...points[i],...n,...material);
  }
  function box(x,y,z,w,h,d,m) {
    const X=x+w,Y=y+h,Z=z+d;
    quad([[x,y,z],[X,y,z],[X,Y,z],[x,Y,z]],[0,0,-1],m);
    quad([[X,y,Z],[x,y,Z],[x,Y,Z],[X,Y,Z]],[0,0,1],m);
    quad([[x,y,Z],[x,y,z],[x,Y,z],[x,Y,Z]],[-1,0,0],m);
    quad([[X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z]],[1,0,0],m);
    quad([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],[0,1,0],m);
    quad([[x,y,Z],[X,y,Z],[X,y,z],[x,y,z]],[0,-1,0],m);
  }
  map.forEach((row,j)=>[...row].forEach((c,i)=>{
    if(c!=='.')return;
    const x=i-7,z=j-8;
    box(x,-.18,z,1,.18,1,(i+j)%7===0?palette.moss:palette.floor);
    box(x,3.6,z,1,.25,1,palette.ceiling);
    for (const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      if(walkable(x+dx,z+dz))continue;
      const wx=x+dx,wz=z+dz;
      for(let y=0;y<4;y++)box(wx,y,wz,1,Math.min(1,3.6-y),1,(i+j+y)%6===0?palette.dark:palette.stone);
    }
  }));
  for(const [x,z] of [[-2.5,-2],[2.0,-2],[-2.5,1.7],[2,1.7]]) {
    box(x-.12,0,z-.12,1,.25,1,palette.dark);
    box(x,0.25,z,.76,3.1,.76,palette.brick);
    box(x-.12,3.35,z-.12,1,.25,1,palette.dark);
  }
  function lantern(x,y,z) {
    box(x-.13,y-.18,z-.13,.26,.36,.26,palette.glow);
    box(x-.18,y-.22,z-.18,.36,.06,.36,palette.iron);
    box(x-.18,y+.18,z-.18,.36,.07,.36,palette.iron);
    box(x-.035,y+.25,z-.035,.07,3.6-y-.25,.07,palette.iron);
    for(const dx of [-.14,.1])for(const dz of [-.14,.1])box(x+dx,y-.17,z+dz,.045,.35,.045,palette.iron);
  }
  [[-1.1,2.3,4.1],[-3.4,2.5,-1],[4.6,2.4,0],[-.9,2.4,-4.1]].forEach(p=>lantern(...p));
  box(4.05,0,-1.35,1,.62,.8,palette.wood);
  box(4.01,.62,-1.39,1.08,.24,.88,palette.wood);
  for(const x of [4.13,4.8])box(x,0,-1.4,.09,.88,.9,palette.trim);
  box(4.46,.47,-.535,.16,.28,.05,palette.gold);
  box(-3.5,0,-.5,.9,.45,.8,palette.dark);
  box(-3.4,.45,-.45,.65,.25,.6,palette.brick);
  box(-.15,0,-6.35,1.3,.35,.95,palette.brick);
  box(.25,.35,-6.05,.5,.4,.42,palette.glow);
  const mesh=gl.createBuffer(), gate=gl.createBuffer();
  function upload(buffer) {
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    const count=vertices.length/10; vertices=[]; return count;
  }
  const meshCount=upload(mesh);
  for(let i=0;i<5;i++)box(.045+i*.2,0,-4.25,.10,3.6,.16,palette.iron);
  for(const y of [.7,2.6])box(0,y,-4.27,1,.13,.2,palette.iron);
  box(.38,1.4,-4.04,.26,.32,.15,palette.gold);
  const gateCount=upload(gate);
  const attributes=[['aPosition',3,0],['aNormal',3,12],['aMaterial',4,24]].map(([name,size,offset])=>[gl.getAttribLocation(program,name),size,offset]);
  function draw(buffer,count) {
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(const [index,size,offset] of attributes){gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,size,gl.FLOAT,false,40,offset);}
    gl.drawArrays(gl.TRIANGLES,0,count);
  }
  const stations={
    entry:{name:'Entrada',position:[.5,1.65,5.5]},
    hall:{name:'Salão dos pilares',position:[.5,1.65,.8]},
    chest:{name:'Alcova',position:[4.5,1.65,1.6]},
    gate:{name:'Portão',position:[.5,1.65,-3.1]},
    end:{name:'Câmara selada',position:[.5,1.65,-5.5]}
  };
  let station='entry',camera=[...stations.entry.position],yaw=0,pitch=0,hasKey=false,opened=false,transition=null,frame=0;
  const points=root.querySelector('[data-points]');
  const location=root.querySelector('[data-location]');
  const message=root.querySelector('[data-message]');
  const key=root.querySelector('[data-key]');
  const setMessage=text=>{message.textContent=text;};
  function go(to) {
    if(transition)return;
    const target=stations[to].position;
    const angle=Math.atan2(target[0]-camera[0],camera[2]-target[2]);
    const delta=Math.atan2(Math.sin(angle-yaw), Math.cos(angle-yaw));
    transition={start:performance.now(),from:[...camera],to:target,yaw,delta,pitch,next:to};
    points.replaceChildren(); request();
  }
  function interact(id){
    if(id==='key'){
      if(hasKey){setMessage('O baú está vazio.');return;}
      hasKey=true;key.textContent='Chave: encontrada';setMessage('Você encontrou uma chave antiga. Procure o portão de ferro.');refreshPoints();request();
    }else if(id==='lock'){
      if(!hasKey){setMessage('O portão está trancado. Há uma fechadura dourada.');return;}
      opened=true;setMessage('O portão se abriu. Pode entrar.');refreshPoints();request();
    }else if(id==='relic'){
      setMessage('Você chegou ao fim do protótipo. A câmara guarda uma luz estranha.');
    }else go(id);
  }
  const actions=()=>({
    entry:[['hall','Avançar',[.5,1.25,.8]]],
    hall:[['entry','Voltar à entrada',[.5,1.25,5.5]],['chest','Investigar alcova',[4.5,1.25,1.6]],['gate','Portão',[.5,1.25,-3.1]]],
    chest:[['key',hasKey?'Baú vazio':'Abrir baú',[4.55,.95,-.92]],['hall','Voltar ao salão',[.5,1.25,.8]]],
    gate:[opened?['end','Entrar',[.5,1.25,-5.5]]:['lock','Investigar fechadura',[.5,1.6,-4.02]],['hall','Voltar ao salão',[.5,1.25,.8]]],
    end:[['relic','Examinar luz',[.5,.9,-5.95]],['gate','Voltar',[.5,1.25,-3.1]]]
  }[station]);
  let markers=[];
  function refreshPoints(){
    points.replaceChildren();markers=actions().map(([id,label,pos])=>{
      const b=document.createElement('button');b.type='button';b.className='depths-point';b.textContent=label;b.dataset.action=id;
      b.addEventListener('click',()=>interact(id));points.append(b);return {b,pos};
    });
  }
  function request(){if(!frame)frame=requestAnimationFrame(render);}
  function render(now){
    frame=0;
    if(transition){
      const t=Math.min(1,(now-transition.start)/650),s=t*t*(3-2*t);
      camera=transition.from.map((v,i)=>v+(transition.to[i]-v)*s);
      yaw=transition.yaw+transition.delta*s;pitch=transition.pitch*(1-s);
      if(t===1){station=transition.next;transition=null;location.textContent=stations[station].name;setMessage(station==='end'?'A câmara está silenciosa.': 'Olhe ao redor para encontrar os pontos de interação.');refreshPoints();}
    }
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(1.5,window.devicePixelRatio||1),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
    const cos=Math.cos(pitch),f=[Math.sin(yaw)*cos,Math.sin(pitch),-Math.cos(yaw)*cos],r=[Math.cos(yaw),0,Math.sin(yaw)],u=[-Math.sin(yaw)*Math.sin(pitch),cos,Math.cos(yaw)*Math.sin(pitch)];
    const sy=1/Math.tan((w<h?80:69)*Math.PI/360),sx=sy*h/w;
    gl.viewport(0,0,pw,ph);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(uniforms.Camera,camera);gl.uniform3fv(uniforms.Right,r);gl.uniform3fv(uniforms.Up,u);gl.uniform3fv(uniforms.Forward,f);gl.uniform2f(uniforms.Scale,sx,sy);
    draw(mesh,meshCount);if(!opened)draw(gate,gateCount);
    const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    if(!transition)for(const {b,pos} of markers){
      const d=pos.map((v,i)=>v-camera[i]),z=dot(d,f),x=dot(d,r)*sx/z,y=dot(d,u)*sy/z;
      b.hidden=z<.1||Math.abs(x)>.88||Math.abs(y)>.78;
      if(!b.hidden){b.style.left=(x*.5+.5)*100+'%';b.style.top=(.5-y*.5)*100+'%';}
    }
    if(transition)request();
  }
  let pointer=null;
  canvas.addEventListener('pointerdown',e=>{if(transition||pointer!==null)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});});
  canvas.addEventListener('pointermove',e=>{
    if(pointer?.id!==e.pointerId||transition)return;
    yaw-=(e.clientX-pointer.x)*.005;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-pointer.y)*.005));
    pointer.x=e.clientX;pointer.y=e.clientY;request();
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(pointer?.id===e.pointerId)pointer=null;});
  canvas.addEventListener('keydown',e=>{
    if(transition||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='ArrowLeft')yaw-=.13;if(e.key==='ArrowRight')yaw+=.13;
    if(e.key==='ArrowUp')pitch=Math.min(1.5,pitch+.13);if(e.key==='ArrowDown')pitch=Math.max(-1.5,pitch-.13);
    request();
  });
  root.querySelector('[data-restart]').addEventListener('click',()=>{
    station='entry';camera=[...stations.entry.position];yaw=0;pitch=0;hasKey=false;opened=false;transition=null;pointer=null;key.textContent='Chave: —';location.textContent=stations[station].name;setMessage('Arraste para olhar ao redor. Toque nos pontos luminosos para investigar ou avançar.');refreshPoints();request();
  });
  new ResizeObserver(request).observe(canvas);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();error.hidden=false;});
  refreshPoints();request();
})();
