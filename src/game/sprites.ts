import type { FighterDef } from './data';
const files = import.meta.glob('../assets/sprites/*.asset.json', {eager:true,import:'default'}) as Record<string,{url:string}>;
const generated = import.meta.glob('../assets/generated-sprites/*.png', {eager:true,import:'default'}) as Record<string,string>;
export type Pose = 'idle'|'walk'|'jump'|'strike'|'kick'|'block'|'hit'|'crouch'|'uppercut'|'airpunch'|'airkick'|'victory'|'walk1'|'walk2'|'walk3'|'walk4'|'punchwind'|'punchrecover'|'kickwind'|'kickrecover';
export const ALL_POSES:Pose[]=['idle','walk','jump','strike','kick','block','hit','crouch','uppercut','airpunch','airkick','victory'];
export const WALK_POSES:Pose[]=['walk1','walk2','walk3','walk4'];
export function motionPose(pose:Pose,frame:number,remaining:number,skin:string):Pose {
  if(pose==='walk')return WALK_POSES[Math.floor(frame/6)%4] ?? 'walk1';
  if(skin==='vesper' && pose==='strike')return remaining>12?'punchwind':remaining<6?'punchrecover':'strike';
  if(skin==='vesper' && pose==='kick')return remaining>16?'kickwind':remaining<8?'kickrecover':'kick';
  return pose;
}
export const posesFor = (id:string):Pose[] => [...ALL_POSES,...WALK_POSES,...(id==='vesper'?['punchwind','punchrecover','kickwind','kickrecover'] as Pose[]:[])];
export const SKIN_FILTERS: readonly string[] = ['',
 'hue-rotate(28deg) saturate(1.35) contrast(1.06)',
 'hue-rotate(72deg) saturate(1.25) brightness(.96)',
 'hue-rotate(128deg) saturate(1.3) contrast(1.08)',
 'hue-rotate(178deg) saturate(1.25) brightness(1.04)',
 'hue-rotate(224deg) saturate(1.4) contrast(1.06)',
 'hue-rotate(278deg) saturate(1.35) brightness(.95)',
 'hue-rotate(322deg) saturate(1.45) contrast(1.08)',
 'sepia(.55) hue-rotate(-14deg) saturate(1.65) contrast(1.1)',
 'sepia(.45) hue-rotate(155deg) saturate(1.5) brightness(.96)',
 'saturate(.32) brightness(.84) contrast(1.28)',
 'saturate(.45) brightness(1.16) contrast(1.15)',
 'sepia(.35) hue-rotate(18deg) saturate(1.4) brightness(1.08) contrast(1.08)',
];
export const skinIndex = (f:FighterDef) => f.skinStyle ?? Math.round((f.hue??0)/31);
export const skinClass = (f:FighterDef) => `skin-${skinIndex(f)}`;
export const skinFilter = (f:FighterDef) => SKIN_FILTERS[skinIndex(f)] ?? '';
export const spriteUrl = (id:string,pose:Pose) => generated[`../assets/generated-sprites/${id}-${pose}.png`] ?? files[`../assets/sprites/${id}-${pose}.png.asset.json`]?.url ?? '';
export const fighterSprite = (f:FighterDef,pose:Pose='idle') => spriteUrl(f.skinId ?? f.id,pose);
const cache:Record<string,HTMLImageElement>={};
export function spriteImg(id:string,pose:Pose) {
 const key=`${id}-${pose}`;
 let image=cache[key];
 if(!image){image=new Image(); image.src=spriteUrl(id,pose);cache[key]=image;}
 return image;
}
export async function warmFighter(f:FighterDef) {
  const id=f.skinId??f.id;
  await Promise.all(posesFor(id).map(pose=>spriteImg(id,pose).decode().catch(()=>{})));
}