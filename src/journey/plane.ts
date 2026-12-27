import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

/** A compact orthographic studio. Render only when the aircraft is in flight. */
export function makePlane(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.setSize(296,296,false)
  const camera=new T.OrthographicCamera(-2,2,2,-2,.1,24)
  camera.position.z=9
  const scene=new T.Scene(), bank=new T.Group(), toy=new T.Group(), paper=new T.Group()
  scene.add(bank)
  bank.add(toy,paper)
  const box=new T.SphereGeometry(1,32,18)
  const materials=new Map<string,T.MeshStandardMaterial>()
  function mat(color:string) {
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.32}))
    return materials.get(color)!
  }
  type Point=[number,number,number]
  function part(root:T.Group,geometry:T.BufferGeometry,color:string,p:Point,size:Point=[1,1,1]){
    const mesh=new T.Mesh(geometry,mat(color))
    mesh.position.set(...p)
    mesh.scale.set(...size)
    root.add(mesh)
    return mesh
  }
  const orange='#ff5918', white='#fff8df', lime='#bafb38', ink='#173c30'
  const oval=(p:Point,size:Point,c:string)=>part(toy,box,c,p,size)
  // Tapered fuselage with a rounded radial engine and tail stabilizers.
  const profile=[[-1.59,0],[-1.57,.092],[-1.38,.165],[-1,.212],[-.58,.32],[-.14,.403],[.37,.445],[.75,.429],[.91,.375],[1,.27],[1,0]]
  const skin=new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),40)
  part(toy,skin,orange,[0,0,0]).rotation.z=-Math.PI/2
  const wing=new RoundedBoxGeometry(.76,.118,2.99,5,.056)
  part(toy,wing,white,[.22,-.128,0]).rotation.z=.054
  for(const s of [-1,1]){
    part(toy,new RoundedBoxGeometry(.758,.121,.145,4,.052),orange,[.22,-.128,s*1.269]).rotation.z=.054
    oval([.218,-.128,s*1.47],[.38,.06,.124],lime)
    oval([.337,-.485,s*.324],[.171,.176,.085],ink)
    oval([.336,-.488,s*.398],[.08,.08,.024],white)
    oval([.014,.105,s*.367],[.127,.109,.048],white)
    oval([.014,.105,s*.392],[.086,.069,.048],ink)
  }
  oval([-1.21,.062,0],[.295,.059,.642],white)
  oval([-1.325,.233,0],[.202,.403,.071],orange).rotation.z=.34
  oval([-1.384,.394,0],[.112,.112,.078],lime)
  oval([.374,.354,0],[.402,.271,.305],ink)
  const cockpit=oval([.36,.414,0],[.391,.293,.305],'#65d4ea')
  cockpit.material.transparent=true
  cockpit.material.opacity=.76
  oval([.352,.64,.149],[.138,.035,.06],white)
  oval([.894,0,0],[.208,.426,.426],white)
  oval([.991,0,0],[.148,.35,.35],ink)
  const rotor=new T.Group()
  toy.add(rotor)
  rotor.position.x=1.131
  for(const s of [-1,1]){
    part(rotor,box,orange,[0,.451*s,0],[.079,.441,.112])
    part(rotor,box,lime,[0,.813*s,0],[.061,.105,.075])
  }
  oval([1.18,0,0],[.212,.158,.158],lime)
  // Five folded facets share a common nose and a recessed keel.
  const nose:Point=[1.54,0,0]
  function facet(color:string,...vertices:Point[]){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3))
    g.computeVertexNormals()
    const fold=part(paper,g,color,[0,0,0])
    fold.material.side=T.DoubleSide
    return fold
  }
  for(const side of [-1,1]){
    const rib:Point=[-.94,-.04,side*.17]
    facet(side>0?'#fffef9':'#e2efec',nose,[-1.41,.21,side*1.26],rib)
    facet(side>0?'#acf532':'#77ba20',nose,rib,[-1.251,-.66,0])
    facet('#fbffed',nose,[-1.41,.21,side*1.26],[-1.45,.14,side*1.236])
  }
  const sun=new T.DirectionalLight(0xfff9f4,2.42)
  sun.position.set(2,7,4)
  const edge=new T.DirectionalLight(0xfff4c8,1.22)
  edge.position.set(-3,2,-1)
  scene.add(new T.HemisphereLight(0xffffff,0xffd6bd,1.74),sun,edge)
  return {
    draw(angle:number,turn:number,fold:number,time:number) {
      toy.visible=fold<.5
      paper.visible=!toy.visible
      bank.rotation.z=angle
      bank.rotation.x=(paper.visible?.94:.64)+turn*.44
      bank.rotation.y=-.32
      const squash=Math.abs(2*fold-1)
      bank.scale.setScalar(.21+.79*squash)
      bank.rotateX((1-squash)*1.55)
      rotor.rotation.x=time*.019
      renderer.render(scene,camera)
    },
    dispose(){
      scene.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
      materials.forEach(m=>m.dispose())
      renderer.dispose()
    }
  }
}

