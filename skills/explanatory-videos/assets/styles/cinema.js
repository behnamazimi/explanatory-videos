// Film trailer: full-frame rendered shots with real light, a slow camera, black bars and long fades.
(() => {
  const PLACE = { space: 0, light: 1, horizon: 2, dust: 3 };
  const HOUR = { night: -0.35, dawn: 0.02, dusk: 0.02, day: 0.55 };
  const LAND = { none: 0, sea: 1, hills: 2 };
  const FRAG = `precision highp float;
uniform vec2 R; uniform float t,u,split,hour,seed; uniform int place,land; uniform vec3 tint;
float h(vec2 p){p=fract(p*vec2(123.34,456.21)+seed);p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 stars(vec2 p){vec3 c=vec3(0);for(int k=0;k<3;k++){float z=60.+float(k)*55.;vec2 q=p*z,i=floor(q);float r=h(i+float(k)*7.);
  if(r>.965){vec2 o=vec2(h(i+1.7),h(i+9.1))*.6+.2;float d=length(fract(q)-o);c+=smoothstep(.13,.0,d)*(.35+.65*h(i+3.3))*(.75+.25*sin(t*3.+r*900.))*mix(vec3(1,.85,.7),vec3(.7,.85,1),h(i+5.));}}return c;}
vec3 hue(float x){vec3 a=vec3(x-.1,x-.42,x-.76)/vec3(.21,.19,.19);return exp(-a*a)+vec3(.45,.0,.12)*exp(-pow((x-1.)/.12,2.));}
vec3 flare(vec2 q,vec3 k){return k*(.0032/(abs(q.y)+.004))*exp(-abs(q.x)*2.2);}
// The prism on a black glass table, a beam from the left, and its colors on the right.
vec3 bench(vec2 p){
  vec3 c=vec3(.006,.009,.016)+vec3(.02,.03,.055)*exp(-dot(p-vec2(-.1,.1),p-vec2(-.1,.1))*3.);
  float fog=.4+.9*fbm(p*2.6+vec2(t*.05,-t*.03));
  vec2 A=vec2(-.236,-.015),B=vec2(.03,.0);
  vec2 g=vec2(p.x+.1,p.y); float k=.26/.45,tri=max(abs(g.x)-(.2-g.y)*k,(-.25-g.y)*k);
  vec2 g2=g-vec2(.07,.035); float back=max(abs(g2.x)-(.2-g2.y)*k,(-.25-g2.y)*k);
  float solid=min(tri,back);
  // light in the air
  float in_=dot(p-A,normalize(vec2(1.,.24))),off=dot(p-A,normalize(vec2(-.24,1.)));
  float on=smoothstep(-.002,.004,tri)*step(p.x,A.x+.05)*smoothstep(.06,.0,in_);
  c+=vec3(1.,.96,.9)*on*(exp(-off*off*9000.)*1.9+.24*exp(-off*off*420.))*fog;
  vec2 q=p-B; float far=length(q),ang=atan(q.y,q.x),x=(.03-ang)/.27;
  float w=smoothstep(-.1,.06,x)*smoothstep(1.1,.94,x),reach=smoothstep(split*2.4,split*2.4-.5,far);
  vec3 fan=hue(clamp(x,0.,1.))*w*reach*split*step(0.,tri)*step(0.,q.x)*(1.5/(.65+far*1.2));
  c+=fan*fog*1.15;
  // glass: two faces, a bright rim, light caught inside
  if(solid<0.){
    float fr=tri<0.?1.:0.;
    c=c*.55+vec3(.018,.026,.042)*(1.+fr*(g.y+.3)*2.)+vec3(.05,.07,.1)*pow(clamp(1.+(fr>0.?tri:back)*9.,0.,1.),3.);
    c+=vec3(.10,.13,.18)*smoothstep(.02,.0,abs(g.x+.1-g.y*.35))*fr*.5*fbm(g*4.);
    if(tri<0.){vec2 d=normalize(B-A);float a=dot(p-A,d),o=dot(p-A,vec2(-d.y,d.x)),s=.004+.018*clamp(a/.26,0.,1.)*split;
      c+=mix(vec3(1.,.97,.92),hue(clamp(.5-o/s*.45,0.,1.))*1.5,.65*clamp(a/.26,0.,1.)*split)*exp(-o*o/(s*s))*.8;
      c+=vec3(.5,.6,.8)*.10*exp(-o*o*300.);}
  }
  vec2 T=vec2(-.1,.2),U=vec2(.16,-.25),O=vec2(.07,.035); float j=1.;
  for(int i=0;i<2;i++){vec2 z=p-(i==0?T:U);j=min(j,length(z-O*clamp(dot(z,O)/dot(O,O),0.,1.)));}
  vec2 z=g-vec2(.13,-.025); float side=smoothstep(.002,-.002,max(max(dot(z,vec2(.866,.5))-.072,-dot(z,vec2(.866,.5))),max(-(g.y-.5*(g.x-.26)+.25),g.y-.5*g.x-.2)))*step(0.,tri);
  c+=vec3(.035,.05,.08)*side*(.6+fbm(p*5.))+vec3(.75,.87,1.)*.0010/(j+.0012)*.45;
  float e=.0011/(abs(tri)+.0011),e2=.0010/(abs(back)+.0012)*step(0.,tri);
  c+=vec3(.75,.87,1.)*(e*(.35+.5*fbm(p*7.))+e2*.28);
  c+=vec3(1.,.96,.9)*(.00035/(dot(p-A,p-A)+.0004)*.5+.0002/(dot(q,q)+.0004)*split);
  for(int i=0;i<26;i++){float f=float(i);vec2 m=vec2(h(vec2(f,1.))*2.2-1.1+t*.006,h(vec2(f,2.))*.7-.18+.02*sin(t*.4+f));
    float r=.0012+.004*pow(h(vec2(f,3.)),5.);c+=(dot(c,vec3(.4))*2.2+.03)*smoothstep(r*1.6,r*.3,length(p-m))*vec3(1.,.95,.9);}
  return c;}
// Clear sky with the sun in it, for the air and for the water that mirrors it.
vec3 air(vec2 d,vec2 s,float day,float low){
  float y=max(d.y,0.),sd=length(d-s);
  vec3 top=mix(vec3(.006,.012,.04),mix(vec3(.030,.07,.19),vec3(.025,.13,.43),day),max(day,low));
  vec3 mid=mix(vec3(.012,.025,.07),mix(vec3(.27,.17,.25),vec3(.10,.29,.68),day),max(day,low));
  vec3 bot=mix(vec3(.025,.04,.09),mix(vec3(.85,.30,.09),vec3(.36,.56,.78),day),max(day,low));
  vec3 c=mix(mix(bot,mid,smoothstep(0.,.2,y)),top,smoothstep(.08,.75,y));
  vec3 k=mix(vec3(1.,.52,.2),vec3(1.,.95,.86),day);
  return c+k*(mix(.5,.22,day)*exp(-sd*4.6)+.4*exp(-sd*15.))*smoothstep(-.2,.02,hour);}
float puff(vec2 q){return smoothstep(.50,.88,fbm(q+fbm(q*1.3+3.)*.75));}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*R)/min(R.x,R.y); vec3 c=vec3(0);
  p/=1.+.07*u;
  if(place==0){ // night side of a planet, with its star coming up behind the edge
    vec2 o=vec2(.1*u-.12,-1.62); float r=1.5,d=length(p-o); vec2 s=vec2(.36-.06*u,-.215+.085*u);
    vec3 m=vec3((p-o)/r,0.); m.z=sqrt(max(0.,1.-dot(m.xy,m.xy)));
    float sd=length(p-s),up=smoothstep(.0,.55,u+.22);
    c=stars(p+u*.015)*(1.-.6*up*exp(-sd*2.))+pow(fbm(p*1.7+3.),3.)*vec3(.05,.07,.13);
    vec3 L=normalize(vec3(s-o,-2.05)); float l=dot(m,L);
    // turned so that the visible cap has no pole
    vec3 q=vec3(m.x,m.y*.38-m.z*.92,m.y*.92+m.z*.38);
    vec2 g=q.xy/(q.z+.55)*4.2+vec2(u*.10,u*.03);
    float relief=fbm(g*1.1+fbm(g*2.)*.6+2.),ground=smoothstep(.47,.53,relief);
    float cl=pow(puff(g*1.9+vec2(u*.08,0.)),1.3),sh=puff(g*1.9+vec2(u*.08,0.)-(L.xy)*.09);
    float sunlit=smoothstep(-.06,.30,l);
    vec3 warm=mix(vec3(1.,.42,.16),vec3(1.,.96,.9),smoothstep(.0,.24,l));
    vec3 sea=tint*vec3(.05,.10,.16),dirt=mix(vec3(.05,.065,.03),vec3(.17,.12,.07),smoothstep(.5,.72,relief+.12*fbm(g*9.)))*(.7+.6*fbm(g*14.));
    vec3 pl=mix(sea,dirt,ground)*(1.-.6*sh);
    vec3 H=normalize(L+vec3(0.,0.,1.)); pl+=vec3(1.,.8,.55)*pow(max(dot(m,H),0.),60.)*(1.-ground)*.5;
    pl=mix(pl,vec3(.82)*(.55+.45*(1.-sh)+.2*fbm(g*11.)),cl*.92)*warm*sunlit*2.1;
    float town=smoothstep(.55,.8,n(g*5.+4.))*pow(n(g*46.),6.)*4.+smoothstep(.72,.9,n(g*3.))*pow(fbm(g*22.),3.)*2.;
    pl+=vec3(1.,.62,.26)*town*ground*(1.-cl*.8)*(1.-smoothstep(-.18,.02,l))*.85*smoothstep(.05,.4,m.z);
    pl+=(tint*.010+.0015)*(.6+cl*1.6)*(1.-sunlit);
    float edge=clamp(dot(normalize(p-o),normalize(s-o)),0.,1.);
    vec3 haze=mix(tint*1.3+vec3(.02,.08,.10),vec3(1.,.72,.45),pow(edge,260.)*.7);
    pl+=haze*pow(1.-m.z,4.)*(pow(edge,18.)*1.5+.05)*up;
    c+=vec3(1.,.93,.82)*(.0045/(sd*sd+.0007)+.24*exp(-sd*4.5))*up;
    c=mix(c,pl,smoothstep(r+.0012,r-.0012,d));
    float a=d-r; c+=haze*(exp(-abs(a)*95.)*.95+exp(-max(a,0.)*24.)*.22*step(0.,a))*(pow(edge,42.)*1.7+pow(edge,7.)*.16)*up;
    c+=vec3(1.,.93,.82)*(.10*exp(-sd*5.)+.0011/(sd*sd+.004))*up+flare(p-s,vec3(.45,.62,1.))*.42*up;
    vec2 gh=-s*.55; c+=vec3(.25,.4,.8)*.035*smoothstep(.07,.05,length(p-gh))*up+vec3(.8,.45,.25)*.03*smoothstep(.03,.02,length(p+s*.95))*up;
  } else if(place==1){
    p.y+=.01; float table=-.25;
    if(p.y>table)c=bench(p);
    else{ float dep=table-p.y; vec2 m=vec2(p.x+(n(p*vec2(60.,14.))-.5)*.02*dep*8.,table+dep*1.15);
      c=bench(m)*(.34*exp(-dep*5.)+.05)+vec3(.004,.006,.01); }
    c+=vec3(.05,.07,.11)*exp(-abs(p.y-table)*160.)*.3*exp(-abs(p.x+.1)*1.6);
  } else if(place==2){ // sky, sun and land, at any hour
    float hz=-.17,y=p.y-hz,day=smoothstep(.02,.42,hour),low=smoothstep(-.3,.0,hour)*(1.-day);
    vec2 s=vec2(.40-.42*hour,hour*.78+.012); vec2 v=vec2(p.x,y); float sd=length(v-s),sunup=smoothstep(-.12,.02,hour);
    vec3 k=mix(vec3(1.,.55,.24),vec3(1.,.96,.88),day);
    float yy=max(y,0.);
    c=air(v,s,day,low);
    c+=k*(.0011/(sd*sd+.00022))*sunup*mix(.5,.8,day);
    // two decks of cloud, lit from the side of the sun
    vec2 w=vec2(p.x*1.5/(yy+.28),1.1/(yy+.2))+vec2(t*.02,0.),tos=normalize(s-v)*vec2(.16,-.16);
    float a=puff(w*.95)*smoothstep(.015,.2,yy),lit=clamp(1.-(puff(w*.95+tos)-.25*a)*.95,0.,1.);
    vec3 dark=mix(mix(vec3(.02,.025,.045),vec3(.20,.14,.21),low),vec3(.50,.58,.70),day);
    vec3 glow=mix(mix(vec3(.05,.06,.1),vec3(.95,.36,.17),low),vec3(.92,.92,.90),day);
    c=mix(c,mix(dark,glow,lit)+k*.5*exp(-sd*5.)*sunup*(1.-a*.5),a*.9);
    float thin=pow(fbm(vec2(w.x*.55+7.,w.y*2.6)),2.6)*smoothstep(.1,.5,yy); c=mix(c,glow,thin*.55);
    if(day<.5)c+=stars(p)*(1.-max(day,low))*smoothstep(.05,.3,yy)*(1.-a);
    if(y<0.&&land==1){
      // waves as slopes that mirror the sky, smaller towards the horizon
      float d=-y+.0025; vec2 q=vec2(p.x/d*.20,.20/d); float fade=exp(-.0011/(d*d));
      vec2 q1=q*vec2(3.2,5.)+vec2(t*.10,t*.42),q2=q*vec2(9.,15.)+vec2(-t*.2,t*.8);
      float w1=fbm(q1),w2=fbm(q2),sx=(fbm(q1+vec2(.12,0.))-w1)*3.+(fbm(q2+vec2(.12,0.))-w2)*2.,sy=(w1-.47)*1.1+(w2-.47)*.75;
      float graze=pow(1.-clamp(d*1.5+sy*.5*fade,0.,1.),3.);
      vec2 r=vec2(p.x+sx*.10*fade,d*1.2+abs(sy)*.55*fade+.01);
      vec3 deep=mix(mix(vec3(.004,.008,.018),vec3(.035,.04,.065),low),vec3(.010,.065,.115),day);
      c=mix(deep,air(r,s,day,low)*.86,.18+.74*graze*(.72+.5*(.5-sy)));
      float path=exp(-pow(abs(p.x-s.x+sx*.05)/(.022+d*.55),2.));
      float spark=smoothstep(.10,.42,sy+.10*fade)+pow(clamp(w2*1.35,0.,1.),7.)*2.;
      c+=k*path*spark*sunup*mix(1.5,1.9,day)*(.35+.65*fade)+k*path*.14*sunup;
      c=mix(c,air(vec2(p.x,.004),s,day,low),exp(-d*85.)*.75);
    } else if(y<0.)c=air(vec2(p.x,0.),s,day,low)*.3;
    if(land==2)for(int i=0;i<6;i++){float f=float(i),x=p.x*(1.1+f*.42)+f*7.3+u*.03*f;
      float e=.13-f*.055+.17*(fbm(vec2(x,f*3.))-.5)*(1.+f*.1)+.05*(.5-abs(n(vec2(x*2.6,f))-.5))+(f>2.5?.010*n(vec2(x*42.,f))+.006*n(vec2(x*90.,f)):.0);
      vec3 mist=air(vec2(p.x,.02),s,day,low)*mix(.8,.92,day),rock=mix(mix(vec3(.006,.009,.018),vec3(.035,.026,.045),low),vec3(.035,.07,.075),day);
      float near=(f+.6)/6.; vec3 hill=mix(mist,rock,pow(near,.75)*.97);
      hill=mix(hill,mist,smoothstep(.16,-.02,y-e+.19)*.0+exp(-max(y-e+.16,0.)*16.)*.55*(1.-near));
      c=mix(c,hill,smoothstep(e+.0022,e-.0022,y));}
    c+=flare(v-s,k)*.22*sunup;
  } else { // slow dust in dark light
    c=mix(vec3(.01,.012,.02),tint*.22,fbm(p*1.3+t*.02)*smoothstep(1.1,.0,length(p-vec2(.3,.3))));
    for(int i=0;i<34;i++){float f=float(i);vec2 q=vec2(h(vec2(f,1.))*2.4-1.2+.05*sin(t*.3+f),fract(h(vec2(f,2.))+t*.012)*1.4-.7);
      float r=.004+.03*pow(h(vec2(f,3.)),4.);c+=mix(tint,vec3(1.),.4)*smoothstep(r,r*.55,length(p-q))*(.12+.2*h(vec2(f,4.)))*(.006/r+.2);}
  }
  c*=1.-.30*pow(length(p)*.9,2.4); c=max(c,0.);
  // the curve of film: soft highlights, deep but open shadows
  c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); c=pow(c,vec3(.4545*1.12));
  c=mix(c,c*vec3(1.03,1.,.96)+vec3(.0,.004,.012),.8);
  gl_FragColor=vec4(c,1);
}`;
  let gl, glc, loc;
  function setup(K) {
    // Rendered at three quarters of the size: soft like film, and quick without a graphics card.
    glc = document.createElement('canvas');
    glc.width = Math.round(K.W * 0.75);
    glc.height = Math.round(K.H * 0.75);
    gl = glc.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
    const p = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],
      [gl.FRAGMENT_SHADER, FRAG],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(p, 0, 'a');
    gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, glc.width, glc.height);
    loc = (n) => gl.getUniformLocation(p, n);
  }
  const rgb = (hex) => [1, 3, 5].map((i) => (Number.parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2 * 1.3);
  let grain, bar;
  // Returns a function that films one moment of a rendered place.
  function shooter(K, box) {
    if (!gl) setup(K);
    const c = document.createElement('canvas'),
      g = c.getContext('2d');
    c.width = K.W;
    c.height = K.H;
    box.append(c);
    return (b, sc, t, abs, at) => {
      const len = sc.end - sc.start,
        ramp = (d) => K.ease(K.clamp((t - at) / d, 0, 1));
      const from = HOUR[b.from || b.time || 'day'],
        to = HOUR[b.to || b.time || b.from || 'day'];
      const now = {
        t: abs,
        u: t / len,
        split: ramp(1.8),
        hour: from + (to - from) * ramp(Math.max(1.6, Math.min(4, len - at))),
        seed: (sc.n % 7) * 0.013,
      };
      gl.uniform2f(loc('R'), glc.width, glc.height);
      for (const [n, v] of Object.entries(now)) gl.uniform1f(loc(n), v);
      gl.uniform1i(loc('place'), PLACE[b.shot]);
      gl.uniform1i(loc('land'), LAND[b.land || 'sea'] ?? 1);
      gl.uniform3fv(loc('tint'), rgb(b.color || '#4f93ff'));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      g.imageSmoothingQuality = 'high';
      g.drawImage(glc, 0, 0, K.W, K.H);
    };
  }

  window.NVSTYLE = {
    start(K) {
      bar = K.tall ? K.H * 0.09 : (K.H - K.W / 2.39) / 2;
      document.documentElement.style.setProperty('--bar', `${bar}px`);
      grain = document.createElement('canvas');
      grain.width = grain.height = 512;
      const g = grain.getContext('2d'),
        d = g.createImageData(512, 512),
        r = K.random(2);
      for (let i = 0; i < d.data.length; i += 4) {
        d.data[i] = d.data[i + 1] = d.data[i + 2] = r() > 0.5 ? 255 : 0;
        d.data[i + 3] = r() * 15;
      }
      g.putImageData(d, 0, 0);
    },
    layouts: {
      // shot: space | light | horizon | dust, or an image file
      shot(b, cue, K, sc) {
        const s = K.el('scene full'),
          box = K.el('shot');
        s.append(box);
        const len = () => sc.end - sc.start;
        const text = b.title && K.el('in', K.rich(b.title), 'h1');
        const m = K.el('');
        if (b.change) cue(m, '', b.change);
        if (text) {
          text.style.top = `${b.titleY ?? 42}%`;
          cue(text, b.title, b.cue, 'hit');
        }
        if (!(b.shot in PLACE)) {
          const img = K.el('', '', 'img');
          img.src = `/file/${encodeURIComponent(b.shot)}`;
          box.append(img);
          sc.draw = (t) => {
            const u = t / len(),
              way = sc.n % 2 ? 1 : -1;
            img.style.transform = `scale(${1.08 + u * 0.08}) translateX(${way * (u - 0.5) * 2.4}%)`;
          };
        } else {
          const draw = shooter(K, box);
          sc.draw = (t, abs) => {
            const at = Number.parseFloat(m.style.getPropertyValue('--at')) || 0.4;
            draw(b, sc, t, abs, at);
          };
        }
        if (text) s.append(text);
        return s;
      },
    },
    ready(sc, K) {
      if (sc.el.classList.contains('full') || sc.layout === 'screen') return;
      const draw = shooter(K, K.behind(sc, K.el('shot')));
      sc.draw = (t, abs) => draw({ shot: 'dust', color: sc.beat.color || '#c98a4a' }, sc, t, abs, 0);
    },
    swap: {
      d: 1.3,
      draw(u, a, b) {
        a.style.opacity = String(Math.max(0, 1 - u * 2));
        b.style.opacity = String(Math.max(0, u * 2 - 1));
      },
    },
    over(c, W, H, t, _, K) {
      const r = K.random(Math.floor(t * 24) + 5),
        x = -Math.floor(r() * 512),
        y = -Math.floor(r() * 512);
      for (let i = x; i < W; i += 512) for (let j = y; j < H; j += 512) c.drawImage(grain, i, j);
      const fade = Math.max(1 - t / 1.2, (t - K.T.total + 0.9) / 0.9);
      if (fade > 0) {
        c.fillStyle = `rgba(0,0,0,${Math.min(1, fade)})`;
        c.fillRect(0, 0, W, H);
      }
      c.fillStyle = '#000';
      c.fillRect(0, 0, W, bar);
      c.fillRect(0, H - bar, W, bar);
    },
  };
})();
