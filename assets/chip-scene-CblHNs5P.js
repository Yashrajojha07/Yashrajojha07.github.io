import{W as ie,L as J,a as Q,S as ne,M as O,f as Z,g as ee,l as se,b as re,c as le,P as ce,E as ue,m as de,H as ve,U as fe,V as pe,R as me,C as he,n as xe,o as ge,p as ye,d as we}from"./UnrealBloomPass-iG2TK4gn.js";const N=1,I=1.9,H=3.1,Me=3.7,R=4.2,U=.6,W=2.55,Te=R+U+2*W+.35,T=l=>Math.min(1,Math.max(0,l)),m=l=>(l=T(l),l*l*(3-2*l)),E=(l,v,h)=>l+(v-l)*h,S=l=>{const v=Math.sin(l*127.1+11.7)*43758.5453;return v-Math.floor(v)},_=[["RTL CORE",0,0,27,24,2.6],["SRAM",-35,-33,24,26,2.2],["BRAM",36,-34,22,24,2.2],["DSP",38,7,18,20,1.9],["FIFO",-39,5,16,15,1.7],["PLL",-40,38,13,13,2],["CDC",-10,38,18,13,1.7],["SPI",36,38,20,13,1.7]],ke=0,be=1,te=2,ze=3,Ae=4,G=5,Ee=6;function Se(){const l=[],v=[],h=[],z=[],i=(t,s,o,n,c,u,f,y=0,w=0,M=0,e=0)=>{l.push(s,o,n),v.push(c,u,f),h.push(t,S(l.length*.37),y,e),z.push(w,M)};i(Ee,0,-2.2,0,112,4.4,112);for(let t=0;t<20;t++){const s=-47.5+t*5;i(G,s,.35,-53.2,2.6,.7,2.6),i(G,s,.35,53.2,2.6,.7,2.6),i(G,-53.2,.35,s,2.6,.7,2.6),i(G,53.2,.35,s,2.6,.7,2.6)}_.forEach(([,t,s,o,n,c])=>i(be,t,c/2,s,o,c,n));for(let t=0;t<38;t++){const s=-48+t*2.6;for(let o=-50,n=0;o<49;n++){const c=1.2+Math.floor(S(t*61+n)*4)*.9,u=o+c/2;u+c/2<=50&&S(t*17+n*3)>.1&&!_.some(([,f,y,w,M])=>Math.abs(u-f)<(w+c)/2+.8&&Math.abs(s-y)<M/2+1.9)&&i(ke,u,.55,s,c,1.1,1.9),o+=c+.45}}const r=(t,s,o,n)=>{if(o<6)return;const c=o>20?1:o>10?.75:.5;[-1,1].forEach(u=>{i(te,t+u*o/2,0,s,o,.6,c,0,n,n+o,u>0?1:-1),[-1,1].forEach(f=>{i(te,t+u*o,0,s+f*o/2,c,.6,o,0,n+o,n+2*o,f>0?2:-2),r(t+u*o,s+f*o,o/2,n+2*o)})})};r(0,0,25,0),[[1,110,2.6,.55,30],[2,100,3.2,.65,34],[3,48,6,1.1,52],[4,6,16,1.7,100]].forEach(([t,s,o,n,c])=>{const u=Math.floor(100/o),f={};for(let y=0;y<s;y++){const w=t*1e3+y,M=t===4?y%u:Math.floor(S(w)*u),e=t===4?100:c*(.35+.65*S(w+.3)),a=t===4?0:-50+e/2+S(w+.6)*(100-e),d=(M-(u-1)/2)*o;if((f[M]||(f[M]=[])).some(([A,P])=>Math.abs(A-a)<(P+e)/2+1))continue;f[M].push([a,e]);const g=t%2?a:d,k=t%2?d:a,b=t>2?.9:.55,F=(S(w+.9)>.5?1:-1)*(t%2?1:2);i(ze,g,0,k,t%2?e:n,b,t%2?n:e,t,0,e,F),t<4&&[-1,1].forEach(A=>i(Ae,t%2?a+A*(e/2-.6):d,-1.2,t%2?d:a+A*(e/2-.6),.5,1.9,.5,t))}});const x=new xe,B=new ge(1,1,1);return x.index=B.index,x.attributes.position=B.attributes.position,x.attributes.normal=B.attributes.normal,[["iPos",l,3],["iSize",v,3],["iA",h,4],["iB",z,2]].forEach(([t,s,o])=>x.setAttribute(t,new ye(new Float32Array(s),o))),x.instanceCount=l.length/3,x}const Be=`
  attribute vec3 iPos, iSize; attribute vec4 iA; attribute vec2 iB;
  uniform float uT, uCloud, uLayer[5];
  varying vec3 vN, vL, vS, vW; varying vec4 vA; varying float vRun, vIn;
  float io(float k){ k = clamp(k, 0.0, 1.0); return k * k * (3.0 - 2.0 * k); }
  float h1(float n){ return fract(sin(n * 91.7) * 43758.5453); }
  mat2 rot(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
  void main(){
    float kind = iA.x, seed = iA.y; int L = int(iA.z + 0.5);
    vec3 p = position * iSize, o = iPos, n = normal; vRun = 0.0; vIn = 1.0;
    if (kind < 1.5) {                                                 // cells and macros: cloud, then their row
      float far = length(iPos.xz) / 70.0, big = kind;
      float k = clamp((uT - ${N.toFixed(2)} - (big > 0.5 ? 0.0 : 0.12 + far * 0.55 + seed * 0.12)) / (0.75 + 0.2 * big), 0.0, 1.0);
      float th = h1(seed) * 6.2832, cz = h1(seed + 0.31) * 2.0 - 1.0, r = 27.0 * pow(h1(seed + 0.67), 0.45) * uCloud;
      vec3 c = vec3(sqrt(1.0 - cz * cz) * cos(th), cz, sqrt(1.0 - cz * cz) * sin(th)) * r;
      c.xz = rot(uT * 0.7 + r * 0.02) * c.xz; c.y += 30.0 + sin(uT * 1.6 + seed * 20.0) * 0.8;
      float a = io(k), fall = k * k * k, land = uT - ${N.toFixed(2)} - 0.12 - far * 0.55 - seed * 0.12 - 0.75;
      o.xz = mix(c.xz, iPos.xz, a);
      o.y = mix(c.y, iPos.y, fall) + sin(k * 3.1416) * 7.0 * (1.0 - big);
      if (land > 0.0) o.y += 0.7 * exp(-land * 7.0) * abs(sin(land * 11.0));    // a small bounce, then still
      p *= mix(big > 0.5 ? 0.0 : 0.62, 1.0, a);
      float w = (1.0 - a) * (seed * 12.0 + uT * 1.4); p.xz = rot(w) * p.xz; p.xy = rot(w * 0.7) * p.xy; n.xz = rot(w) * n.xz; n.xy = rot(w * 0.7) * n.xy;
      vIn = a;
    } else if (kind < 4.5) {                                          // tree, metal, vias: drawn along their length
      o.y += uLayer[L];
      float d = iA.w, len = iB.y - iB.x, g;
      if (kind < 2.5) g = clamp(((uT - ${I.toFixed(2)}) * 95.0 - iB.x) / max(len, 0.01), 0.0, 1.0);
      else g = io((uT - ${I.toFixed(2)} - 0.12 - iA.z * 0.14 - seed * 0.35) / 0.55);
      if (kind > 3.5) p *= g;
      else {
        float s = sign(d), q = abs(d) < 1.5 ? position.x : position.z, u = (q * s + 0.5) * g;   // 0 at the driven end
        float at = (u - 0.5) * s * len; if (abs(d) < 1.5) p.x = at; else p.z = at;
        vRun = iB.x + u * len;
      }
      vIn = step(0.002, g); if (vIn < 0.5) p *= 0.0;
    }
    vec4 w4 = vec4(o + p, 1.0); vW = w4.xyz; vN = n; vL = position; vS = iSize; vA = iA;
    gl_Position = projectionMatrix * modelViewMatrix * w4;
  }`,Fe=`
  uniform float uT, uFlow, uAge, uCycle, uDim, uLight, uFirst; uniform vec3 uBlue, uViolet, uGold, uEye;
  varying vec3 vN, vL, vS, vW; varying vec4 vA; varying float vRun, vIn;
  float h1(float n){ return fract(sin(n * 91.7) * 43758.5453); }
  void main(){
    float kind = vA.x, seed = vA.y; vec3 n = normalize(vN), v = normalize(uEye - vW);
    float key = max(dot(n, normalize(vec3(-0.45, 0.8, 0.35))), 0.0), rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    float spec = pow(max(dot(reflect(-normalize(vec3(0.5, 0.75, -0.55)), n), v), 0.0), 26.0);
    vec3 e3 = (0.5 - abs(vL)) * vS; float top = step(0.5, abs(n.y));
    float edge = top > 0.5 ? min(e3.x, e3.z) : min(e3.y, max(e3.x, e3.z));
    /* the leaves of the tree are on a 12.5 grid; light spreads from each when the edge arrives */
    float leaf = length(vW.xz - (floor(vW.xz / 12.5) + 0.5) * 12.5);
    float fire = uAge < 0.0 ? 0.0 : exp(-uAge * 1.9) * exp(-pow(max(leaf - uAge * 9.0, 0.0) / 2.6, 2.0)) * mix(0.75, 1.5, uFirst);
    vec3 c, glow = vec3(0.0);
    if (kind > 5.5) {
      c = vec3(0.050, 0.058, 0.082) * (0.55 + 0.6 * key) + uBlue * 0.05 * rim;
      if (top > 0.5) { float row = smoothstep(0.42, 0.5, abs(fract((vW.z + 48.0) / 2.6) - 0.5)) * step(max(abs(vW.x), abs(vW.z)), 50.0); c += uBlue * 0.05 * row; glow = uGold * fire * 0.16 * step(max(abs(vW.x), abs(vW.z)), 50.0); }
      c += uBlue * smoothstep(0.45, 0.0, edge) * 0.3;
    } else if (kind > 4.5) { c = uGold * (0.16 + 0.34 * key) + spec * uGold * 0.6;
    } else if (kind > 3.5) { c = uBlue * (0.12 + 0.2 * key);
    } else if (kind > 2.5) {                                          // metal, with data launched by each clock edge
      float hi = vA.z / 4.0, len = max(vS.x, vS.z);
      c = mix(uBlue * vec3(0.55, 0.62, 0.8), uBlue, hi) * (0.1 + 0.34 * key + 0.10 * hi) + spec * uBlue * 0.55 + uBlue * rim * 0.10;
      float live = step(h1(seed + uCycle * 0.137), vA.z > 3.5 ? 0.0 : 0.5), x = (uAge - 0.12 - seed * 0.5) / 1.25 * (len + 16.0) - vRun;
      glow = (h1(seed + 0.5) < 0.3 ? uViolet : uBlue) * live * step(0.0, uAge) * uFlow * smoothstep(0.0, 0.8, x) * exp(-max(x, 0.0) / 6.0) * 1.35;
    } else if (kind > 1.5) {                                          // clock tree: the brightest thing in the picture
      c = uGold * (0.13 + 0.2 * key) + spec * uGold * 0.3;
      float f = uFlow, d = uT < ${R.toFixed(2)} ? -1.0 : mod(uT - ${R.toFixed(2)}, ${W.toFixed(2)}) / ${U.toFixed(2)} * 87.5 - vRun;
      glow = uGold * step(0.0, d) * (0.35 + 1.3 * exp(-d / 16.0)) * exp(-max(d - 87.5, 0.0) / 62.0) * mix(0.8, 1.25, uFirst);
      float draw = (uT - ${I.toFixed(2)}) * 95.0 - vRun; glow += uGold * 0.7 * exp(-max(draw, 0.0) / 9.0);
    } else {
      bool core = kind > 0.5 && dot(vS, vec3(1.0)) > 52.0;
      vec3 tone = kind > 0.5 ? (core ? uViolet : uBlue) * 0.23 : mix(uBlue, uViolet, step(0.82, h1(seed + 0.2))) * (0.16 + 0.3 * h1(seed + 0.9));
      c = tone * (0.35 + 0.9 * key) + (core ? uViolet : uBlue) * (smoothstep(0.35, 0.0, edge) * (kind > 0.5 ? 0.42 : 0.10) + rim * 0.1);
      c += mix(uBlue, uViolet, 0.35) * 0.55 * (1.0 - vIn) * (0.45 + 0.55 * h1(seed + 0.4)) * (0.6 + 0.6 * key);   // the loose cloud is lit from inside
      vec3 h = vW - vec3(0.0, 30.0, 0.0);                             // and has one warm spark at its heart
      glow = uGold * (1.0 - vIn) * exp(-dot(h, h) / 110.0) * (0.3 + 0.3 * smoothstep(0.5, 1.1, uT)) * (0.35 + key);
      c *= 1.0 - 0.75 * (1.0 - vIn) * exp(-dot(h, h) / 150.0);
      if (kind < 0.5) c *= 1.0 - 0.9 * clamp(fire * 1.6, 0.0, 1.0);   // gold replaces the blue, so it never fades through grey
      glow += uGold * fire * (kind > 0.5 ? 0.22 : 0.95);
    }
    c *= uDim;
    c += uLight * uBlue * (kind > 2.5 && kind < 3.5 ? 0.22 : 0.05) * (0.4 + key);
    gl_FragColor = vec4(c + glow, 1.0);
  }`,oe=(l,v,h,z)=>{const i=document.createElement("canvas");i.width=v,i.height=64;const r=i.getContext("2d");return r.font=`600 ${h}px 'Google Sans Code','Roboto Mono',ui-monospace,monospace`,r.fillStyle=z,r.textBaseline="middle",r.textAlign=v===512?"left":"center",r.fillText(l,v===512?4:v/2,34),new we(i)};function Re(l){const v=window.innerWidth<700,h=new ie({canvas:l,antialias:!0,powerPreference:"high-performance"});h.outputColorSpace=J;const z=Math.min(window.devicePixelRatio||1,1.5);h.setPixelRatio(z);const i=(e,a,d)=>new he().setRGB(e/255,a/255,d/255,J),r={uT:{value:0},uCloud:{value:1},uLayer:{value:[0,0,0,0,0]},uFlow:{value:0},uAge:{value:-1},uCycle:{value:0},uDim:{value:1},uFirst:{value:1},uLight:{value:0},uBlue:{value:i(138,180,248)},uViolet:{value:i(197,138,249)},uGold:{value:i(253,205,105)},uEye:{value:new Q}},x=new ne;x.background=i(19,19,20);const B=new O(Se(),new Z({uniforms:r,vertexShader:Be,fragmentShader:Fe}));B.frustumCulled=!1;const t=_.map(([e,a,d,g,,k])=>{const b=new ee(g*.86,g*.86/4);b.rotateX(-Math.PI/2);const F=new O(b,new se({map:oe(e,256,44,"#DCE7FD"),transparent:!0,depthWrite:!1,opacity:0}));return F.position.set(a,k+.08,d),F}),s=["CLOCK TREE","METAL 1","METAL 2","METAL 3","METAL 4"].map(e=>{const a=new re(new le({map:oe(e,512,40,"#FFFFFF"),transparent:!0,depthTest:!1,opacity:0}));return a.center.set(0,.5),a}),o=new O(new ee(330,330),new Z({uniforms:r,transparent:!0,depthWrite:!1,vertexShader:"varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:`uniform float uLight, uAge; uniform vec3 uBlue; varying vec2 vP;
      void main(){ vec2 q = max(abs(vP) - 48.0, 0.0); float a = exp(-dot(q, q) / mix(900.0, 260.0, uLight)); gl_FragColor = mix(vec4(uBlue, a * 0.10), vec4(0.08, 0.14, 0.32, a * 0.34), uLight); }`}));o.rotation.x=-Math.PI/2,o.position.y=-9,x.add(o,B,...t,...s);const n=new ce(27,1,10,900),c=new Q,u=new ue(h,new de(4,4,{type:ve,samples:4})),f=new fe(new pe(256,256),.55,.55,.5);u.addPass(new me(x,n)),u.addPass(f);let y=0,w=0,M=!1;return{resize(e,a){h.setSize(e,a,!1),u.setPixelRatio(z),u.setSize(e,a),n.aspect=e/a,n.updateProjectionMatrix()},pointer(e,a){y+=(e-y)*.05,w+=(a-w)*.05},theme(e){M=e,r.uLight.value=e?1:0,x.background=e?i(255,255,255):i(19,19,20),s.forEach(a=>a.material.color.copy(e?i(60,80,120):i(190,205,235)))},draw(e,a=0){const d=m(a*2.2),g=e-R-U,k=Math.floor(g/W);r.uT.value=e,r.uCloud.value=(.7+.3*m(e/.6))*(1+.03*Math.sin(e*2))*(1-.34*m((e-.6)/.4)),r.uAge.value=g<0?-1:g-k*W,r.uCycle.value=Math.max(0,k),r.uFirst.value=k<=0?1:0,r.uFlow.value=m((g+.1)/.3),r.uDim.value=E(1,.42,m((e-Me+.1)/.4))+.58*m((g+.05)/.5);for(let p=0;p<5;p++){const C=e-H-p*.07,D=T(C/.42),ae=D*D*D,$=Math.max(0,C-.42),q=E(1+.1*Math.sin(Math.PI*T((C+.35)/.35)),.2,ae)+($>0?.05*Math.exp(-$*6)*Math.sin($*20):0)+d*1.15;r.uLayer.value[p]=4+p*1.5+(p+.6)*8.4*q+.25*Math.sin(e*.9+p*.8)*q;const Y=s[p];Y.position.set(54,r.uLayer.value[p],-50),Y.material.opacity=v?0:.9*T((q-.45)/.35)*m((e-I-p*.14)/.5)}t.forEach((p,C)=>{p.material.opacity=.75*m((e-N-1-C*.05)/.5)*E(.75,1,d)});const b=m((e-.7)/2.6),F=m((e-H-.3)/.9)*(1-m((e-R-.15)/1.1)),A=m((e-5.2)/3),P=E(.28,.86,b)+.2*Math.sin((e-5.2)*.16)*A-d*.42+y*.09,V=E(.2,.66,b)+.03*Math.sin(e*.21)*A+d*-.16-w*.05,j=Math.max(d,m((e-1.9)/.7)*(1-m((e-H)/.8))),L=(E(300,322,b)-14*F+26*j)*Math.max(1,1.1/n.aspect),K=v?0:11*j;c.set(K*Math.cos(P),E(24,7,b)+d*22+7*Math.sin(Math.PI*T((e-1.4)/2.2)),-K*Math.sin(P)),n.position.set(c.x+Math.sin(P)*Math.cos(V)*L,c.y+Math.sin(V)*L,c.z+Math.cos(P)*Math.cos(V)*L),n.lookAt(c),r.uEye.value.copy(n.position);const X=L*.1;s.forEach(p=>p.scale.set(X,X/8,1)),M?h.render(x,n):u.render()},dispose(){x.traverse(e=>{var a,d,g,k;(a=e.geometry)==null||a.dispose(),(g=(d=e.material)==null?void 0:d.map)==null||g.dispose(),(k=e.material)==null||k.dispose()}),f.dispose(),u.dispose(),h.dispose()}}}export{Te as STILL,Re as createChip};
