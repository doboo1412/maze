import * as T from 'three'
import {Batch, rng, TAU} from './art.js'

export function seaAndSky(scene, center, geo, mats, seed, weather, shore, horizonOffset=0) {
  const random=rng(seed)
  const time={value:0}
  const uniform=name=>({value:new T.Color(weather[name])})
  const sky = new T.Mesh(new T.SphereGeometry(280,32,24),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    uniforms:{horizon:uniform('haze'), middle:uniform('sky'), topColor:uniform('zenith'),night:{value:weather.night?1:0}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 horizon,middle,topColor;
      uniform float night;
      void main(){
        vec3 d=normalize(ray);
        float h=clamp(d.y,0.,1.);
        vec3 c=mix(horizon,middle,smoothstep(-.04,.30,h));
        c=mix(c,topColor,smoothstep(.22,.85,h));
        c+=(1.-night)*vec3(.78,.56,.20)*pow(max(dot(d,normalize(vec3(-.82,.73,.5))),0.),9.);
        if(night>.5){
          vec3 cell = d*97.;
          vec3 id = floor(cell);
          float r = fract(sin(dot(id,vec3(13.1,23.4,19.7)))*1375.29);
          float star = (1.-smoothstep(.047,.16,length(fract(cell)-.5)))*step(.73,r);
          c+=vec3(star)*smoothstep(.05,.27,h);
          float moon=distance(d,normalize(vec3(-.205,.36,-1.)));
          c+=vec3(1.,.93,.69)*(1.-smoothstep(.066,.069,moon)+.35*exp(-12.*moon));
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder = -2
  const ocean = new T.Mesh(new T.PlaneGeometry(500,500),new T.ShaderMaterial({
    uniforms:{t:time,coast:{value:shore.texture},span:{value:shore.span},deep:uniform('sea'),reef:uniform('reef'),horizon:uniform('haze'),
      brightness:{value:weather.night?.19:1},overview:{value:0}},
    vertexShader:`
      varying vec3 w;
      void main(){
        w=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix * viewMatrix * vec4(w,1.);
      }`,
    fragmentShader:`
      uniform sampler2D coast;
      uniform float t,brightness,overview,span;
      uniform vec3 deep,reef,horizon;
      varying vec3 w;
      float hash(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float dist=distance(w,cameraPosition);
        vec2 p=w.xz;
        float n=noise(p*.27+vec2(t*.082,t*.08));
        float n2=noise(p*vec2(1.3,4.)+vec2(t*.25,n*2.-t*.37));
        float h=abs(normalize(cameraPosition-w).y);
        float foam=noise(p*vec2(.64,2.75)+vec2(t*.14,n2*.4-t*.23));
        vec3 col=mix(deep,reef,min(1.,n*.77+h*.52));
        col+=.105*n2*n*brightness;
        float hi=smoothstep(.76,.81,foam)*(.3+n2*.5);
        hi+=smoothstep(.80,.95,n2)*.62;
        col=mix(col,vec3(.91,1.,1.),hi*brightness);
        vec2 shore=texture2D(coast,(p+16.)/span).rg;
        col*=1.-.37*shore.g;
        float edge=shore.r+.105*(n2-.5)+.044*sin(2.*t+4.*n);
        float breaker=(1.-smoothstep(.025,.07,abs(edge-.82))) * smoothstep(.18,.55,foam);
        col=mix(col,reef,shore.r*.37);
        col=mix(col,vec3(.89,1.,.97),brightness*(.86*breaker+.12*shore.r));
        col*=1.-.24*smoothstep(.88,1.,shore.r);
        col=mix(col,horizon,smoothstep(35.,150.,dist)*(1.-overview));
        col=mix(col,mix(deep,reef,.42)+.025*n,overview*.92);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  ocean.rotation.x=-Math.PI/2; ocean.position.set(center,-1.12,center)
  scene.add(sky,ocean)
  const clouds = new T.Group()
  const b=new Batch(geo,mats), a=b.add.bind(b)
  const cloudMat=new T.MeshLambertMaterial({emissive:0xd2edff,emissiveIntensity:weather.night?.025:.18,fog:false})
  mats.cloud=cloudMat
  for(let k=0;k<32;k++){
    const ang=TAU*(k+random()*.45)/32, rad=88+random()*40
    const x=Math.sin(ang)*rad,z=Math.cos(ang)*rad
    const y=9+random()**2*33, s=2+random()*4
    for(let i=-2;i<=2;i++){
      const d=i*s*1.15
      const h=s*(1.55-Math.abs(i)*.45)*(.65+random()*.6)
      a('ball','cloud',weather.clouds,x+d*Math.cos(ang),y+h*.51,z-d*Math.sin(ang),s*1.5,h,s*1.1,0,ang)
    }
    a('ball','cloud',weather.shade,x,y,z,4*s,.58*s,s*1.5,0,ang)
    if(k%2) a('ball','cloud',weather.clouds,x,y+7+s*1.8,z,s*1.35,s*.36,s*.6,0,ang)
  }
  b.build(clouds,false)
  clouds.position.set(center,0,center);scene.add(clouds)
  // Soft, layered volcanic stacks along the horizon, a different silhouette in every direction.
  for(let k=0;k<42;k++) {
    const ang=TAU*(k+random()*.65)/42
    const r=center+31+horizonOffset+random()*44
    const x=center+Math.sin(ang)*r,z=center+Math.cos(ang)*r
    const h=3+random()**1.5*18, w=4+random()*8
    const tint=[0x27bdae,0x32a2bb,0x258dad,0x2cc9a5][k%4]
    a('block','mist',tint,x,h*.15-3,z,w,h*1.65,w*1.3,0,ang,.08)
    a('ball','mist',tint,x,h*.87-3,z,w*.49,h*.24,w*.65,0,ang,.03)
    a('ball','mist',0x46c984,x,h*.99-3,z,w*.45,h*.17,w*.60,0,ang,.05)
    a('ball','mist',0x42d897,x+w*.48,-1,z+2,w*.58,h*.6,w*.6)
  }
  b.build(scene,false)
  const birds=[]
  for(let i=0;i<8;i++) {
    const bird=new T.Group()
    const wing = new T.Shape()
    wing.moveTo(0,0); wing.quadraticCurveTo(.38,.54,1,.2)
    wing.quadraticCurveTo(.4,.36,0,-.15)
    const wings = new T.ShapeGeometry(wing)
    const paint = new T.MeshBasicMaterial({color:0xfefeff,side:T.DoubleSide})
    for(const side of [-1,1]){
      const mesh = new T.Mesh(wings,paint);mesh.scale.x=side;bird.add(mesh)
    }
    scene.add(bird)
    birds.push(bird)
  }
  const update=(t,camera)=>{
    sky.position.copy(camera.position)
    time.value=t
    ocean.material.uniforms.overview.value=camera.isOrthographicCamera?1:0
    clouds.rotation.y=.003*t
    birds.forEach((bird,i)=>{
      const angle=.21+i*.082+t*.044+(i>3?2.7:0)
      bird.position.set(center+Math.sin(angle)*30,8+i%3*1.25+Math.sin(t+i)*.48,center-Math.cos(angle)*(25+i%4*3))
      bird.rotation.y=-angle
      bird.children[0].rotation.z=.25*Math.sin(t*4+i)
      bird.children[1].rotation.z=-bird.children[0].rotation.z
      bird.visible=!camera.isOrthographicCamera
    })
    clouds.visible=!camera.isOrthographicCamera
  }
  update.dispose=()=>{
    for(const m of [sky,ocean,...birds.map(b=>b.children[0])]){
      m.geometry.dispose()
      m.material.dispose()
    }
    cloudMat.dispose()
    shore.texture.dispose()
  }
  return update
}
