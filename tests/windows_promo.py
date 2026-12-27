"""Regression tests for the desktop-only Windows product film. Run against production preview."""
import os, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE=os.getenv('PDFTOOLS_TEST_URL','http://127.0.0.1:4185/')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto(BASE)
    promo=page.locator('.windows-promo')
    cta=promo.get_by_role('link',name='Get the Windows App')
    promo.wait_for()
    expect(promo).to_have_attribute("data-running","true")
    assert page.locator('.tool-card').count()==35
    assert cta.get_attribute('href')=='./desktop.html'
    assert cta.is_visible()
    # Every scene shares the 15-second timeline, and the CTA remains accessible.
    scene_ids=['intro','problem','solution','demo','complete']
    for scene, ms in zip(scene_ids,[1000,4800,6700,9800,13200]):
        page.evaluate("""ms=>document.querySelector('.wp-film').getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=ms})""",ms)
        assert float(page.locator('.wp-'+scene).evaluate('el=>getComputedStyle(el).opacity'))>.9,scene
        assert cta.is_visible()
    page.reload()
    expect(promo).to_have_attribute("data-running","true")
    promo.get_by_role('button',name='Pause Windows app animation').click()
    assert promo.get_attribute('data-running')=='false'
    assert page.locator('.wp-film').evaluate("el=>el.getAnimations({subtree:true}).every(a=>a.playState==='paused')")
    promo.get_by_role('button',name='Play Windows app animation').click()
    expect(promo).to_have_attribute("data-running","true")
    head=promo.locator('.wp-head').bounding_box()
    page.mouse.move(head['x']+head['width']/2,head['y']+head['height']/2)
    expect(promo).to_have_attribute("data-wave","true")
    expect(promo).to_have_attribute("data-wave","false")
    page.evaluate('window.scrollTo(0,document.body.scrollHeight)')
    expect(promo).to_have_attribute("data-running","false")
    assert page.locator('.wp-film').evaluate("el=>el.getAnimations({subtree:true}).every(a=>a.playState==='paused')")
    page.evaluate('window.scrollTo(0,0)')
    expect(promo).to_have_attribute("data-running","true")
    # Measure browser animation workload with the film running in view.
    result=page.evaluate("""async ()=>{const gaps=[];let last=performance.now(),start=last;await new Promise(done=>{const frame=t=>{gaps.push(t-last);last=t;if(t-start<2000)requestAnimationFrame(frame);else done()};requestAnimationFrame(frame)});return {frames:gaps.length,meanMs:Math.round(gaps.reduce((a,b)=>a+b,0)/gaps.length),slowFrames:gaps.filter(x=>x>50).length}}""")
    assert result['frames']>=35,result
    print('Browser frame sample:',result,flush=True)
    for width,height in [(1440,768),(1280,800),(1024,768),(900,700),(390,844)]:
        page.set_viewport_size({'width':width,'height':height})
        page.wait_for_timeout(120)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        if width>=1024:
            assert cta.is_visible(),width
            assert page.locator('.landscape h1').bounding_box()['x']+page.locator('.landscape h1').bounding_box()['width']<=promo.bounding_box()['x']+1
        elif width==390:
            promo.scroll_into_view_if_needed()
            expect(promo.locator('.maple-scene')).to_be_visible()
            expect(promo.locator('.wp-film')).to_be_hidden()
            expect(promo).to_have_attribute("data-running","true")
            link=promo.locator('.wp-compact')
            expect(link).to_be_visible()
            assert link.get_attribute('href')=='./desktop.html'
            assert promo.bounding_box()['height']<=60
            promo.get_by_role('button',name='Pause Windows app animation').click()
            expect(promo.locator('.maple-sheet')).to_have_css('animation-play-state','paused')
            promo.get_by_role('button',name='Play Windows app animation').click()
            promo.locator('.wp-watch').click()
            tour=promo.get_by_role('dialog')
            expect(tour.locator('.wp-film')).to_be_visible()
            assert tour.get_by_role('link').get_attribute('href')=='./desktop.html'
            tour.get_by_role('button',name='Pause walkthrough').click()
            expect(promo).to_have_attribute('data-running','false')
            tour.get_by_role('button',name='Play walkthrough').click()
            tour.get_by_role('button',name='Close walkthrough').click()
            expect(tour).to_be_hidden()
            assert page.locator('.landscape').count()==0
            assert page.locator('.m-tile').first.is_visible()
            expect(promo).to_have_attribute('data-running','true')
    page.evaluate('window.scrollTo(0,0)')
    page.set_viewport_size({'width':1440,'height':900})
    page.locator('.wp-film').wait_for()
    page.emulate_media(reduced_motion='reduce')
    expect(promo).to_have_attribute("data-reduced","true")
    assert not promo.locator('.wp-motion-control').is_visible()
    assert float(promo.locator('.wp-complete').evaluate('e=>getComputedStyle(e).opacity'))==1
    assert promo.locator('.wp-film').evaluate("e=>e.getAnimations({subtree:true}).length")==0
    assert cta.is_visible()
    page.emulate_media(reduced_motion='no-preference')
    # Existing download route, downloadable x64 PE and published checksum.
    cta.click()
    page.get_by_role('link',name='Download for Windows',exact=True).wait_for()
    with page.expect_download() as d:
        page.get_by_role('link',name='Download for Windows',exact=True).click()
    data=d.value.path().read_bytes()
    assert data[:2]==b'MZ'
    assert hashlib.sha256(data).hexdigest()==Path('dist/downloads/PDFToolsHub-Windows-x64.exe.sha256').read_text().split()[0]
    assert not errors,errors
    print('PASS desktop film, all scenes, CTA, pause/play, hover, viewport, reduced motion, mobile, installer and hash',flush=True)
    browser.close()
