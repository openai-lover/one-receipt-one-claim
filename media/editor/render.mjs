import { chromium } from 'playwright-core'
import { readConfig, split, stamp, ffmpeg, inspect } from './shared.mjs'
import { qc } from './qc.mjs'
import { writeFileSync, mkdtempSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { dirname, join, resolve, relative } from 'node:path'
import { execFileSync } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { tmpdir } from 'node:os'
const [file,url,audio]=process.argv.slice(2)
if(!file||!url) throw Error('node render.mjs path/to/timeline.json URL [voice.wav]')
const plan=readConfig(file), out=dirname(resolve(file)), {title,actions,captions,duration}=plan
const [width,height]=plan.viewport||[1440,720]
const save=(name,data)=>writeFileSync(join(out,name),data)
const virtual=Number(process.env.REPLAY_HZ||plan.replayHz||0)
const tmp=mkdtempSync(join(resolve(process.env.TAKE_DIR||tmpdir()),'pitch-'))
const run=(args)=>execFileSync(ffmpeg,['-nostdin','-hide_banner','-loglevel','error','-y',...args],{cwd:tmp,stdio:'inherit'})
const limits=(arr,idx)=>(arr[idx-1]||[0])[0]
for(const [i,[t]] of actions.entries()) if(t<limits(actions,i)||t>=duration) throw Error('Action schedule')
const events=[]
const srt=captions.map(([a,b,text],i)=>{
  if(a<(captions[i-1]||[0,0])[1]||a>=b||b>duration||/[{}\\]/.test(text)) throw Error('Caption mismatch '+text)
  const lines=split(text)
  if(lines.some(line=>line.length>42)||text.length/(b-a)>20) console.warn('Caption density:',text)
  events.push('Dialogue: 0,'+stamp(a,2)+','+stamp(b,2)+',Default,,0,0,0,,{\\an5\\pos(960,1018)}'+lines.join('\\N'))
  return String(i+1)+'\n'+stamp(a)+' --> '+stamp(b)+'\n'+lines.join('\n')
})
if(plan.website){
 const closing=events.filter((x,i)=>captions[i][1]>duration-6)
 for(const e of closing)events[events.indexOf(e)]=e.replace('960,1018','960,1001').replace('pos(960,1001)','pos(960,999)'+String.fromCharCode(92)+'fs35')
 events.push('Dialogue: 1,'+stamp(duration-6,2)+','+stamp(duration,2)+',Default,,0,0,0,,{'+String.fromCharCode(92)+'an5'+String.fromCharCode(92)+'pos(960,1060)'+String.fromCharCode(92)+'fs31'+String.fromCharCode(92)+'c&HCCE9AB&}'+plan.website)
}
save('captions.en.srt' ,srt.join('\n\n')+'\n')
save('script.en.md','# '+title+'\n\n'+captions.map(([a,b,s])=>stamp(a).split(',')[0]+'  '+s).join('\n\n')+'\n')
writeFileSync(join(tmp,'captions.ass'),`[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,48,&H00F4FAFC,&HFFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`+events.join('\n')+'\n')
let browser
try {
  const frames=new Map(),frameCount=Math.round(duration*30),performed=[]
  let prior=null
  function frame(t,jpeg) {
    if(prior?.equals(jpeg)) return
    prior=jpeg
    const n=Math.max(0,Math.floor(t*30))
    if(n>=frameCount) return
    const file=n+'.jpg'
    writeFileSync(join(tmp,file),jpeg)
    frames.set(n,file)
  }
  browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
  const version=browser.version()
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:Math.min(1920/width,960/height),locale:'en-US',timezoneId:'UTC'})
  page.setDefaultTimeout(4800)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.name))
  if(virtual){
    const start=Date.now()
    await page.clock.install({time:new Date(start)})
    await page.clock.pauseAt(new Date(start+2000))
  }
  const result=await page.goto(url,{waitUntil:'load',timeout:30000})
  if(result&&!result.ok()) throw Error('Page unavailable '+result.status())
  await page.evaluate(()=>document.fonts.ready)
  if(virtual) await page.clock.runFor(120)
  await delay(plan.settleMs||350)
  if(plan.ready) await page.locator(plan.ready).waitFor({state:'visible'})
  const [trialStart,trialEnd,phrase]=plan.verification
  const trial=await browser.newPage({viewport:{width,height},deviceScaleFactor:Math.min(1920/width,960/height),locale:'en-US',timezoneId:'UTC'})
  trial.on('pageerror',e=>errors.push(e.name))
  await trial.goto(url,{waitUntil:'load',timeout:30000})
  await trial.evaluate(()=>document.fonts.ready)
  const shot=()=>trial.screenshot({type:'jpeg',quality:97})
  const clicks=[],calls=[]
  const click=async (selector,at)=>{
    await trial.locator(selector).click({timeout:5000})
    clicks.push({at,selector})
  }
  trial.on('request',r=>{
    if(r.url().startsWith('https://bsc-testnet-rpc.publicnode.com/') && r.method()==='POST'){
      const raw=r.postDataJSON()
      for(const {method} of (Array.isArray(raw)?raw:[raw]))calls.push(method)
    }
  })
  // Match the paused wrong-invoice state in the main replay, without a timer.
  await click('[data-next]',null)
  await click('[data-next]',null)
  if(await trial.locator('#status').innerText()!=='Wrong invoice')throw Error('Wrong invoice state absent')
  const views={},cuts=plan.cuts
  await trial.locator('[data-claims]').hover()
  views.open=await shot()
  await click('[data-claims]',cuts.saved)
  const dlg=trial.locator('.chain-trial[open]')
  const row=dlg.locator('[role=status]')
  if(await row.getAttribute('data-state')!=='saved')throw Error('No recorded state')
  await trial.evaluate(()=>document.fonts.ready)
  const recorded=await dlg.innerText()
  const fit=await dlg.evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1)
  if(!fit)throw Error('Evidence clipped')
  views.saved=await shot()
  await trial.locator('[data-live]').hover()
  views.verify=await shot()
  const stampUTC=new Date().toISOString()
  const tick=performance.now()
  await click('[data-live]',cuts.pending)
  await row.evaluate(el=>{if(el.dataset.state!=='pending')throw Error('Expected live request')})
  views.pending=await shot()
  await dlg.locator('[data-state=measured],[data-state=incomplete]').waitFor({timeout:55000})
  const elapsed=Math.round(performance.now()-tick)
  const content=await row.innerText()
  if(await row.getAttribute('data-state')!=='measured'||!content.includes(phrase))throw Error(content)
  if(!calls.includes('eth_getTransactionReceipt')||calls.filter(c=>c==='eth_call').length<5)throw Error('Missing BSC RPC reads')
  views.result=await shot()
  const resultText=await dlg.innerText()
  const closeup=(source,top,height)=>{
    const h=2*Math.floor(height/2),w=h*2
    return execFileSync(ffmpeg,['-nostdin','-hide_banner','-loglevel','error','-i','pipe:0','-vf','crop='+w+':'+h+':(iw-ow)/2:'+top+',scale=1920:960:flags=lanczos','-frames:v','1','-q:v','1','-f','image2pipe','-c:v','mjpeg','pipe:1'],{input:source,maxBuffer:4000000})
  }
  const ratio=Math.min(1920/width,960/height)
  const first=await dlg.boundingBox(),rowBox=await row.boundingBox()
  const bottom=Math.min(Math.floor((first.y+first.height)*ratio+12),960)
  const top=Math.max(Math.floor(first.y*ratio)-16,0)
  views.rows=closeup(views.saved,top,522)
  views.confirmed=closeup(views.result,Math.min(960-484,Math.floor(rowBox.y*ratio-242)),484)
  views.transfer=closeup(views.result,bottom-486,486)
  views.returning=views.result
  await click('[data-end]',trialEnd)
  for(let i=0;i<3;i++)await click('[data-next]',null)
  const sdk=trial.locator('button[data-verify-now]')
  await sdk.hover()
  views.sdk=await shot()
  const started=performance.now()
  await click('[data-verify-now]',cuts.browser)
  const box=trial.locator('[data-verify-result][data-state=measured]').filter({hasText:plan.sdk[2]})
  await box.waitFor({state:'visible',timeout:32000})
  const browserMs=Math.round(performance.now()-started), second=await box.innerText()
  if(!second.includes('Changed sibling rejected')||!second.includes('Swapped slots rejected'))throw Error('SDK controls incomplete')
  await trial.evaluate(()=>document.fonts.ready)
  await delay(200)
  views.browser=await shot()
  const sdkBox=await trial.locator('.experiment[open]').boundingBox()
  views.controls=closeup(views.browser,Math.min(960-520,Math.max(0,Math.ceil((sdkBox.y+sdkBox.height)*ratio)-520)),520)
  await click('[data-verify-close]',plan.sdk[1])
  console.log('Measured',content,elapsed,second.slice(0,40),browserMs)
  const snapshot=async t=>{
    if((t>=trialStart&&t<trialEnd)||(t>=plan.sdk[0]&&t<plan.sdk[1])){
      const key=Object.entries(cuts).filter(([,at])=>at<=t).at(-1)[0]
      frame(t,views[key])
    }else frame(t,await page.screenshot({type:'jpeg',quality:96,animations:virtual?'disabled':'allow',timeout:5000}))
  }
  async function act([at,op,target,value]) {
    const element=target?page.locator(target).first():null
    if(op==='click') await element.click({timeout:5500})
    else if(op==='hover') await element.hover()
    else if(op==='fill') await element.fill(value)
    else if(op==='press') await page.keyboard.press(target)
    else if(op==='scroll') await element.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    else if(op==='top') await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
    else if(op==='assert') await element.waitFor({state:'visible'})
    else throw Error('Unexpected action '+op)
    performed.push({at,op,target,completed:virtual?at:Math.round((performance.now()-begin))/1000})
    console.log('Captured',at,op)
  }
  let begin=0
  if(virtual) {
    const instants=new Set([0,...actions.map(a=>a[0]),...(plan.keyframes||[])])
    for(let i=0;i<duration*virtual;i++)instants.add(i/virtual)
    let tick=0
    for(const t of [...instants].sort((a,b)=>a-b)){
      const step=Math.round(t*1000)-tick
      if(step) await page.clock.runFor(step)
      tick+=step
      for(const a of actions.filter(a=>a[0]===t)) await act(a)
      await snapshot(t)
    }
  } else {
    await snapshot(0)
    const cdp=await page.context().newCDPSession(page)
    cdp.on('Page.screencastFrame',ev=>{
      cdp.send('Page.screencastFrameAck',{sessionId:ev.sessionId}).catch(()=>{})
      frame((performance.now()-begin)/1000,Buffer.from(ev.data,'base64'))
    })
    begin=performance.now()
    await cdp.send('Page.startScreencast',{format:'jpeg',quality:96,maxWidth:1920,maxHeight:960,everyNthFrame:1})
    const until=async t=>delay(Math.max(0,Math.round(t*1000-(performance.now()-begin))))
    for(const a of actions){await until(a[0]); await act(a)}
    await until(duration)
    await cdp.send('Page.stopScreencast')
  }
  await browser.close();browser=null
  const entries=[...frames.entries()].sort((a,b)=>a[0]-b[0])
  const meta={version,viewport:[width,height],duration,sourceFrames:entries.length,verification:{start:trialStart,end:trialEnd,measuredClickMs:elapsed,text:content,second,url,stampUTC,recorded,resultText,calls,clicks,sdk:{start:plan.sdk[0],end:plan.sdk[1],measuredClickMs:browserMs,text:second},scope:"Real-clock browser clicks. The BSC result requires the measured state and observed RPC reads. The second test creates fresh local SDK samples. Null cut times denote off-camera preparation. Framing, holds and transitions are edited."},mode:virtual?'Presentation clock for the synthetic invoice replay. A separate real clock captures the network and SDK checks on the same build.':'Live browser screencast',replayHz:virtual,actions:performed,scriptErrors:errors}
  save('capture.json',JSON.stringify(meta,null,2)+'\n')
  if(errors.length) throw Error('Uncaught browser errors '+errors)
  const lines=entries.map(([n,file],i)=>'file '+file+'\nduration '+(((entries[i+1]||[frameCount])[0]-n)/30).toFixed(7))
  writeFileSync(join(tmp,'frames.txt'),lines.join('\n')+'\nfile '+entries.at(-1)[1]+'\n')
  const scale='scale=1920:960:force_original_aspect_ratio=decrease:flags=lanczos,setsar=1,pad=1920:1080:(ow-iw)/2:(960-ih)/2:color=0x101B21'
  const source=entries.filter(([n])=>n<=30*(plan.thumb??duration/2)).at(-1)
  run(['-i',source[1],'-vf',scale.replace('1920:1080:(ow-iw)/2:(960-ih)/2','1920:1080:(ow-iw)/2:(1080-ih)/2'),'-frames:v','1',join(out,'thumbnail.png')])
  if(audio && +inspect(resolve(audio)).format.duration>duration+0.1) throw Error('Voice track too long')
  const path=join(out,'pitch.mp4')
  run(['-f','concat','-safe','0','-i','frames.txt',...(audio?['-i',resolve(audio),'-c:a','aac','-b:a','160k','-af','apad']:['-an']),'-vf','fps=30,'+scale+',ass=captions.ass,format=yuv420p','-t',String(duration),'-c:v','libx264','-threads',String(plan.threads||3),'-crf','16','-preset','veryfast','-movflags','+faststart','-metadata','title='+title,path])
  qc(out,plan)
} finally {
  await browser?.close()
  rmSync(tmp,{recursive:true,force:true})
}
