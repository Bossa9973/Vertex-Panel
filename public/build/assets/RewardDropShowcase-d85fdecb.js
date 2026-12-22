var Fo=Object.defineProperty;var Bo=(t,e,o)=>e in t?Fo(t,e,{enumerable:!0,configurable:!0,writable:!0,value:o}):t[e]=o;var V=(t,e,o)=>(Bo(t,typeof e!="symbol"?e+"":e,o),o);import{D as h,d4 as xo,E as $,de as Uo,d1 as zo,d7 as Lo,ae as No,cL as Io,df as Po,cG as Oo,dg as Do,c$ as Ho,r as b,O as Mt,j as xe,bX as qo,dh as Wo,am as jo,bP as Xo,bQ as Go,di as Qt,bV as Yo,d6 as Ko,ao as Jt,dj as Zo,ct as Qo}from"./vendor-react-c9b79ebf.js";import{R as Dt,d as Jo}from"./main-842bdd2b.js";import{m as rt,A as bo,u as Ht,a as eo,b as zt,c as Et}from"./vendor-ui-heavy-8aa5fa93.js";const to="vertex_rewards_sfx_muted",en=["charge","tick","pop","chime_hi","whoosh","impact_low","boom_sub","riser","shimmer","pad_swell","choir_pad","coins_shower","coins_cascade","land","count_tick","count_done","rip","stamp","coin","error","ui_click"];class tn{constructor(){V(this,"ctx",null);V(this,"masterGain",null);V(this,"compressor",null);V(this,"muted",!1);V(this,"buffers",new Map);V(this,"loadingUrls",new Map);V(this,"warnedMissing",new Set);V(this,"lastRateByCue",new Map);V(this,"preloadedDefault",!1);V(this,"lastCountTickMs",0);V(this,"chargeLoop",null);V(this,"ripLoop",null);try{this.muted=typeof window<"u"&&window.localStorage.getItem(to)==="true"}catch{this.muted=!1}typeof window<"u"&&this.bindGestureUnlock()}bindGestureUnlock(){const e=()=>{this.muted||(this.ensureContext(),this.ensureDefaultPreload()),window.removeEventListener("pointerdown",e,!0),window.removeEventListener("keydown",e,!0)};window.addEventListener("pointerdown",e,{capture:!0,passive:!0}),window.addEventListener("keydown",e,{capture:!0,passive:!0})}isMuted(){return this.muted}setMuted(e){this.muted=e,e&&(this.stopChargeHum(),this.stopRipLoop()),this.masterGain&&this.ctx&&this.masterGain.gain.setTargetAtTime(e?0:.5,this.ctx.currentTime,.015);try{typeof window<"u"&&window.localStorage.setItem(to,String(e))}catch{}}toggleMute(){const e=!this.muted;return this.setMuted(e),e}ensureContext(){if(this.muted||typeof window>"u")return null;const e=window.AudioContext||window.webkitAudioContext;return e?(this.ctx||(this.ctx=new e,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=.5,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=20,this.compressor.ratio.value=6,this.compressor.attack.value=.004,this.compressor.release.value=.18,this.masterGain.connect(this.compressor),this.compressor.connect(this.ctx.destination)),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}getOutputNode(){return!this.ensureContext()||!this.masterGain?null:this.masterGain}pickPreferredExt(){try{if(document.createElement("audio").canPlayType('audio/ogg; codecs="vorbis"'))return"ogg"}catch{}return"mp3"}preload(e){if(typeof window>"u")return;const o=Object.entries(e);if(o.length===0)return;(window.requestIdleCallback||(s=>window.setTimeout(s,120)))(()=>{const s=window.AudioContext||window.webkitAudioContext;if(!s)return;if(!this.ctx)try{this.ctx=new s,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=this.muted?0:.5,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=20,this.compressor.ratio.value=6,this.compressor.attack.value=.004,this.compressor.release.value=.18,this.masterGain.connect(this.compressor),this.compressor.connect(this.ctx.destination)}catch{return}const i=this.ctx;o.forEach(([r,l])=>{this.buffers.has(r)||this.loadingUrls.has(r)||(this.loadingUrls.set(r,l),fetch(l).then(f=>{if(!f.ok)throw new Error(`HTTP ${f.status}`);return f.arrayBuffer()}).then(f=>i.decodeAudioData(f.slice(0))).then(f=>{this.buffers.set(r,f)}).catch(()=>{this.warnMissingOnce(r,l)}).finally(()=>{this.loadingUrls.delete(r)}))})})}ensureDefaultPreload(){if(this.preloadedDefault||typeof window>"u")return;this.preloadedDefault=!0;const e=this.pickPreferredExt(),o={};for(const n of en)o[n]=`/sfx/${n}.${e}`;this.preload(o)}warnMissingOnce(e,o){this.warnedMissing.has(e)||(this.warnedMissing.add(e),console.warn(`[soundEngine] SFX sample "${e}" unavailable${o?` (${o})`:""}; falling back to synthesized cue.`))}nextVariedRate(e,o=1,n=.06){if(n<=0)return o;const s=this.lastRateByCue.get(e);let i=o;for(let r=0;r<5;r++){const l=(Math.random()*2-1)*n;if(i=Math.max(.4,Math.min(2.4,o*(1+l))),s===void 0||Math.abs(i-s)>=.025)break}return this.lastRateByCue.set(e,i),i}playSample(e,o={}){const n=this.ensureContext(),s=this.getOutputNode();if(!n||!s)return!1;this.ensureDefaultPreload();const i=this.buffers.get(e);if(!i)return this.loadingUrls.has(e)||this.warnMissingOnce(e),!1;const{gain:r=.75,rate:l=1,pitchVar:f=.06,loop:c=!1,filterFreq:p}=o,v=n.createBufferSource();v.buffer=i,v.loop=c,v.playbackRate.value=this.nextVariedRate(e,l,f);const w=n.createGain();if(w.gain.value=Math.max(.001,Math.min(1.5,r)),p&&p>0){const k=n.createBiquadFilter();k.type="lowpass",k.frequency.value=p,v.connect(k),k.connect(w)}else v.connect(w);return w.connect(s),v.start(n.currentTime),!0}vibrate(e=20){try{typeof navigator<"u"&&typeof navigator.vibrate=="function"&&navigator.vibrate(e)}catch{}}playTick(e=.5){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const s=Math.min(1,Math.max(0,e)),i=.16+s*.44,r=.88+s*.36;if(this.playSample("tick",{gain:i,rate:r,pitchVar:.07}))return;const l=o.currentTime,f=o.createOscillator(),c=o.createGain(),p=(620+s*520)*this.nextVariedRate("synth_tick",1,.06);f.type="triangle",f.frequency.setValueAtTime(p,l),f.frequency.exponentialRampToValueAtTime(220,l+.032),c.gain.setValueAtTime(.035+s*.085,l),c.gain.exponentialRampToValueAtTime(1e-4,l+.04),f.connect(c),c.connect(n),f.start(l),f.stop(l+.045)}playSpinWhoosh(){if(this.playSample("whoosh",{gain:.55,rate:1,pitchVar:.06}))return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,s=e.createOscillator(),i=e.createGain(),r=e.createBiquadFilter();s.type="sawtooth",s.frequency.setValueAtTime(140,n),s.frequency.exponentialRampToValueAtTime(520,n+.32),s.frequency.exponentialRampToValueAtTime(180,n+.65),r.type="lowpass",r.frequency.setValueAtTime(300,n),r.frequency.exponentialRampToValueAtTime(1800,n+.3),r.frequency.exponentialRampToValueAtTime(400,n+.65),i.gain.setValueAtTime(.001,n),i.gain.linearRampToValueAtTime(.09,n+.14),i.gain.exponentialRampToValueAtTime(1e-4,n+.68),s.connect(r),r.connect(i),i.connect(o),s.start(n),s.stop(n+.7)}playNearMiss(){const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,s=e.createOscillator(),i=e.createGain();s.type="sine",s.frequency.setValueAtTime(310,n),s.frequency.exponentialRampToValueAtTime(195,n+.18),i.gain.setValueAtTime(.08,n),i.gain.exponentialRampToValueAtTime(1e-4,n+.2),s.connect(i),i.connect(o),s.start(n),s.stop(n+.22)}startChargeHum(){if(this.chargeLoop)return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;this.ensureDefaultPreload();const n=e.createBiquadFilter();n.type="lowpass",n.frequency.setValueAtTime(300,e.currentTime),n.Q.value=1.6;const s=e.createGain();s.gain.setValueAtTime(.001,e.currentTime),s.gain.linearRampToValueAtTime(.32,e.currentTime+.08),n.connect(s),s.connect(o);const i=this.buffers.get("charge");if(i){const r=e.createBufferSource();r.buffer=i,r.loop=!0,r.playbackRate.setValueAtTime(.8,e.currentTime),r.connect(n),r.start(e.currentTime),this.chargeLoop={source:r,gain:s,filter:n,isSample:!0}}else{const r=e.createOscillator();r.type="sawtooth",r.frequency.setValueAtTime(110,e.currentTime),r.connect(n),r.start(e.currentTime),this.chargeLoop={source:r,gain:s,filter:n,isSample:!1}}}updateChargeHum(e){if(!this.chargeLoop||!this.ctx)return;const o=Math.min(1,Math.max(0,e)),n=this.ctx.currentTime,s=300+Math.pow(o,1.35)*(5500-300),i=.8+o*.8;this.chargeLoop.filter.frequency.setTargetAtTime(s,n,.025),this.chargeLoop.gain.gain.setTargetAtTime(.18+o*.34,n,.025),this.chargeLoop.isSample?this.chargeLoop.source.playbackRate.setTargetAtTime(i,n,.025):this.chargeLoop.source.frequency.setTargetAtTime(110*i,n,.025)}stopChargeHum(){if(!this.chargeLoop)return;const e=this.chargeLoop;this.chargeLoop=null;try{if(this.ctx){const o=this.ctx.currentTime;e.gain.gain.cancelScheduledValues(o),e.gain.gain.setTargetAtTime(1e-4,o,.03),window.setTimeout(()=>{try{e.source.stop(),e.source.disconnect(),e.filter.disconnect(),e.gain.disconnect()}catch{}},120)}else e.source.stop()}catch{}}playChargeTick(e){const o=Math.min(1,Math.max(0,e));if(this.playSample("tick",{gain:.22+o*.32,rate:.85+o*.65,pitchVar:.06}))return;const n=this.ensureContext(),s=this.getOutputNode();if(!n||!s)return;const i=n.currentTime,r=n.createOscillator(),l=n.createGain();r.type="sine";const f=220+o*o*540;r.frequency.setValueAtTime(f,i),r.frequency.exponentialRampToValueAtTime(f*1.12,i+.08),l.gain.setValueAtTime(.025+o*.065,i),l.gain.exponentialRampToValueAtTime(1e-4,i+.095),r.connect(l),l.connect(s),r.start(i),r.stop(i+.1)}playVaultRattle(e){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const s=o.currentTime,i=o.createOscillator(),r=o.createGain();i.type="square";const l=95+e*240;i.frequency.setValueAtTime(l,s),i.frequency.exponentialRampToValueAtTime(l*1.45,s+.05),r.gain.setValueAtTime(.03+e*.05,s),r.gain.exponentialRampToValueAtTime(1e-4,s+.07),i.connect(r),r.connect(n),i.start(s),i.stop(s+.08)}playRiser(){if(this.playSample("riser",{gain:.72,rate:1,pitchVar:.04}))return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,s=e.createOscillator(),i=e.createGain();s.type="sawtooth",s.frequency.setValueAtTime(160,n),s.frequency.exponentialRampToValueAtTime(1400,n+.62),i.gain.setValueAtTime(.005,n),i.gain.linearRampToValueAtTime(.12,n+.56),i.gain.exponentialRampToValueAtTime(1e-4,n+.64),s.connect(i),i.connect(o),s.start(n),s.stop(n+.66)}playVaultBurst(e){let o=!1;if(e==="common")o=this.playSample("pop",{gain:.68,pitchVar:.07});else if(e==="uncommon"||e==="rare"){const v=this.playSample("pop",{gain:.65,pitchVar:.06}),w=this.playSample("chime_hi",{gain:e==="rare"?.62:.48,pitchVar:.05});o=v||w}else if(e==="epic"){const v=this.playSample("impact_low",{gain:.75,pitchVar:.05}),w=this.playSample("whoosh",{gain:.55,pitchVar:.06}),k=this.playSample("chime_hi",{gain:.62,pitchVar:.05}),F=this.playSample("pad_swell",{gain:.52,pitchVar:.04});o=v||w||k||F}else if(e==="legendary"){const v=this.playSample("impact_low",{gain:.85,pitchVar:.05}),w=this.playSample("whoosh",{gain:.58,pitchVar:.06}),k=this.playSample("shimmer",{gain:.68,pitchVar:.05}),F=this.playSample("coins_shower",{gain:.65,pitchVar:.06}),W=this.playSample("choir_pad",{gain:.58,pitchVar:.03});o=v||w||k||F||W}else{const v=this.playSample("boom_sub",{gain:.95,pitchVar:.04}),w=this.playSample("impact_low",{gain:.85,pitchVar:.05}),k=this.playSample("shimmer",{gain:.78,pitchVar:.05}),F=this.playSample("coins_cascade",{gain:.74,pitchVar:.06}),W=this.playSample("choir_pad",{gain:.68,pitchVar:.03});o=v||w||k||F||W}if(o)return;const n=this.ensureContext(),s=this.getOutputNode();if(!n||!s)return;const i=n.currentTime,r=e==="legendary"||e==="mythic"||e==="epic",l=n.createOscillator(),f=n.createGain();l.type="sine",l.frequency.setValueAtTime(r?180:140,i),l.frequency.exponentialRampToValueAtTime(38,i+(r?.55:.28)),f.gain.setValueAtTime(r?.28:.16,i),f.gain.exponentialRampToValueAtTime(1e-4,i+(r?.6:.3)),l.connect(f),f.connect(s),l.start(i),l.stop(i+.62);const c=n.createOscillator(),p=n.createGain();c.type="triangle",c.frequency.setValueAtTime(520,i),c.frequency.exponentialRampToValueAtTime(r?2100:1200,i+.35),p.gain.setValueAtTime(.07,i),p.gain.exponentialRampToValueAtTime(1e-4,i+.38),c.connect(p),p.connect(s),c.start(i),c.stop(i+.4)}playWinFanfare(e){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const s=o.currentTime,i={common:[440,554.37],uncommon:[440,554.37,659.25],rare:[523.25,659.25,783.99,1046.5],epic:[440,554.37,659.25,880,1108.73],legendary:[392,493.88,587.33,783.99,987.77,1174.66],mythic:[261.63,329.63,392,523.25,659.25,783.99,1046.5,1318.51]},r=i[e]||i.common,l=e==="mythic"?.065:e==="legendary"?.075:.06;r.forEach((f,c)=>{const p=o.createOscillator(),v=o.createGain(),w=s+c*l;p.type=e==="mythic"||e==="legendary"?"triangle":"sine",p.frequency.setValueAtTime(f,w),v.gain.setValueAtTime(.001,w),v.gain.linearRampToValueAtTime(e==="mythic"?.14:.1,w+.025),v.gain.exponentialRampToValueAtTime(1e-4,w+(e==="mythic"?.95:.52)),p.connect(v),v.connect(n),p.start(w),p.stop(w+1)}),e==="mythic"?this.vibrate([40,30,60,30,100]):(e==="legendary"||e==="epic")&&this.vibrate([30,20,45])}playCountTick(e){const o=performance.now();if(o-this.lastCountTickMs<45)return;this.lastCountTickMs=o;const n=Math.min(1,Math.max(0,e)),s=.88+n*.48;this.playSample("count_tick",{gain:.38,rate:s,pitchVar:.05})||this.playTick(.4+n*.5)}playCountDone(){this.playSample("count_done",{gain:.55,rate:1,pitchVar:.05})||this.playChargeTick(.95)}playLand(){this.playSample("land",{gain:.62,rate:1,pitchVar:.06})||this.playTick(.25)}playStamp(){this.playSample("stamp",{gain:.72,rate:1,pitchVar:.06})||this.playVaultBurst("common")}playCoin(){this.playSample("coin",{gain:.65,rate:1,pitchVar:.07})||this.playChargeTick(.88)}playError(){this.playSample("error",{gain:.58,rate:1,pitchVar:.05})||this.playNearMiss()}playUiClick(){this.playSample("ui_click",{gain:.42,rate:1,pitchVar:.08})||this.playTick(.75)}startRipLoop(){if(this.ripLoop)return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;this.ensureDefaultPreload();const n=e.createBiquadFilter();n.type="bandpass",n.frequency.setValueAtTime(1600,e.currentTime),n.Q.value=.8;const s=e.createGain();s.gain.setValueAtTime(.001,e.currentTime),s.gain.linearRampToValueAtTime(.35,e.currentTime+.04),n.connect(s),s.connect(o);const i=this.buffers.get("rip");if(i){const r=e.createBufferSource();r.buffer=i,r.loop=!0,r.playbackRate.setValueAtTime(.9,e.currentTime),r.connect(n),r.start(e.currentTime),this.ripLoop={source:r,gain:s,filter:n,isSample:!0}}else{const r=e.createOscillator();r.type="sawtooth",r.frequency.setValueAtTime(180,e.currentTime),r.connect(n),r.start(e.currentTime),this.ripLoop={source:r,gain:s,filter:n,isSample:!1}}}updateRipSpeed(e){if(!this.ripLoop||!this.ctx)return;const o=Math.min(1,Math.max(0,e)),n=this.ctx.currentTime,s=.75+o*1.15;this.ripLoop.gain.gain.setTargetAtTime(.08+o*.42,n,.02),this.ripLoop.isSample?this.ripLoop.source.playbackRate.setTargetAtTime(s,n,.02):this.ripLoop.source.frequency.setTargetAtTime(140+o*220,n,.02)}stopRipLoop(){if(!this.ripLoop)return;const e=this.ripLoop;this.ripLoop=null;try{if(this.ctx){const o=this.ctx.currentTime;e.gain.gain.cancelScheduledValues(o),e.gain.gain.setTargetAtTime(1e-4,o,.025),window.setTimeout(()=>{try{e.source.stop(),e.source.disconnect(),e.filter.disconnect(),e.gain.disconnect()}catch{}},100)}else e.source.stop()}catch{}}}const at=new tn;function vo(t,e=!1){if(e||t==="jackpot"||t==="bolts_8000")return"jackpot";switch(t){case"bolts":return"bolts";case"vps_days":return"vps_days";case"vps_voucher":return"vps_voucher";case"lucky_crate":return"lucky_crate";case"two_x_token":return"two_x_token";case"wheel_recharge":return"wheel_recharge";case"site_slot":return"site_slot";case"vps_nano_pass":return"vps_nano_pass";case"badge":case"badge_2027":return"badge";default:return"lucky_crate"}}const yo={bolts:xo,vps_days:Uo,vps_voucher:zo,lucky_crate:Lo,two_x_token:No,wheel_recharge:Io,site_slot:Po,vps_nano_pass:Oo,jackpot:Do,badge:Ho};function wr(t,e="w-5 h-5",o){const n=vo(t,!!o?.isJackpot);if(n==="bolts")return h("span",{className:`inline-flex items-center justify-center rounded-full border border-current shrink-0 ${e}`,style:{backgroundColor:"rgba(255, 255, 255, 0.08)"},"aria-hidden":"true",children:h(xo,{className:"w-[62%] h-[62%] fill-current",strokeWidth:2.2})});const s=yo[n];return n==="jackpot"?h(s,{className:e,fill:"currentColor","aria-hidden":"true"}):h(s,{className:e,"aria-hidden":"true"})}const _r=({prizeType:t,isJackpot:e=!1,x:o,y:n,rotateDeg:s,size:i,color:r="#FFFFFF",boltCircleBg:l="#FFFFFF",boltIconColor:f="#0A1A3F"})=>{const c=vo(t,e),p=c==="bolts",v=i??(c==="jackpot"?24:p?16:20),w=-v/2,k=yo[c];return $("g",{transform:`translate(${o}, ${n}) rotate(${s})`,children:[p&&h("circle",{cx:"0",cy:"0",r:Math.round(v*.85),fill:l}),h(k,{width:v,height:v,x:w,y:w,stroke:p?f:r,fill:c==="jackpot"?r:p?f:"none",strokeWidth:c==="jackpot"?1.6:2.2})]})},on={common:["#94A3B8","#CBD5E1","#E2E8F0"],uncommon:["#10B981","#34D399","#A7F3D0","#E2E8F0"],rare:["#22D3EE","#38BDF8","#A5F3FC","#8B5CF6"],epic:["#A855F7","#C084FC","#22D3EE","#F0ABFC","#FFFFFF"],legendary:["#F59E0B","#FBBF24","#FDE68A","#FFFFFF","#FB923C"],mythic:["#F43F5E","#FBBF24","#FDE047","#22D3EE","#A855F7","#FFFFFF"]},Sr=({active:t,rarity:e,triggerKey:o})=>{const n=b.useRef(null),s=Dt[e],i=e==="legendary"||e==="mythic",r=e==="mythic";return b.useEffect(()=>{if(!t||typeof window<"u"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;const f=n.current;if(!f)return;const c=f.getContext("2d");if(!c)return;let p=0;const v=()=>{f.width=window.innerWidth*Math.min(window.devicePixelRatio||1,2),f.height=window.innerHeight*Math.min(window.devicePixelRatio||1,2),c.setTransform(Math.min(window.devicePixelRatio||1,2),0,0,Math.min(window.devicePixelRatio||1,2),0,0)};v(),window.addEventListener("resize",v);const w=window.innerWidth,k=window.innerHeight,F=on[e],W=[],H=r?200:i?135:e==="epic"?88:e==="rare"?44:e==="uncommon"?28:18,K=e==="epic"||i,B=(te,ie,ce,U=1)=>{for(let L=0;L<ce;L++){const j=Math.random()*Math.PI*2,q=(2.6+Math.random()*(i?11.5:8.5))*U,he=Math.random(),g=K&&he<=.52;W.push({x:te,y:ie,vx:Math.cos(j)*q,vy:Math.sin(j)*q-(i?4.8:2.2),size:g?6+Math.random()*7:2.6+Math.random()*3.8,color:F[Math.floor(Math.random()*F.length)],alpha:1,decay:(K?.006:.011)+Math.random()*.008,rotation:Math.random()*Math.PI*2,vRot:(Math.random()-.5)*.25,tilt:Math.random()*Math.PI*2,vTilt:.08+Math.random()*.14,shape:g?"ribbon":"spark",gravity:g?.2:.12})}};B(w/2,k*.45,H,r?1.25:1);let T=null;(e==="epic"||i)&&(T=window.setTimeout(()=>{B(w*.12,k*.8,Math.floor(H*.45),1.35),B(w*.88,k*.8,Math.floor(H*.45),1.35)},220));const X=performance.now(),N=te=>{c.clearRect(0,0,w,k);const ie=te-X;if(ie<700){const U=ie/700,L=20+Math.pow(U,.6)*Math.max(w,k)*(i?.52:.32);c.save(),c.beginPath(),c.arc(w/2,k*.45,L,0,Math.PI*2),c.strokeStyle=s.color,c.globalAlpha=(1-U)*(i?.65:.35),c.lineWidth=(1-U)*(r?18:10),c.stroke(),c.restore()}let ce=0;for(const U of W)if(!(U.alpha<=.01)){if(ce++,U.vx*=.985,U.vy+=U.gravity,U.x+=U.vx,U.y+=U.vy,U.rotation+=U.vRot,U.tilt+=U.vTilt,U.alpha-=U.decay,c.save(),c.globalAlpha=Math.max(0,U.alpha),c.translate(U.x,U.y),c.rotate(U.rotation),c.fillStyle=U.color,U.shape==="ribbon"){const L=Math.cos(U.tilt);c.fillRect(-U.size/2,-U.size*.45*L/2,U.size,Math.max(1.5,Math.abs(U.size*.45*L)))}else c.shadowBlur=i?12:6,c.shadowColor=U.color,c.beginPath(),c.arc(0,0,U.size*.55,0,Math.PI*2),c.fill();c.restore()}(ce>0||ie<750)&&(p=requestAnimationFrame(N))};return p=requestAnimationFrame(N),()=>{cancelAnimationFrame(p),T&&window.clearTimeout(T),window.removeEventListener("resize",v)}},[t,e,o,i,r,s.color]),h(bo,{children:t&&$(rt.div,{className:"pointer-events-none fixed inset-0 z-[90] overflow-hidden",initial:{opacity:0},animate:{opacity:1},exit:{opacity:0},transition:{duration:.25},children:[(e==="epic"||i)&&h(rt.div,{className:"absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 w-[140vmax] h-[140vmax] rounded-full",style:{background:r?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.22) 0deg 9deg, transparent 9deg 22deg, rgba(244,63,94,0.18) 22deg 28deg, transparent 28deg 45deg)":e==="legendary"?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.18) 0deg 10deg, transparent 10deg 30deg)":"repeating-conic-gradient(from 0deg, rgba(168,85,247,0.14) 0deg 10deg, transparent 10deg 36deg)",maskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)",WebkitMaskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)"},initial:{rotate:0,scale:.4,opacity:0},animate:{rotate:r?90:45,scale:1.05,opacity:[0,.9,.55]},transition:{duration:4.5,ease:"easeOut"}}),h(rt.div,{className:"absolute inset-0",style:{background:r?"radial-gradient(circle at 50% 45%, rgba(255,255,255,0.85), rgba(251,191,36,0.35) 35%, transparent 72%)":`radial-gradient(circle at 50% 45%, ${s.glow}, transparent 68%)`},initial:{opacity:i?.95:.45},animate:{opacity:0},transition:{duration:i?.65:.35,ease:"easeOut"}}),h("canvas",{ref:n,className:"w-full h-full"})]},`burst-${o}`)})},nn="M466.0 847.5C468.2 847.2 470.5 846.7 472.5 845.8C484.4 840.0 495.5 832.8 507.5 827.3C512.6 825.0 518.1 823.6 523.5 822.3C528.1 821.3 532.8 820.6 537.5 820.3C543.5 820.0 549.5 820.2 555.5 820.7C566.2 821.5 576.8 823.3 587.5 824.3C594.5 825.0 601.5 825.6 608.5 825.6C637.2 825.9 665.8 824.9 694.5 825.3C699.9 825.4 705.2 826.3 710.5 827.3C719.2 829.0 727.7 832.0 736.5 833.3C743.4 834.3 750.5 834.3 757.5 834.3C760.5 834.2 763.5 833.6 766.5 833.0C789.2 828.2 811.9 823.2 834.5 818.0C837.1 817.4 839.6 816.5 842.0 815.5C844.9 814.3 847.9 813.1 850.5 811.3C853.8 808.9 857.0 806.2 859.5 803.0C861.2 800.8 862.1 798.0 862.5 795.3C862.9 792.2 862.3 788.9 861.3 785.9C858.6 778.4 853.3 772.1 849.0 765.5C845.0 759.3 840.3 753.4 837.3 746.7C835.3 742.2 834.0 737.4 833.0 732.5C831.9 727.0 831.5 721.4 831.3 715.8C831.0 708.0 831.8 700.2 831.8 692.5C831.8 686.2 831.5 679.9 830.5 673.7C829.5 667.9 827.9 662.2 825.7 656.8C823.8 652.0 821.2 647.5 818.2 643.3C815.0 638.9 811.3 634.9 807.3 631.3C798.6 623.4 788.1 617.6 777.6 612.4C767.7 607.5 757.3 603.5 747.0 599.6C739.0 596.6 730.9 593.8 723.2 590.2C719.8 588.6 716.5 586.9 713.6 584.6C711.5 582.9 709.4 580.9 708.3 578.5C707.4 576.6 707.2 574.3 707.6 572.2C708.0 569.9 709.1 567.7 710.5 565.9C712.3 563.6 714.7 561.8 717.2 560.4C720.6 558.5 724.4 557.4 728.2 556.8C732.6 556.1 737.2 556.2 741.7 556.7C746.6 557.3 751.4 558.6 756.1 560.2C761.8 562.2 767.2 564.8 772.7 567.3C776.6 569.1 780.6 571.1 784.8 572.0C787.3 572.5 790.0 572.6 792.5 572.0C794.9 571.4 797.1 570.0 798.8 568.2C800.7 566.2 802.0 563.6 802.7 560.9C803.5 557.7 803.4 554.3 802.7 551.0C801.9 547.3 800.3 543.8 798.2 540.6C795.3 536.3 791.6 532.6 787.5 529.4C782.4 525.5 776.7 522.4 770.8 520.0C763.9 517.2 756.6 515.4 749.2 514.4C741.0 513.3 732.6 513.3 724.4 514.2C715.8 515.2 707.3 517.3 699.3 520.6C691.4 523.9 683.9 528.4 677.4 534.0C671.4 539.2 666.3 545.6 662.8 552.7C659.8 558.8 658.2 565.6 657.8 572.4C657.5 578.3 658.3 584.3 660.3 589.9C662.3 595.4 665.6 600.4 669.6 604.6C674.5 609.7 680.4 613.8 686.6 617.2C693.2 620.8 700.2 623.6 707.3 626.0C716.9 629.2 726.8 631.6 736.4 634.7C742.6 636.7 748.8 638.8 754.6 641.9C758.0 643.7 761.3 645.8 764.0 648.6C766.0 650.7 767.6 653.3 768.4 656.1C769.2 658.8 769.2 661.8 768.5 664.5C767.7 667.4 766.0 670.0 763.8 672.0C761.0 674.6 757.5 676.2 753.9 677.2C749.5 678.4 744.8 678.6 740.2 678.3C734.3 677.9 728.5 676.6 722.9 674.8C715.8 672.5 709.0 669.3 702.4 665.8C698.0 663.5 693.6 661.0 688.9 659.4C686.4 658.6 683.7 658.0 681.1 658.4C678.6 658.8 676.2 660.0 674.4 661.8C672.3 663.9 670.9 666.6 670.1 669.4C669.1 672.9 669.0 676.6 669.4 680.2C669.9 684.4 671.2 688.5 673.2 692.2C675.8 697.0 679.5 701.1 683.6 704.6C689.5 709.6 696.4 713.3 703.6 716.1C711.6 719.2 720.0 721.1 728.5 722.0C737.9 723.0 747.5 722.7 756.8 721.0C764.3 719.6 771.6 717.3 778.3 713.6C784.5 710.3 790.1 705.8 794.6 700.4C798.4 695.8 801.4 690.5 803.3 684.8C804.9 679.9 805.6 674.7 805.6 669.6C805.6 666.5 805.4 663.4 805.8 660.3C806.0 658.8 806.4 657.2 807.4 656.1C808.1 655.3 809.1 654.8 810.2 654.8C811.3 654.9 812.3 655.6 813.1 656.4C814.8 658.3 815.7 660.8 816.4 663.2C817.5 667.2 817.9 671.4 818.0 675.5C818.1 680.8 817.4 686.1 816.2 691.3C814.7 697.6 812.4 703.7 809.6 709.6C806.6 715.8 803.0 721.8 799.1 727.5C794.5 734.2 789.4 740.6 783.6 746.4C777.3 752.7 770.3 758.3 762.8 763.1C755.1 768.0 746.7 771.9 738.0 774.8C728.5 778.0 718.6 779.9 708.6 780.8C698.4 781.7 688.1 781.5 677.9 780.4C670.0 779.6 662.2 778.1 654.6 776.0C650.3 774.8 646.0 773.4 641.8 771.7C637.7 770.0 633.6 768.0 630.1 765.2C627.7 763.3 625.6 760.9 624.4 758.1C623.5 756.1 623.2 753.9 623.1 751.7C622.9 747.8 623.4 743.9 623.5 740.0C623.6 735.4 623.1 730.7 621.6 726.4C620.6 723.5 619.0 720.7 616.9 718.5C615.1 716.7 612.7 715.4 610.2 714.9C607.6 714.4 604.8 714.8 602.3 715.7C599.3 716.8 596.6 718.6 594.2 720.7C590.8 723.6 588.0 727.2 585.4 730.9C582.4 735.2 579.8 739.8 576.8 744.1C575.2 746.3 573.4 748.5 571.2 750.1C569.6 751.2 567.7 752.0 565.8 752.0C563.8 752.1 561.8 751.3 560.2 750.1C558.1 748.5 556.6 746.2 555.5 743.8C553.8 740.1 553.0 736.0 552.5 732.0C551.8 726.3 551.8 720.5 551.8 714.8C551.7 654.4 551.9 594.0 551.6 533.6C551.6 504.1 551.6 474.6 551.5 445.1C551.5 423.4 551.6 401.7 551.0 380.0C550.8 372.0 550.4 364.0 549.4 356.1C548.7 350.6 547.6 345.0 545.7 339.8C544.4 336.1 542.6 332.5 540.2 329.4C537.9 326.4 535.0 323.8 531.8 321.7C528.0 319.2 523.8 317.4 519.4 316.2C514.0 314.6 508.4 313.9 502.8 313.6C496.0 313.3 489.1 313.8 482.4 315.0C474.9 316.4 467.5 318.6 460.5 321.9C454.3 324.8 448.3 328.5 443.4 333.3C439.2 337.4 435.8 342.3 433.6 347.7C431.4 353.0 430.6 358.8 430.2 364.5C429.7 372.5 430.0 380.6 430.0 388.6C429.8 458.4 430.2 528.1 429.9 597.9C429.8 628.7 429.5 659.5 429.1 690.3C428.9 703.5 428.6 716.7 427.4 729.9C426.8 736.6 425.9 743.4 424.3 750.0C423.1 754.9 421.4 759.8 418.8 764.1C416.6 767.8 413.6 771.0 410.2 773.6C405.4 777.3 399.9 779.8 394.3 782.0C385.7 785.4 376.6 787.9 368.1 791.6C361.3 794.6 354.6 798.3 349.4 803.6C346.7 806.4 344.4 809.6 343.1 813.2C342.0 816.3 341.6 819.6 342.0 822.8C342.4 826.3 343.7 829.6 345.8 832.3C348.5 835.8 352.3 838.3 356.3 840.1C362.6 843.0 369.4 844.4 376.2 845.3C384.1 846.4 392.0 846.8 400.0 847.1C422.0 847.8 444.0 847.9 466.0 847.5Z",rn="337 309 532 544",Lt={M:{ecc:[0,10,16,26,18,24,16,18,22,22],blocks:[0,1,1,1,2,2,4,4,4,5],bits:0},L:{ecc:[0,7,10,15,20,26,18,20,24,30],blocks:[0,1,1,1,1,1,2,2,2,2],bits:1}};function It(t,e){let o=0;for(let n=7;n>=0;n--)o=o<<1^(o>>>7)*285,o^=(e>>>n&1)*t;return o&255}function an(t){const e=new Array(t).fill(0);e[t-1]=1;let o=1;for(let n=0;n<t;n++){for(let s=0;s<e.length;s++)e[s]=It(e[s],o),s+1<e.length&&(e[s]^=e[s+1]);o=It(o,2)}return e}function sn(t,e){const o=new Array(e.length).fill(0);for(const n of t){const s=n^o.shift();o.push(0),e.forEach((i,r)=>o[r]^=It(i,s))}return o}function oo(t){let e=(16*t+128)*t+64;if(t>=2){const o=Math.floor(t/7)+2;e-=(25*o-10)*o-55,t>=7&&(e-=36)}return e}function cn(t){let e=Array.from(new TextEncoder().encode(t)),o=0,n="M";const s=(g,_)=>12+8*e.length<=(Math.floor(oo(g)/8)-Lt[_].ecc[g]*Lt[_].blocks[g])*8;for(const g of["M","L"]){for(let _=1;_<=6&&!o;_++)s(_,g)&&(o=_,n=g);if(o)break}if(!o)for(o=6,n="L";!s(6,"L");)e=e.slice(0,-1);const i=Lt[n],r=o*4+17,l=Math.floor(oo(o)/8),f=l-i.ecc[o]*i.blocks[o],c=[],p=(g,_)=>{for(let S=_-1;S>=0;S--)c.push(g>>>S&1)};p(4,4),p(e.length,8),e.forEach(g=>p(g,8)),p(0,Math.min(4,f*8-c.length)),p(0,(8-c.length%8)%8);for(let g=236;c.length<f*8;g^=253)p(g,8);const v=[];for(let g=0;g<c.length;g+=8)v.push(c.slice(g,g+8).reduce((_,S)=>_<<1|S,0));const w=i.blocks[o],k=i.ecc[o],F=w-l%w,W=Math.floor(l/w),H=an(k),K=[];for(let g=0,_=0;g<w;g++){const S=v.slice(_,_+W-k+(g<F?0:1));_+=S.length;const oe=sn(S,H);g<F&&S.push(0),K.push(S.concat(oe))}const B=[];for(let g=0;g<K[0].length;g++)K.forEach((_,S)=>(g!==W-k||S>=F)&&B.push(_[g]));const T=Array.from({length:r},()=>new Array(r).fill(!1)),X=Array.from({length:r},()=>new Array(r).fill(!1)),N=(g,_,S)=>{T[_][g]=S,X[_][g]=!0};for(let g=0;g<r;g++)N(6,g,g%2===0),N(g,6,g%2===0);const te=(g,_)=>{for(let S=-4;S<=4;S++)for(let oe=-4;oe<=4;oe++){const G=g+oe,R=_+S,ye=Math.max(Math.abs(oe),Math.abs(S));G>=0&&G<r&&R>=0&&R<r&&N(G,R,ye!==2&&ye!==4)}};if(te(3,3),te(r-4,3),te(3,r-4),o>1){const g=[6,r-7];g.forEach((_,S)=>g.forEach((oe,G)=>{if(!(S===0&&G===0||S===0&&G===1||S===1&&G===0))for(let R=-2;R<=2;R++)for(let ye=-2;ye<=2;ye++)N(_+ye,oe+R,Math.max(Math.abs(ye),Math.abs(R))!==1)}))}const ie=g=>{const _=i.bits<<3|g;let S=_;for(let R=0;R<10;R++)S=S<<1^(S>>>9)*1335;const oe=(_<<10|S)^21522,G=R=>(oe>>>R&1)!==0;for(let R=0;R<=5;R++)N(8,R,G(R));N(8,7,G(6)),N(8,8,G(7)),N(7,8,G(8));for(let R=9;R<15;R++)N(14-R,8,G(R));for(let R=0;R<8;R++)N(r-1-R,8,G(R));for(let R=8;R<15;R++)N(8,r-15+R,G(R));N(8,r-8,!0)};ie(0);let ce=0;for(let g=r-1;g>=1;g-=2){g===6&&(g=5);for(let _=0;_<r;_++)for(let S=0;S<2;S++){const oe=g-S,G=g+1&2?_:r-1-_;!X[G][oe]&&ce<B.length*8&&(T[G][oe]=(B[ce>>>3]>>>7-(ce&7)&1)!==0,ce++)}}const U=[(g,_)=>(g+_)%2===0,(g,_)=>_%2===0,g=>g%3===0,(g,_)=>(g+_)%3===0,(g,_)=>(Math.floor(g/3)+Math.floor(_/2))%2===0,(g,_)=>g*_%2+g*_%3===0,(g,_)=>(g*_%2+g*_%3)%2===0,(g,_)=>((g+_)%2+g*_%3)%2===0],L=g=>{for(let _=0;_<r;_++)for(let S=0;S<r;S++)!X[_][S]&&U[g](S,_)&&(T[_][S]=!T[_][S])},j=()=>{let g=0,_=0;for(let S=0;S<r;S++){let oe=1,G=1;for(let R=0;R<r;R++)T[S][R]&&_++,R>0&&(oe=T[S][R]===T[S][R-1]?oe+1:1,G=T[R][S]===T[R-1][S]?G+1:1,oe===5?g+=3:oe>5&&g++,G===5?g+=3:G>5&&g++),S>0&&R>0&&T[S][R]===T[S-1][R]&&T[S][R]===T[S][R-1]&&T[S][R]===T[S-1][R-1]&&(g+=3)}return g+Math.floor(Math.abs(_*20-r*r*10)/(r*r))*10};let q=0,he=1/0;for(let g=0;g<8;g++){L(g),ie(g);const _=j();_<he&&(he=_,q=g),L(g)}return L(q),ie(q),T}const Pt=1.4,Ot=60,yt=1/240,$t=2600,ln=[[76,0],[77,2.02],[78,5.89],[79,10.04],[80,13.95],[81,15.91],[82,18.24],[83,18.95],[84,20.62],[85,21.5],[93,21.54],[94,24.04],[95,38.26],[96,62.61],[97,78.44],[98,99.99],[99,103.29]];function no(t,e=30){const o=[{at:18/e,grab:!0},{at:19/e,turn:0},{at:20/e,turn:56.94},{at:21/e,turn:116.48,release:1760},{at:74/e,grab:!0}];return ln.forEach(([n,s])=>o.push({at:n/e,turn:n>=94?21.54+(s-21.54)*t:s})),o.push({at:104/e,turn:21.54+(103.29-21.54)*t,release:85}),o}function wo(t,e){return{th:t,w:e,held:!1,grabTh:t,holdTh:t,grabAt:0,turns:null,target:null,restUntil:0,settle:!1,t:0}}function bt(t,e,o){const n=o?360:180,s=o==="back"?180:0,i=(t-s)/n;return(e>25?Math.ceil(i):e<-25?Math.floor(i):Math.round(i))*n+s}function _o(t,e,o){if(t.held){t.th=t.holdTh,t.w=0;return}if(t.target!==null){const l=2*Math.sqrt(110)*.62;t.w+=(-110*(t.th-t.target)-l*t.w)*o,t.th+=t.w*o,Math.abs(t.th-t.target)<.03&&Math.abs(t.w)<1.5&&(t.th=t.target,t.w=0,e.autoSpin&&(t.target=null,t.restUntil=t.t+1.4));return}const n=e.autoSpin&&t.t>=t.restUntil?e.idle:0;let s=(t.w-n)*Math.exp(-e.k1*o);const i=e.k0*o;s=Math.abs(s)<=i?0:s-Math.sign(s)*i,t.w=n+s,t.th+=t.w*o,!e.autoSpin&&t.settle&&Math.abs(t.w)<160&&(t.target=bt(t.th,t.w,e.side),t.settle=!1)}function ro(t,e){const o=t.turns||[];let n=t.grabAt,s=0;for(const i of o){if(i.at>=e){const r=i.at-n;return r<=1e-9?i.turn:s+(i.turn-s)*(e-n)/r}n=i.at,s=i.turn}return s}function So(t,e,o,n){for(let s=0;s<e.length;s++){const i=e[s];if(!(i.at<=o||i.at>n)){if(i.grab){t.held=!0,t.target=null,t.grabTh=t.th,t.holdTh=t.th,t.grabAt=i.at;const r=[];for(let l=s+1;l<e.length&&!(e[l].grab||(typeof e[l].turn=="number"&&r.push(e[l]),typeof e[l].release=="number"));l++);t.turns=r}typeof i.release=="number"&&t.held&&(t.holdTh=t.grabTh+(typeof i.turn=="number"?i.turn:ro(t,i.at)),t.th=t.holdTh,t.held=!1,t.w=i.release,t.turns=null)}}t.held&&t.turns&&(t.holdTh=t.grabTh+ro(t,n))}let Vt=null;function un(){if(Vt)return Vt;const t={idle:42,k1:Pt,k0:Ot,autoSpin:!0,side:null},e=s=>{const i=no(s),r=wo(0,42),l=Math.round(12/yt);for(let f=1;f<=l;f++){const c=f/240;So(r,i,(f-1)/240,c),r.t=c,_o(r,t,yt)}return r.th};let o=.5,n=4;for(let s=0;s<40;s++){const i=(o+n)/2;e(i)<1800?o=i:n=i}return Vt={length:12,steps:no((o+n)/2)},Vt}const fn=[{label:"DATE",value:"FRI DEC 12"},{label:"TIME",value:"7:30 PM GMT+1:00"},{label:"USERNAME",value:"LOUIS.STUDIOS"}],io=["#ecc94a","#f0a862","#f095ba","#e18ada","#b893f2"],ao=1.328,se=2,dt=1.2,dn=3*dt/360,wt=.866,_t=.5,ko=(t,e)=>({left:-(dt*t*wt+4),top:-(dt*t*_t+4),width:t*(1+dt*wt)+12,height:e+dt*t*_t+12});function pn(t,e){const o=ko(t,e),n=o.width*wt+o.height*_t,s=o.left+o.width/2,i=o.top+o.height/2;return(s-n/2*wt)*wt+(i-n/2*_t)*_t}function hn(t){const e=t.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);if(!e){const n=t.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);return n?[+n[1],+n[2],+n[3]]:[255,255,255]}let o=e[1];return o.length===3&&(o=o.split("").map(n=>n+n).join("")),[parseInt(o.slice(0,2),16),parseInt(o.slice(2,4),16),parseInt(o.slice(4,6),16)]}const ft=(t,e)=>{const[o,n,s]=hn(t);return`rgba(${o}, ${n}, ${s}, ${e})`};function mn(t,e){const o=.034*t,n=.057*t,s=t/2,i=se,r=l=>l.toFixed(2);return`M${r(i+o)} ${r(i)}H${r(i+s-n)}A${r(n)} ${r(n)} 0 0 0 ${r(i+s+n)} ${r(i)}H${r(i+t-o)}A${r(o)} ${r(o)} 0 0 1 ${r(i+t)} ${r(i+o)}V${r(i+e-o)}A${r(o)} ${r(o)} 0 0 1 ${r(i+t-o)} ${r(i+e)}H${r(i+s+n)}A${r(n)} ${r(n)} 0 0 0 ${r(i+s-n)} ${r(i+e)}H${r(i+o)}A${r(o)} ${r(o)} 0 0 1 ${r(i)} ${r(i+e-o)}V${r(i+o)}A${r(o)} ${r(o)} 0 0 1 ${r(i+o)} ${r(i)}Z`}function gn(t,e){const[o,n,s,i]=e.split(/[\s,]+/).map(Number),r=60/Math.max(s,i),l=(100-s*r)/2,f=(100-i*r)/2,c=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path transform='translate(${l.toFixed(2)} ${f.toFixed(2)}) scale(${r.toFixed(5)}) translate(${-o} ${-n})' d='${t}' fill='none' stroke='#000' stroke-width='${(4.6/r).toFixed(1)}' stroke-linejoin='round'/></svg>`;return`url("data:image/svg+xml,${encodeURIComponent(c)}")`}const xn=`
.lsp-root{position:relative;overflow:hidden;isolation:isolate;touch-action:pan-y;cursor:grab;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;outline:none}
.lsp-root:active{cursor:grabbing}
.lsp-root:focus-visible .lsp-ring{opacity:1}
.lsp-ring{position:absolute;inset:6px;border-radius:14px;box-shadow:0 0 0 2px var(--lsp-ring);opacity:0;transition:opacity .2s;pointer-events:none}
.lsp-face{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.lsp-face *{box-sizing:border-box}
.lsp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;function bn({fields:t=fn,link:e="https://louisstudios.dev",badge:o="LS",footer:n="louisstudios.dev",serial:s="#0042",markPath:i=nn,markViewBox:r=rn,autoSpin:l=!0,spinSpeed:f=42,friction:c=1,defaultAngle:p=20,side:v,defaultSide:w="front",onSideChange:k,onFlick:F,demo:W=!1,demoScript:H,background:K="#000000",cardColor:B="#fffcff",groundColor:T="#cbc6cb",inkColor:X="#0b0b0c",badgeTextColor:N="#ffffff",lineColor:te="#cfccd2",colors:ie=io,sheen:ce=1,font:U='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',monoFont:L='ui-monospace, "SF Mono", SFMono-Regular, Menlo, "Roboto Mono", Consolas, "Liberation Mono", monospace',ariaLabel:j="Invite pass",className:q,style:he}){const g=b.useRef(null),_=b.useRef(null),S=[b.useRef(null),b.useRef(null)],oe=[b.useRef(null),b.useRef(null)],G=[b.useRef(null),b.useRef(null)],R=[b.useRef(null),b.useRef(null)],ye=b.useRef(null),Te=b.useId().replace(/:/g,""),[ge,ke]=b.useState({w:0,h:0}),[we,Ue]=b.useState(!1),$e=p+((v??w)==="back"?180:0),be=b.useRef(wo($e,l?f:0)),C=b.useRef({params:{idle:f,k1:Pt*c,k0:Ot*c,autoSpin:l,side:v??null},demo:W,script:H||null,demoN:0,userAt:-1e9,side:Math.cos($e*Math.PI/180)>=0?"front":"back",onSideChange:k,onFlick:F,wake:()=>{},reduced:!1,grabX:0,pid:-1,samples:[]}).current;C.params={idle:f,k1:Pt*Math.max(.05,c),k0:Ot*Math.max(.05,c),autoSpin:l&&!we,side:v??null},C.demo=W&&!we,C.script=H||null,C.onSideChange=k,C.onFlick=F,C.reduced=we,b.useLayoutEffect(()=>{const x=g.current;if(!x)return;const m=()=>ke({w:x.clientWidth,h:x.clientHeight});m();const I=new ResizeObserver(m);return I.observe(x),()=>I.disconnect()},[]),b.useEffect(()=>{const x=window.matchMedia?.("(prefers-reduced-motion: reduce)");if(!x)return;const m=()=>Ue(x.matches);return m(),x.addEventListener?.("change",m),()=>x.removeEventListener?.("change",m)},[]);const le=Math.max(0,Math.min(ge.h*.66,ge.w*.78*ao)),A=le/ao,P=Math.max(1.5,A*.006),J=b.useCallback(x=>{const m=_.current;if(!m||!A)return;m.style.transform=`rotateY(${x.toFixed(3)}deg)`;const I=x*Math.PI/180,y=Math.sin(I),D=Math.cos(I)>=0,E=D?0:1,ue=D?-y:y,Fe=.5+.8*ue,u=oe[E].current;u&&(u.style.transform=`translate3d(${((Fe-1.1)*A).toFixed(2)}px,0,0)`);const a=G[E].current;if(a){const Y=dt*A,ee=((((D?.6:.025)-dn*x)*A-pn(A,le))%Y+Y)%Y;a.style.transform=`translate3d(${(ee*wt).toFixed(2)}px,${(ee*_t).toFixed(2)}px,0)`}const M=R[E].current;M&&(M.style.opacity=(Math.min(1,Math.abs(y)*1.15)*.55).toFixed(3),M.style.transform=`scaleX(${ue<0?1:-1})`);const O=D?"front":"back";O!==C.side&&(C.side=O,C.onSideChange?.(O))},[A]);b.useEffect(()=>{const x=g.current;if(!x||!A)return;let m=0,I=-1,y=0,D=!0;const E=be.current,ue=M=>{m=0;const O=M/1e3;for(I<0&&(I=O),y+=Math.min(.1,Math.max(0,O-I)),I=O;y>=yt;){y-=yt;const Q=E.t+yt;if(C.demo&&(E.turns||!E.held&&Q-C.userAt>6)){const ee=C.script||un(),ae=Math.max(1,Math.round(ee.length*240)),ne=C.demoN;C.demoN=ne+1,So(E,ee.steps,ne/240,C.demoN/240),C.demoN>=ae&&(C.demoN=0)}E.t=Q,_o(E,C.params,yt)}if(!E.held&&Math.abs(E.th)>7200){const Q=Math.trunc(E.th/360)*360;E.th-=Q,E.grabTh-=Q,E.holdTh-=Q,E.target!==null&&(E.target-=Q)}J(E.th+(E.held?0:E.w*y));const Y=E.held||E.target!==null||Math.abs(E.w)>.001||C.params.autoSpin||C.demo;D&&Y&&!document.hidden&&(m=requestAnimationFrame(ue))},Fe=()=>{m||!D||document.hidden||(I=-1,m=requestAnimationFrame(ue))};C.wake=Fe,J(E.th),Fe();const u=new IntersectionObserver(([M])=>{D=M.isIntersecting,D?Fe():m&&(cancelAnimationFrame(m),m=0)});u.observe(x);const a=()=>{document.hidden&&m?(cancelAnimationFrame(m),m=0):Fe()};return document.addEventListener("visibilitychange",a),()=>{u.disconnect(),document.removeEventListener("visibilitychange",a),m&&cancelAnimationFrame(m),C.wake=()=>{}}},[A,J]),b.useEffect(()=>{C.wake()},[l,W,we,f,c,C]),b.useEffect(()=>{if(!v)return;const x=be.current;v===C.side&&!x.held||(x.held=!1,x.target=bt(x.th,x.w>=0?100:-100,v),C.wake())},[v,C]),b.useEffect(()=>{if(!we)return;const x=be.current;x.w=0,C.wake()},[we,C]);const d=()=>{C.userAt=be.current.t,C.demoN=0,be.current.held&&be.current.turns&&(be.current.held=!1,be.current.turns=null)},Ke=x=>{if(x.button!==0||C.pid!==-1)return;const m=be.current;d(),C.pid=x.pointerId,C.grabX=x.clientX,m.held=!0,m.turns=null,m.target=null,m.grabTh=m.th,m.holdTh=m.th,C.samples=[{t:performance.now(),th:m.th}];try{x.currentTarget.setPointerCapture(x.pointerId)}catch{}C.wake()},He=x=>{if(x.pointerId!==C.pid)return;const m=be.current,I=200/Math.max(120,A);m.holdTh=m.grabTh+(x.clientX-C.grabX)*I;const y=performance.now();for(C.samples.push({t:y,th:m.holdTh});C.samples.length>2&&y-C.samples[0].t>100;)C.samples.shift();C.userAt=m.t},Ne=x=>{if(x.pointerId!==C.pid)return;C.pid=-1;const m=be.current,I=performance.now(),y=C.samples.filter(E=>I-E.t<=90);let D=0;if(y.length>=2&&I-y[y.length-1].t<60){const E=y[0],ue=y[y.length-1];D=(ue.th-E.th)/Math.max(16,ue.t-E.t)*1e3}D=Math.max(-$t,Math.min($t,D)),m.th=m.holdTh,m.held=!1,m.settle=!0,C.reduced?(m.w=0,m.target=bt(m.th,D,C.params.side)):m.w=D,Math.abs(D)>200&&C.onFlick?.(D),C.userAt=m.t,C.wake()},z=x=>{ye.current&&(ye.current.textContent=x)},pe=x=>{const m=be.current,I=x.key;if(["ArrowLeft","ArrowRight","Enter"," ","Home","End"].includes(I)){if(x.preventDefault(),d(),m.held=!1,I==="ArrowLeft"||I==="ArrowRight"){const y=I==="ArrowRight"?1:-1;if(C.reduced)m.target=bt(m.th+y*100,y,null);else{m.target=null;const D=y*(x.shiftKey?1500:720);m.w=(Math.sign(m.w)===y?m.w:0)+D,m.w=Math.max(-$t,Math.min($t,m.w)),m.settle=!0,C.onFlick?.(m.w)}}else{const y=I==="Home"?"front":I==="End"||C.side==="front"?"back":"front";m.target=bt(m.th+(m.w>=0?1:-1)*.001,m.w>=0?1:-1,y),(I==="Enter"||I===" ")&&(m.target=bt(m.th+(m.w>=0?90:-90),m.w>=0?1:-1,y)),z(y==="front"?"Front of the pass":"Back of the pass")}C.wake()}},Z=b.useMemo(()=>e?cn(e):null,[e]),me=b.useMemo(()=>{if(!Z)return"";let x="";return Z.forEach((m,I)=>m.forEach((y,D)=>y&&(x+=`M${D} ${I}h1v1h-1z`))),x},[Z]),fe=b.useMemo(()=>gn(i,r),[i,r]),ze=A?`path("${mn(A,le)}")`:void 0,ve=ie.length?ie:io,Ve=dt*A,Le=[...ve,...ve.slice(0,-1).reverse()],ht=`repeating-linear-gradient(120deg, ${Le.map((x,m)=>`${x} ${(m/(Le.length-1)*Ve).toFixed(1)}px`).join(", ")})`,Ie=ko(A,le),Ze=Math.max(11,A*.038),Qe=Math.max(14,A*.0725),mt=Math.max(11,A*.04),st=(x,m)=>x-.145*m,gt=[[.105,.1535],[.2726,.3207],[.442,.4925]],xt=x=>({left:-se,top:-se,width:A+se*2,height:le+se*2,clipPath:ze,WebkitClipPath:ze,background:T,transform:`${x?"rotateY(180deg) ":""}translateZ(${(P/2).toFixed(2)}px)`}),Je=x=>$(Mt,{children:[h("div",{style:{position:"absolute",inset:0,WebkitMaskImage:fe,maskImage:fe,WebkitMaskSize:`${(A*.0455).toFixed(2)}px`,maskSize:`${(A*.0455).toFixed(2)}px`,WebkitMaskPosition:`${se}px ${se}px`,maskPosition:`${se}px ${se}px`,overflow:"hidden"},children:h("div",{ref:G[x],style:{position:"absolute",left:se+Ie.left,top:se+Ie.top,width:Ie.width,height:Ie.height,background:ht}})}),h("div",{ref:oe[x],style:{position:"absolute",left:se,top:se+.5*le-le,width:A*2.2,height:le*2,opacity:Math.max(0,Math.min(1,ce)),background:`radial-gradient(${(A*.6).toFixed(1)}px ${(le*.86).toFixed(1)}px at 50% 50%, ${B} 0%, ${B} 58%, ${ft(B,.75)} 72%, ${ft(B,.25)} 88%, ${ft(B,0)} 100%)`}}),h("div",{ref:R[x],style:{position:"absolute",inset:0,opacity:0,background:`linear-gradient(90deg, ${ft(X,0)} 0%, ${ft(X,0)} 30%, ${ft(X,.34)} 100%)`}}),h("div",{style:{position:"absolute",left:se,width:A,top:se+.785*le,height:Math.max(1,A*.0026),background:`repeating-linear-gradient(90deg, ${te} 0 ${(A*.016).toFixed(1)}px, transparent ${(A*.016).toFixed(1)}px ${(A*.027).toFixed(1)}px)`}})]}),Pe=(x,m,I)=>{const[,,y,D]=r.split(/[\s,]+/).map(Number),E=x,ue=x*y/D;return h("svg",{viewBox:r,width:ue,height:E,style:{position:"absolute",left:se+m-ue/2,top:se+I-E/2,overflow:"visible"},"aria-hidden":"true",children:h("path",{d:i,fill:X})})},ct={width:"100%",height:"100%",minHeight:360,background:K,perspective:`${(A*2.98).toFixed(1)}px`,perspectiveOrigin:"50% 50%",["--lsp-ring"]:ft(B,.85),...he},je=`${Te}-hint`;return $("div",{ref:g,className:`lsp-root${q?" "+q:""}`,style:ct,role:"group","aria-roledescription":"invite pass","aria-label":j,"aria-describedby":je,tabIndex:0,onPointerDown:Ke,onPointerMove:He,onPointerUp:Ne,onPointerCancel:Ne,onLostPointerCapture:Ne,onKeyDown:pe,children:[h("style",{children:xn}),A>0&&$("div",{ref:_,style:{position:"absolute",left:"50%",top:"50%",width:A,height:le,marginLeft:-A/2,marginTop:-le/2,transformStyle:"preserve-3d",transform:`rotateY(${be.current.th}deg)`},children:[[-1,1].map(x=>h("div",{"aria-hidden":"true",style:{position:"absolute",left:(A-P)/2,top:.034*A,width:P,height:le-.068*A,background:te,transform:`translateX(${(x*A/2).toFixed(2)}px) rotateY(90deg)`}},x)),$("div",{ref:S[0],className:"lsp-face",style:xt(0),children:[Je(0),t.slice(0,3).map((x,m)=>$(b.Fragment,{children:[h("div",{style:{position:"absolute",left:se+.078*A,top:se+st(gt[m][0]*le,Ze),fontFamily:L,fontSize:Ze,fontWeight:600,letterSpacing:A*.0022,lineHeight:1,whiteSpace:"nowrap",color:X},children:x.label}),h("div",{style:{position:"absolute",left:se+.0765*A,top:se+st(gt[m][1]*le,Qe),fontFamily:L,fontSize:Qe,fontWeight:400,lineHeight:1,whiteSpace:"nowrap",color:X},children:x.value})]},m)),Pe(.13*A,.861*A,.16*le),Z&&h("svg",{viewBox:`0 0 ${Z.length} ${Z.length}`,width:.141*A,height:.141*A,shapeRendering:"crispEdges",style:{position:"absolute",left:se+.0815*A,top:se+.605*le},role:"img","aria-label":`QR code: ${e}`,children:h("path",{d:me,fill:X})}),h("div",{style:{position:"absolute",left:se+.122*A-.0455*A,top:se+.871*le-.0455*A,width:.091*A,height:.091*A,borderRadius:"50%",background:X,color:N,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:U,fontWeight:800,fontSize:Math.max(11,A*.05),letterSpacing:-.04*A*.05},children:o}),h("div",{style:{position:"absolute",left:se+.213*A,top:se+.871*le,transform:"translateY(-50%)",maxWidth:Math.max(0,A*(1-.072-.213-.035)-s.length*.62*Ze),overflow:"hidden",textOverflow:"ellipsis",padding:"0.2em 0",fontFamily:U,fontWeight:600,fontSize:mt,lineHeight:1,whiteSpace:"nowrap",color:X},children:n}),h("div",{style:{position:"absolute",right:se+.072*A,top:se+.866*le,transform:"translateY(-50%)",fontFamily:L,fontWeight:500,fontSize:Ze,lineHeight:1,whiteSpace:"nowrap",color:X},children:s})]}),$("div",{ref:S[1],className:"lsp-face",style:xt(1),"aria-hidden":"true",children:[Je(1),Pe(.32*le,.5*A,.415*le)]})]}),h("span",{className:"lsp-ring","aria-hidden":"true"}),h("span",{id:je,className:"lsp-sr",children:"Drag or use the arrow keys to spin it. Enter turns it over."}),h("span",{ref:ye,className:"lsp-sr","aria-live":"polite"})]})}var vn=`#version 300 es
precision mediump float;

layout(location = 0) in vec4 a_position;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_imageAspectRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

out vec2 v_objectUV;
out vec2 v_objectBoxSize;
out vec2 v_responsiveUV;
out vec2 v_responsiveBoxGivenSize;
out vec2 v_patternUV;
out vec2 v_patternBoxSize;
out vec2 v_imageUV;

vec3 getBoxSize(float boxRatio, vec2 givenBoxSize) {
  vec2 box = vec2(0.);
  // fit = none
  box.x = boxRatio * min(givenBoxSize.x / boxRatio, givenBoxSize.y);
  float noFitBoxWidth = box.x;
  if (u_fit == 1.) { // fit = contain
    box.x = boxRatio * min(u_resolution.x / boxRatio, u_resolution.y);
  } else if (u_fit == 2.) { // fit = cover
    box.x = boxRatio * max(u_resolution.x / boxRatio, u_resolution.y);
  }
  box.y = box.x / boxRatio;
  return vec3(box, noFitBoxWidth);
}

void main() {
  gl_Position = a_position;

  vec2 uv = gl_Position.xy * .5;
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * 3.14159265358979323846 / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);


  // ===================================================

  float fixedRatio = 1.;
  vec2 fixedRatioBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );

  v_objectBoxSize = getBoxSize(fixedRatio, fixedRatioBoxGivenSize).xy;
  vec2 objectWorldScale = u_resolution.xy / v_objectBoxSize;

  v_objectUV = uv;
  v_objectUV *= objectWorldScale;
  v_objectUV += boxOrigin * (objectWorldScale - 1.);
  v_objectUV += graphicOffset;
  v_objectUV /= u_scale;
  v_objectUV = graphicRotation * v_objectUV;

  // ===================================================

  v_responsiveBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  float responsiveRatio = v_responsiveBoxGivenSize.x / v_responsiveBoxGivenSize.y;
  vec2 responsiveBoxSize = getBoxSize(responsiveRatio, v_responsiveBoxGivenSize).xy;
  vec2 responsiveBoxScale = u_resolution.xy / responsiveBoxSize;

  #ifdef ADD_HELPERS
  v_responsiveHelperBox = uv;
  v_responsiveHelperBox *= responsiveBoxScale;
  v_responsiveHelperBox += boxOrigin * (responsiveBoxScale - 1.);
  #endif

  v_responsiveUV = uv;
  v_responsiveUV *= responsiveBoxScale;
  v_responsiveUV += boxOrigin * (responsiveBoxScale - 1.);
  v_responsiveUV += graphicOffset;
  v_responsiveUV /= u_scale;
  v_responsiveUV.x *= responsiveRatio;
  v_responsiveUV = graphicRotation * v_responsiveUV;
  v_responsiveUV.x /= responsiveRatio;

  // ===================================================

  float patternBoxRatio = givenBoxSize.x / givenBoxSize.y;
  vec2 patternBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  patternBoxRatio = patternBoxGivenSize.x / patternBoxGivenSize.y;

  vec3 boxSizeData = getBoxSize(patternBoxRatio, patternBoxGivenSize);
  v_patternBoxSize = boxSizeData.xy;
  float patternBoxNoFitBoxWidth = boxSizeData.z;
  vec2 patternBoxScale = u_resolution.xy / v_patternBoxSize;

  v_patternUV = uv;
  v_patternUV += graphicOffset / patternBoxScale;
  v_patternUV += boxOrigin;
  v_patternUV -= boxOrigin / patternBoxScale;
  v_patternUV *= u_resolution.xy;
  v_patternUV /= u_pixelRatio;
  if (u_fit > 0.) {
    v_patternUV *= (patternBoxNoFitBoxWidth / v_patternBoxSize.x);
  }
  v_patternUV /= u_scale;
  v_patternUV = graphicRotation * v_patternUV;
  v_patternUV += boxOrigin / patternBoxScale;
  v_patternUV -= boxOrigin;
  // x100 is a default multiplier between vertex and fragmant shaders
  // we use it to avoid UV presision issues
  v_patternUV *= .01;

  // ===================================================

  vec2 imageBoxSize;
  if (u_fit == 1.) { // contain
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.) { // cover
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0 / u_imageAspectRatio * u_imageAspectRatio);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;

  v_imageUV = uv;
  v_imageUV *= imageBoxScale;
  v_imageUV += boxOrigin * (imageBoxScale - 1.);
  v_imageUV += graphicOffset;
  v_imageUV /= u_scale;
  v_imageUV.x *= u_imageAspectRatio;
  v_imageUV = graphicRotation * v_imageUV;
  v_imageUV.x /= u_imageAspectRatio;

  v_imageUV += .5;
  v_imageUV.y = 1. - v_imageUV.y;
}`,so=1920*1080*4,yn=class{constructor(t,e,o,n,s=0,i=0,r=2,l=so,f=[]){V(this,"parentElement");V(this,"canvasElement");V(this,"gl");V(this,"program",null);V(this,"uniformLocations",{});V(this,"fragmentShader");V(this,"rafId",null);V(this,"lastRenderTime",0);V(this,"currentFrame",0);V(this,"speed",0);V(this,"currentSpeed",0);V(this,"providedUniforms");V(this,"mipmaps",[]);V(this,"hasBeenDisposed",!1);V(this,"resolutionChanged",!0);V(this,"textures",new Map);V(this,"minPixelRatio");V(this,"maxPixelCount");V(this,"isSafari",Sn());V(this,"uniformCache",{});V(this,"textureUnitMap",new Map);V(this,"initProgram",()=>{const t=wn(this.gl,vn,this.fragmentShader);t&&(this.program=t)});V(this,"setupPositionAttribute",()=>{const t=this.gl.getAttribLocation(this.program,"a_position"),e=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,e);const o=[-1,-1,1,-1,-1,1,-1,1,1,-1,1,1];this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array(o),this.gl.STATIC_DRAW),this.gl.enableVertexAttribArray(t),this.gl.vertexAttribPointer(t,2,this.gl.FLOAT,!1,0,0)});V(this,"setupUniforms",()=>{const t={u_time:this.gl.getUniformLocation(this.program,"u_time"),u_pixelRatio:this.gl.getUniformLocation(this.program,"u_pixelRatio"),u_resolution:this.gl.getUniformLocation(this.program,"u_resolution")};Object.entries(this.providedUniforms).forEach(([e,o])=>{if(t[e]=this.gl.getUniformLocation(this.program,e),o instanceof HTMLImageElement){const n=`${e}AspectRatio`;t[n]=this.gl.getUniformLocation(this.program,n)}}),this.uniformLocations=t});V(this,"renderScale",1);V(this,"parentWidth",0);V(this,"parentHeight",0);V(this,"parentDevicePixelWidth",0);V(this,"parentDevicePixelHeight",0);V(this,"devicePixelsSupported",!1);V(this,"resizeObserver",null);V(this,"setupResizeObserver",()=>{this.resizeObserver=new ResizeObserver(([t])=>{if(t?.borderBoxSize[0]){const e=t.devicePixelContentBoxSize?.[0];e!==void 0&&(this.devicePixelsSupported=!0,this.parentDevicePixelWidth=e.inlineSize,this.parentDevicePixelHeight=e.blockSize),this.parentWidth=t.borderBoxSize[0].inlineSize,this.parentHeight=t.borderBoxSize[0].blockSize}this.handleResize()}),this.resizeObserver.observe(this.parentElement)});V(this,"handleVisualViewportChange",()=>{this.resizeObserver?.disconnect(),this.setupResizeObserver()});V(this,"handleResize",()=>{let t=0,e=0;const o=Math.max(1,window.devicePixelRatio),n=visualViewport?.scale??1;if(this.devicePixelsSupported){const c=Math.max(1,this.minPixelRatio/o);t=this.parentDevicePixelWidth*c*n,e=this.parentDevicePixelHeight*c*n}else{let c=Math.max(o,this.minPixelRatio)*n;if(this.isSafari){const p=kn();c*=Math.max(1,p)}t=Math.round(this.parentWidth)*c,e=Math.round(this.parentHeight)*c}const s=Math.sqrt(this.maxPixelCount)/Math.sqrt(t*e),i=Math.min(1,s),r=Math.round(t*i),l=Math.round(e*i),f=r/Math.round(this.parentWidth);(this.canvasElement.width!==r||this.canvasElement.height!==l||this.renderScale!==f)&&(this.renderScale=f,this.canvasElement.width=r,this.canvasElement.height=l,this.resolutionChanged=!0,this.gl.viewport(0,0,this.gl.canvas.width,this.gl.canvas.height),this.render(performance.now()))});V(this,"render",t=>{if(this.hasBeenDisposed)return;if(this.program===null){console.warn("Tried to render before program or gl was initialized");return}const e=t-this.lastRenderTime;this.lastRenderTime=t,this.currentSpeed!==0&&(this.currentFrame+=e*this.currentSpeed),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.useProgram(this.program),this.gl.uniform1f(this.uniformLocations.u_time,this.currentFrame*.001),this.resolutionChanged&&(this.gl.uniform2f(this.uniformLocations.u_resolution,this.gl.canvas.width,this.gl.canvas.height),this.gl.uniform1f(this.uniformLocations.u_pixelRatio,this.renderScale),this.resolutionChanged=!1),this.gl.drawArrays(this.gl.TRIANGLES,0,6),this.currentSpeed!==0?this.requestRender():this.rafId=null});V(this,"requestRender",()=>{this.rafId!==null&&cancelAnimationFrame(this.rafId),this.rafId=requestAnimationFrame(this.render)});V(this,"setTextureUniform",(t,e)=>{if(!e.complete||e.naturalWidth===0)throw new Error(`Paper Shaders: image for uniform ${t} must be fully loaded`);const o=this.textures.get(t);o&&this.gl.deleteTexture(o),this.textureUnitMap.has(t)||this.textureUnitMap.set(t,this.textureUnitMap.size);const n=this.textureUnitMap.get(t);this.gl.activeTexture(this.gl.TEXTURE0+n);const s=this.gl.createTexture();this.gl.bindTexture(this.gl.TEXTURE_2D,s),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.gl.RGBA,this.gl.UNSIGNED_BYTE,e),this.mipmaps.includes(t)&&(this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR));const i=this.gl.getError();if(i!==this.gl.NO_ERROR||s===null){console.error("Paper Shaders: WebGL error when uploading texture:",i);return}this.textures.set(t,s);const r=this.uniformLocations[t];if(r){this.gl.uniform1i(r,n);const l=`${t}AspectRatio`,f=this.uniformLocations[l];if(f){const c=e.naturalWidth/e.naturalHeight;this.gl.uniform1f(f,c)}}});V(this,"areUniformValuesEqual",(t,e)=>t===e?!0:Array.isArray(t)&&Array.isArray(e)&&t.length===e.length?t.every((o,n)=>this.areUniformValuesEqual(o,e[n])):!1);V(this,"setUniformValues",t=>{this.gl.useProgram(this.program),Object.entries(t).forEach(([e,o])=>{let n=o;if(o instanceof HTMLImageElement&&(n=`${o.src.slice(0,200)}|${o.naturalWidth}x${o.naturalHeight}`),this.areUniformValuesEqual(this.uniformCache[e],n))return;this.uniformCache[e]=n;const s=this.uniformLocations[e];if(!s){console.warn(`Uniform location for ${e} not found`);return}if(o instanceof HTMLImageElement)this.setTextureUniform(e,o);else if(Array.isArray(o)){let i=null,r=null;if(o[0]!==void 0&&Array.isArray(o[0])){const l=o[0].length;if(o.every(f=>f.length===l))i=o.flat(),r=l;else{console.warn(`All child arrays must be the same length for ${e}`);return}}else i=o,r=i.length;switch(r){case 2:this.gl.uniform2fv(s,i);break;case 3:this.gl.uniform3fv(s,i);break;case 4:this.gl.uniform4fv(s,i);break;case 9:this.gl.uniformMatrix3fv(s,!1,i);break;case 16:this.gl.uniformMatrix4fv(s,!1,i);break;default:console.warn(`Unsupported uniform array length: ${r}`)}}else typeof o=="number"?this.gl.uniform1f(s,o):typeof o=="boolean"?this.gl.uniform1i(s,o?1:0):console.warn(`Unsupported uniform type for ${e}: ${typeof o}`)})});V(this,"getCurrentFrame",()=>this.currentFrame);V(this,"setFrame",t=>{this.currentFrame=t,this.lastRenderTime=performance.now(),this.render(performance.now())});V(this,"setSpeed",(t=1)=>{this.speed=t,this.setCurrentSpeed(document.hidden?0:t)});V(this,"setCurrentSpeed",t=>{this.currentSpeed=t,this.rafId===null&&t!==0&&(this.lastRenderTime=performance.now(),this.rafId=requestAnimationFrame(this.render)),this.rafId!==null&&t===0&&(cancelAnimationFrame(this.rafId),this.rafId=null)});V(this,"setMaxPixelCount",(t=so)=>{this.maxPixelCount=t,this.handleResize()});V(this,"setMinPixelRatio",(t=2)=>{this.minPixelRatio=t,this.handleResize()});V(this,"setUniforms",t=>{this.setUniformValues(t),this.providedUniforms={...this.providedUniforms,...t},this.render(performance.now())});V(this,"handleDocumentVisibilityChange",()=>{this.setCurrentSpeed(document.hidden?0:this.speed)});V(this,"dispose",()=>{this.hasBeenDisposed=!0,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.gl&&this.program&&(this.textures.forEach(t=>{this.gl.deleteTexture(t)}),this.textures.clear(),this.gl.deleteProgram(this.program),this.program=null,this.gl.bindBuffer(this.gl.ARRAY_BUFFER,null),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,null),this.gl.bindRenderbuffer(this.gl.RENDERBUFFER,null),this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null),this.gl.getError()),this.resizeObserver&&(this.resizeObserver.disconnect(),this.resizeObserver=null),visualViewport?.removeEventListener("resize",this.handleVisualViewportChange),document.removeEventListener("visibilitychange",this.handleDocumentVisibilityChange),this.uniformLocations={},this.canvasElement.remove(),delete this.parentElement.paperShaderMount});if(t instanceof HTMLElement)this.parentElement=t;else throw new Error("Paper Shaders: parent element must be an HTMLElement");if(!document.querySelector("style[data-paper-shader]")){const v=document.createElement("style");v.innerHTML=_n,v.setAttribute("data-paper-shader",""),document.head.prepend(v)}const c=document.createElement("canvas");this.canvasElement=c,this.parentElement.prepend(c),this.fragmentShader=e,this.providedUniforms=o,this.mipmaps=f,this.currentFrame=i,this.minPixelRatio=r,this.maxPixelCount=l;const p=c.getContext("webgl2",n);if(!p)throw new Error("Paper Shaders: WebGL is not supported in this browser");this.gl=p,this.initProgram(),this.setupPositionAttribute(),this.setupUniforms(),this.setUniformValues(this.providedUniforms),this.setupResizeObserver(),visualViewport?.addEventListener("resize",this.handleVisualViewportChange),this.setSpeed(s),this.parentElement.setAttribute("data-paper-shader",""),this.parentElement.paperShaderMount=this,document.addEventListener("visibilitychange",this.handleDocumentVisibilityChange)}};function co(t,e,o){const n=t.createShader(e);return n?(t.shaderSource(n,o),t.compileShader(n),t.getShaderParameter(n,t.COMPILE_STATUS)?n:(console.error("An error occurred compiling the shaders: "+t.getShaderInfoLog(n)),t.deleteShader(n),null)):null}function wn(t,e,o){const n=t.getShaderPrecisionFormat(t.FRAGMENT_SHADER,t.MEDIUM_FLOAT),s=n?n.precision:null;s&&s<23&&(e=e.replace(/precision\s+(lowp|mediump)\s+float;/g,"precision highp float;"),o=o.replace(/precision\s+(lowp|mediump)\s+float/g,"precision highp float").replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g,"$1 highp $3"));const i=co(t,t.VERTEX_SHADER,e),r=co(t,t.FRAGMENT_SHADER,o);if(!i||!r)return null;const l=t.createProgram();return l?(t.attachShader(l,i),t.attachShader(l,r),t.linkProgram(l),t.getProgramParameter(l,t.LINK_STATUS)?(t.detachShader(l,i),t.detachShader(l,r),t.deleteShader(i),t.deleteShader(r),l):(console.error("Unable to initialize the shader program: "+t.getProgramInfoLog(l)),t.deleteProgram(l),t.deleteShader(i),t.deleteShader(r),null)):null}var _n=`@layer paper-shaders {
  :where([data-paper-shader]) {
    isolation: isolate;
    position: relative;

    & canvas {
      contain: strict;
      display: block;
      position: absolute;
      inset: 0;
      z-index: -1;
      width: 100%;
      height: 100%;
      border-radius: inherit;
      corner-shape: inherit;
    }
  }
}`;function Sn(){const t=navigator.userAgent.toLowerCase();return t.includes("safari")&&!t.includes("chrome")&&!t.includes("android")}function kn(){const t=visualViewport?.scale??1,e=visualViewport?.width??window.innerWidth,o=window.innerWidth-document.documentElement.clientWidth,n=t*e+o,s=outerWidth/n,i=Math.round(100*s);return i%5===0?i/100:i===33?1/3:i===67?2/3:i===133?4/3:s}var Cn={fit:"contain",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},Tn={fit:"none",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},Co={none:0,contain:1,cover:2},To=`
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
`,Mn=`
  float hash11(float p) {
    p = fract(p * 0.3183099) + 0.1;
    p *= p + 19.19;
    return fract(p * p);
  }
`,Mo=`
  float hash21(vec2 p) {
    p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
  }
`,Rn=`
vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
    -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1;
  i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
    + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy),
      dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
`,An=`#version 300 es
precision mediump float;

uniform float u_time;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

uniform float u_pxSize;
uniform vec4 u_colorBack;
uniform vec4 u_colorFront;
uniform float u_shape;
uniform float u_type;

out vec4 fragColor;

${Rn}
${To}
${Mn}
${Mo}

float getSimplexNoise(vec2 uv, float t) {
  float noise = .5 * snoise(uv - vec2(0., .3 * t));
  noise += .5 * snoise(2. * uv + vec2(0., .32 * t));

  return noise;
}

const int bayer2x2[4] = int[4](0, 2, 3, 1);
const int bayer4x4[16] = int[16](
0, 8, 2, 10,
12, 4, 14, 6,
3, 11, 1, 9,
15, 7, 13, 5
);

const int bayer8x8[64] = int[64](
0, 32, 8, 40, 2, 34, 10, 42,
48, 16, 56, 24, 50, 18, 58, 26,
12, 44, 4, 36, 14, 46, 6, 38,
60, 28, 52, 20, 62, 30, 54, 22,
3, 35, 11, 43, 1, 33, 9, 41,
51, 19, 59, 27, 49, 17, 57, 25,
15, 47, 7, 39, 13, 45, 5, 37,
63, 31, 55, 23, 61, 29, 53, 21
);

float getBayerValue(vec2 uv, int size) {
  ivec2 pos = ivec2(fract(uv / float(size)) * float(size));
  int index = pos.y * size + pos.x;

  if (size == 2) {
    return float(bayer2x2[index]) / 4.0;
  } else if (size == 4) {
    return float(bayer4x4[index]) / 16.0;
  } else if (size == 8) {
    return float(bayer8x8[index]) / 64.0;
  }
  return 0.0;
}


void main() {
  float t = .5 * u_time;

  float pxSize = u_pxSize * u_pixelRatio;
  vec2 pxSizeUV = gl_FragCoord.xy - .5 * u_resolution;
  pxSizeUV /= pxSize;
  vec2 canvasPixelizedUV = (floor(pxSizeUV) + .5) * pxSize;
  vec2 normalizedUV = canvasPixelizedUV / u_resolution;

  vec2 ditheringNoiseUV = canvasPixelizedUV;
  vec2 shapeUV = normalizedUV;

  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * PI / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);

  float patternBoxRatio = givenBoxSize.x / givenBoxSize.y;
  vec2 boxSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  
  if (u_shape > 3.5) {
    vec2 objectBoxSize = vec2(0.);
    // fit = none
    objectBoxSize.x = min(boxSize.x, boxSize.y);
    if (u_fit == 1.) { // fit = contain
      objectBoxSize.x = min(u_resolution.x, u_resolution.y);
    } else if (u_fit == 2.) { // fit = cover
      objectBoxSize.x = max(u_resolution.x, u_resolution.y);
    }
    objectBoxSize.y = objectBoxSize.x;
    vec2 objectWorldScale = u_resolution.xy / objectBoxSize;

    shapeUV *= objectWorldScale;
    shapeUV += boxOrigin * (objectWorldScale - 1.);
    shapeUV += vec2(-u_offsetX, u_offsetY);
    shapeUV /= u_scale;
    shapeUV = graphicRotation * shapeUV;
  } else {
    vec2 patternBoxSize = vec2(0.);
    // fit = none
    patternBoxSize.x = patternBoxRatio * min(boxSize.x / patternBoxRatio, boxSize.y);
    float patternWorldNoFitBoxWidth = patternBoxSize.x;
    if (u_fit == 1.) { // fit = contain
      patternBoxSize.x = patternBoxRatio * min(u_resolution.x / patternBoxRatio, u_resolution.y);
    } else if (u_fit == 2.) { // fit = cover
      patternBoxSize.x = patternBoxRatio * max(u_resolution.x / patternBoxRatio, u_resolution.y);
    }
    patternBoxSize.y = patternBoxSize.x / patternBoxRatio;
    vec2 patternWorldScale = u_resolution.xy / patternBoxSize;

    shapeUV += vec2(-u_offsetX, u_offsetY) / patternWorldScale;
    shapeUV += boxOrigin;
    shapeUV -= boxOrigin / patternWorldScale;
    shapeUV *= u_resolution.xy;
    shapeUV /= u_pixelRatio;
    if (u_fit > 0.) {
      shapeUV *= (patternWorldNoFitBoxWidth / patternBoxSize.x);
    }
    shapeUV /= u_scale;
    shapeUV = graphicRotation * shapeUV;
    shapeUV += boxOrigin / patternWorldScale;
    shapeUV -= boxOrigin;
    shapeUV += .5;
  }

  float shape = 0.;
  if (u_shape < 1.5) {
    // Simplex noise
    shapeUV *= .001;

    shape = 0.5 + 0.5 * getSimplexNoise(shapeUV, t);
    shape = smoothstep(0.3, 0.9, shape);

  } else if (u_shape < 2.5) {
    // Warp
    shapeUV *= .003;

    for (float i = 1.0; i < 6.0; i++) {
      shapeUV.x += 0.6 / i * cos(i * 2.5 * shapeUV.y + t);
      shapeUV.y += 0.6 / i * cos(i * 1.5 * shapeUV.x + t);
    }

    shape = .15 / max(0.001, abs(sin(t - shapeUV.y - shapeUV.x)));
    shape = smoothstep(0.02, 1., shape);

  } else if (u_shape < 3.5) {
    // Dots
    shapeUV *= .05;

    float stripeIdx = floor(2. * shapeUV.x / TWO_PI);
    float rand = hash11(stripeIdx * 10.);
    rand = sign(rand - .5) * pow(.1 + abs(rand), .4);
    shape = sin(shapeUV.x) * cos(shapeUV.y - 5. * rand * t);
    shape = pow(abs(shape), 6.);

  } else if (u_shape < 4.5) {
    // Sine wave
    shapeUV *= 4.;

    float wave = cos(.5 * shapeUV.x - 2. * t) * sin(1.5 * shapeUV.x + t) * (.75 + .25 * cos(3. * t));
    shape = 1. - smoothstep(-1., 1., shapeUV.y + wave);

  } else if (u_shape < 5.5) {
    // Ripple

    float dist = length(shapeUV);
    float waves = sin(pow(dist, 1.7) * 7. - 3. * t) * .5 + .5;
    shape = waves;

  } else if (u_shape < 6.5) {
    // Swirl

    float l = length(shapeUV);
    float angle = 6. * atan(shapeUV.y, shapeUV.x) + 4. * t;
    float twist = 1.2;
    float offset = 1. / pow(max(l, 1e-6), twist) + angle / TWO_PI;
    float mid = smoothstep(0., 1., pow(l, twist));
    shape = mix(0., fract(offset), mid);

  } else {
    // Sphere
    shapeUV *= 2.;

    float d = 1. - pow(length(shapeUV), 2.);
    vec3 pos = vec3(shapeUV, sqrt(max(0., d)));
    vec3 lightPos = normalize(vec3(cos(1.5 * t), .8, sin(1.25 * t)));
    shape = .5 + .5 * dot(lightPos, pos);
    shape *= step(0., d);
  }


  int type = int(floor(u_type));
  float dithering = 0.0;

  switch (type) {
    case 1: {
      dithering = step(hash21(ditheringNoiseUV), shape);
    } break;
    case 2:
    dithering = getBayerValue(pxSizeUV, 2);
    break;
    case 3:
    dithering = getBayerValue(pxSizeUV, 4);
    break;
    default :
    dithering = getBayerValue(pxSizeUV, 8);
    break;
  }

  dithering -= .5;
  float res = step(.5, shape + dithering);

  vec3 fgColor = u_colorFront.rgb * u_colorFront.a;
  float fgOpacity = u_colorFront.a;
  vec3 bgColor = u_colorBack.rgb * u_colorBack.a;
  float bgOpacity = u_colorBack.a;

  vec3 color = fgColor * res;
  float opacity = fgOpacity * res;

  color += bgColor * (1. - opacity);
  opacity += bgOpacity * (1. - opacity);

  fragColor = vec4(color, opacity);
}
`,En={simplex:1,warp:2,dots:3,wave:4,ripple:5,swirl:6,sphere:7},Ro={random:1,"2x2":2,"4x4":3,"8x8":4},$n=`#version 300 es
precision mediump float;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;

uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

uniform vec4 u_colorFront;
uniform vec4 u_colorBack;
uniform vec4 u_colorHighlight;

uniform sampler2D u_image;
uniform float u_imageAspectRatio;

uniform float u_type;
uniform float u_pxSize;
uniform bool u_originalColors;
uniform bool u_inverted;
uniform float u_colorSteps;

out vec4 fragColor;


${Mo}
${To}

float getUvFrame(vec2 uv, vec2 pad) {
  float aa = 0.0001;

  float left   = smoothstep(-pad.x, -pad.x + aa, uv.x);
  float right  = smoothstep(1.0 + pad.x, 1.0 + pad.x - aa, uv.x);
  float bottom = smoothstep(-pad.y, -pad.y + aa, uv.y);
  float top    = smoothstep(1.0 + pad.y, 1.0 + pad.y - aa, uv.y);

  return left * right * bottom * top;
}

vec2 getImageUV(vec2 uv) {
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  float r = u_rotation * PI / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);

  vec2 imageBoxSize;
  if (u_fit == 1.) { // contain
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.) { // cover
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0 / u_imageAspectRatio * u_imageAspectRatio);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;

  vec2 imageUV = uv;
  imageUV *= imageBoxScale;
  imageUV += boxOrigin * (imageBoxScale - 1.);
  imageUV += graphicOffset;
  imageUV /= u_scale;
  imageUV.x *= u_imageAspectRatio;
  imageUV = graphicRotation * imageUV;
  imageUV.x /= u_imageAspectRatio;

  imageUV += .5;
  imageUV.y = 1. - imageUV.y;

  return imageUV;
}

const int bayer2x2[4] = int[4](0, 2, 3, 1);
const int bayer4x4[16] = int[16](
0, 8, 2, 10,
12, 4, 14, 6,
3, 11, 1, 9,
15, 7, 13, 5
);

const int bayer8x8[64] = int[64](
0, 32, 8, 40, 2, 34, 10, 42,
48, 16, 56, 24, 50, 18, 58, 26,
12, 44, 4, 36, 14, 46, 6, 38,
60, 28, 52, 20, 62, 30, 54, 22,
3, 35, 11, 43, 1, 33, 9, 41,
51, 19, 59, 27, 49, 17, 57, 25,
15, 47, 7, 39, 13, 45, 5, 37,
63, 31, 55, 23, 61, 29, 53, 21
);

float getBayerValue(vec2 uv, int size) {
  ivec2 pos = ivec2(fract(uv / float(size)) * float(size));
  int index = pos.y * size + pos.x;

  if (size == 2) {
    return float(bayer2x2[index]) / 4.0;
  } else if (size == 4) {
    return float(bayer4x4[index]) / 16.0;
  } else if (size == 8) {
    return float(bayer8x8[index]) / 64.0;
  }
  return 0.0;
}


void main() {

  float pxSize = u_pxSize * u_pixelRatio;
  vec2 pxSizeUV = gl_FragCoord.xy - .5 * u_resolution;
  pxSizeUV /= pxSize;
  vec2 canvasPixelizedUV = (floor(pxSizeUV) + .5) * pxSize;
  vec2 normalizedUV = canvasPixelizedUV / u_resolution;

  vec2 imageUV = getImageUV(normalizedUV);
  vec2 ditheringNoiseUV = canvasPixelizedUV;
  vec4 image = texture(u_image, imageUV);
  float frame = getUvFrame(imageUV, pxSize / u_resolution);

  int type = int(floor(u_type));
  float dithering = 0.0;

  float lum = dot(vec3(.2126, .7152, .0722), image.rgb);
  lum = u_inverted ? (1. - lum) : lum;

  switch (type) {
    case 1: {
      dithering = step(hash21(ditheringNoiseUV), lum);
    } break;
    case 2:
    dithering = getBayerValue(pxSizeUV, 2);
    break;
    case 3:
    dithering = getBayerValue(pxSizeUV, 4);
    break;
    default :
    dithering = getBayerValue(pxSizeUV, 8);
    break;
  }

  float colorSteps = max(floor(u_colorSteps), 1.);
  vec3 color = vec3(0.0);
  float opacity = 1.;

  dithering -= .5;
  float brightness = clamp(lum + dithering / colorSteps, 0.0, 1.0);
  brightness = mix(0.0, brightness, frame);
  brightness = mix(0.0, brightness, image.a);
  float quantLum = floor(brightness * colorSteps + 0.5) / colorSteps;
  quantLum = mix(0.0, quantLum, frame);

  if (u_originalColors == true) {
    vec3 normColor = image.rgb / max(lum, 0.001);
    color = normColor * quantLum;

    float quantAlpha = floor(image.a * colorSteps + 0.5) / colorSteps;
    opacity = mix(quantLum, 1., quantAlpha);
  } else {
    vec3 fgColor = u_colorFront.rgb * u_colorFront.a;
    float fgOpacity = u_colorFront.a;
    vec3 bgColor = u_colorBack.rgb * u_colorBack.a;
    float bgOpacity = u_colorBack.a;
    vec3 hlColor = u_colorHighlight.rgb * u_colorHighlight.a;
    float hlOpacity = u_colorHighlight.a;

    fgColor = mix(fgColor, hlColor, step(1.02 - .02 * u_colorSteps, brightness));
    fgOpacity = mix(fgOpacity, hlOpacity, step(1.02 - .02 * u_colorSteps, brightness));

    color = fgColor * quantLum;
    opacity = fgOpacity * quantLum;
    color += bgColor * (1.0 - opacity);
    opacity += bgOpacity * (1.0 - opacity);
  }

  fragColor = vec4(color, opacity);
}
`;function Rt(t){if(Array.isArray(t))return t.length===4?t:t.length===3?[...t,1]:Nt;if(typeof t!="string")return Nt;let e,o,n,s=1;if(t.startsWith("#"))[e,o,n,s]=Vn(t);else if(t.startsWith("rgb"))[e,o,n,s]=Fn(t);else if(t.startsWith("hsl"))[e,o,n,s]=Un(Bn(t));else return console.error("Unsupported color format",t),Nt;return[Ft(e,0,1),Ft(o,0,1),Ft(n,0,1),Ft(s,0,1)]}function Vn(t){t=t.replace(/^#/,""),t.length===3&&(t=t.split("").map(i=>i+i).join("")),t.length===6&&(t=t+"ff");const e=parseInt(t.slice(0,2),16)/255,o=parseInt(t.slice(2,4),16)/255,n=parseInt(t.slice(4,6),16)/255,s=parseInt(t.slice(6,8),16)/255;return[e,o,n,s]}function Fn(t){const e=t.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\s*\)$/i);return e?[parseInt(e[1]??"0")/255,parseInt(e[2]??"0")/255,parseInt(e[3]??"0")/255,e[4]===void 0?1:parseFloat(e[4])]:[0,0,0,1]}function Bn(t){const e=t.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([0-9.]+))?\s*\)$/i);return e?[parseInt(e[1]??"0"),parseInt(e[2]??"0"),parseInt(e[3]??"0"),e[4]===void 0?1:parseFloat(e[4])]:[0,0,0,1]}function Un(t){const[e,o,n,s]=t,i=e/360,r=o/100,l=n/100;let f,c,p;if(o===0)f=c=p=l;else{const v=(F,W,H)=>(H<0&&(H+=1),H>1&&(H-=1),H<.16666666666666666?F+(W-F)*6*H:H<.5?W:H<.6666666666666666?F+(W-F)*(.6666666666666666-H)*6:F),w=l<.5?l*(1+r):l+r-l*r,k=2*l-w;f=v(k,w,i+1/3),c=v(k,w,i),p=v(k,w,i-1/3)}return[f,c,p,s]}var Ft=(t,e,o)=>Math.min(Math.max(t,e),o),Nt=[0,0,0,1];function zn(){if(typeof window>"u"){console.warn("Paper Shaders: can’t create an image on the server");return}const t=new Image;return t.src=Ln,t}var Ln="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";function Nn(t){const e=b.useRef(void 0),o=b.useCallback(n=>{const s=t.map(i=>{if(i!=null){if(typeof i=="function"){const r=i,l=r(n);return typeof l=="function"?l:()=>{r(null)}}return i.current=n,()=>{i.current=null}}});return()=>{s.forEach(i=>i?.())}},t);return b.useMemo(()=>t.every(n=>n==null)?null:n=>{e.current&&(e.current(),e.current=void 0),n!=null&&(e.current=o(n))},t)}function lo(t){if(t.naturalWidth<1024&&t.naturalHeight<1024){if(t.naturalWidth<1||t.naturalHeight<1)return;const e=t.naturalWidth/t.naturalHeight;t.width=Math.round(e>1?1024*e:1024),t.height=Math.round(e>1?1024:1024/e)}}async function uo(t){const e={},o=[],n=i=>{try{return i.startsWith("/")||new URL(i),!0}catch{return!1}},s=i=>{try{return i.startsWith("/")?!1:new URL(i,window.location.origin).origin!==window.location.origin}catch{return!1}};return Object.entries(t).forEach(([i,r])=>{if(typeof r=="string"){if(!r){e[i]=zn();return}if(!n(r)){console.warn(`Uniform "${i}" has invalid URL "${r}". Skipping image loading.`);return}const l=new Promise((f,c)=>{const p=new Image;s(r)&&(p.crossOrigin="anonymous"),p.onload=()=>{lo(p),e[i]=p,f()},p.onerror=()=>{console.error(`Could not set uniforms. Failed to load image at ${r}`),c()},p.src=r});o.push(l)}else r instanceof HTMLImageElement&&lo(r),e[i]=r}),await Promise.all(o),e}var qt=b.forwardRef(function({fragmentShader:e,uniforms:o,webGlContextAttributes:n,speed:s=0,frame:i=0,width:r,height:l,minPixelRatio:f,maxPixelCount:c,mipmaps:p,style:v,fallbackBack:w,fallbackFront:k,...F},W){const[H,K]=b.useState(!1),[B,T]=b.useState(!1),X=b.useRef(null),N=b.useRef(null),te=b.useRef(n);b.useEffect(()=>{let L=!1;return(async()=>{try{const q=await uo(o);if(L||!X.current||N.current)return;N.current=new yn(X.current,e,q,te.current,s,i,f,c,p),K(!0)}catch{L||T(!0)}})(),()=>{L=!0,N.current?.dispose(),N.current=null}},[e]),b.useEffect(()=>{let L=!1;return(async()=>{const q=await uo(o);L||N.current?.setUniforms(q)})(),()=>{L=!0}},[o,H]),b.useEffect(()=>{N.current?.setSpeed(s)},[s,H]),b.useEffect(()=>{N.current?.setMaxPixelCount(c)},[c,H]),b.useEffect(()=>{N.current?.setMinPixelRatio(f)},[f,H]),b.useEffect(()=>{N.current?.setFrame(i)},[i,H]);const ie=Nn([X,W]),ce=r!==void 0||l!==void 0?{width:typeof r=="string"&&isNaN(+r)===!1?+r:r,height:typeof l=="string"&&isNaN(+l)===!1?+l:l,...v}:v,U=B?{backgroundColor:w||"#1e3a8a",backgroundImage:`radial-gradient(circle at 28% 22%, ${k||"#93c5fd"}66 0%, transparent 56%), radial-gradient(circle at 78% 76%, ${k||"#93c5fd"}44 0%, transparent 58%), radial-gradient(${k||"#ffffff"}33 1px, transparent 1px)`,backgroundSize:"100% 100%, 100% 100%, 6px 6px",...ce}:ce;return xe.jsx("div",{ref:ie,"data-webgl-fallback":B?"true":void 0,style:U,...F})});qt.displayName="ShaderMount";function In(t,e){for(const o in t){if(o==="colors"){const n=Array.isArray(t.colors),s=Array.isArray(e.colors);if(!n||!s){if(Object.is(t.colors,e.colors)===!1)return!1;continue}if(t.colors?.length!==e.colors?.length||!t.colors?.every((i,r)=>i===e.colors?.[r]))return!1;continue}if(Object.is(t[o],e[o])===!1)return!1}return!0}var Re={name:"Default",params:{...Tn,speed:1,frame:0,scale:.6,colorBack:"#000000",colorFront:"#00b2ff",shape:"sphere",type:"4x4",size:2}},Ao=b.memo(function({speed:e=Re.params.speed,frame:o=Re.params.frame,colorBack:n=Re.params.colorBack,colorFront:s=Re.params.colorFront,shape:i=Re.params.shape,type:r=Re.params.type,pxSize:l,size:f=l===void 0?Re.params.size:l,fit:c=Re.params.fit,scale:p=Re.params.scale,rotation:v=Re.params.rotation,originX:w=Re.params.originX,originY:k=Re.params.originY,offsetX:F=Re.params.offsetX,offsetY:W=Re.params.offsetY,worldWidth:H=Re.params.worldWidth,worldHeight:K=Re.params.worldHeight,...B}){const T={u_colorBack:Rt(n),u_colorFront:Rt(s),u_shape:En[i],u_type:Ro[r],u_pxSize:f,u_fit:Co[c],u_scale:p,u_rotation:v,u_offsetX:F,u_offsetY:W,u_originX:w,u_originY:k,u_worldWidth:H,u_worldHeight:K};return xe.jsx(qt,{...B,speed:e,frame:o,fragmentShader:An,uniforms:T,fallbackBack:n,fallbackFront:s})}),Se={name:"Default",params:{...Cn,fit:"cover",speed:0,frame:0,colorFront:"#94ffaf",colorBack:"#000c38",colorHighlight:"#eaff94",type:"8x8",size:2,colorSteps:2,originalColors:!1,inverted:!1}},Pn=b.memo(function({speed:e=Se.params.speed,frame:o=Se.params.frame,colorFront:n=Se.params.colorFront,colorBack:s=Se.params.colorBack,colorHighlight:i=Se.params.colorHighlight,image:r="",type:l=Se.params.type,colorSteps:f=Se.params.colorSteps,originalColors:c=Se.params.originalColors,inverted:p=Se.params.inverted,pxSize:v,size:w=v===void 0?Se.params.size:v,fit:k=Se.params.fit,scale:F=Se.params.scale,rotation:W=Se.params.rotation,originX:H=Se.params.originX,originY:K=Se.params.originY,offsetX:B=Se.params.offsetX,offsetY:T=Se.params.offsetY,worldWidth:X=Se.params.worldWidth,worldHeight:N=Se.params.worldHeight,...te}){const ie={u_image:r,u_colorFront:Rt(n),u_colorBack:Rt(s),u_colorHighlight:Rt(i),u_type:Ro[l],u_pxSize:w,u_colorSteps:f,u_originalColors:c,u_inverted:p,u_fit:Co[k],u_rotation:W,u_scale:F,u_offsetX:B,u_offsetY:T,u_originX:H,u_originY:K,u_worldWidth:X,u_worldHeight:N};return xe.jsx(qt,{...te,speed:e,frame:o,fragmentShader:$n,uniforms:ie})},In),Ae=741,pt={aspect:741/425,cornerRadius:25/Ae,notchRadius:21/Ae,perforation:562/Ae},Ee={padding:57/Ae,labelTop:58/Ae,labelSize:19.72/Ae,labelLead:28/Ae,labelTracking:.016,nameTop:185/Ae,nameSize:64.79/Ae,nameLead:65/Ae,nameTracking:-.01,footerTop:348/Ae,footerSize:19.72/Ae,footerTracking:.016,stubSize:67.61/Ae,stubTracking:0,stubOpacity:.88,watermarkSize:144/Ae,watermarkOpacity:.6,watermarkColor:"#ffdcbe",inkColor:"#5a3520"},Ct={engine:"generative",colorBack:"#ef671c",colorFront:"#ffc691",colorHighlight:"#fe9046",shape:"warp",type:"random",size:.5,colorSteps:4,originalColors:!0,scale:1,rotation:0,offsetX:0,offsetY:0,speed:.4},Tt={centreX:.62,centreY:.3,radius:.58,midStop:.45,colorLight:"#ffc691",colorMid:"#fe9046",colorDark:"#ef671c"};function Eo(t,e,o=pt){const n=o.cornerRadius*t,s=o.notchRadius*t,i=o.perforation*t;return[`M ${n} 0`,`L ${i-s} 0`,`A ${s} ${s} 0 0 0 ${i+s} 0`,`L ${t-n} 0`,`A ${n} ${n} 0 0 0 ${t} ${n}`,`L ${t} ${e-n}`,`A ${n} ${n} 0 0 0 ${t-n} ${e}`,`L ${i+s} ${e}`,`A ${s} ${s} 0 0 0 ${i-s} ${e}`,`L ${n} ${e}`,`A ${n} ${n} 0 0 0 0 ${e-n}`,`L 0 ${n}`,`A ${n} ${n} 0 0 0 ${n} 0`,"Z"].join(" ")}function On(t,e=3){const o=t.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=[];for(const s of o.split(" "))n.length<e?n.push(s):n[n.length-1]=`${n[n.length-1]} ${s}`;return n}function Dn(t,e){if(t.length===0)return 1;const{availableWidth:o,availableHeight:n,fontSize:s,lineHeight:i,tracking:r}=e;if(s<=0||o<=0)return 1;const l=Math.max(...t.map(p=>p.length)),f=(.6+r)*s,c=t.length*i;return Math.max(.05,Math.min(1,f>0?o/(l*f):1,c>0&&n>0?n/c:1))}var fo="(prefers-reduced-motion: reduce)";function $o(){return b.useSyncExternalStore(t=>{const e=window.matchMedia(fo);return e.addEventListener("change",t),()=>e.removeEventListener("change",t)},()=>window.matchMedia(fo).matches,()=>!1)}function Hn(t){const[e,o]=b.useState({x:0,y:0}),n=$o(),s=t>0&&!n;return b.useEffect(()=>{if(!s)return;let i=0,r=0;const l=c=>{if(document.hidden){i=0;return}r||(r=c);const p=(c-r)/1e3*t;o({x:.06*Math.sin(.37*p),y:.045*Math.cos(.23*p)}),i=requestAnimationFrame(l)},f=()=>{document.hidden?i&&(cancelAnimationFrame(i),i=0):i||(i=requestAnimationFrame(l))};return document.addEventListener("visibilitychange",f),document.hidden||(i=requestAnimationFrame(l)),()=>{i&&cancelAnimationFrame(i),document.removeEventListener("visibilitychange",f)}},[s,t]),s?e:{x:0,y:0}}function qn(t,e){if(typeof document>"u")return"";const o=512,n=Math.max(1,Math.round(o/e)),s=document.createElement("canvas");s.width=o,s.height=n;const i=s.getContext("2d");if(!i)return"";i.fillStyle=t.colorDark,i.fillRect(0,0,o,n);const r=i.createRadialGradient(o*t.centreX,n*t.centreY,0,o*t.centreX,n*t.centreY,Math.max(1,o*t.radius));return r.addColorStop(0,t.colorLight),r.addColorStop(Math.min(.99,Math.max(.01,t.midStop)),t.colorMid),r.addColorStop(1,t.colorDark),i.fillStyle=r,i.fillRect(0,0,o,n),s.toDataURL("image/png")}function po({name:t,presenter:e,event:o,venue:n,dates:s,stubText:i,watermark:r,width:l=Ae,geometry:f=pt,layout:c=Ee,texture:p=Ct,gradient:v=Tt,className:w}){const k=l/f.aspect,F=f.perforation*l,W=$o(),H=Hn(p.engine==="image"?p.speed:0),K=On(t),B=Dn(K,{availableWidth:F-c.padding*l-.03*l,availableHeight:c.footerTop*l-c.nameTop*l-.02*l,fontSize:c.nameSize*l,lineHeight:c.nameLead*l,tracking:c.nameTracking}),T=b.useMemo(()=>p.engine==="image"?qn(v,f.aspect):"",[p.engine,v,f.aspect]),X={position:"absolute",inset:0,width:l,height:k};return xe.jsxs("div",{className:`relative select-none ${w??""}`,style:{width:l,height:k,clipPath:`path('${Eo(l,k,f)}')`},children:[xe.jsx("div",{className:"absolute inset-0",style:{background:p.colorBack}}),p.engine==="image"&&T?xe.jsx(Pn,{image:T,colorBack:p.colorBack,colorFront:p.colorFront,colorHighlight:p.colorHighlight,type:p.type,size:p.size,colorSteps:p.colorSteps,originalColors:p.originalColors,scale:p.scale,rotation:p.rotation,offsetX:p.offsetX+H.x,offsetY:p.offsetY+H.y,fit:"cover",style:X}):xe.jsx(Ao,{colorBack:p.colorBack,colorFront:p.colorFront,shape:p.shape,type:p.type,size:p.size,scale:p.scale,rotation:p.rotation,offsetX:p.offsetX,offsetY:p.offsetY,speed:W?0:p.speed,style:X}),xe.jsx("div",{className:"absolute top-0 bottom-0",style:{left:F,width:Math.max(1,.0022*l),backgroundImage:`repeating-linear-gradient(to bottom, ${c.inkColor}55 0 ${.012*l}px, transparent ${.012*l}px ${.024*l}px)`}}),xe.jsx("div",{className:"pointer-events-none absolute grid place-items-center font-bold tabular-nums",style:{left:F,top:0,width:l-F,height:k,color:c.watermarkColor,opacity:c.watermarkOpacity},children:xe.jsx("span",{style:{writingMode:"vertical-rl",fontSize:c.watermarkSize*l,lineHeight:1,letterSpacing:"-0.04em"},children:r})}),xe.jsxs("div",{className:"absolute inset-0",style:{color:c.inkColor},children:[xe.jsxs("div",{className:"absolute whitespace-pre uppercase",style:{left:c.padding*l,top:c.labelTop*l,fontSize:c.labelSize*l,lineHeight:`${c.labelLead*l}px`,letterSpacing:`${c.labelTracking}em`},children:[e,`
`,o]}),xe.jsx("div",{className:"absolute font-medium",style:{left:c.padding*l,top:c.nameTop*l,fontSize:c.nameSize*l*B,lineHeight:`${c.nameLead*l*B}px`,letterSpacing:`${c.nameTracking}em`},children:K.map((N,te)=>xe.jsx("div",{children:N},te))}),xe.jsxs("div",{className:"absolute whitespace-nowrap uppercase",style:{left:c.padding*l,top:c.footerTop*l,fontSize:c.footerSize*l,letterSpacing:`${c.footerTracking}em`},children:[n," · ",s]}),xe.jsx("div",{className:"absolute grid place-items-center font-medium whitespace-nowrap uppercase",style:{left:F,top:0,width:l-F,height:k,fontSize:c.stubSize*l,letterSpacing:`${c.stubTracking}em`,opacity:c.stubOpacity},children:xe.jsx("span",{style:{writingMode:"vertical-rl"},children:i})})]})]})}function Wn({children:t,clipPath:e,maxTilt:o=9,scale:n=1.02,glare:s=.16,className:i}){const r=b.useRef(null),l=b.useRef(null),[f,c]=b.useState(!1),p=b.useCallback(w=>{const k=r.current;if(!k)return;const F=k.getBoundingClientRect(),W=(w.clientX-F.left)/F.width-.5,H=(w.clientY-F.top)/F.height-.5;k.style.transform=`perspective(1200px) rotateX(${-(H*2)*o}deg) rotateY(${W*2*o}deg) scale(${n})`,l.current&&(l.current.style.background=`radial-gradient(38% 55% at ${(W+.5)*100}% ${(H+.5)*100}%, rgba(255,255,255,${s}) 0%, rgba(255,255,255,0) 70%)`)},[o,n,s]),v=b.useCallback(()=>{c(!1),r.current&&(r.current.style.transform="perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)"),l.current&&(l.current.style.background="transparent")},[]);return xe.jsxs("div",{ref:r,onPointerEnter:()=>c(!0),onPointerMove:p,onPointerLeave:v,className:`relative w-fit will-change-transform ${i??""}`,style:{transition:f?"none":"transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",transform:"perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)",transformStyle:"preserve-3d"},children:[t,s>0&&xe.jsx("div",{ref:l,"aria-hidden":!0,className:"pointer-events-none absolute inset-0",style:{clipPath:e,transition:f?"none":"background 420ms ease-out"}})]})}function jn({tilt:t,...e}){const o=e.width??Ae,n=e.geometry??pt;return t===!1?xe.jsx(po,{...e}):xe.jsx(Wn,{clipPath:`path('${Eo(o,o/n.aspect,n)}')`,...t,children:xe.jsx(po,{...e})})}const Xn='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Helvetica Neue", Arial, sans-serif',re=t=>`calc(var(--bc-u, 1px) * ${t})`;function Me(t,e){const o=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((t||"").trim());if(!o)return e;let n=o[1];n.length===3&&(n=n[0]+n[0]+n[1]+n[1]+n[2]+n[2]);const s=parseInt(n,16);return[(s>>16&255)/255,(s>>8&255)/255,(s&255)/255]}const Ce=(t,e)=>`rgba(${Math.round(t[0]*255)}, ${Math.round(t[1]*255)}, ${Math.round(t[2]*255)}, ${e})`,vt=(t,e,o)=>Math.min(o,Math.max(e,t)),kt=(t,e,o)=>{const n=vt((o-t)/(e-t),0,1);return n*n*(3-2*n)},Gn="attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }",Yn=`
precision highp float;
uniform vec2 u_res; uniform vec2 u_org; uniform float u_s; uniform float u_t; uniform float u_r;
uniform float u_heat; uniform float u_mode; uniform float u_fl; uniform float u_smoke; uniform float u_stars; uniform float u_seed;
uniform vec3 u_c0; uniform vec3 u_c1; uniform vec3 u_c2; uniform vec3 u_c3; uniform vec3 u_glow; uniform vec3 u_dark; uniform vec3 u_paper;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s / 0.9375; }
float speck(vec2 q, float sc, float sp, float sd, float dens, out float r2){
  vec2 g = q * sc + vec2(sin(u_t * 0.6 + sd) * 0.2, u_t * sp) + sd * 13.7;
  vec2 c = floor(g); vec2 f = fract(g) - 0.5;
  float r = hash(c + sd); r2 = hash(c * 1.7 + sd + 5.3);
  vec2 o = (vec2(hash(c + 1.3), hash(c + 7.9)) - 0.5) * 0.6;
  float sz = mix(0.045, 0.21, r2 * r2);
  float an = r * 6.2832 + u_t * (r2 - 0.5) * 2.0; vec2 v = f - o; v = mat2(cos(an), -sin(an), sin(an), cos(an)) * v;
  float chip = length(v * vec2(1.0, 1.0 + 0.7 * r)) + 0.16 * sz * sin(atan(v.y, v.x) * (2.0 + floor(r2 * 3.0)) + r * 21.0);
  float m = 1.0 - smoothstep(sz * 0.35, sz, chip);
  return m * step(r, dens);
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  vec2 q = (px - u_org) / u_s;
  vec2 qs = q * vec2(0.86, 1.0);
  float d = length(qs);
  vec2 dir = qs / max(d, 1e-4);
  float pxs = 1.0 / u_s;
  float lob = fbm(dir * 1.7 + u_seed + vec2(u_r * 0.9, -u_r * 0.5));
  float det = fbm(q * 7.0 + u_seed * 1.7 + vec2(0.0, u_t * 0.03));
  float fine = noise(q * 46.0 + 3.1 + u_t * 0.4);
  float grow = smoothstep(0.0, 0.1, u_r);
  float edge = u_r * (1.0 + 0.34 * (lob - 0.47)) + grow * (0.085 * (det - 0.47) + 0.014 * (fine - 0.5));
  float e = d - edge;
  float down = smoothstep(-0.3, 0.65, dir.y);
  vec3 hot = u_c3;
  vec3 pink = mix(u_c1, vec3(1.0, 0.72, 0.84), 0.45);
  vec3 col = vec3(0.0); float a = 0.0;
  if (e < 0.0) {
    float t = -e;
    float wob = fbm(q * 5.0 + vec2(u_seed, u_t * 0.35));
    float wh = (0.008 + 0.03 * wob) * mix(0.55 + 1.1 * down, 1.7 + 1.2 * down, u_mode) * grow;
    float f = t < wh ? 1.0 : exp(-(t - wh) / ((0.014 + 0.02 * lob) * (1.0 - 0.35 * u_mode)));
    vec3 rim = mix(u_dark, u_glow * 0.5, smoothstep(0.03, 0.4, f));
    rim = mix(rim, u_glow, smoothstep(0.35, 0.62, f));
    rim = mix(rim, pink, smoothstep(0.6, 0.84, f));
    rim = mix(rim, mix(hot, vec3(1.0), 0.6), smoothstep(0.84, 0.98, f));
    float cn = fbm(vec2(q.x * 6.2 + u_seed, u_t * 0.45));
    float hF = (0.035 + 0.46 * u_r) * (0.04 + 2.5 * cn * cn);
    float lick = fbm(vec2(q.x * 7.5 + u_seed, q.y * 4.0 + u_t * 1.25));
    float lick2 = fbm(vec2(q.x * 15.0, q.y * 7.0 + u_t * 2.1));
    float fl = (1.0 - t / max(hF, 1e-3)) * 0.95 + (lick - 0.5) * 1.3 + (lick2 - 0.5) * 0.25;
    fl = clamp(fl, 0.0, 1.0) * down * u_fl;
    vec3 flame = mix(u_dark, u_c0, smoothstep(0.0, 0.16, fl));
    flame = mix(flame, u_c1, smoothstep(0.06, 0.3, fl));
    flame = mix(flame, pink, smoothstep(0.2, 0.42, fl));
    flame = mix(flame, mix(hot, vec3(1.0), 0.6), smoothstep(0.36, 0.56, fl));
    col = mix(rim, flame, smoothstep(0.0, 0.16, fl) * (1.0 - smoothstep(0.9, 1.0, f) * 0.5));
    float inner = smoothstep(0.0, 0.05, t);
    float up = 1.0 - down;
    float dens = inner * (0.035 + 0.07 * u_stars) + u_fl * exp(-t / 0.06) * (0.1 + 1.2 * up * up);
    float r2; float m;
    float lit = smoothstep(0.55, 0.9, dot(col, vec3(0.333)));
    vec3 ashc = vec3(0.3, 0.22, 0.1);
    m = speck(q, 30.0, 0.22, 1.0, dens * 1.3, r2); col = mix(col, mix(mix(u_c2, hot, r2), ashc, lit), m * mix(0.55 + 0.45 * sin(u_t * 3.0 + r2 * 40.0), 0.9, lit));
    m = speck(q, 52.0, 0.34, 2.0, dens, r2); col = mix(col, mix(mix(u_c2, hot, r2 * 0.8), ashc * 0.7, lit), m * 0.9);
    m = speck(q, 88.0, 0.15, 3.0, dens * 0.8, r2); col = mix(col, mix(hot, u_c2, r2 * 0.6), m * (0.5 + 0.5 * sin(u_t * 2.0 + r2 * 31.0)) * (1.0 - lit));
    a = 1.0;
  } else {
    float sm = fbm(q * 2.2 + vec2(fbm(q * 3.0 + u_t * 0.08) * 1.6, -u_t * 0.12) + u_seed);
    float sa = u_smoke * smoothstep(0.3, 0.75, sm) * 0.55 * exp(-length(vec2(q.x * 2.0, (q.y - 0.16) * 1.05)) * 1.9);
    col = vec3(0.56, 0.56, 0.58) * sa; a = sa;
    float ang = atan(q.x, q.y);
    float st = fbm(vec2(ang * 4.2 + u_seed, d * 1.1 - u_t * 0.45) + 0.6 * fbm(q * 3.0 + u_t * 0.1));
    float sta = u_mode * u_fl * smoothstep(0.3, 0.85, st) * exp(-e / 0.34) * 0.42 * (0.08 + 0.92 * down * down);
    vec3 stc = mix(vec3(0.62, 0.62, 0.66), pink, smoothstep(0.55, 0.85, st) * exp(-e / 0.12));
    col = col * (1.0 - sta) + stc * sta; a = a + sta * (1.0 - a);
    float pl = fbm(vec2(q.x * 3.2 + u_seed, q.y * 2.2 + u_t * 0.55));
    float pla = grow * u_fl * (1.0 - u_mode) * smoothstep(0.4, 0.75, pl) * exp(-e / 0.11) * (1.0 - down) * 0.34;
    vec3 plc = mix(pink, u_glow, 0.3 + 0.4 * noise(q * 4.0 + u_t * 0.2));
    col = col * (1.0 - pla) + plc * pla; a = a + pla * (1.0 - a);
    float sc = grow * (0.07 + 1.7 * u_mode) * smoothstep(0.0, 0.006, e) * exp(-e / (0.05 + 0.04 * lob)) * (0.5 + 0.7 * det) * (1.0 - 0.6 * u_mode * down);
    sc = clamp(sc, 0.0, 0.96);
    vec3 scc = mix(u_c0 * 0.25 + vec3(0.1, 0.055, 0.015), mix(u_c2, vec3(0.8, 0.6, 0.38), 0.4), smoothstep(0.0, 0.1, e) * (0.5 + 0.7 * det));
    col = col * (1.0 - sc) + scc * sc; a = a + sc * (1.0 - a);
    float bw = 0.016 + 0.012 * det + 0.03 * u_mode * down;
    float bl = exp(-e / bw) * grow * (1.0 - 0.8 * u_mode * (1.0 - down));
    float dp = length(vec2(qs.x + 0.02 * sin(q.y * 26.0 - u_t * 7.0) * u_heat, qs.y * (qs.y < 0.0 ? 0.4 : 1.2)));
    float pw = 0.012 + 0.1 * u_heat * (0.75 + 0.5 * fbm(vec2(q.x * 6.0, q.y * 5.0 + u_t * 1.6)));
    float pre = u_heat * (1.0 - grow) * (1.0 - smoothstep(pw * 0.45, pw, dp));
    float tint = u_heat * (1.0 - grow) * (1.0 - smoothstep(pw * 0.8, pw * 1.35, dp)) * 0.3;
    vec3 tc = mix(u_glow, pink, 0.6 + 0.4 * sin(ang * 3.0 + u_t));
    col = col * (1.0 - tint) + mix(u_paper, tc, 0.55) * tint; a = a + tint * (1.0 - a);
    float w = clamp(max(bl, pre), 0.0, 1.0);
    col = col * (1.0 - w) + mix(u_paper, hot, 0.5) * w; a = a + w * (1.0 - a);
    float halo = exp(-e / 0.011) * 0.45 * grow;
    col = col * (1.0 - halo) + mix(u_glow, pink, 0.35 * det) * halo; a = a + halo * (1.0 - a);
    float line = (1.0 - smoothstep(0.0, 1.8 * pxs, abs(e - 1.2 * pxs))) * grow * 0.9;
    vec3 lc = mix(u_glow * 0.7, u_c0 * 0.6, step(0.5, noise(q * 26.0 + u_seed)));
    col = col * (1.0 - line) + lc * line; a = a + line * (1.0 - a);
    float up = 1.0 - down;
    float dens = clamp(grow * u_fl * exp(-e / (0.03 + 0.06 * u_r)) * up * up * 2.2, 0.0, 0.85);
    float r2; float m;
    m = speck(q, 24.0, 0.3, 4.0, dens, r2); vec3 ac = mix(vec3(0.16, 0.11, 0.06), mix(u_c2, vec3(0.78, 0.66, 0.36), 0.7), r2 * r2); col = col * (1.0 - m) + ac * m; a = a + m * (1.0 - a);
    m = speck(q, 40.0, 0.42, 5.0, dens * 0.9, r2); ac = mix(vec3(0.12, 0.09, 0.07), mix(u_c2, vec3(0.7, 0.6, 0.34), 0.7), r2 * r2); col = col * (1.0 - m) + ac * m; a = a + m * (1.0 - a);
  }
  gl_FragColor = vec4(col, a);
}`;function Kn({children:t,after:e,label:o="Hold to burn",holdMs:n=1600,burnMs:s=4e3,restoreMs:i=2400,burned:r,defaultBurned:l=!1,onBurnedChange:f,onConfirm:c,onCancel:p,onAfterAction:v,colors:w=["#6e0f14","#ee4136","#ff9a2e","#fffaf2"],glow:k="#5a3df2",background:F="#ffffff",afterBackground:W="#050507",font:H=Xn,disabled:K=!1,demo:B=!1,className:T,style:X}){const N=b.useRef(null),te=b.useRef(null),ie=b.useRef(null),ce=b.useRef(null),U=b.useRef(null),L=b.useRef(null),j=r!==void 0?r:l,[q,he]=b.useState(j?"after":"before"),[g,_]=b.useState(!1),[S,oe]=b.useState(!1),[G,R]=b.useState(""),ye=b.useId(),Te=b.useRef({phase:j?"burned":"idle",c:0,p:j?1:0,hold:!1,demoHold:!1,demoT:0,since:1e9,ox:0,oy:0,w:0,h:0,t0:0,last:0,raf:0,lastTouch:-1e9,seed:3.7}),ge=b.useRef({holdMs:n,burnMs:s,restoreMs:i,onBurnedChange:f,onConfirm:c,onCancel:p,colors:w,glow:k,background:F,afterBackground:W,demo:B,disabled:K,controlled:r!==void 0});ge.current={holdMs:n,burnMs:s,restoreMs:i,onBurnedChange:f,onConfirm:c,onCancel:p,colors:w,glow:k,background:F,afterBackground:W,demo:B,disabled:K,controlled:r!==void 0};const ke=b.useRef({kick(){},burn(){},restore(){}});b.useEffect(()=>{if(typeof window>"u"||!window.matchMedia)return;const P=window.matchMedia("(prefers-reduced-motion: reduce)"),J=()=>_(P.matches);return J(),P.addEventListener?.("change",J),()=>P.removeEventListener?.("change",J)},[]),b.useEffect(()=>{const P=N.current,J=ce.current;if(!P)return;const d=Te.current;let Ke=!1,He=!0,Ne=!1,z=null,pe=null,Z={},me=1;if(J&&!g){try{if(window.__burnConfirm2d||(z=J.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,powerPreference:"low-power"})),z){const x=(I,y)=>{const D=z.createShader(I);return z.shaderSource(D,y),z.compileShader(D),D},m=z.createProgram();if(z.attachShader(m,x(z.VERTEX_SHADER,Gn)),z.attachShader(m,x(z.FRAGMENT_SHADER,Yn)),z.linkProgram(m),!z.getProgramParameter(m,z.LINK_STATUS))z=null;else{z.useProgram(m);const I=z.createBuffer();z.bindBuffer(z.ARRAY_BUFFER,I),z.bufferData(z.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),z.STATIC_DRAW);const y=z.getAttribLocation(m,"p");z.enableVertexAttribArray(y),z.vertexAttribPointer(y,2,z.FLOAT,!1,0,0);for(const D of["u_res","u_org","u_s","u_t","u_r","u_heat","u_mode","u_fl","u_smoke","u_stars","u_seed","u_c0","u_c1","u_c2","u_c3","u_glow","u_dark","u_paper"])Z[D]=z.getUniformLocation(m,D)}}}catch{z=null}if(!z)try{pe=J.getContext("2d")}catch{pe=null}oe(!z&&!pe)}else oe(!0);const fe=!!(z||pe),ze=x=>{x.preventDefault(),Ne=!0},ve=()=>{Ne=!1,ke.current.kick()};J?.addEventListener("webglcontextlost",ze),J?.addEventListener("webglcontextrestored",ve);const Ve=()=>{const x=P.getBoundingClientRect();d.w=x.width,d.h=x.height;const m=vt(Math.min(x.width,x.height)/600,1,1.6);P.style.setProperty("--bc-u",`${m}px`);const I=U.current;if(I){const y=I.getBoundingClientRect();y.width&&(d.ox=y.left-x.left+y.width/2,d.oy=y.top-x.top+y.height/2)}else d.ox=x.width/2,d.oy=x.height*.56;if(J&&fe){me=Math.min(window.devicePixelRatio||1,2);const y=Math.sqrt(22e5/Math.max(1,x.width*x.height));me=Math.max(.75,Math.min(me,y));const D=Math.max(1,Math.round(x.width*me)),E=Math.max(1,Math.round(x.height*me));(J.width!==D||J.height!==E)&&(J.width=D,J.height=E)}};Ve();const Le=typeof ResizeObserver<"u"?new ResizeObserver(()=>{Ve(),ke.current.kick()}):null;Le?.observe(P);const ht=x=>{let m=0;for(const[D,E]of[[0,0],[d.w,0],[0,d.h],[d.w,d.h]])m=Math.max(m,Math.hypot((D-d.ox)/x*.86,(E-d.oy)/x));const I=m*1.12+.05,y=d.p;return d.phase==="burning"?I*(.11*(1-Math.pow(1-Math.min(1,y/.12),2))+.6*y+.29*Math.pow(y,8)):d.phase==="restoring"?I*(.65*y+.35*Math.pow(y,10)):d.phase==="burned"?I:0},Ie=x=>{const m=ge.current,I=Me(m.colors[0],[.43,.06,.08]),y=Me(m.colors[1],[.93,.25,.21]),D=Me(m.colors[2],[1,.6,.18]),E=Me(m.glow,[.35,.24,.95]),ue=L.current,Fe=U.current,u=ie.current,a=te.current,M=d.phase==="idle"?vt(1-d.since/950,0,1):0;if(ue&&Fe){const O=d.phase==="idle"?Math.max(d.c,0):1,Y=M>0?0:(1-O)*100;ue.style.clipPath=`inset(0 ${Y.toFixed(2)}% 0 0)`,ue.style.opacity=M>0?String(Math.min(1,M*1.6)):O>.001?"1":"0";const Q=M>0?1:O;ue.style.background=M>0?`linear-gradient(90deg, ${Ce(y,1)}, ${Ce(D,1)} 60%, ${Ce([1,.84,.35],1)})`:`linear-gradient(90deg, ${Ce(I,1)} 0%, ${Ce(y,1)} ${(Q*52).toFixed(1)}%, ${Ce(D,1)} ${(Q*93).toFixed(1)}%, ${Ce([1,.84,.35],1)} ${(Q*99.5).toFixed(1)}%)`;const ee=d.phase==="idle"?Math.max(kt(.3,1,d.c),M*.8):0;Fe.style.boxShadow=ee>.01?`0 0 ${(4+16*ee).toFixed(1)}px ${Ce(D,.55*ee)}, 0 0 ${(10+30*ee).toFixed(1)}px ${Ce(E,.35*ee)}`:"none";const ae=d.hold||d.demoHold?1:0,ne=g?0:d.c*d.c*.9*ae,_e=Math.sin(x*.09)*ne,Oe=Math.cos(x*.13)*ne;Fe.style.transform=`translate(${_e.toFixed(2)}px, ${Oe.toFixed(2)}px) scale(${(1-.035*ae).toFixed(3)})`}if(u&&a){const O=Math.max(1,Math.min(d.w,d.h));if(g||!fe){const Y=d.phase==="burned"||d.phase==="burning"?1:0;u.style.opacity=String(Y),u.style.visibility="visible",u.style.background=m.afterBackground,u.style.webkitMaskImage=u.style.maskImage="none",a.style.visibility="visible"}else if(u.style.opacity="1",u.style.background="transparent",d.phase==="idle")u.style.visibility="hidden",a.style.visibility="visible";else if(d.phase==="burned")u.style.visibility="visible",u.style.webkitMaskImage=u.style.maskImage="none",a.style.visibility="hidden";else{const Y=ht(O)*O,Q=`radial-gradient(ellipse ${(Y/.86*.78).toFixed(1)}px ${(Y*.76).toFixed(1)}px at ${d.ox.toFixed(1)}px ${d.oy.toFixed(1)}px, #000 84%, transparent 100%)`;u.style.visibility="visible",a.style.visibility="visible",u.style.webkitMaskImage=u.style.maskImage=Q}}},Ze=x=>{if(!J||!fe||Ne)return;const m=ge.current,I=Math.max(1,Math.min(d.w,d.h)),y=ht(I),D=d.phase==="idle"?Math.max(kt(.6,1,d.c),Math.pow(vt(1-d.since/700,0,1),2)*.55):1,E=d.phase==="restoring"?kt(.05,.6,1-d.p):d.phase==="idle"?Math.pow(vt(1-d.since/2600,0,1),1.5):0,ue=d.phase==="burning"?1-kt(.86,1,d.p):d.phase==="restoring"?kt(0,.08,1-d.p):0,Fe=d.phase==="idle"&&D<=0&&E<=0;if(z){if(z.viewport(0,0,J.width,J.height),Fe){d.t0=x,z.clearColor(0,0,0,0),z.clear(z.COLOR_BUFFER_BIT);return}const u=(a,M)=>z.uniform3f(Z[a],M[0],M[1],M[2]);z.uniform2f(Z.u_res,J.width,J.height),z.uniform2f(Z.u_org,d.ox*me,d.oy*me),z.uniform1f(Z.u_s,I*me),z.uniform1f(Z.u_t,(x-d.t0)%6e5/1e3+4),z.uniform1f(Z.u_r,y),z.uniform1f(Z.u_heat,D),z.uniform1f(Z.u_mode,d.phase==="restoring"?1:0),z.uniform1f(Z.u_fl,ue),z.uniform1f(Z.u_smoke,E),z.uniform1f(Z.u_stars,d.phase==="burned"?.35:1),z.uniform1f(Z.u_seed,d.seed),u("u_c0",Me(m.colors[0],[.43,.06,.08])),u("u_c1",Me(m.colors[1],[.93,.25,.21])),u("u_c2",Me(m.colors[2],[1,.6,.18])),u("u_c3",Me(m.colors[3],[1,.96,.92])),u("u_glow",Me(m.glow,[.35,.24,.95])),u("u_dark",Me(m.afterBackground,[.02,.02,.03])),u("u_paper",Me(m.background,[1,1,1])),z.drawArrays(z.TRIANGLE_STRIP,0,4)}else if(pe){const u=pe;if(u.setTransform(me,0,0,me,0,0),u.clearRect(0,0,d.w,d.h),Fe)return;const a=y*I,M=ee=>1+.1*Math.sin(ee*3+d.seed)+.055*Math.sin(ee*5+1.3+x*5e-4)+.03*Math.sin(ee*9+2.1-x*8e-4),O=ee=>{u.beginPath();for(let ae=0;ae<=200;ae++){const ne=ae/200*Math.PI*2,_e=a*M(ne)*ee,Oe=d.ox+Math.cos(ne)*_e/.86,qe=d.oy+Math.sin(ne)*_e;ae?u.lineTo(Oe,qe):u.moveTo(Oe,qe)}u.closePath()};if(a<2){const ee=10+60*D,ae=u.createRadialGradient(d.ox,d.oy,0,d.ox,d.oy,ee);ae.addColorStop(0,Ce(Me(m.colors[3],[1,.96,.92]),D)),ae.addColorStop(.6,Ce(Me(m.colors[2],[1,.6,.18]),.35*D)),ae.addColorStop(1,Ce(Me(m.colors[2],[1,.6,.18]),0)),u.fillStyle=ae,u.fillRect(d.ox-ee,d.oy-ee,ee*2,ee*2);return}u.lineJoin="round";const Y=Me(m.colors[3],[1,.98,.95]),Q=Me(m.glow,[.35,.24,.95]);O(1),u.shadowColor=Ce(Y,1),u.shadowBlur=34,u.fillStyle=Ce(Y,1),u.fill(),u.fill(),u.shadowBlur=0,O(.985),u.fillStyle=m.afterBackground,u.fill(),u.save(),O(.985),u.clip(),O(.985),u.shadowColor=Ce(Q,1),u.shadowBlur=30,u.strokeStyle=Ce(Q,.9),u.lineWidth=10,u.stroke(),u.shadowColor=Ce(Me(m.colors[1],[.93,.25,.21]),1),u.shadowBlur=10,u.strokeStyle=Ce(Y,1),u.lineWidth=4,u.stroke(),u.restore(),u.shadowBlur=0}},Qe=x=>{d.phase=x,he(x==="idle"?"before":x==="burned"?"after":"moving")},mt=()=>{Ve(),d.c=1,d.p=0,d.hold=!1,d.demoHold=!1,d.demoT=0,Qe("burning")},st=()=>{Ve(),d.phase==="burned"&&(d.p=1),d.demoT=0,Qe("restoring")},gt=x=>{const m=ge.current,I=m.demo&&!g&&d.last-d.lastTouch>3e3;I||(d.demoHold=!1);let y=x,D=0;for(d.since+=x;y>0&&D++<8;)if(d.phase==="idle")if(d.hold||d.demoHold){const E=(1-d.c)*m.holdMs;if(y>=E){y-=E;const ue=d.hold;mt(),ue&&(m.onConfirm?.(),m.onBurnedChange?.(!0));continue}d.c+=y/m.holdMs,y=0}else if(I&&d.c<=0){const E=2700-d.demoT;if(y>=E){y-=E,d.demoT=0,Ve(),d.demoHold=!0;continue}d.demoT+=y,y=0}else d.c=Math.max(0,d.c-y/420),y=0;else if(d.phase==="burning"){const E=g||!fe?260:m.burnMs,ue=(1-d.p)*E;if(y>=ue){y-=ue,d.p=1,Qe("burned");continue}d.p+=y/E,y=0}else if(d.phase==="burned"){if(I){const E=900-d.demoT;if(y>=E){y-=E,st();continue}d.demoT+=y}y=0}else{const E=g||!fe?260:m.restoreMs,ue=d.p*E;if(y>=ue){y-=ue,d.p=0,d.c=0,d.since=g||!fe?1e9:y,d.demoT=0,Qe("idle");continue}d.p-=y/E,y=0}},xt=()=>{const x=ge.current;return d.phase==="burning"||d.phase==="restoring"?!0:d.phase==="burned"?fe||x.demo:d.hold||d.demoHold||d.c>0||d.since<2700||x.demo&&!g},Je=x=>{if(d.raf=0,Ke)return;const m=d.last?vt(x-d.last,0,100):0;d.last=x,gt(m),Ie(x),Ze(x),He&&!document.hidden&&xt()?d.raf=requestAnimationFrame(Je):d.last=0},Pe=()=>{!d.raf&&!Ke&&(d.raf=requestAnimationFrame(Je))};ke.current={kick:Pe,burn:()=>{if(d.phase==="idle"||d.phase==="restoring"){const x=d.phase==="restoring"?d.p:0;mt(),d.p=x,Pe()}},restore:()=>{(d.phase==="burned"||d.phase==="burning")&&(st(),Pe())}};const ct=typeof IntersectionObserver<"u"?new IntersectionObserver(x=>{He=x[0]?.isIntersecting??!0,He&&Pe()}):null;ct?.observe(P);const je=()=>{document.hidden||Pe()};return document.addEventListener("visibilitychange",je),Ie(0),Ze(0),Pe(),()=>{Ke=!0,d.raf&&cancelAnimationFrame(d.raf),d.raf=0,d.last=0,Le?.disconnect(),ct?.disconnect(),document.removeEventListener("visibilitychange",je),J?.removeEventListener("webglcontextlost",ze),J?.removeEventListener("webglcontextrestored",ve)}},[g]),b.useEffect(()=>{r!==void 0&&(r?ke.current.burn():ke.current.restore())},[r]),b.useEffect(()=>{ke.current.kick()},[B,w,k,F,W]),b.useEffect(()=>{const P=te.current,J=ie.current;P&&(q==="before"?P.removeAttribute("inert"):P.setAttribute("inert","")),J&&(q==="after"?J.removeAttribute("inert"):J.setAttribute("inert",""))},[q]);const we=()=>{Te.current.lastTouch=Te.current.last||performance.now(),Te.current.demoHold=!1},Ue=()=>{if(K)return;const P=Te.current;we(),P.phase==="idle"&&(P.hold=!0,ke.current.kick())},$e=()=>{const P=Te.current;P.hold&&(P.hold=!1,P.phase==="idle"&&P.c>.02&&P.c<1&&p?.(),ke.current.kick())},be=()=>{we(),r===void 0&&ke.current.restore(),f?.(!1)},Ye="#6f6f76",C=$(Mt,{children:[h("div",{style:{fontSize:re(11),lineHeight:1.3,color:Ye,letterSpacing:"0.01em"},children:"Project, Harbor Notes"}),h("div",{role:"heading","aria-level":2,style:{fontSize:re(24),lineHeight:1.2,fontWeight:650,color:"#111113",letterSpacing:"-0.02em",marginTop:re(7)},children:"Burn this project?"}),h("div",{style:{fontSize:re(12),lineHeight:1.35,color:Ye,marginTop:re(7)},children:"Every page, draft and share link goes up in smoke."})]}),le=$("form",{onSubmit:P=>{P.preventDefault(),v?.(G)},style:{display:"flex",flexDirection:"column",alignItems:"center",width:re(240),maxWidth:"100%",margin:0},children:[h("div",{role:"heading","aria-level":2,style:{fontSize:re(26),lineHeight:1.2,fontWeight:600,color:"#ffffff",letterSpacing:"-0.02em"},children:"All clear"}),h("div",{style:{fontSize:re(12),lineHeight:1.35,color:"#8e8e96",marginTop:re(6)},children:"Nothing left but ash."}),h("input",{className:"ls-bc-field",value:G,onChange:P=>R(P.target.value),placeholder:"Name the next one","aria-label":"Name of the next project",style:{marginTop:re(22),width:"100%",height:re(31),boxSizing:"border-box",borderRadius:re(10),border:"1px solid #232327",background:"#19191c",color:"#f2f2f4",font:"inherit",fontSize:re(12),textAlign:"center",padding:`0 ${re(12)}`}}),h("button",{type:"submit",className:"ls-bc-go",style:{marginTop:re(8),width:"100%",height:re(33),borderRadius:re(999),border:0,background:"#ffffff",color:"#111113",font:"inherit",fontSize:re(11.5),fontWeight:600,cursor:"pointer"},children:"Start fresh"}),h("button",{type:"button",className:"ls-bc-link",onClick:be,style:{marginTop:re(14),border:0,background:"transparent",color:"#8e8e96",font:"inherit",fontSize:re(11),cursor:"pointer",padding:`${re(4)} ${re(8)}`,borderRadius:re(6)},children:"Undo and restore"})]}),A={position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center",padding:re(20),boxSizing:"border-box"};return $("div",{ref:N,className:T,onPointerDown:we,onKeyDown:we,style:{position:"relative",width:"100%",height:"100%",minHeight:360,overflow:"hidden",background:F,fontFamily:H,WebkitFontSmoothing:"antialiased",isolation:"isolate",...X},children:[h("style",{children:`
        .ls-bc-hold { -webkit-tap-highlight-color: transparent; touch-action: none; user-select: none; -webkit-user-select: none; transition: transform 160ms cubic-bezier(.3,1.6,.5,1), background-color 200ms; }
        .ls-bc-hold:hover:not(:disabled) { background-color: #2a2a2e !important; }
        .ls-bc-hold:focus-visible { outline: 2px solid #111113; outline-offset: 3px; }
        .ls-bc-hold:disabled { opacity: 0.45; cursor: not-allowed; }
        .ls-bc-field::placeholder { color: #84848c; }
        .ls-bc-field:focus-visible { outline: 2px solid #ffffff; outline-offset: 2px; }
        .ls-bc-go { transition: transform 160ms cubic-bezier(.3,1.6,.5,1), background-color 160ms; }
        .ls-bc-go:hover { background-color: #e9e9ee !important; }
        .ls-bc-go:active { transform: scale(0.97); }
        .ls-bc-go:focus-visible, .ls-bc-link:focus-visible { outline: 2px solid #ffffff; outline-offset: 2px; }
        .ls-bc-link { transition: color 160ms; }
        .ls-bc-link:hover { color: #ffffff !important; }
        .ls-bc-fade { transition: opacity 260ms ease; }
      `}),$("div",{ref:te,style:{...A,zIndex:1,background:F},children:[t??C,$("button",{ref:U,type:"button",className:"ls-bc-hold",disabled:K,"aria-describedby":ye,onPointerDown:P=>{if(P.button===0){try{P.currentTarget.setPointerCapture(P.pointerId)}catch{}Ue()}},onPointerUp:$e,onPointerCancel:$e,onLostPointerCapture:$e,onContextMenu:P=>P.preventDefault(),onKeyDown:P=>{(P.key===" "||P.key==="Enter")&&!P.repeat?(P.preventDefault(),Ue()):(P.key===" "||P.key==="Enter")&&P.preventDefault()},onKeyUp:P=>{(P.key===" "||P.key==="Enter")&&$e()},onBlur:$e,style:{position:"relative",marginTop:re(18),minWidth:re(126),height:re(33),padding:`0 ${re(22)}`,borderRadius:re(999),border:0,background:"#18181b",color:"#ffffff",font:"inherit",fontSize:re(11.5),fontWeight:600,letterSpacing:"0.005em",cursor:"pointer",overflow:"hidden",flex:"none"},children:[h("span",{style:{position:"relative"},children:o}),h("span",{ref:L,"aria-hidden":"true",style:{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",color:"#2a0705",clipPath:"inset(0 100% 0 0)",opacity:0,borderRadius:"inherit"},children:o})]}),$("span",{id:ye,style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:["Press and hold for ",Math.round(n/100)/10," seconds to confirm. Release early to cancel."]})]}),h("canvas",{ref:ce,"aria-hidden":"true",style:{position:"absolute",inset:0,width:"100%",height:"100%",zIndex:2,pointerEvents:"none",display:g||S?"none":"block"}}),S&&!g&&h("div",{"aria-hidden":"true","data-webgl-fallback":"true",style:{position:"absolute",inset:0,zIndex:2,pointerEvents:"none",background:`radial-gradient(circle at 50% 62%, ${k}33 0%, ${w[1]}22 38%, transparent 72%)`,opacity:q==="before"?.55:.85,transition:"opacity 260ms ease"}}),h("div",{ref:ie,className:g||S?"ls-bc-fade":void 0,style:{...A,zIndex:3,color:"#ffffff",pointerEvents:q==="after"?"auto":"none",visibility:j?"visible":"hidden",background:g||S?W:"transparent",opacity:(g||S)&&q==="before"?0:1},children:e??le}),h("span",{"aria-live":"polite",style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:q==="after"?"Confirmed.":""})]})}const ho={stiffness:220,damping:24,mass:.6},Zn=2400,Qn=8,Jn=.78,er=.17,Be=(t,e,o)=>Math.min(o,Math.max(e,t)),tr=t=>t*Math.PI/180,or=t=>Math.atan2(Math.sin(t),Math.cos(t)),nr=t=>{let e=t|0;return()=>{e=e+1831565813|0;let o=Math.imul(e^e>>>15,1|e);return o=o+Math.imul(o^o>>>7,61|o)^o,((o^o>>>14)>>>0)/4294967296}},de=t=>t.toFixed(2),rr=(t,e,o,n,s,i,r,l,f)=>{const c=f?e:t,p=f?t:e,v=c-o,w=i/2,k=Math.max(1,Math.round(s)),F=p-2*r,W=Math.max(2,(F-k*i)/(k+1)),H=nr(k*7919+Math.round(p)),K=(L,j)=>f?{x:j,y:L}:{x:L,y:j},B=(L,j)=>f?`${de(j)},${de(L)}`:`${de(L)},${de(j)}`,T=(L,j,q,he)=>`A${de(L)},${de(L)} 0 0 ${f?1-j:j} ${B(q,he)}`,X=[];for(let L=0;L<=k;L+=1){const j=r+L*(W+i),q=j+W,he=Math.max(2,Math.round(W/2.2)),g=[];for(let _=1;_<he;_+=1)g.push([v+(H()-.5)*2*l,j+W*_/he]);X.push({y0:j,y1:q,mid:(j+q)/2,pts:g,...K(v,(j+q)/2)})}let N=`M${B(n,0)}L${B(v-r,0)}${T(r,0,v,r)}`;X.forEach((L,j)=>{L.pts.forEach(q=>{N+=`L${B(q[0],q[1])}`}),N+=`L${B(v,L.y1)}`,j<k&&(N+=T(w,0,v,L.y1+i))}),N+=`${T(r,0,v-r,p)}L${B(n,p)}${T(n,1,0,p-n)}L${B(0,n)}${T(n,1,n,0)}Z`;let te=`M${B(v+r,0)}L${B(c-n,0)}${T(n,1,c,n)}L${B(c,p-n)}${T(n,1,c-n,p)}L${B(v+r,p)}${T(r,0,v,p-r)}`;for(let L=k;L>=0;L-=1){const j=X[L];for(let q=j.pts.length-1;q>=0;q-=1)te+=`L${B(j.pts[q][0],j.pts[q][1])}`;te+=`L${B(v,j.y0)}`,L>0&&(te+=T(w,0,v,j.y0-i))}te+=`${T(r,0,v+r,0)}Z`;const ie=[{...K(v,r),v:r},{...K(v,p-r),v:p-r}],ce=`M${B(v,p-r)}${T(r,0,v-r,p)}L${B(n,p)}${T(n,1,0,p-n)}L${B(0,n)}${T(n,1,n,0)}L${B(v-r,0)}${T(r,0,v,r)}`,U=`M${B(v,r)}${T(r,0,v+r,0)}L${B(c-n,0)}${T(n,1,c,n)}L${B(c,p-n)}${T(n,1,c-n,p)}L${B(v+r,p)}${T(r,0,v,p-r)}`;return{vertical:f,cross:p,body:N,stub:te,bridges:X,ends:ie,bodyOutline:ce,stubOutline:U}};function ir({children:t=null,stub:e=null,image:o="",imageAlt:n="",scrim:s=!0,imageRadius:i=8,orientation:r="horizontal",torn:l,defaultTorn:f=!1,onTear:c,onDragStateChange:p,width:v=460,height:w=250,stubSize:k=150,radius:F=16,holes:W=12,holeSize:H=6,notch:K=3,roughness:B=0,tearAngle:T=30,stretch:X=30,resistance:N=.45,rotate:te=4,tilt:ie=!0,tiltMax:ce=9,tiltReach:U=260,parallax:L=6,perspective:j=1e3,background:q="#1c1c1e",color:he="#f5f5f5",border:g=!0,borderColor:_="",borderWidth:S=1,stubBackground:oe="",fibreColor:G="",bodyBackgroundLayer:R=null,stubBackgroundLayer:ye=null,recenter:Te=!0,disabled:ge=!1,ariaLabel:ke="Tear off the stub",className:we=""}){const Ue=!!Ht(),$e=l!==void 0,[be,Ye]=b.useState(f),C=$e?!!l:be,[le,A]=b.useState(!1),[P,J]=b.useState(C),[d,Ke]=b.useState(1),He=b.useRef(null),Ne=b.useRef(null),z=b.useRef(null),pe=b.useRef(null),Z=b.useRef([]),me=r==="vertical",fe=b.useMemo(()=>rr(v,w,k,F,W,H,K,B,me),[v,w,k,F,W,H,K,B,me]),ze=b.useRef({geo:fe,tearAngle:T,stretch:X,resistance:N,height:w,notch:K,reduce:Ue,onTear:c,controlled:$e});ze.current={geo:fe,tearAngle:T,stretch:X,resistance:N,height:w,notch:K,reduce:Ue,onTear:c,controlled:$e};const ve=b.useRef({raf:0,last:0,phase:"idle",id:null,sign:1,hinge:{x:0,y:0},hingeV:0,grab:{x:0,y:0},start:{x:0,y:0},point:{x:0,y:0},a0:0,theta:0,thetaV:0,sx:0,sy:0,vx:0,vy:0,spin:0,pvx:0,pvy:0,pt:0,fade:1,age:0,bx:0,bv:0,snapped:[],snapAt:[],span:[]}),Ve=eo(0,ho),Le=eo(0,ho),ht=zt`perspective(${j}px) rotate(${te}deg) rotateX(${Ve}deg) rotateY(${Le}deg)`,Ie=ce>0?L/ce:0,Ze=Et(Le,u=>-u*Ie),Qe=Et(Ve,u=>u*Ie),mt=zt`translate(${Ze}px, ${Qe}px)`,st=Et(Le,u=>u*Ie*.22),gt=Et(Ve,u=>-u*Ie*.22),xt=zt`translate(${st}px, ${gt}px)`;b.useLayoutEffect(()=>{const u=He.current;if(!u)return;const a=()=>Ke(Math.min(1,u.clientWidth/v)||1);a();const M=new ResizeObserver(a);return M.observe(u),()=>M.disconnect()},[v]);const Je=u=>{const a=ve.current,M=ze.current,O=pe.current,Y=z.current;O&&(O.style.transform=`translate(${a.sx.toFixed(2)}px, ${a.sy.toFixed(2)}px) rotate(${(a.theta*a.sign*180/Math.PI).toFixed(3)}deg)`,O.style.opacity=a.fade.toFixed(3));const Q=M.geo.vertical;Y&&(Y.style.transform=`translate${Q?"Y":"X"}(${a.bx.toFixed(2)}px)`);const ee=Math.cos(a.theta*a.sign),ae=Math.sin(a.theta*a.sign),ne=Q?1.6:0,_e=Q?0:1.6;let Oe=!1;return M.geo.bridges.forEach((qe,We)=>{const et=qe.x-a.hinge.x,St=qe.y-a.hinge.y,it=a.hinge.x+et*ee-St*ae+a.sx,lt=a.hinge.y+et*ae+St*ee+a.sy,tt=qe.x+(Q?0:a.bx),ot=qe.y+(Q?a.bx:0),ut=it-tt,Xe=lt-ot,De=Math.hypot(ut,Xe),Ge=Z.current[We*2],nt=Z.current[We*2+1];if(!Ge||!nt)return;const Wt=a.phase!=="idle"&&!M.reduce;if(!a.snapped[We]){if(!Wt||De<.35){Ge.style.opacity="0",nt.style.opacity="0";return}const Vo=Be(De/M.stretch,0,1),Gt=De*.18,Yt=(1.7-1.15*Vo).toFixed(2),Kt=(Q?Gt:0)+ut/2,Zt=(Q?0:Gt)+Xe/2;Ge.setAttribute("d",`M${de(tt-ne)},${de(ot-_e)}Q${de(tt-ne+Kt)},${de(ot-_e+Zt)} ${de(it-ne)},${de(lt-_e)}`),nt.setAttribute("d",`M${de(tt+ne)},${de(ot+_e)}Q${de(tt+ne+ut-Kt)},${de(ot+_e+Xe-Zt)} ${de(it+ne)},${de(lt+_e)}`),Ge.style.strokeWidth=Yt,nt.style.strokeWidth=Yt,Ge.style.opacity="1",nt.style.opacity="1",a.span[We]=De;return}const Bt=(u-a.snapAt[We])/1e3/er;if(!Wt||Bt>=1||!a.snapAt[We]){Ge.style.opacity="0",nt.style.opacity="0";return}Oe=!0;const Ut=(1-Bt)*(1-Bt),At=(a.span[We]||M.stretch)*.5*Ut,jt=De>.01?ut/De:1,Xt=De>.01?Xe/De:0;Ge.setAttribute("d",`M${de(tt)},${de(ot)}L${de(tt+jt*At)},${de(ot+Xt*At)}`),nt.setAttribute("d",`M${de(it)},${de(lt)}L${de(it-jt*At)},${de(lt-Xt*At)}`),Ge.style.strokeWidth="0.9",nt.style.strokeWidth="0.9",Ge.style.opacity=Ut.toFixed(2),nt.style.opacity=Ut.toFixed(2)}),Oe},Pe=()=>{const u=ze.current;pe.current&&(pe.current.style.visibility="hidden"),u.controlled||Ye(!0),u.onTear?.()},ct=u=>{const a=ve.current,M=ze.current,O=Be((u-a.last)/1e3,.001,.034);a.last=u;const Y=tr(M.tearAngle);if(a.phase==="held"){const ae=M.geo.bridges.length;let ne=0;for(let Xe=0;Xe<ae;Xe+=1)a.snapped[Xe]||(ne+=1);const _e=ae?ne/ae:0,Oe=.92*(1-Be(M.resistance,0,.95)*_e),qe=Math.atan2(a.point.y-a.hinge.y,a.point.x-a.hinge.x),We=Be(or(qe-a.a0)*a.sign*Oe,0,Y+.1);a.theta+=(We-a.theta)*(1-Math.exp(-O/.035));const et=M.geo.vertical,St=Be(((et?a.point.y-a.start.y:a.point.x-a.start.x)||0)*.05,-2,4),it=Be(((et?a.point.x-a.start.x:a.point.y-a.start.y)||0)*.05,-3,3),lt=et?it:St,tt=et?St:it;a.sx+=(lt-a.sx)*(1-Math.exp(-O/.05)),a.sy+=(tt-a.sy)*(1-Math.exp(-O/.05));const ot=Math.hypot(a.sx,a.sy);let ut=0;M.geo.bridges.forEach((Xe,De)=>{if(a.snapped[De])return;2*Math.abs(Xe.mid-a.hingeV)*Math.sin(a.theta/2)+ot>M.stretch||a.theta>=Y?(a.snapped[De]=!0,a.snapAt[De]=u,a.bv-=560/M.geo.bridges.length):ut+=1}),ut===0&&(a.phase="free",a.bv-=150)}else if(a.phase==="free"){const ae=Math.cos(a.theta*a.sign),ne=Math.sin(a.theta*a.sign),_e=a.grab.x-a.hinge.x,Oe=a.grab.y-a.hinge.y,qe=a.point.x-a.hinge.x-(_e*ae-Oe*ne),We=a.point.y-a.hinge.y-(_e*ne+Oe*ae);a.sx+=(qe-a.sx)*(1-Math.exp(-O/.045)),a.sy+=(We-a.sy)*(1-Math.exp(-O/.045));const et=Y*.55+Be(a.pvx*9e-4*a.sign,-.3,.3);a.theta+=(et-a.theta)*(1-Math.exp(-O/.12))}else a.phase==="drop"?(a.age+=O,a.vy+=Zn*O,a.sx+=a.vx*O,a.sy+=a.vy*O,a.theta+=a.spin*O,a.age>.16&&(a.fade=Be(1-(a.age-.16)/.42,0,1)),a.fade<=0&&(a.phase="idle",Pe())):a.phase==="return"&&(a.thetaV+=(-300*a.theta-24*a.thetaV)*O,a.theta+=a.thetaV*O,a.sx+=(0-a.sx)*(1-Math.exp(-O/.07)),a.sy+=(0-a.sy)*(1-Math.exp(-O/.07)),Math.abs(a.theta)<8e-4&&Math.abs(a.thetaV)<.01&&Math.hypot(a.sx,a.sy)<.05&&(a.theta=0,a.thetaV=0,a.sx=0,a.sy=0,a.snapped=[],a.snapAt=[],a.span=[],a.phase="idle"));a.bv+=(-520*a.bx-30*a.bv)*O,a.bx+=a.bv*O;const Q=Je(u),ee=Math.abs(a.bx)>.02||Math.abs(a.bv)>.5;!document.hidden&&(a.phase!=="idle"||ee||Q)?a.raf=requestAnimationFrame(ct):(document.hidden||(a.bx=0,a.bv=0,Je(u)),a.raf=0)},je=()=>{const u=ve.current;u.raf||document.hidden||(u.last=performance.now(),u.raf=requestAnimationFrame(ct))};b.useEffect(()=>{const u=()=>{const a=ve.current;document.hidden&&a.raf?(cancelAnimationFrame(a.raf),a.raf=0):!document.hidden&&a.phase!=="idle"&&je()};return document.addEventListener("visibilitychange",u),()=>{document.removeEventListener("visibilitychange",u);const a=ve.current;a.raf&&(cancelAnimationFrame(a.raf),a.raf=0)}},[]);const x=()=>{const u=ve.current;cancelAnimationFrame(u.raf),Object.assign(u,{raf:0,phase:"idle",id:null,theta:0,thetaV:0,sx:0,sy:0,fade:1,age:0,bx:0,bv:0}),u.snapped=[],u.snapAt=[],u.span=[],pe.current&&(pe.current.style.visibility=""),Je(performance.now())};b.useEffect(()=>{if(C){ve.current.phase==="idle"&&pe.current&&(pe.current.style.visibility="hidden");return}J(!1),x()},[C]),b.useEffect(()=>{x()},[fe]),b.useEffect(()=>{const u=ve.current;return()=>cancelAnimationFrame(u.raf)},[]);const m=u=>{const a=Ne.current?.getBoundingClientRect();if(!a)return{x:0,y:0};const M=a.width/v||1;return{x:(u.clientX-a.left)/M,y:(u.clientY-a.top)/M}},I=()=>{const u=ve.current;cancelAnimationFrame(u.raf),u.raf=0,u.phase="idle",J(!0),Pe()},y=u=>{const a=ve.current;if(ge||C||u.button!==0||a.id!==null||a.phase==="drop")return;try{u.currentTarget.setPointerCapture(u.pointerId)}catch{}a.phase==="return"&&a.snapped.some(Boolean)&&x();const M=m(u);if(a.id=u.pointerId,a.start=M,a.point=M,a.pt=performance.now(),a.pvx=0,a.pvy=0,a.theta<.01){const ae=(fe.vertical?M.x:M.y)<fe.cross/2,ne=fe.ends[ae?1:0];a.sign=(ae?1:-1)*(fe.vertical?-1:1),a.hinge={x:ne.x,y:ne.y},a.hingeV=ne.v,pe.current&&(pe.current.style.transformOrigin=`${a.hinge.x}px ${a.hinge.y}px`)}const O=Math.cos(-a.theta*a.sign),Y=Math.sin(-a.theta*a.sign),Q=M.x-a.sx-a.hinge.x,ee=M.y-a.sy-a.hinge.y;a.grab={x:a.hinge.x+Q*O-ee*Y,y:a.hinge.y+Q*Y+ee*O},a.a0=Math.atan2(a.grab.y-a.hinge.y,a.grab.x-a.hinge.x)-a.theta*a.sign/.92,a.phase="held",a.thetaV=0,Ve.set(0),Le.set(0),A(!0),p?.(!0,.15),ze.current.reduce||je()},D=u=>{const a=ve.current;if(a.id!==u.pointerId)return;const M=m(u),O=performance.now(),Y=Math.max(.004,(O-a.pt)/1e3);a.pvx+=((M.x-a.point.x)/Y-a.pvx)*.35,a.pvy+=((M.y-a.point.y)/Y-a.pvy)*.35,a.pt=O,a.point=M;const Q=Be(Math.hypot(a.pvx,a.pvy)/900,0,1);p?.(!0,Q)},E=u=>{const a=ve.current;if(a.id===u.pointerId){a.id=null;try{u.currentTarget.hasPointerCapture(u.pointerId)&&u.currentTarget.releasePointerCapture(u.pointerId)}catch{}if(A(!1),p?.(!1,0),ze.current.reduce){u.type==="pointerup"&&Math.hypot(a.point.x-a.start.x,a.point.y-a.start.y)>28?I():x();return}if(a.phase==="free"&&u.type!=="pointerup")a.phase="return";else if(a.phase==="free"){const M=performance.now()-a.pt>80;a.vx=M?0:Be(a.pvx,-1600,1600),a.vy=M?0:Be(a.pvy,-1600,1200),a.spin=Be(a.vx*.004,-6,6)+1.2*a.sign,a.age=0,a.phase="drop"}else a.phase==="held"&&(a.phase="return");je()}},ue=u=>{const a=ve.current;if(u.key==="Escape"&&a.id!==null){u.stopPropagation();const M=a.id;a.id=null,u.currentTarget.hasPointerCapture(M)&&u.currentTarget.releasePointerCapture(M),A(!1),ze.current.reduce?x():(a.phase="return",je());return}ge||C||a.id!==null||a.phase==="drop"||u.key!=="Enter"&&u.key!==" "||(u.preventDefault(),u.repeat||I())};b.useEffect(()=>{const u=()=>{Ve.set(0),Le.set(0)};if(!ie||Ue||ge){u();return}const a=M=>{const O=He.current;if(!O||M.pointerType==="touch"||ve.current.id!==null)return;const Y=O.getBoundingClientRect(),Q=M.clientX-Y.left-Y.width/2,ee=M.clientY-Y.top-Y.height/2,ae=Math.hypot(Math.max(0,Math.abs(Q)-Y.width/2),Math.max(0,Math.abs(ee)-Y.height/2)),ne=1-Be(ae/Math.max(1,U),0,1),_e=ce*ne*ne*(3-2*ne);Le.set(Be(Q/(Y.width/2+U*.4),-1,1)*_e),Ve.set(-Be(ee/(Y.height/2+U*.4),-1,1)*_e)};return window.addEventListener("pointermove",a),document.addEventListener("pointerleave",u),window.addEventListener("blur",u),()=>{window.removeEventListener("pointermove",a),document.removeEventListener("pointerleave",u),window.removeEventListener("blur",u)}},[ie,Ue,ge,ce,U,Ve,Le]);const Fe={"--tt-w":`${v}px`,"--tt-h":`${w}px`,"--tt-stub":`${k}px`,"--tt-bg":q,"--tt-stub-bg":oe||q,"--tt-fibre":G||q,"--tt-ink":he,"--tt-edge":_||`color-mix(in srgb, ${he} 16%, transparent)`,"--tt-edge-w":S,"--tt-parallax":`${L}px`,"--tt-body-w":`${me?v:v-k}px`,"--tt-body-h":`${me?w-k:w}px`,"--tt-inset":`${Qn}px`,"--tt-span":Jn,"--tt-art-radius":`${i}px`,"--tt-fit":d,height:`${w*d}px`};return $("div",{ref:He,className:`tear-ticket${we?` ${we}`:""}`,"data-used":C?"":void 0,"data-orientation":r,"data-shift":C&&Te?me?"y":"x":void 0,"data-instant":P?"":void 0,"data-grabbing":le?"":void 0,"data-disabled":ge?"":void 0,style:Fe,children:[h("div",{ref:Ne,className:"tear-ticket__stage",children:$(rt.div,{className:"tear-ticket__plane",style:{transform:ht},children:[$("div",{ref:z,className:"tear-ticket__piece",children:[g?h("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${v} ${w}`,"aria-hidden":"true",children:h("path",{d:fe.bodyOutline})}):null,$("div",{className:"tear-ticket__paper",style:{clipPath:`path('${fe.body}')`},children:[R?h("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:R}):null,o?$("div",{className:"tear-ticket__art",children:[h(rt.img,{className:"tear-ticket__image",src:o,alt:n,draggable:!1,style:Ue?void 0:{transform:mt}}),s?h("div",{className:"tear-ticket__scrim"}):null]}):null,h(rt.div,{className:"tear-ticket__content",style:Ue?void 0:{transform:xt},children:t})]})]}),h("svg",{className:"tear-ticket__fibres","aria-hidden":"true",children:fe.bridges.map((u,a)=>$("g",{children:[h("path",{ref:M=>{Z.current[a*2]=M}}),h("path",{ref:M=>{Z.current[a*2+1]=M}})]},a))}),$("div",{ref:pe,className:"tear-ticket__piece tear-ticket__piece--stub",role:"button",tabIndex:ge||C?-1:0,"aria-label":ke,"aria-hidden":C||void 0,"aria-disabled":ge||void 0,onPointerDown:y,onPointerMove:D,onPointerUp:E,onPointerCancel:E,onLostPointerCapture:E,onKeyDown:ue,onDragStart:u=>u.preventDefault(),children:[g?h("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${v} ${w}`,"aria-hidden":"true",children:h("path",{d:fe.stubOutline})}):null,$("div",{className:"tear-ticket__paper tear-ticket__paper--stub",style:{clipPath:`path('${fe.stub}')`},children:[ye?h("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:ye}):null,h("div",{className:"tear-ticket__stub",children:e})]})]})]})}),h("span",{className:"tear-ticket__sr",role:"status",children:C?"Used":""})]})}function ar(t,e=2){const o=t.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=o.split(" ");if(n.length<=e)return n;const s=[],i=Math.ceil(n.length/e);for(let r=0;r<n.length;r+=i)s.push(n.slice(r,r+i).join(" "));return s}function sr(t,e,o,n,s){if(!t.length||n<=0||e<=0)return 1;const i=Math.max(...t.map(f=>f.length)),r=.61*n,l=t.length*s;return Math.max(.35,Math.min(1,r>0?e/(i*r):1,l>0&&o>0?o/l:1))}const mo=({presenter:t,event:e,title:o,footerLeft:n,footerRight:s,stubLabel:i,stubHint:r="DRAG STUB",watermark:l,width:f=660,theme:c,disabled:p=!1,torn:v,onTear:w,ariaLabel:k="Tear off the right ticket stub to activate reward"})=>{const F=!!Ht(),W=pt.aspect,H=Math.round(f/W),K=Math.round((1-pt.perforation)*f),B=f-K,T=Math.round(pt.cornerRadius*f),X=Math.max(10,Math.round(pt.notchRadius*f*.88)),N=Ee.padding*f,te=Ee.labelTop*f,ie=Math.max(11,Ee.labelSize*f),ce=Math.max(15,Ee.labelLead*f),U=Ee.nameTop*f*.94,L=Ee.nameSize*f*.95,j=Ee.nameLead*f*.95,q=Ee.footerTop*f,he=b.useMemo(()=>ar(o,2),[o]),g=b.useMemo(()=>sr(he,B-N*1.45,q-U-f*.025,L,j),[he,B,N,q,U,f,L,j]),_={position:"absolute",inset:0,width:f,height:H},S=()=>h(Ao,{colorBack:c.colorBack,colorFront:c.colorFront,shape:c.shape,type:c.type,size:c.size,scale:c.scale,rotation:14,speed:F?0:c.speed,style:_}),oe=b.useCallback((G,R)=>{G?(at.startRipLoop(),at.updateRipSpeed(R)):at.stopRipLoop()},[]);return b.useEffect(()=>()=>at.stopRipLoop(),[]),h("div",{className:"w-full flex justify-center drop-shadow-[0_26px_54px_rgba(0,0,0,0.68)]",children:h(ir,{orientation:"horizontal",width:f,height:H,stubSize:K,radius:T,notch:X,holes:13,holeSize:Math.max(5,Math.round(f*.0095)),roughness:.8,tearAngle:28,stretch:28,resistance:.42,rotate:0,tilt:!0,tiltMax:8,parallax:5,background:c.colorBack,stubBackground:c.colorBack,fibreColor:c.fibreColor,color:c.inkColor,border:!0,borderColor:c.borderColor,borderWidth:1.25,recenter:!0,disabled:p,torn:v,onTear:()=>{at.stopRipLoop(),w()},onDragStateChange:oe,ariaLabel:k,bodyBackgroundLayer:S(),stubBackgroundLayer:S(),stub:$("div",{className:"relative w-full h-full flex items-center justify-center select-none overflow-hidden",style:{color:c.inkColor},children:[h("div",{"aria-hidden":"true",className:"pointer-events-none absolute left-0 top-5 bottom-5 w-[2px]",style:{backgroundImage:`repeating-linear-gradient(to bottom, ${c.inkColor}45 0 8px, transparent 8px 16px)`}}),h("div",{"aria-hidden":"true",className:"pointer-events-none absolute inset-0 grid place-items-center font-black tabular-nums",style:{color:c.watermarkColor,opacity:.45},children:h("span",{style:{writingMode:"vertical-rl",fontSize:Math.round(Ee.watermarkSize*f*.88),lineHeight:1,letterSpacing:"-0.04em"},children:l})}),$("div",{className:"relative z-10 flex items-center gap-2",children:[h("span",{className:"font-black uppercase whitespace-nowrap",style:{writingMode:"vertical-rl",fontSize:Math.max(18,Math.round(Ee.stubSize*f*.52)),letterSpacing:"0.04em"},children:i}),!p&&h("span",{className:"font-mono font-bold uppercase whitespace-nowrap opacity-80",style:{writingMode:"vertical-rl",fontSize:Math.max(9,Math.round(f*.016)),letterSpacing:"0.16em",color:c.secondaryInkColor},children:r})]})]}),children:$("div",{className:"relative w-full h-full select-none",style:{color:c.inkColor},children:[$("div",{className:"absolute uppercase font-bold tracking-[0.04em]",style:{left:N,top:te,fontSize:ie,lineHeight:`${ce}px`},children:[h("div",{style:{color:c.secondaryInkColor},children:t}),h("div",{children:e})]}),h("div",{className:"absolute font-black uppercase",style:{left:N,top:U,fontSize:L*g,lineHeight:`${j*g}px`,letterSpacing:"-0.025em"},children:he.map((G,R)=>h("div",{children:G},R))}),$("div",{className:"absolute uppercase font-bold whitespace-nowrap flex items-center gap-2",style:{left:N,top:q,fontSize:Math.max(10.5,Ee.footerSize*f*.92),letterSpacing:"0.03em",color:c.secondaryInkColor},children:[h("span",{children:n}),h("span",{"aria-hidden":"true",children:"·"}),h("span",{className:"font-mono",children:s})]})]})})})},cr="m9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0",lr="0 0 245.25 214.5";function ur(t){return t==="mythic"?"MYTHIC JACKPOT":`${Dt[t].label.toUpperCase()} DROP`}const fr={common:{cardColor:"#f8fafc",groundColor:"#cbd5e1",inkColor:"#0f172a",badgeTextColor:"#ffffff",lineColor:"#94a3b8",colors:["#94a3b8","#cbd5e1","#e2e8f0","#93c5fd","#cbd5e1"]},uncommon:{cardColor:"#ecfdf5",groundColor:"#a7f3d0",inkColor:"#064e3b",badgeTextColor:"#ecfdf5",lineColor:"#34d399",colors:["#10b981","#34d399","#6ee7b7","#2dd4bf","#a7f3d0"]},rare:{cardColor:"#f0f9ff",groundColor:"#bae6fd",inkColor:"#0c4a6e",badgeTextColor:"#ffffff",lineColor:"#38bdf8",colors:["#06b6d4","#38bdf8","#818cf8","#67e8f9","#3b82f6"]},epic:{cardColor:"#faf5ff",groundColor:"#ddd6fe",inkColor:"#2e1065",badgeTextColor:"#ffffff",lineColor:"#a855f7",colors:["#a855f7","#d946ef","#818cf8","#f472b6","#c084fc"]},legendary:{cardColor:"#fffbeb",groundColor:"#fde68a",inkColor:"#451a03",badgeTextColor:"#fffbeb",lineColor:"#f59e0b",colors:["#f59e0b","#fbbf24","#fef08a","#fb923c","#facc15"]},mythic:{cardColor:"#fff7ed",groundColor:"#fed7aa",inkColor:"#450a19",badgeTextColor:"#fffbeb",lineColor:"#f43f5e",colors:["#f43f5e","#fbbf24","#ec4899","#fde047","#fb923c"]}};function dr(t,e){return t==="mythic"||e>=30?{texture:{...Ct,colorBack:"#f43f5e",colorFront:"#fef08a",colorHighlight:"#fda4af",shape:"warp",type:"random",size:.55,scale:1.4,speed:.45},gradient:{...Tt,colorLight:"#fef9c3",colorMid:"#fb7185",colorDark:"#e11d48"},layout:{...Ee,inkColor:"#3b0614",watermarkColor:"#fffbeb",watermarkOpacity:.55}}:t==="legendary"||e>=25?{texture:{...Ct,colorBack:"#ea580c",colorFront:"#fef3c7",colorHighlight:"#fbbf24",shape:"warp",type:"random",size:.55,scale:1.35,speed:.4},gradient:{...Tt,colorLight:"#fffbeb",colorMid:"#fbbf24",colorDark:"#d97706"},layout:{...Ee,inkColor:"#361503",watermarkColor:"#fffbeb",watermarkOpacity:.58}}:t==="epic"||e>=20?{texture:{...Ct,colorBack:"#9333ea",colorFront:"#f5d0fe",colorHighlight:"#e9d5ff",shape:"warp",type:"random",size:.55,scale:1.45,speed:.38},gradient:{...Tt,colorLight:"#fdf4ff",colorMid:"#d8b4fe",colorDark:"#9333ea"},layout:{...Ee,inkColor:"#240747",watermarkColor:"#fdf4ff",watermarkOpacity:.56}}:{texture:{...Ct,colorBack:"#0284c7",colorFront:"#e0f2fe",colorHighlight:"#7dd3fc",shape:"wave",type:"random",size:.55,scale:1.3,speed:.36},gradient:{...Tt,colorLight:"#f0f9ff",colorMid:"#7dd3fc",colorDark:"#0284c7"},layout:{...Ee,inkColor:"#062238",watermarkColor:"#f0f9ff",watermarkOpacity:.56}}}function go(t,e){return t==="nano"||e==="legendary"||e==="mythic"?{colorBack:"#d97706",colorFront:"#fef3c7",inkColor:"#2e1203",secondaryInkColor:"#5c2608",watermarkColor:"#fffbeb",fibreColor:"#fef3c7",borderColor:"rgba(253, 230, 138, 0.65)",shape:"warp",type:"random",size:.6,scale:1.4,speed:.42}:e==="epic"?{colorBack:"#9333ea",colorFront:"#f3e8ff",inkColor:"#210740",secondaryInkColor:"#4a1278",watermarkColor:"#faf5ff",fibreColor:"#f3e8ff",borderColor:"rgba(233, 213, 255, 0.6)",shape:"warp",type:"random",size:.6,scale:1.45,speed:.38}:{colorBack:"#0284c7",colorFront:"#e0f2fe",inkColor:"#062338",secondaryInkColor:"#0b3e63",watermarkColor:"#f0f9ff",fibreColor:"#e0f2fe",borderColor:"rgba(186, 230, 253, 0.6)",shape:"wave",type:"random",size:.58,scale:1.35,speed:.36}}function pr(t,e){if(e?.discount_percent)return e.discount_percent;const o=t.match(/(\d+)\s*%/);return o?parseInt(o[1],10):15}function hr(t,e){if(e?.days)return e.days;const o=t.match(/\+?(\d+)\s*(?:Free\s*)?(?:VPS\s*)?Day/i);return o?parseInt(o[1],10):3}function mr(t){const e=t.replace(/[^A-Z0-9#]/gi,"").toUpperCase();return e.length<=6?e:`#${e.slice(-4)}`}const gr=({servers:t,selectedId:e,onChange:o,isPreview:n})=>{const[s,i]=b.useState(!1),r=b.useRef(null),l=t.find(f=>f.id===e)||t[0];return b.useEffect(()=>{if(!s)return;const f=p=>{r.current&&!r.current.contains(p.target)&&i(!1)},c=p=>{p.key==="Escape"&&i(!1)};return document.addEventListener("mousedown",f),document.addEventListener("keydown",c),()=>{document.removeEventListener("mousedown",f),document.removeEventListener("keydown",c)}},[s]),t.length===0?$("div",{className:"inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.05] px-4 py-2 text-xs font-semibold text-slate-300",children:[h(Jt,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),h("span",{children:n?"Preview Target: vps-demo-01":"No active VPS — saved in Loot Bag"})]}):$("div",{ref:r,className:"relative",children:[$("button",{type:"button",onClick:()=>i(f=>!f),"aria-haspopup":"listbox","aria-expanded":s,className:"inline-flex items-center gap-2.5 rounded-full border border-white/[0.15] bg-[#0c111e]/[0.90] hover:bg-[#131a2d] px-4 py-2.5 text-xs font-bold text-white shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition cursor-pointer",children:[h("span",{className:"w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]"}),h(Jt,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),h("span",{className:"max-w-[180px] truncate",children:l?.name}),h(Zo,{className:`w-4 h-4 text-slate-400 transition-transform duration-150 ${s?"rotate-180 text-white":""}`})]}),h(bo,{children:s&&$(rt.div,{role:"listbox",initial:{opacity:0,y:6,scale:.96},animate:{opacity:1,y:0,scale:1},exit:{opacity:0,y:4,scale:.96},transition:{duration:.16,ease:[.23,1,.32,1]},className:"absolute left-0 bottom-full mb-2 z-50 min-w-[230px] max-h-[210px] overflow-y-auto rounded-2xl border border-white/[0.15] bg-[#0b0f1b]/[0.98] backdrop-blur-xl p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.9)]",children:[h("div",{className:"px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400",children:"Select Target Server"}),t.map(f=>{const c=f.id===l?.id;return $("button",{type:"button",role:"option","aria-selected":c,onClick:()=>{o(f.id),i(!1)},className:`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition cursor-pointer ${c?"bg-white/[0.12] text-white":"text-slate-300 hover:bg-white/[0.06] hover:text-white"}`,children:[$("span",{className:"flex items-center gap-2 min-w-0",children:[h("span",{className:`w-1.5 h-1.5 rounded-full shrink-0 ${c?"bg-cyan-400":"bg-slate-600"}`}),h("span",{className:"truncate",children:f.name})]}),c&&h(Qo,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"})]},f.id)})]})})]})},kr=({rarity:t,prizeLabel:e,prizeType:o,finalBolts:n,bonusBolts:s=0,multiplierApplied:i=1,sourceTag:r="VERTEX DROP",serial:l="#2027",notice:f,badgeAwarded:c,delivery:p,isPreview:v=!1,servers:w=[],fromGiftBox:k=!1,onClose:F,onBurnRecharge:W,onActivateFreeVps:H,onRedeemVpsDays:K})=>{const B=!!Ht(),T=Dt[t],X=t==="epic"||t==="legendary"||t==="mythic",N=t==="mythic",[te,ie]=b.useState(0),[ce,U]=b.useState(!1),[L,j]=b.useState(!1),[q,he]=b.useState(!1),[g,_]=b.useState(!1),[S,oe]=b.useState(w[0]?.id??0),G=b.useRef(null),[R,ye]=b.useState(680);b.useEffect(()=>{w.length>0&&!S&&oe(w[0].id)},[w,S]),b.useEffect(()=>{const Z=setTimeout(()=>ie(Math.round(n)),140);return()=>clearTimeout(Z)},[n]),b.useEffect(()=>{const Z=G.current;if(!Z)return;const me=()=>{ye(Math.max(310,Math.min(720,Z.clientWidth)))};me();const fe=new ResizeObserver(me);return fe.observe(Z),()=>fe.disconnect()},[o]);const Te=fr[t],ge=pr(e,p),ke=hr(e,p),we=p?.voucher_code||"VTX-LOOTBAG",Ue=p?.expires_days||(ge>=25?21:14),$e=mr(l),be=w.find(Z=>Z.id===S)?.name||(v?"vps-demo-01":"your server"),Ye=b.useMemo(()=>dr(t,ge),[t,ge]),C=b.useMemo(()=>go("nano",t),[t]),le=b.useMemo(()=>go("days",t),[t]),A=o!=="vps_voucher"&&o!=="wheel_recharge"&&o!=="vps_nano_pass"&&o!=="vps_days",P=b.useMemo(()=>{if(o==="two_x_token")return[{label:"BOOST",value:"2× NEXT SPIN"},{label:"LIMIT",value:"UP TO 1,000 BOLTs"},{label:"STATUS",value:"LOOT BAG READY"}];if(o==="site_slot")return[{label:"UPGRADE",value:"+1 SITE SLOT"},{label:"DURATION",value:"PERMANENT"},{label:"STATUS",value:"ACTIVE NOW"}];const Z=r.replace(/\s*·\s*2027/i,"").trim(),me=N?"MYTHIC":T.label.toUpperCase();return[{label:"REWARD",value:n>0?`+${Math.round(n).toLocaleString()} BOLTs`:e.toUpperCase()},{label:"TIER",value:`${me} · ${Z}`},{label:"STATUS",value:i>1?`${i}× BOOSTED`:"WALLET CREDITED"}]},[o,n,e,T.label,N,r,i]),J=()=>{typeof navigator<"u"&&navigator.clipboard&&navigator.clipboard.writeText(we).catch(()=>{}),U(!0),setTimeout(()=>U(!1),1800)},d=async()=>{if(!q){he(!0);try{at.playVaultBurst("epic"),await W?.(p?.inventory_id??null,v),j(!0)}finally{he(!1)}}},Ke=()=>{at.playVaultBurst("legendary"),setTimeout(()=>{H?.(p?.inventory_id??null,v)},440)},He=async()=>{at.playVaultBurst(t),!(!S&&!v)&&(await K?.(p?.inventory_id??null,S,v),_(!0))},Ne=Math.max(310,Math.min(700,R)),z=Math.max(310,Math.min(670,R)),pe=f||c?$("div",{className:"mt-3.5 flex flex-col items-center gap-1.5 text-center max-w-md",children:[f&&$("p",{className:"inline-flex items-center gap-1.5 text-[11px] font-medium text-cyan-200/90 leading-snug",children:[h(qo,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),h("span",{children:f})]}),c&&$("span",{className:"inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-200/95",children:[h(Wo,{className:"w-3.5 h-3.5 text-amber-300 shrink-0"}),$("span",{children:["Commemorative Badge Unlocked · ",c.label]})]})]}):null;return $(rt.div,{ref:G,initial:B?{opacity:0}:{opacity:0,y:k?64:26,scale:k?.82:.92,rotateY:X&&A?-72:0},animate:{opacity:1,y:0,scale:1,rotateY:0},exit:{opacity:0,y:16,scale:.95},transition:{type:"spring",stiffness:240,damping:23,mass:.9},style:{perspective:"1200px"},className:"relative w-full max-w-[720px] mx-auto flex flex-col items-center",children:[h("div",{"aria-hidden":"true",className:"pointer-events-none absolute -inset-12 rounded-full blur-3xl opacity-45",style:{background:`radial-gradient(circle, ${T.glow} 0%, transparent 66%)`}}),h("div",{className:"relative z-10 mb-3 flex items-center justify-center",children:$("div",{className:"inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.18em] border bg-[#080c16]/[0.85] backdrop-blur-md",style:{color:T.text,borderColor:T.border,boxShadow:`0 8px 24px -6px rgba(0,0,0,0.7), 0 0 18px ${T.glow}`},children:[h(jo,{className:"w-3.5 h-3.5 shrink-0"}),h("span",{children:ur(t)}),h("span",{className:"opacity-40",children:"·"}),h("span",{className:"text-[10px] font-mono tracking-wider text-slate-200",children:r}),v&&$(Mt,{children:[h("span",{className:"opacity-40",children:"·"}),h("span",{className:"text-[10px] font-bold text-amber-300",children:"PREVIEW"})]})]})}),$("div",{className:"relative z-10 w-full flex flex-col items-center",children:[o==="vps_voucher"&&$("div",{className:"w-full flex flex-col items-center",children:[h("div",{className:"drop-shadow-[0_28px_56px_rgba(0,0,0,0.75)]",children:h(jn,{name:`-${ge}% OFF VPS`,presenter:"VERTEX CLOUD PRESENTS",event:"VPS DISCOUNT VOUCHER",venue:`CODE: ${we}`,dates:`VALID ${Ue} DAYS`,stubText:"VOUCHER",watermark:`-${ge}%`,width:Ne,texture:Ye.texture,gradient:Ye.gradient,layout:Ye.layout,tilt:{maxTilt:10,scale:1.025,glare:.18}})}),$("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[h("button",{type:"button",onClick:J,className:"inline-flex items-center justify-center gap-2 rounded-full border border-white/[0.15] bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:ce?$(Mt,{children:[h(Xo,{className:"w-4 h-4 text-emerald-300 shrink-0"}),$("span",{children:["Copied ",we]})]}):$(Mt,{children:[h(Go,{className:"w-4 h-4 text-cyan-300 shrink-0"}),h("span",{children:"Copy"}),h("span",{className:"font-mono text-cyan-200",children:we})]})}),h("button",{type:"button",onClick:()=>F(!1),className:"rounded-full px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_30px_rgba(0,0,0,0.55)] transition cursor-pointer hover:brightness-105 active:scale-[0.98]",style:{background:`linear-gradient(135deg, #FFFFFF, ${T.color})`},children:"Save & Continue"})]}),pe]}),o==="wheel_recharge"&&$("div",{className:"w-full max-w-[470px] flex flex-col items-center",children:[h("div",{className:"w-full rounded-3xl overflow-hidden border bg-[#0b0f1b]",style:{borderColor:"rgba(244, 63, 94, 0.36)",boxShadow:"0 26px 64px -12px rgba(0,0,0,0.88), 0 0 42px rgba(244,63,94,0.2)"},children:h(Kn,{label:"Hold to Burn Cooldown",holdMs:1200,burnMs:2050,background:"#0c101c",afterBackground:"#070a13",glow:"#f43f5e",colors:["#3b0764","#be123c","#f59e0b","#fef3c7"],onConfirm:d,style:{width:"100%",minHeight:315},after:$("div",{className:"flex flex-col items-center justify-center text-center px-7 py-7",children:[h("div",{className:"w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mb-3",children:h(Qt,{className:"w-6 h-6 text-emerald-300"})}),h("div",{className:"text-xl font-black text-white",children:"Cooldown Incinerated"}),h("p",{className:"text-xs text-slate-200 mt-1.5 max-w-xs leading-relaxed",children:v?"Preview complete — in live mode this immediately wipes your Daily Wheel timer.":"Your Daily Wheel timer has been wiped clean. Spin again right now."}),h("button",{type:"button",onClick:()=>F(!0),className:"mt-5 rounded-full bg-gradient-to-r from-emerald-300 to-cyan-300 px-8 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_28px_rgba(0,0,0,0.6)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer",children:"Spin Again Now"})]}),children:$("div",{className:"flex flex-col items-center text-center px-5 pt-2",children:[h("div",{className:"w-12 h-12 rounded-2xl bg-rose-500/[0.15] border border-rose-400/[0.35] flex items-center justify-center text-rose-300 mb-3",children:h(Qt,{className:"w-6 h-6"})}),h("h3",{className:"text-2xl font-black text-white tracking-tight",children:"Wheel Recharge Token"}),h("p",{className:"text-xs text-slate-300 mt-1.5 max-w-[300px] leading-relaxed",children:"Press and hold below to burn away your active wheel cooldown immediately, or store it in your Loot Bag."})]})})}),!L&&h("button",{type:"button",onClick:()=>F(!1),className:"mt-4 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer px-4 py-1.5 rounded-full hover:bg-white/[0.06]",children:"Save to Loot Bag for later"}),pe]}),o==="vps_nano_pass"&&$("div",{className:"w-full flex flex-col items-center",children:[h(mo,{presenter:"VERTEX CLOUD PRESENTS",event:"FREE 1-MONTH SERVER PASS",title:"FREE VPS NANO",footerLeft:"13GB RAM · 3 vCPU · 100GB NVMe",footerRight:"0 BOLTs",stubLabel:"TEAR TO DEPLOY",stubHint:"DRAG STUB",watermark:"NANO",width:z,theme:C,onTear:Ke,ariaLabel:"Tear off the right ticket stub to launch your Free VPS Nano"}),$("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-4",children:[$("span",{className:"text-xs font-medium text-amber-100/90",children:["Drag the right stub to launch ",h("strong",{className:"text-white",children:"VPS Nano (0 BOLTs)"})]}),h("button",{type:"button",onClick:()=>F(!1),className:"rounded-full border border-white/[0.15] bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2 text-xs font-bold text-white transition cursor-pointer",children:"Keep in Loot Bag"})]}),pe]}),o==="vps_days"&&$("div",{className:"w-full flex flex-col items-center",children:[h(mo,{presenter:"VERTEX CLOUD PRESENTS",event:g?"EXTENSION VALIDATED":"SERVER EXPIRY EXTENSION",title:`+${ke} VPS DAYS`,footerLeft:g?`APPLIED TO ${be.toUpperCase()}`:"EXTENDS EXPIRY & ACTIVITY",footerRight:g?"REDEEMED":$e,stubLabel:!v&&w.length===0?"LOOT BAG":"TEAR TO APPLY",stubHint:"DRAG STUB",watermark:`+${ke}D`,width:z,theme:le,torn:g,disabled:!v&&w.length===0,onTear:He,ariaLabel:`Tear off the right ticket stub to apply +${ke} free VPS days`}),g?$(rt.div,{initial:{opacity:0,y:8},animate:{opacity:1,y:0},transition:{duration:.24,ease:[.23,1,.32,1]},className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[$("span",{className:"inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/[0.15] px-4 py-2 text-xs font-bold text-emerald-200",children:[h(Yo,{className:"w-4 h-4 text-emerald-300 shrink-0"}),$("span",{children:["+",ke," Days Applied to ",h("strong",{className:"text-white",children:be}),v?" (Preview)":""]})]}),h("button",{type:"button",onClick:()=>F(!1),className:"rounded-full bg-emerald-400 hover:bg-emerald-300 px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition cursor-pointer active:scale-[0.98]",children:"Done"})]}):$("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[h(gr,{servers:w,selectedId:S,onChange:oe,isPreview:v}),h("button",{type:"button",onClick:()=>F(!1),className:"rounded-full border border-white/[0.15] bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:"Save to Loot Bag"})]}),pe]}),A&&$("div",{className:"w-full flex flex-col items-center",children:[h("div",{className:"w-full max-w-[460px] h-[495px] -my-4",children:h(bn,{fields:P,link:"https://vertexnodes.top",badge:"VT",footer:"vertexnodes.top",serial:$e,markPath:cr,markViewBox:lr,autoSpin:!0,spinSpeed:28,defaultAngle:16,background:"transparent",cardColor:Te.cardColor,groundColor:Te.groundColor,inkColor:Te.inkColor,badgeTextColor:Te.badgeTextColor,lineColor:Te.lineColor,colors:Te.colors,style:{width:"100%",height:"100%"},ariaLabel:`Vertex ${e} Pass`})}),$("div",{className:"mt-2 flex flex-wrap items-center justify-center gap-4",children:[n>0?$("div",{className:"inline-flex items-center gap-2",children:[h(Jo,{className:"w-6 h-6 text-amber-400 shrink-0"}),$("span",{className:"text-3xl font-black tabular-nums tracking-tight",style:{color:N?"#FEF08A":T.text},children:["+",h(Ko,{value:te})]}),h("span",{className:"text-xs font-extrabold uppercase tracking-wider text-amber-300",children:"BOLTs"})]}):h("span",{className:"text-lg font-black text-white",children:e}),h("button",{type:"button",onClick:()=>F(!1),className:"rounded-full px-8 py-3 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_14px_34px_rgba(0,0,0,0.65)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer",style:{background:N?"linear-gradient(135deg, #FEF08A, #F59E0B, #FB7185)":`linear-gradient(135deg, #FFFFFF, ${T.color})`},children:v?"Close Preview":"Collect & Continue"})]}),s>0&&$("p",{className:"mt-1.5 text-[11px] font-semibold text-cyan-200",children:["Includes +",Math.round(s).toLocaleString()," Booster Bonus (",i,"×)"]}),pe]})]})]})};export{_r as P,kr as R,Sr as a,ur as f,wr as g,at as s};
