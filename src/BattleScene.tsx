import {Component,Suspense,useMemo,useRef,type ReactNode} from 'react';
import {Canvas,useFrame,useLoader,useThree} from '@react-three/fiber';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';
class SceneBoundary extends Component<{children:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true}}render(){return this.state.failed?<div className="scene-fallback">✦<span>ENCOUNTER ONLINE · LOW GRAPHICS MODE</span></div>:this.props.children}}
function Model({small=false,position=[0,0,0]}:{small?:boolean;position?:[number,number,number]}){
 const mobile=useThree(state=>state.size.width<760);
 const gltf=useLoader(GLTFLoader,small?'/models/ship.glb':'/models/asteroid.glb');const group=useRef<THREE.Group>(null);
 const model=useMemo(()=>{const clone=gltf.scene.clone(true);const box=new THREE.Box3().setFromObject(clone);const size=box.getSize(new THREE.Vector3());clone.position.sub(box.getCenter(new THREE.Vector3()));const normalized=new THREE.Group();normalized.add(clone);normalized.scale.setScalar((small?.48:mobile?1.7:2.5)/Math.max(size.x,size.y,size.z));return normalized},[gltf,small,mobile]);
 useFrame(({clock})=>{if(group.current){group.current.position.y=position[1]+Math.sin(clock.elapsedTime*.5+position[0])*(small?.025:.07);group.current.rotation.y=small?Math.PI-.12+Math.sin(clock.elapsedTime*.16)*.08:clock.elapsedTime*.055}});
 return <group ref={group} position={position} rotation={[small?-.2:.2,Math.PI+.4,small?0:.13]}><primitive object={model} dispose={null}/></group>
}
function World({busy,shot,phase,watchers}:{busy:boolean;shot:number;phase:string;watchers:number}){
 const stars=useMemo(()=>{let seed=17;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};return new Float32Array(Array.from({length:2400},(_,i)=>(random()-.5)*(i%3===2?22:40)))},[]);
 const bolt=useRef<THREE.Mesh>(null),shield=useRef<THREE.Mesh>(null),burst=useRef<THREE.Group>(null);const timing=useRef({shot:-1,fired:0,phase:'',impact:0});
 useFrame(({clock,camera})=>{const now=clock.elapsedTime;const t=timing.current;if(t.shot!==shot){t.shot=shot;t.fired=now}if(t.phase!==phase){t.phase=phase;t.impact=now}const age=now-t.impact;
  if(bolt.current){bolt.current.visible=busy;const travel=Math.min((now-t.fired)/.55,1);bolt.current.position.set(0,THREE.MathUtils.lerp(-1.55,.65,travel),THREE.MathUtils.lerp(1,.2,travel));bolt.current.scale.setScalar(travel===1?.6+Math.sin(now*9)*.2:1)}
  if(shield.current){const mat=shield.current.material as THREE.MeshBasicMaterial;mat.opacity=phase==='blocked'?Math.max(.08,.65-age*.6):busy?.09+Math.sin(now*4)*.03:.055}
  if(burst.current){burst.current.visible=phase==='break'&&age<1.4;burst.current.children.forEach((c,i)=>{const angle=i*2.4;const speed=age*1.6;c.position.set(Math.cos(angle)*speed,.75+Math.sin(angle)*speed*.7,Math.sin(i)*speed*.6);c.rotation.set(age*3,i+age*2,age);c.scale.setScalar(Math.max(0,1-age*.7))})}
  camera.position.x=phase==='break'&&age<.35?Math.sin(age*90)*.025:0;
 });
 return <><color attach="background" args={['#0b0e10']}/><fog attach="fog" args={['#0b0e10',15,35]}/><ambientLight intensity={1.4}/><directionalLight position={[3,5,6]} intensity={3.5} color="#ffe5a1"/><directionalLight position={[-4,1,3]} intensity={1.7} color="#a8bfc5"/>
 <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[stars,3]}/></bufferGeometry><pointsMaterial size={.019} color="#b4b5ad" transparent opacity={.75} sizeAttenuation/></points>
 <Suspense fallback={<mesh position={[0,.75,0]}><icosahedronGeometry args={[.6,1]}/><meshStandardMaterial color="#bda265" wireframe/></mesh>}><Model position={[0,.75,0]}/><Model small position={[0,-1.55,1]}/>{Array.from({length:Math.min(watchers,6)},(_,i)=><Model key={i} small position={[(i%2?1:-1)*(1.05+Math.floor(i/2)*.55),-1.65-Math.floor(i/2)*.1,0]}/>)}</Suspense>
 <mesh ref={shield} position={[0,.75,.4]} scale={[1.45,1,1]}><torusGeometry args={[1.03,.009,6,80]}/><meshBasicMaterial color="#b0cdca" transparent opacity={.06}/></mesh>
 <mesh ref={bolt}><capsuleGeometry args={[.018,.18,3,6]}/><meshBasicMaterial color="#ffe7a1" toneMapped={false}/></mesh>
 <group ref={burst}>{Array.from({length:18},(_,i)=><mesh key={i}><boxGeometry args={[.07,.09,.025]}/><meshBasicMaterial color={i%3?'#e7c468':'#fff3cb'}/></mesh>)}</group></>
}
export function BattleScene(props:{busy:boolean;shot:number;phase:string;watchers:number}){return <SceneBoundary><div className="battle-canvas" aria-hidden="true"><Canvas dpr={[1,1.5]} camera={{position:[0,0,8],fov:44}} gl={{antialias:true,alpha:false,powerPreference:'high-performance'}} fallback={<div className="scene-fallback">✦<span>LOW GRAPHICS MODE</span></div>}><World {...props}/></Canvas></div></SceneBoundary>}
