#if DEBUG
import WebKit

/// Test builds only. -sample fills an empty app with a made-up log, for screenshots and tests. Release builds leave this file out.
enum Samples {
    static func scripts() -> [WKUserScript] {
        let args = ProcessInfo.processInfo.arguments
        var out: [String] = []
        if args.contains("-fresh") { out.append("try{if(!sessionStorage.getItem('fresh')){localStorage.clear();sessionStorage.setItem('fresh','1')}}catch(e){}") }
        if args.contains("-sample"), let url = Bundle.main.url(forResource: "sample", withExtension: "js"), let code = try? String(contentsOf: url, encoding: .utf8) {
            out.append(code)
            // says which screen is open, so a test can tell a tap that was missed from one that is slow
            out.append("addEventListener('load',()=>{const d=document.createElement('p');d.style.cssText='position:fixed;right:0;top:0;width:2px;height:2px;overflow:hidden;font-size:1px;z-index:99;pointer-events:none';document.body.append(d);setInterval(()=>{const t='screen '+document.querySelector('#app').dataset.view;if(d.textContent!==t)d.textContent=t},200)})")
        }
        if args.contains("-skipstart") { out.append("try{sessionStorage.setItem('gym.profileReload','1')}catch(e){}") }
        // opens one screen, for tests that are about that screen
        if args.contains("-cardio") {
            out.append(later("show('cardio')"))
            // reads the open session out loud, for the test that locks the phone in the middle of one
            out.append("addEventListener('load',()=>{const d=document.createElement('p');d.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;overflow:hidden;font-size:1px;z-index:99;pointer-events:none';document.body.append(d);setInterval(async()=>{try{const w=await BPApp.call('gps.witness'),s=window.BothPlatesHealth.status();d.textContent=s.seconds?`probe ${s.seconds.toFixed(1)} ${s.metres.toFixed(1)} ${w.metres.toFixed(1)}`:''}catch(e){}},500)})")
        }
        if let i = args.firstIndex(of: "-show"), i + 1 < args.count { out.append(later("show('\(args[i + 1])')")) }
        if args.contains("-health") { out.append(later("show('settings');setTimeout(()=>document.querySelector('#settingsBody [data-c=health]').click(),700)")) }
        return out.map { WKUserScript(source: $0, injectionTime: .atDocumentStart, forMainFrameOnly: true) }
    }

    private static func later(_ code: String) -> String { "addEventListener('load',()=>setTimeout(()=>{\(code)},1200))" }
}
#endif
