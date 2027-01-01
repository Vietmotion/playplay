import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import embedded from './3D glb/Garden Runtime.glb'
const $=s=>document.querySelector(s), status=$('p'), box=$('#plots'), pot=$('#pot'), undo=$('#undo')
async function start(){
 const url=location.protocol==='file:'?embedded:'./3D glb/Garden Runtime.glb'
 const scene=new T.Scene()
 scene.add((await new GLTFLoader().loadAsync(url)).scene)
 const renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 scene.background=new T.Color(0xb9d778)
  const camera=scene.getObjectByProperty('isCamera',true)
 if(!camera?.isPerspectiveCamera)throw Error('Cần xuất camera phối cảnh trong GLB')
 camera.updateWorldMatrix(true,false)
 const originalFov=camera.fov, aspect=camera.aspect
 const sun=new T.DirectionalLight(0xffecd1,2.25)
 sun.position.set(-5,10,4)
 scene.add(sun,new T.HemisphereLight(0xfffaff,0xffd4ae,1.85))
 const mat=color=>new T.MeshStandardMaterial({color,flatShading:true})
 addGround()
 function addGround(){
   const lawn=new T.Mesh(new T.PlaneGeometry(100,100),mat(0xa8ce70))
   lawn.rotation.x=-Math.PI/2;lawn.position.y=-.015;scene.add(lawn)
 }
 const plots=[]
 let template
 scene.children[0].traverse(o=>{
   const name=o.userData.name||o.name
   if(/^Plot[._]\d+$/i.test(name)) plots.push({id:name,pos:o.getWorldPosition(new T.Vector3())})
   if(name==='Pot.001') template=o
   if(o.isMesh&&!o.material.name)o.material=mat(name==='Street'?0xc7aa94:name==='Land'?0xa8ce70:name==='House'?0xffdfad:0xd76c42)
   if(o.isMesh&&o.material.name==='LP_wood')o.material=mat(0x86b945)
 })
 if(!template||!plots.length)throw Error('Thiếu Pot.001 hoặc Plot trong GLB')
 template.visible=false
 const bottom=new T.Box3().setFromObject(template).min.y-template.position.y
 const cube=new T.BoxGeometry(),disc=new T.CircleGeometry(1,32)
 function add(g,c,x,y,z,w,h,d){
   const o=new T.Mesh(g,mat(c));o.position.set(x,y,z);o.scale.set(w,h,d);scene.add(o);return o
 }
 function shadow(x,z,r,c=0x86ae56){
   add(disc,c,x,.008,z,r,r,1).rotation.x=-Math.PI/2
 }
 for(let i=0;i<6;i++)add(cube,0xe8d09e,-1.25,.02,4-i*1.42,1.45,.05,1.18)
 add(cube,0x598c76,-1.4,.92,-5.2,1.12,1.84,.12)
 add(cube,0xce7352,-3,2.1,-6.8,8,.4,4)
 let seed=23
 const rand=()=> (seed=seed*16807%2147483647)/2147483647

 const sources=new Map()
 scene.children[0].traverse(o=>{
   sources.set(o.userData.name||o.name,o)
   const palette={'bf_grass':0x649733,'bf_grass.002':0x80ad38,'bf_wood.001':0xf3c850,LP_bark:0x855230,'Wooden Board Fence':0xc48c55}
   if(o.isMesh&&palette[o.material.name])o.material=mat(palette[o.material.name])
 })
 // Batch repeated Blender parts. Positions refer to the bottom centre of each asset.
 function plantGroup(name,locations){
   const root=sources.get(name)
   if(!root)return
   root.visible=false
   const bounds=new T.Box3().setFromObject(root,true)
   if(bounds.isEmpty())return
   const base=bounds.getCenter(new T.Vector3())
   base.y=bounds.min.y
   const height=bounds.max.y-base.y
   const matrices=locations.map(([x,z,h])=>{
     const k=h/height
     return new T.Matrix4().makeTranslation(x,0,z)
       .multiply(new T.Matrix4().makeRotationY(rand()*6.28))
       .scale(new T.Vector3(k,k,k)).multiply(new T.Matrix4().makeTranslation(-base.x,-base.y,-base.z))
   })
   root.traverse(m=>{
     if(!m.isMesh)return
     const batch=new T.InstancedMesh(m.geometry,m.material,locations.length)
     matrices.forEach((matrix,i)=>batch.setMatrixAt(i,matrix.clone().multiply(m.matrixWorld)))
     scene.add(batch)
   })
 }
 const trees=[[-8,1,3.3],[-7.9,-3.7,2.6],[6.1,-4.45,3.1],[2.6,5.4,1.55]]
 const lemons=[[-4.2,-4.25,2.35],[1,-4.3,2.9],[8.1,2.8,2.8],[-6.7,5.34,1.8]]
 for(const [x,z,h] of [...trees,...lemons])shadow(x,z,h*.27)
 plantGroup('Low poly tree',trees)
 plantGroup('Low Poly Lemon Tree',lemons)
 const patches=[[],[],[]]
 for(const [cx,cz] of [...trees,...lemons,[-6,4.5],[-3,3],[-2.65,-2.5],[.28,1],[4.5,4.55],[6.75,.4],[3,-4],[-.25,4.3],[.6,5.3],[-2.5,5.35],[-5.2,5.32],[5.8,5.9]]){
   for(let i=0;i<9;i++){
     const x=cx+(rand()-.5)*1.65,z=cz+(rand()-.5)*1.15
     if(z>5.68||plots.some(p=>Math.hypot(p.pos.x-x,p.pos.z-z)<1.03)||x>-2.12&&x<-.43)continue
     const type=i===0?2:i%2
     patches[type].push([x,z,(type===2 ? .38 : .20)+rand()*.23])
   }
 }
 ;['Grass A','Grass C','LP Grass + Stone'].forEach((n,i)=>plantGroup(n,patches[i]))
 const history=[]
 let selected=false
 function render(){renderer.render(scene,camera)}
 function update(){
   const full=history.length===plots.length
   if(full)selected=false
   box.classList.toggle('ready',selected)
   pot.setAttribute('aria-pressed',selected)
   pot.disabled=full;undo.disabled=!history.length
   $('small').textContent=history.length+' / '+plots.length+' chậu'
   status.textContent=full?'Đã đặt đủ chậu!':selected?'Chạm dấu + để đặt chậu':'Chọn chậu đất nung để bắt đầu'
   for(const p of plots){
     p.el.classList.toggle('filled',!!p.item)
     p.el.textContent=p.item?'':'+'
     p.el.disabled=!!p.item
   }
   render()
 }
 pot.onclick=()=>{selected=!selected;update()}
 undo.onclick=()=>{const p=history.pop();scene.remove(p.item);p.item=null;update()}
 for(const p of plots){
   shadow(p.pos.x,p.pos.z,.73,0x91b659)
   const el=p.el=document.createElement('button')
   el.setAttribute('aria-label',p.id);box.append(el)
   el.onclick=()=>{
     if(!selected||p.item)return
     const o=p.item=template.clone()
     o.visible=true;o.position.copy(p.pos);o.position.y-=bottom
     scene.add(o);history.push(p);update()
   }
 }
 function resize(){
   const w=innerWidth,h=innerHeight
   renderer.setSize(w,h)
   camera.aspect=w/h
   // Preserve the whole Blender frame on narrower and wider screens.
   const span=1.06*Math.tan(T.MathUtils.degToRad(originalFov/2))*Math.max(1,aspect/camera.aspect)
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(span))
   camera.updateProjectionMatrix()
   for(const p of plots){
     const depth=-p.pos.clone().applyMatrix4(camera.matrixWorldInverse).z
     const scale=h/(2*span*depth)
     const v=p.pos.clone().project(camera)
     Object.assign(p.el.style,{left:(v.x+1)*w/2+'px',top:(1-v.y)*h/2+'px',width:scale*1.34+'px',height:scale*.82+'px'})
   }
   render()
 }
 window.addEventListener('resize',resize);resize();update()
}
start().catch(e=>{status.textContent='Không mở được vườn: '+e.message;console.error(e)})
