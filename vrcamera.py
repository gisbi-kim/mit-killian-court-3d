from playwright.sync_api import sync_playwright
from pathlib import Path
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1152,'height':812},reduced_motion='reduce')
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:900]) if m.type=='error' else None)
 p.goto(Path('qa.html').resolve().as_uri())
 p.wait_for_selector('#intro',state='detached',timeout=45000)
 p.keyboard.press('h');p.wait_for_timeout(550)
 p.evaluate("qa.pose({x:1.392,y:1.45,z:60.23,pitch:.078,shift:.36,fov:13})")
 p.screenshot(path='visor.png')
 p.evaluate("qa.pose({x:1.392,y:1.49,z:60.56,pitch:.039,shift:.345,fov:21})")
 p.screenshot(path='upper.png')
 p.evaluate("qa.pose({x:3.813,y:1.57,z:58.05,yaw:1.56,pitch:.015,shift:.425,fov:15})")
 p.screenshot(path='vr-side.png')
 p.keyboard.press('p');p.wait_for_timeout(320)
 assert not p.evaluate("(()=>{let v=false;qa.scene.traverseVisible(k=>{if(k.name==='Vision Pro · laminated glass')v=true});return v})()")
 p.keyboard.press('p');p.wait_for_timeout(320)
 assert p.evaluate("(()=>{let v=false;qa.scene.traverseVisible(k=>{if(k.name==='Vision Pro · laminated glass')v=true});return v})()")
 print('Visor follows person visibility',errors)
 assert not errors,errors
 b.close()
