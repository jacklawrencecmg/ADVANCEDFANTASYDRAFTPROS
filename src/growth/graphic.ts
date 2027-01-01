import {content,type Report} from './report'
export const sizes={Social:[1200,630],Square:[1080,1080],Story:[1080,1920]} as const
export function draw(report:Report,size:keyof typeof sizes) {
  const [w,h]=sizes[size], story=size==='Story'
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  const c=canvas.getContext('2d')
  if(!c)throw Error('Canvas unavailable')
  const {groups,title,subtitle}=content(report)
  const bg=c.createLinearGradient(0,0,w,h)
  bg.addColorStop(0,'#162e66');bg.addColorStop(0.55,'#091733');bg.addColorStop(1,'#10102e')
  c.fillStyle=bg;c.fillRect(0,0,w,h)
  const line=(text:string,x:number,y:number,px:number,color='#f5f9ff',width=w-96)=>{
    c.fillStyle=color;c.font='700 '+px+'px system-ui,sans-serif';c.fillText(text,x,y,width)
  }
  const top=story?170:55
  line('FANTASY DRAFT PROS     /     '+report.date.slice(0,10)+' UTC',48,top,25,'#79deff')
  line(title,48,top+85,66)
  line(report.format,48,top+133,28,'#cedbff')
  const start=top+180,end=h-(story?300:140)
  const width=story?w-96:(w-124)/2
  const height=story?(end-start-28)/2:end-start
  groups.forEach((group,i)=>{
    const x=48+(story?0:i*(width+28)),y=start+(story?i*(height+28):0)
    c.fillStyle='#ffffff10';c.fillRect(x,y,width,height)
    const tint=i?'#c5b0ff':'#79deff'
    c.fillStyle=tint;c.fillRect(x,y,width,5)
    const step=Math.min(story?85:60,(height-28)/group.length)
    if(step<21)throw Error('Use a taller layout to include every row.')
    group.forEach((text,j)=>line(text,x+18,y+12+step*(j+0.8),Math.min(story?37:26,step*.72),j===0?tint:'#f5f9ff',width-36))
  })
  line(subtitle,48,end+60,31)
  line('AFDP model estimates   /   fantasydraftpros.com',48,end+108,25,'#a7c2ec')
  return canvas
}
export async function download(report:Report,size:keyof typeof sizes) {
  const canvas=draw(report,size)
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!blob)throw Error('No image')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download='afdp-'+report.kind+'-'+size+'.png'
  document.body.appendChild(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
