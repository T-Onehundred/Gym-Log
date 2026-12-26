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
        // Once Apple Health is connected: a watch workout over the last lifting session and a run nobody logged, then says what became of them.
        if args.contains("-watch") {
            out.append("""
            (()=>{const get=k=>JSON.parse(localStorage.getItem('p.preview.'+k)||'null'),set=get('gl-cardio-set');if(set)localStorage.setItem('p.preview.gl-cardio-set',JSON.stringify({...set,map:true}));
            addEventListener('load',()=>{const d=document.createElement('p');d.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;overflow:hidden;font-size:1px;z-index:99;pointer-events:none';
            const call=(t,x)=>BPApp.call(t,x),rest=ms=>new Promise(r=>setTimeout(r,ms)),ours=async()=>(await call('health.ours')).count;
            const go=setInterval(async()=>{if(!get('gl-health')?.in)return;clearInterval(go);
            try{await rest(4000);const s=get('gl-sessions')[0],from=+s.start>0?+s.start:s.ts-s.mins*6e4,end=from+s.mins*6e4,copy={id:String(s.id),type:'traditionalStrengthTraining',start:from,end},run0=new Date(Date.now()-2*864e5).setHours(3,0,0,0);/* inside the three days it looks back */
            await call('health.save',copy);const before=await ours();
            const a=await call('health.pretend',{type:'lift',start:from,end,energy:240,bpm:120}),b=await call('health.pretend',{type:'running',start:run0,end:run0+18e5,energy:300,bpm:150});
            document.dispatchEvent(new Event('visibilitychange'));let w,run;for(let i=0;i<60;i++){await rest(500);w=get('gl-sessions').find(x=>x.id===s.id);run=get('gl-cardio').find(x=>x.src==='health');if(w.hk&&run?.trace)break}
            await rest(2000);const after=await ours();await call('health.save',copy);const again=await ours();
            d.textContent=['watch',a.ok&&b.ok,'copies',before,after,again,'lift',w.hr?.avg,w.kcal,(w.trace||[]).length>5,'run',run?.hr?.avg,(run?.trace||[]).length>5,!!run&&!!localStorage.getItem('p.preview.gl-map-'+run.id)].join(' ')}catch(e){d.textContent='watch failed '+e}/* VoiceOver, and so the test, sees nothing outside an open sheet */document.querySelector('#sheetIn').append(d)},500)})})();
            """)
        }
        return out.map { WKUserScript(source: $0, injectionTime: .atDocumentStart, forMainFrameOnly: true) }
    }

    private static func later(_ code: String) -> String { "addEventListener('load',()=>setTimeout(()=>{\(code)},1200))" }
}
#endif
