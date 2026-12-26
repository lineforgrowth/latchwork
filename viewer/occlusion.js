// Ambient occlusion from the depth buffer, smoothed with a depth-aware blur, then tone mapped.
import * as T from 'three'

const vertexShader = 'varying vec2 at; void main(){ at=uv; gl_Position=vec4(position.xy,0.,1.); }'
const shared = `
varying vec2 at;
uniform highp sampler2D depthMap;
uniform vec4 lens;
float eye(vec2 p){ return lens.x*lens.y/(lens.y-texture2D(depthMap,p).r*(lens.y-lens.x)); }`

export function createOcclusion(renderer) {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), scene = new T.Scene()
  scene.add(quad)
  const color = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 })
  color.depthTexture = new T.DepthTexture(4, 4, T.FloatType)
  const shade = new T.WebGLRenderTarget(4, 4, { depthBuffer: false })
  const uniforms = { depthMap: { value: color.depthTexture }, colorMap: { value: color.texture }, shadeMap: { value: shade.texture }, lens: { value: new T.Vector4() }, texel: { value: new T.Vector2() } }
  const make = (fragmentShader) => new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader: shared + fragmentShader, depthTest: false, depthWrite: false })
  const measure = make(`
    uniform vec2 texel;
    vec3 point(vec2 p){ return vec3((p*2.-1.)*lens.zw,-1.)*eye(p); }
    void main(){
      vec3 p=point(at);
      if(-p.z>lens.y*.9){ gl_FragColor=vec4(1.); return; }
      vec3 r=point(at+vec2(texel.x,0.))-p, l=p-point(at-vec2(texel.x,0.));
      vec3 u=point(at+vec2(0.,texel.y))-p, d=p-point(at-vec2(0.,texel.y));
      vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l, abs(u.z)<abs(d.z)?u:d));
      vec2 cell=mod(gl_FragCoord.xy,4.);
      float spin=(cell.x*4.+mod(cell.y*7.+cell.x*2.,4.)*1.7)*.3927, sum=0.;
      for(int i=0;i<20;i++){
        float f=(float(i)+.5)/20., a=spin+float(i)*2.39996;
        vec2 o=vec2(cos(a),sin(a))*f*f*.26/(-p.z*lens.zw)*.5;
        vec3 v=point(at+o)-p;
        float len=length(v)+1e-5;
        sum+=max(0.,dot(n,v)/len-.14)*smoothstep(.34,.05,len);
      }
      gl_FragColor=vec4(vec3(mix(clamp(1.06-sum*.12,0.,1.),1.,smoothstep(7.5,9.5,-p.z))),1.);
    }`)
  const finish = make(`
    uniform sampler2D colorMap, shadeMap;
    uniform vec2 texel;
    void main(){
      float z=eye(at), sum=0., total=0.;
      for(int x=-2;x<2;x++) for(int y=-2;y<2;y++){
        vec2 p=at+(vec2(float(x),float(y))+.5)*texel;
        float w=1./(.004+abs(eye(p)-z));
        sum+=texture2D(shadeMap,p).r*w; total+=w;
      }
      float a=sum/total;
      vec3 c=texture2D(colorMap,at).rgb;
      c*=mix(vec3(a*a*.75+a*.25),vec3(1.),smoothstep(1.,4.,max(c.r,max(c.g,c.b))));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.;
    }`)
  const draw = (material, target) => {
    quad.material = material
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
  }
  return {
    setSize(w, h) {
      color.setSize(w, h)
      shade.setSize(w, h)
      uniforms.texel.value.set(1 / w, 1 / h)
    },
    render(world, view) {
      const h = Math.tan((view.fov * Math.PI) / 360)
      uniforms.lens.value.set(view.near, view.far, h * view.aspect, h)
      renderer.setRenderTarget(color)
      renderer.render(world, view)
      draw(measure, shade)
      draw(finish, null)
    }
  }
}
