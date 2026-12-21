import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import fs from 'node:fs'
const dir=process.argv[2]
const data={}
const extra={kick:'kick',knee:'melee_knee',upper:'melee_uppercut',cast:'overhandthrow',broken:'idle_shield_break',rush:'shield_dash',coil:'melee_hook',channel:'spell_simple_enter',shoot:'spell_simple_shoot',relax:'spell_simple_exit'}
for(const [key,name] of Object.entries({jab:'Punch_jab_left_2',cross:'Punch_cross_right_2',hook:'Punch_hook_right_2',collapse:'Death_fall_backwards',head:'Hit_to_the_head',chest:'Hit_to_the_chest',recoil:'Hit_knockback',rise:'Move_get_up_from_the_ground',walk:'Walk_forwards',jump:'Jump_in_the_air',
 guard:'Block_with_the_sword',duck:'Idle_crouching',sprint:'Run_sprint',
 takeoff:'Jump_take_off',land:'Jump_landing',...extra})){
 const file=fs.readFileSync((extra[key]?process.argv[3]:dir)+'/'+name+'.glb')
 const {animations,scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
 const clip=animations[0],mx=new T.AnimationMixer(scene);mx.clipAction(clip).setLoop(T.LoopOnce,1).play()
 const result=[]
 for(let i=0;i<Math.round(clip.duration*30);i++){
  mx.setTime(i/30);scene.updateMatrixWorld(true)
  const pt=name=>scene.getObjectByName(name).getWorldPosition(new T.Vector3()).toArray().map(v=>Math.round(v*1000)/1000)
  const frame=['pelvis','neck_01','Head','upperarm_l','lowerarm_l','hand_l','middle_01_l','upperarm_r','lowerarm_r','hand_r','middle_01_r','thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r'].map(pt)
  result.push(frame)
 }
 data[key]=result
}
// Swap longitudinal and lateral axes so the character faces toward +X.
// Preserve world-space landmarks to allow custom segment lengths and armor clearance.
for(const key of Object.keys(data))data[key]=data[key].map(frame=>frame.map(([x,y,z])=>[z,y,-x]))
fs.writeFileSync('dist/game/motion.js','// CC0 Quaternius / KinemIQ, world-space landmarks at 30 Hz.\nexport default '+JSON.stringify(data)+'\n')
