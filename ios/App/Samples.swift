#if DEBUG
import WebKit

/// Test builds only. -sample fills an empty app with a made-up log, for screenshots and tests. Release builds leave this file out.
enum Samples {
    static func scripts() -> [WKUserScript] {
        let args = ProcessInfo.processInfo.arguments
        var out: [String] = []
        if args.contains("-fresh") { out.append("try{if(!sessionStorage.getItem('fresh')){localStorage.clear();sessionStorage.setItem('fresh','1')}}catch(e){}") }
        if args.contains("-sample"), let url = Bundle.main.url(forResource: "sample", withExtension: "js"), let code = try? String(contentsOf: url, encoding: .utf8) { out.append(code) }
        if args.contains("-skipstart") { out.append("try{sessionStorage.setItem('gym.profileReload','1')}catch(e){}") }
        // opens one screen, for tests that are about that screen
        if args.contains("-cardio") { out.append(later("show('cardio')")) }
        if args.contains("-health") { out.append(later("show('settings');setTimeout(()=>document.querySelector('#settingsBody [data-c=health]').click(),700)")) }
        return out.map { WKUserScript(source: $0, injectionTime: .atDocumentStart, forMainFrameOnly: true) }
    }

    private static func later(_ code: String) -> String { "addEventListener('load',()=>setTimeout(()=>{\(code)},1200))" }
}
#endif
