"""Check camera-motion shading at non-integer render scales. Run node build.cjs --qa first."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
import sys, io
name=sys.argv[1] if len(sys.argv)>1 else 'check'
errors=[]
def spectrum(data,scale):
 im=np.asarray(Image.open(io.BytesIO(data)),dtype=float)
 h,w,_=im.shape
 # Flat Charles River patch in the middle left; use the median to ignore glints.
 luminance=np.median(im[int(.13*h):int(.43*h),int(.004*w):int(.077*w),1],axis=1)
 t=np.arange(len(luminance))
 f=2*np.pi*t*(1-scale)
 fit=np.linalg.lstsq(np.stack([np.ones_like(t),t,t*t,np.cos(f),np.sin(f)],axis=1),luminance,rcond=None)[0]
 return (np.linalg.norm(fit[-2:]) if scale!=1 else 0),np.std(np.diff(luminance))
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader','--enable-webgl'])
 p=b.new_page(viewport={'width':1860,'height':971},reduced_motion='reduce')
 p.on('console',lambda m:errors.append(m.text[:1000]) if m.type=='error' else None)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('qa.html').resolve().as_uri())
 p.wait_for_selector('#intro',state='detached',timeout=45000)
 p.keyboard.press('h')
 p.evaluate("""()=>{qa.show(3);const r=qa.renderer, old=r.setRenderTarget.bind(r);
 r.setRenderTarget=(target,...a)=>{if(target?.depthTexture)window.dim=[target.width,target.height];old(target,...a)}}""")
 for w,h,yaw,pitch,motion in [(1920,945,1.61,-.762,True),(1920,945,1.61,-.762,False),(1860,971,1.541,-.618,True),(2160,1224,1.58,-.78,True),(1920,1080,1.62,-.85,True),(1680,900,1.59,-.717,True)]:
  p.set_viewport_size({'width':w,'height':h})
  p.wait_for_timeout(170)
  p.evaluate("""([yaw,pitch,m])=>{const q=138.12*Math.cos(pitch);
   qa.pose({x:q*Math.sin(yaw),y:1.29-138.12*Math.sin(pitch),z:36.2+q*Math.cos(yaw),yaw,pitch},m)}""",[yaw,pitch,motion])
  width,height=p.evaluate('dim')
  data=p.screenshot(path=f'{name}-{w}x{h}-{"moving" if motion else "still"}.png')
  amp,noise=spectrum(data,height/h)
  print(f'width {w} source {width}x{height} periodic band amplitude {amp:.3f}, RMS row steps {noise:.3f}',flush=True)
  if motion:
   assert 0<height<h and 0<width<w,(width,height)
   assert amp<1.5,(w,h,amp,noise)
 assert not errors,errors
 b.close()
