import CoreLocation
import UIKit
import WebKit
import XCTest
@testable import BothPlates

/// Runs inside the app, against the real page in a real iPhone web view.
@MainActor
final class PageTests: XCTestCase {
    private var web: WKWebView!

    override func setUp() async throws {
        let scene = try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene)
        web = try XCTUnwrap((scene.windows.first?.rootViewController as? WebViewController)?.web)
        try await until("the page is ready") { try await self.yes("return !!document.querySelector('#app')&&typeof renderHome==='function'&&!!localStorage.getItem('gym.profiles')") }
    }

    private func js(_ code: String) async throws -> Any? { try await web.callAsyncJavaScript(code, arguments: [:], in: nil, contentWorld: .page) }
    private func yes(_ code: String) async throws -> Bool { (try await js(code) as? Bool) == true }
    private func until(_ what: String, _ seconds: Double = 25, _ check: () async throws -> Bool) async throws {
        let end = Date().addingTimeInterval(seconds)
        while Date() < end { if (try? await check()) == true { return }; try await Task.sleep(for: .milliseconds(200)) }
        XCTFail("waited too long until \(what)")
    }

    func testThePageStartsCleanly() async throws {
        try await Task.sleep(for: .seconds(4))
        let errors = try await js("return JSON.stringify(window.nErr)") as? String
        XCTAssertEqual(errors, "[]")
        let home = try await js("return document.querySelector('#app').dataset.view") as? String
        XCTAssertEqual(home, "home")
        let runs = try await yes("return !!window.BPApp&&nDevice.home&&location.protocol==='bothplates:'")
        XCTAssertTrue(runs)
    }

    func testEverythingAnIPhoneWebViewCanLeaveOutIsThere() async throws {
        let have = try await js("""
        const gl=document.createElement('canvas').getContext('webgl');
        const db=await new Promise((ok,no)=>{const r=indexedDB.open('probe',1);r.onsuccess=()=>{r.result.close();ok(true)};r.onerror=()=>ok(false)});
        await document.fonts.load('italic 800 20px "Barlow Condensed"');
        const pic=await new Promise(ok=>{const i=new Image;i.onload=()=>ok(i.naturalWidth>0);i.onerror=()=>ok(false);i.src='night-ice/bench.webp'});
        const places=await fetch('cards/places.txt').then(r=>r.ok&&r.text()).then(t=>t.length>1000).catch(()=>false);
        const credits=(await Promise.all(['credits.html','food/zxing-LICENSE.txt','fonts/OFL.txt','map/maplibre-5.24.2/LICENSE.txt'].map(u=>fetch(u).then(r=>r.ok,()=>false)))).every(Boolean);
        const worker=await new Promise(ok=>{try{const w=new Worker(URL.createObjectURL(new Blob(['postMessage(1)'])));w.onmessage=()=>ok(true);w.onerror=()=>ok(false)}catch(e){ok(false)}setTimeout(()=>ok(false),4000)});
        return {secure:isSecureContext,crypto:!!crypto.subtle,camera:!!navigator.mediaDevices?.getUserMedia,gl:!!gl,db,font:document.fonts.check('italic 800 20px "Barlow Condensed"'),pic,places,credits,worker};
        """) as? [String: Any]
        for (name, value) in try XCTUnwrap(have) { XCTAssertEqual(value as? Bool, true, name) }
    }

    /// The streets are drawn by code and a worker from inside the app, with every square fetched by the app itself.
    func testTheStreetsAreDrawnBehindARoute() async throws {
        // The sample log has one run with a route, and route maps off. Turn them on and open that run the way a person does.
        _ = try? await js("const k=Object.keys(localStorage).find(k=>k.endsWith('gl-cardio-set')),v=JSON.parse(localStorage[k]);v.map=true;localStorage[k]=JSON.stringify(v);sessionStorage.setItem('gym.profileReload','1');window.__old=1;location.reload()")
        try await until("the page is back") { try await self.yes("return !window.__old&&!!document.querySelector('#nStart')?.offsetParent") }
        try await until("the run is open") { try await self.yes("""
        const id=Object.keys(localStorage).find(k=>k.includes('gl-map-')).split('gl-map-')[1],row=document.querySelector(`[data-c=detail][data-id="${id}"]`);
        if(document.querySelector('#sheetIn .cv-mapb'))return true;
        (row||document.querySelector('[data-c=allHist]')||document.querySelector('[data-c=open]'))?.click();return false;
        """) }
        try await until("the streets are drawn", 60) { try await self.yes("const b=document.querySelector('#sheetIn .cv-mapb');return !!b?.map&&b.map.areTilesLoaded()&&b.map.queryRenderedFeatures({layers:['minor','mid','main']}).length>5&&!b.querySelector('.cv-osm').hidden") }
        // In the log either way, so a failure says how far it got
        let state = try await js("const b=document.querySelector('#sheetIn .cv-mapb');return JSON.stringify({view:document.querySelector('#app').dataset.view,sheet:!!b,lib:typeof maplibregl,map:!!b?.map,why:b?.why,loaded:b?.map?.loaded(),tiles:b?.map?.areTilesLoaded(),roads:b?.map?.queryRenderedFeatures().length,zoom:b?.map?.getZoom(),gl2:!!document.createElement('canvas').getContext('webgl2'),list:await fetch('tiles/planet').then(r=>r.status,e=>String(e)),errors:window.nErr})") as? String
        print("Test Case route map state \(state ?? "none")")
        let tilted = try await yes("return Math.round(document.querySelector('#sheetIn .cv-mapb').map.getPitch())===55")
        XCTAssertTrue(tilted)
        let shot = XCTAttachment(image: try await web.takeSnapshot(configuration: nil)); shot.name = "route map"; shot.lifetime = .keepAlways; add(shot)
        _ = try await js("const k=Object.keys(localStorage).find(k=>k.endsWith('gl-cardio-set')),v=JSON.parse(localStorage[k]);v.map=false;localStorage[k]=JSON.stringify(v)")
    }

    /// Someone new answers every question, and the video of a first workout is the next thing on the screen, already playing.
    func testTheVideoComesStraightAfterTheQuestions() async throws {
        // Whatever happens here, the tests after this one get the sample person back.
        addTeardownBlock { @MainActor in
            _ = try? await self.js("""
            const was=sessionStorage.getItem('was');if(!was)return;sessionStorage.removeItem('was');
            const all=JSON.parse(localStorage.getItem('gym.profiles')),mine=all.filter(p=>p.name==='Robin').map(p=>p.id);
            for(const k of Object.keys(localStorage))if(mine.some(id=>k.startsWith('p.'+id+'.')))localStorage.removeItem(k);
            localStorage.setItem('gym.profiles',JSON.stringify(all.filter(p=>!mine.includes(p.id))));localStorage.setItem('gym.active',was);
            sessionStorage.setItem('gym.profileReload','1');window.__old=1;setTimeout(()=>location.reload(),50)
            """)
            try? await self.until("the sample person is back") { try await self.yes("return !window.__old&&!!document.querySelector('#nStart')?.offsetParent") }
        }
        _ = try await js("sessionStorage.setItem('was',localStorage.getItem('gym.active'));window.__old=1;startSetup()")
        try await until("the last question") { try await self.yes("""
        const q=s=>document.querySelector(s),put=(s,v)=>{const e=q(s);if(e&&!e.value){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}};
        put('#su-name','Robin');put('#su-age','24');put('#su-ht','172');put('#su-wt','70');
        const next=q('#suNext');if(next.textContent==='Start training')return true;next.click();return false;
        """) }
        _ = try? await js("setTimeout(()=>document.querySelector('#suNext').click(),50)")
        try await until("the video is playing", 40) { try await self.yes("const v=document.querySelector('#tour.fresh video');return !window.__old&&!!v&&v.videoWidth===1080&&!v.paused&&v.currentTime>1") }
        // In the log either way, so a failure says how far it got
        let state = try await js("const t=document.querySelector('#tour'),v=t?.querySelector('video');return JSON.stringify({view:document.querySelector('#app').dataset.view,open:t?.className,at:v?.currentTime,wide:v?.videoWidth,paused:v?.paused,from:v?.src.slice(0,5),error:v?.error?.message,errors:window.nErr})") as? String
        print("Test Case video state \(state ?? "none")")
        let seen = try await js("""
        const t=document.querySelector('#tour'),v=t.querySelector('video'),top=document.elementFromPoint(innerWidth/2,innerHeight*.45);
        return {covers:!!top.closest('#tour'),silent:v.muted,inPlace:!v.webkitDisplayingFullscreen,parts:t.querySelectorAll('.trB i').length===(await fetch('tutorial/steps.json').then(r=>r.json())).chapters.length,skip:t.querySelector('[data-tr=close]').innerText.trim()==='Skip'};
        """) as? [String: Any]
        for (name, value) in try XCTUnwrap(seen) { XCTAssertEqual(value as? Bool, true, name) }
        let shot = XCTAttachment(image: try await web.takeSnapshot(configuration: nil)); shot.name = "tutorial"; shot.lifetime = .keepAlways; add(shot)
        // jumping to another part, then skipping, leaves Today with the card on it
        _ = try await js("document.querySelector('#tour [data-tr=next]').click()")
        try await until("the next part is playing") { try await self.yes("const v=document.querySelector('#tour video');return !v.paused&&v.currentTime>6&&document.querySelector('#trT').textContent==='See the move'") }
        _ = try await js("document.querySelector('#tour [data-tr=close]').click()")
        try await until("Today is there, with the card") { try await self.yes("return !document.querySelector('#tour')&&document.querySelector('#app').dataset.view==='home'&&!!document.querySelector('.tcard')") }
    }

    func testNothingOutsideTheAppCanBeLoaded() async throws {
        let blocked = try await yes("return await fetch('https://example.com/').then(()=>false,()=>true)")
        XCTAssertTrue(blocked)
        let outside = try await yes("return await fetch('../Info.plist').then(r=>!r.ok,()=>true)")
        XCTAssertTrue(outside)
    }

    func testTheSafeAreaReachesThePage() async throws {
        let top = try await js("const d=document.createElement('div');d.style.cssText='position:fixed;height:env(safe-area-inset-top)';document.body.append(d);const h=d.getBoundingClientRect().height;d.remove();return h") as? Double
        XCTAssertGreaterThan(top ?? 0, 15)
        let full = try await js("return innerHeight") as? Double
        XCTAssertEqual(full ?? 0, Double(web.window?.bounds.height ?? 0), accuracy: 1)
    }

    func testTheStartButtonIsClearOfTheBottomBar() async throws {
        // as it is first drawn, with nothing done to nudge it into place
        _ = try? await js("sessionStorage.setItem('gym.profileReload','1');window.__old=1;location.reload()")
        try await until("the page is back") { try await self.yes("return !window.__old&&!!document.querySelector('#nStart')?.offsetParent") }
        try await Task.sleep(for: .seconds(3))
        let gap = try await js("return document.querySelector('#dock').getBoundingClientRect().top-document.querySelector('#nStart').getBoundingClientRect().bottom") as? Double
        XCTAssertGreaterThan(gap ?? -999, 0)
    }

    func testCopyReachesTheRealClipboard() async throws {
        _ = try await js("await navigator.clipboard.writeText('from the page')")
        XCTAssertEqual(UIPasteboard.general.string, "from the page")
        _ = try await js("const c=document.createElement('canvas');c.width=c.height=8;const b=await new Promise(r=>c.toBlob(r,'image/png'));await navigator.clipboard.write([new ClipboardItem({'image/png':b})])")
        XCTAssertNotNil(UIPasteboard.general.data(forPasteboardType: "public.png"))
    }

    /// A backup with photos in it is far too big for one message, so it crosses in pieces.
    func testABigFileCrossesInPieces() async throws {
        let sent = try await js("""
        const url=b=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b)}),all=new Uint8Array(7e6).map((_,i)=>i*7%251),b=new Blob([all]);
        for(let at=0;at<b.size;at+=3e6)if(!(await BPApp.call('part',{name:'big/test.zip',first:!at,data:await url(b.slice(at,at+3e6))})).ok)return 0;
        return all.length;
        """) as? Int
        XCTAssertEqual(sent, 7_000_000)
        let file = FileManager.default.temporaryDirectory.appendingPathComponent("share/big-test.zip"), bytes = try Data(contentsOf: file)
        try FileManager.default.removeItem(at: file)
        XCTAssertEqual(bytes.count, 7_000_000)
        XCTAssertTrue([0, 2_999_999, 3_000_000, 6_999_999].allSatisfy { Int(bytes[$0]) == $0 * 7 % 251 })
    }

    func testALostLogComesBack() async throws {
        _ = try await js("localStorage.setItem('probe',String(Date.now()))")
        try await until("the second copy is written") { Vault().get()?.contains("\"probe\"") == true }
        let before = try await js("return JSON.parse(localStorage['p.preview.gl-sessions']).length") as? Int
        _ = try? await js("sessionStorage.removeItem('bp.vault');for(const k of Object.keys(localStorage))delete localStorage[k];location.reload()")
        try await until("the log is back") { (try await self.js("return JSON.parse(localStorage['p.preview.gl-sessions']||'[]').length") as? Int) == before }
        XCTAssertGreaterThan(before ?? 0, 40)
    }

    func testTheLockScreenDistanceFollowsThePagesRules() {
        var ruler = Ruler(), far = Ruler()
        ruler.cap = 7
        let start = Date()
        func at(_ metres: Double, _ seconds: Double, accuracy: Double = 6) -> CLLocation { CLLocation(coordinate: .init(latitude: -31.95 + metres / 111_195, longitude: 115.86), altitude: 0, horizontalAccuracy: accuracy, verticalAccuracy: 5, timestamp: start.addingTimeInterval(seconds)) }
        for i in 0...300 { ruler.add(at(Double(i) * 3, Double(i))) }
        XCTAssertEqual(ruler.metres, 900, accuracy: 9)
        ruler.add(at(5000, 301))
        XCTAssertEqual(ruler.metres, 900, accuracy: 9, "a jump is not a run")
        for i in 0...60 { far.add(at(Double(i % 2), Double(i))) }
        XCTAssertEqual(far.metres, 0, "standing still goes nowhere")
        far.add(at(400, 90, accuracy: 80))
        XCTAssertEqual(far.metres, 0, "a poor fix is left out")
    }

    func testAHeartRateReadingIsUnderstood() {
        XCTAssertEqual(Heart.beats(in: Data([0b00, 72])), 72)
        XCTAssertEqual(Heart.beats(in: Data([0b01, 0x2C, 0x01])), 300, "the two-byte form")
        XCTAssertEqual(Heart.beats(in: Data([0b110, 140, 9, 9])), 140, "on the skin, with more after it")
        XCTAssertNil(Heart.beats(in: Data([0b100, 140])), "a sensor that isn't touching skin")
        XCTAssertNil(Heart.beats(in: Data([1, 5])))
        XCTAssertNil(Heart.beats(in: Data()))
    }

    func testHeartbeatsReachTheOpenWorkout() async throws {
        _ = try await js("newDraft(0);openWork()")
        try await until("the reading is on the lift and kept with the workout", 40) {
            _ = try await self.js("await BPApp.call('heart.pretend',{bytes:[0,126]})")
            return try await self.yes("return document.querySelector('.nx-hr b')?.textContent==='126'&&JSON.parse(localStorage['p.preview.gl-draft']||'{}').hr?.n>5")
        }
        // leave the log as it was for the other tests
        _ = try? await js("BPApp.tell('heart.off');localStorage.setItem('p.preview.gl-draft','null');sessionStorage.setItem('gym.profileReload','1');window.__old=1;location.reload()")
        try await until("the page is back") { try await self.yes("return !window.__old&&!!document.querySelector('#nStart')?.offsetParent") }
    }

    func testAPhoneWithoutBluetoothSaysSo() async throws {
        #if targetEnvironment(simulator)
        let problem = try await js("return (await BPApp.call('heart.scan')).problem") as? String
        XCTAssertEqual(problem, "none")
        #endif
    }

    func testAStoryPhotoFillsTheScreen() throws {
        let photo = UIGraphicsImageRenderer(size: CGSize(width: 800, height: 600)).image { UIColor.red.setFill(); $0.fill(CGRect(x: 0, y: 0, width: 800, height: 600)) }
        let made = try XCTUnwrap(UIImage(data: try XCTUnwrap(Sharing.fill(photo))))
        XCTAssertEqual(made.size, CGSize(width: 1080, height: 1920))
    }
}
