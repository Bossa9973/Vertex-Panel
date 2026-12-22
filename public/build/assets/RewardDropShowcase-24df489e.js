var Fo=Object.defineProperty;var Bo=(t,e,o)=>e in t?Fo(t,e,{enumerable:!0,configurable:!0,writable:!0,value:o}):t[e]=o;var B=(t,e,o)=>(Bo(t,typeof e!="symbol"?e+"":e,o),o);import{D as p,d4 as xo,E as V,de as Uo,d1 as zo,d7 as Lo,ae as No,cL as Io,df as Po,cG as Oo,dg as Do,c$ as qo,r as g,O as Mt,j as we,bX as Ho,dh as Wo,am as Xo,bP as jo,bQ as Yo,di as Qt,bV as Go,ao as Jt,dj as Ko,ct as Zo}from"./vendor-react-c9b79ebf.js";import{R as Dt,d as Qo}from"./main-7ca4b4df.js";import{m as We,A as bo,u as qt,a as eo,b as zt,c as Et}from"./vendor-ui-heavy-8aa5fa93.js";const to="vertex_rewards_sfx_muted",Jo=["charge","tick","pop","chime_hi","whoosh","impact_low","boom_sub","riser","shimmer","pad_swell","choir_pad","coins_shower","coins_cascade","land","count_tick","count_done","rip","stamp","coin","error","ui_click"];class en{constructor(){B(this,"ctx",null);B(this,"masterGain",null);B(this,"compressor",null);B(this,"muted",!1);B(this,"buffers",new Map);B(this,"loadingUrls",new Map);B(this,"warnedMissing",new Set);B(this,"lastRateByCue",new Map);B(this,"preloadedDefault",!1);B(this,"lastCountTickMs",0);B(this,"chargeLoop",null);B(this,"ripLoop",null);try{this.muted=typeof window<"u"&&window.localStorage.getItem(to)==="true"}catch{this.muted=!1}typeof window<"u"&&this.bindGestureUnlock()}bindGestureUnlock(){const e=()=>{this.muted||(this.ensureContext(),this.ensureDefaultPreload()),window.removeEventListener("pointerdown",e,!0),window.removeEventListener("keydown",e,!0)};window.addEventListener("pointerdown",e,{capture:!0,passive:!0}),window.addEventListener("keydown",e,{capture:!0,passive:!0})}isMuted(){return this.muted}setMuted(e){this.muted=e,e&&(this.stopChargeHum(),this.stopRipLoop()),this.masterGain&&this.ctx&&this.masterGain.gain.setTargetAtTime(e?0:.5,this.ctx.currentTime,.015);try{typeof window<"u"&&window.localStorage.setItem(to,String(e))}catch{}}toggleMute(){const e=!this.muted;return this.setMuted(e),e}ensureContext(){if(this.muted||typeof window>"u")return null;const e=window.AudioContext||window.webkitAudioContext;return e?(this.ctx||(this.ctx=new e,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=.5,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=20,this.compressor.ratio.value=6,this.compressor.attack.value=.004,this.compressor.release.value=.18,this.masterGain.connect(this.compressor),this.compressor.connect(this.ctx.destination)),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}getOutputNode(){return!this.ensureContext()||!this.masterGain?null:this.masterGain}pickPreferredExt(){try{if(document.createElement("audio").canPlayType('audio/ogg; codecs="vorbis"'))return"ogg"}catch{}return"mp3"}preload(e){if(typeof window>"u")return;const o=Object.entries(e);if(o.length===0)return;(window.requestIdleCallback||(s=>window.setTimeout(s,120)))(()=>{const s=window.AudioContext||window.webkitAudioContext;if(!s)return;if(!this.ctx)try{this.ctx=new s,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=this.muted?0:.5,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=20,this.compressor.ratio.value=6,this.compressor.attack.value=.004,this.compressor.release.value=.18,this.masterGain.connect(this.compressor),this.compressor.connect(this.ctx.destination)}catch{return}const i=this.ctx;o.forEach(([r,f])=>{this.buffers.has(r)||this.loadingUrls.has(r)||(this.loadingUrls.set(r,f),fetch(f).then(d=>{if(!d.ok)throw new Error(`HTTP ${d.status}`);return d.arrayBuffer()}).then(d=>i.decodeAudioData(d.slice(0))).then(d=>{this.buffers.set(r,d)}).catch(()=>{this.warnMissingOnce(r,f)}).finally(()=>{this.loadingUrls.delete(r)}))})})}ensureDefaultPreload(){if(this.preloadedDefault||typeof window>"u")return;this.preloadedDefault=!0;const e=this.pickPreferredExt(),o={};for(const n of Jo)o[n]=`/sfx/${n}.${e}?v=2`;this.preload(o)}warnMissingOnce(e,o){this.warnedMissing.has(e)||(this.warnedMissing.add(e),console.warn(`[soundEngine] SFX sample "${e}" unavailable${o?` (${o})`:""}; falling back to synthesized cue.`))}nextVariedRate(e,o=1,n=.06){if(n<=0)return o;const s=this.lastRateByCue.get(e);let i=o;for(let r=0;r<5;r++){const f=(Math.random()*2-1)*n;if(i=Math.max(.4,Math.min(2.4,o*(1+f))),s===void 0||Math.abs(i-s)>=.025)break}return this.lastRateByCue.set(e,i),i}playSample(e,o={}){const n=this.ensureContext(),s=this.getOutputNode();if(!n||!s)return!1;this.ensureDefaultPreload();const i=this.buffers.get(e);if(!i)return this.loadingUrls.has(e)||this.warnMissingOnce(e),!1;const{gain:r=.75,rate:f=1,pitchVar:d=.06,loop:l=!1,filterFreq:h}=o,x=n.createBufferSource();x.buffer=i,x.loop=l,x.playbackRate.value=this.nextVariedRate(e,f,d);const S=n.createGain();if(S.gain.value=Math.max(.001,Math.min(1.5,r)),h&&h>0){const v=n.createBiquadFilter();v.type="lowpass",v.frequency.value=h,x.connect(v),v.connect(S)}else x.connect(S);return S.connect(s),x.start(n.currentTime),!0}vibrate(e=20){try{typeof navigator<"u"&&typeof navigator.vibrate=="function"&&navigator.vibrate(e)}catch{}}playTick(e=.5){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const s=Math.min(1,Math.max(0,e)),i=.16+s*.44,r=.88+s*.36;if(this.playSample("tick",{gain:i,rate:r,pitchVar:.07}))return;const f=o.currentTime,d=o.createOscillator(),l=o.createGain(),h=(620+s*520)*this.nextVariedRate("synth_tick",1,.06);d.type="triangle",d.frequency.setValueAtTime(h,f),d.frequency.exponentialRampToValueAtTime(220,f+.032),l.gain.setValueAtTime(.035+s*.085,f),l.gain.exponentialRampToValueAtTime(1e-4,f+.04),d.connect(l),l.connect(n),d.start(f),d.stop(f+.045)}playSpinWhoosh(){if(this.playSample("whoosh",{gain:.55,rate:1,pitchVar:.06}))return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,s=e.createOscillator(),i=e.createGain(),r=e.createBiquadFilter();s.type="sawtooth",s.frequency.setValueAtTime(140,n),s.frequency.exponentialRampToValueAtTime(520,n+.32),s.frequency.exponentialRampToValueAtTime(180,n+.65),r.type="lowpass",r.frequency.setValueAtTime(300,n),r.frequency.exponentialRampToValueAtTime(1800,n+.3),r.frequency.exponentialRampToValueAtTime(400,n+.65),i.gain.setValueAtTime(.001,n),i.gain.linearRampToValueAtTime(.09,n+.14),i.gain.exponentialRampToValueAtTime(1e-4,n+.68),s.connect(r),r.connect(i),i.connect(o),s.start(n),s.stop(n+.7)}playNearMiss(){const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,s=e.createOscillator(),i=e.createGain();s.type="sine",s.frequency.setValueAtTime(310,n),s.frequency.exponentialRampToValueAtTime(195,n+.18),i.gain.setValueAtTime(.08,n),i.gain.exponentialRampToValueAtTime(1e-4,n+.2),s.connect(i),i.connect(o),s.start(n),s.stop(n+.22)}startChargeHum(){if(this.chargeLoop)return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;this.ensureDefaultPreload();const n=e.createBiquadFilter();n.type="lowpass",n.frequency.setValueAtTime(300,e.currentTime),n.Q.value=1.6;const s=e.createGain();s.gain.setValueAtTime(.001,e.currentTime),s.gain.linearRampToValueAtTime(.32,e.currentTime+.08),n.connect(s),s.connect(o);const i=this.buffers.get("charge");if(i){const r=e.createBufferSource();r.buffer=i,r.loop=!0,r.playbackRate.setValueAtTime(.8,e.currentTime),r.connect(n),r.start(e.currentTime),this.chargeLoop={source:r,gain:s,filter:n,isSample:!0}}else{const r=e.createOscillator();r.type="sawtooth",r.frequency.setValueAtTime(110,e.currentTime),r.connect(n),r.start(e.currentTime),this.chargeLoop={source:r,gain:s,filter:n,isSample:!1}}}updateChargeHum(e){if(!this.chargeLoop||!this.ctx)return;const o=Math.min(1,Math.max(0,e)),n=this.ctx.currentTime,s=300+Math.pow(o,1.35)*(5500-300),i=.8+o*.8;this.chargeLoop.filter.frequency.setTargetAtTime(s,n,.025),this.chargeLoop.gain.gain.setTargetAtTime(.18+o*.34,n,.025),this.chargeLoop.isSample?this.chargeLoop.source.playbackRate.setTargetAtTime(i,n,.025):this.chargeLoop.source.frequency.setTargetAtTime(110*i,n,.025)}stopChargeHum(){if(!this.chargeLoop)return;const e=this.chargeLoop;this.chargeLoop=null;try{if(this.ctx){const o=this.ctx.currentTime;e.gain.gain.cancelScheduledValues(o),e.gain.gain.setTargetAtTime(1e-4,o,.03),window.setTimeout(()=>{try{e.source.stop(),e.source.disconnect(),e.filter.disconnect(),e.gain.disconnect()}catch{}},120)}else e.source.stop()}catch{}}playChargeTick(e){const o=Math.min(1,Math.max(0,e));if(this.playSample("tick",{gain:.22+o*.32,rate:.85+o*.65,pitchVar:.06}))return;const n=this.ensureContext(),s=this.getOutputNode();if(!n||!s)return;const i=n.currentTime,r=n.createOscillator(),f=n.createGain();r.type="sine";const d=220+o*o*540;r.frequency.setValueAtTime(d,i),r.frequency.exponentialRampToValueAtTime(d*1.12,i+.08),f.gain.setValueAtTime(.025+o*.065,i),f.gain.exponentialRampToValueAtTime(1e-4,i+.095),r.connect(f),f.connect(s),r.start(i),r.stop(i+.1)}playVaultRattle(e){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const s=o.currentTime,i=o.createOscillator(),r=o.createGain();i.type="square";const f=95+e*240;i.frequency.setValueAtTime(f,s),i.frequency.exponentialRampToValueAtTime(f*1.45,s+.05),r.gain.setValueAtTime(.03+e*.05,s),r.gain.exponentialRampToValueAtTime(1e-4,s+.07),i.connect(r),r.connect(n),i.start(s),i.stop(s+.08)}playRiser(){if(this.playSample("riser",{gain:.72,rate:1,pitchVar:.04}))return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,s=e.createOscillator(),i=e.createGain();s.type="sawtooth",s.frequency.setValueAtTime(160,n),s.frequency.exponentialRampToValueAtTime(1400,n+.62),i.gain.setValueAtTime(.005,n),i.gain.linearRampToValueAtTime(.12,n+.56),i.gain.exponentialRampToValueAtTime(1e-4,n+.64),s.connect(i),i.connect(o),s.start(n),s.stop(n+.66)}playRarityLock(e){const o=e==="epic"||e==="legendary"||e==="mythic",n=this.playSample("stamp",{gain:o?.62:.45,rate:o?.94:1.06,pitchVar:.05}),s=o?this.playSample("chime_hi",{gain:e==="mythic"?.42:.3,rate:e==="mythic"?1.08:.98,pitchVar:.04}):!1;n||s||this.playChargeTick(o?.9:.65)}playVaultBurst(e){const o=(S,v,k)=>S<=0?this.playSample(v,k):this.buffers.has(v)?(window.setTimeout(()=>{this.muted||this.playSample(v,k)},S),!0):!1;let n=!1;if(e==="common"){const S=o(0,"pop",{gain:.72,pitchVar:.06}),v=o(55,"coin",{gain:.35,rate:1,pitchVar:.05});n=S||v}else if(e==="uncommon"||e==="rare"){const S=o(0,"pop",{gain:.7,pitchVar:.06}),v=o(45,"chime_hi",{gain:e==="rare"?.68:.52,pitchVar:.05});n=S||v}else if(e==="epic"){const S=o(0,"impact_low",{gain:.8,pitchVar:.05}),v=o(25,"whoosh",{gain:.52,pitchVar:.06}),k=o(60,"chime_hi",{gain:.66,pitchVar:.05}),P=o(90,"pad_swell",{gain:.56,pitchVar:.04});n=S||v||k||P}else if(e==="legendary"){const S=o(0,"impact_low",{gain:.88,pitchVar:.05}),v=o(25,"whoosh",{gain:.55,pitchVar:.06}),k=o(55,"shimmer",{gain:.72,pitchVar:.05}),P=o(95,"choir_pad",{gain:.58,pitchVar:.03}),L=o(135,"coins_shower",{gain:.68,pitchVar:.05});n=S||v||k||P||L}else{const S=o(0,"boom_sub",{gain:.96,pitchVar:.04}),v=o(15,"impact_low",{gain:.82,pitchVar:.05}),k=o(55,"shimmer",{gain:.8,pitchVar:.05}),P=o(90,"choir_pad",{gain:.72,pitchVar:.03}),L=o(145,"coins_cascade",{gain:.76,pitchVar:.05});n=S||v||k||P||L}if(n)return;const s=this.ensureContext(),i=this.getOutputNode();if(!s||!i)return;const r=s.currentTime,f=e==="legendary"||e==="mythic"||e==="epic",d=s.createOscillator(),l=s.createGain();d.type="sine",d.frequency.setValueAtTime(f?180:140,r),d.frequency.exponentialRampToValueAtTime(38,r+(f?.55:.28)),l.gain.setValueAtTime(f?.28:.16,r),l.gain.exponentialRampToValueAtTime(1e-4,r+(f?.6:.3)),d.connect(l),l.connect(i),d.start(r),d.stop(r+.62);const h=s.createOscillator(),x=s.createGain();h.type="triangle",h.frequency.setValueAtTime(520,r),h.frequency.exponentialRampToValueAtTime(f?2100:1200,r+.35),x.gain.setValueAtTime(.07,r),x.gain.exponentialRampToValueAtTime(1e-4,r+.38),h.connect(x),x.connect(i),h.start(r),h.stop(r+.4)}playWinFanfare(e){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const s=o.currentTime,i={common:[440,554.37],uncommon:[440,554.37,659.25],rare:[523.25,659.25,783.99,1046.5],epic:[440,554.37,659.25,880,1108.73],legendary:[392,493.88,587.33,783.99,987.77,1174.66],mythic:[261.63,329.63,392,523.25,659.25,783.99,1046.5,1318.51]},r=i[e]||i.common,f=e==="mythic"?.065:e==="legendary"?.075:.06,d=this.buffers.has("chime_hi")||this.buffers.has("shimmer"),l=o.createBiquadFilter();l.type="lowpass",l.frequency.value=d?2800:6e3,l.connect(n);const h=d?e==="mythic"?.065:.042:e==="mythic"?.14:.1;r.forEach((x,S)=>{const v=o.createOscillator(),k=o.createGain(),P=s+S*f;v.type=e==="mythic"||e==="legendary"?"triangle":"sine",v.frequency.setValueAtTime(x,P),k.gain.setValueAtTime(.001,P),k.gain.linearRampToValueAtTime(h,P+.025),k.gain.exponentialRampToValueAtTime(1e-4,P+(e==="mythic"?.95:.52)),v.connect(k),k.connect(l),v.start(P),v.stop(P+1)}),e==="mythic"?this.vibrate([40,30,60,30,100]):(e==="legendary"||e==="epic")&&this.vibrate([30,20,45])}playCountTick(e){const o=performance.now();if(o-this.lastCountTickMs<45)return;this.lastCountTickMs=o;const n=Math.min(1,Math.max(0,e)),s=.88+n*.48;this.playSample("count_tick",{gain:.38,rate:s,pitchVar:.05})||this.playTick(.4+n*.5)}playCountDone(){this.playSample("count_done",{gain:.55,rate:1,pitchVar:.05})||this.playChargeTick(.95)}playLand(){this.playSample("land",{gain:.62,rate:1,pitchVar:.06})||this.playTick(.25)}playStamp(){this.playSample("stamp",{gain:.72,rate:1,pitchVar:.06})||this.playVaultBurst("common")}playCoin(){this.playSample("coin",{gain:.65,rate:1,pitchVar:.07})||this.playChargeTick(.88)}playError(){this.playSample("error",{gain:.58,rate:1,pitchVar:.05})||this.playNearMiss()}playUiClick(){this.playSample("ui_click",{gain:.42,rate:1,pitchVar:.08})||this.playTick(.75)}startRipLoop(){if(this.ripLoop)return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;this.ensureDefaultPreload();const n=e.createBiquadFilter();n.type="bandpass",n.frequency.setValueAtTime(1600,e.currentTime),n.Q.value=.8;const s=e.createGain();s.gain.setValueAtTime(.001,e.currentTime),s.gain.linearRampToValueAtTime(.35,e.currentTime+.04),n.connect(s),s.connect(o);const i=this.buffers.get("rip");if(i){const r=e.createBufferSource();r.buffer=i,r.loop=!0,r.playbackRate.setValueAtTime(.9,e.currentTime),r.connect(n),r.start(e.currentTime),this.ripLoop={source:r,gain:s,filter:n,isSample:!0}}else{const r=e.createOscillator();r.type="sawtooth",r.frequency.setValueAtTime(180,e.currentTime),r.connect(n),r.start(e.currentTime),this.ripLoop={source:r,gain:s,filter:n,isSample:!1}}}updateRipSpeed(e){if(!this.ripLoop||!this.ctx)return;const o=Math.min(1,Math.max(0,e)),n=this.ctx.currentTime,s=.75+o*1.15;this.ripLoop.gain.gain.setTargetAtTime(.08+o*.42,n,.02),this.ripLoop.isSample?this.ripLoop.source.playbackRate.setTargetAtTime(s,n,.02):this.ripLoop.source.frequency.setTargetAtTime(140+o*220,n,.02)}stopRipLoop(){if(!this.ripLoop)return;const e=this.ripLoop;this.ripLoop=null;try{if(this.ctx){const o=this.ctx.currentTime;e.gain.gain.cancelScheduledValues(o),e.gain.gain.setTargetAtTime(1e-4,o,.025),window.setTimeout(()=>{try{e.source.stop(),e.source.disconnect(),e.filter.disconnect(),e.gain.disconnect()}catch{}},100)}else e.source.stop()}catch{}}}const st=new en;function vo(t,e=!1){if(e||t==="jackpot"||t==="bolts_8000")return"jackpot";switch(t){case"bolts":return"bolts";case"vps_days":return"vps_days";case"vps_voucher":return"vps_voucher";case"lucky_crate":return"lucky_crate";case"two_x_token":return"two_x_token";case"wheel_recharge":return"wheel_recharge";case"site_slot":return"site_slot";case"vps_nano_pass":return"vps_nano_pass";case"badge":case"badge_2027":return"badge";default:return"lucky_crate"}}const yo={bolts:xo,vps_days:Uo,vps_voucher:zo,lucky_crate:Lo,two_x_token:No,wheel_recharge:Io,site_slot:Po,vps_nano_pass:Oo,jackpot:Do,badge:qo};function yr(t,e="w-5 h-5",o){const n=vo(t,!!o?.isJackpot);if(n==="bolts")return p("span",{className:`inline-flex items-center justify-center rounded-full border border-current shrink-0 ${e}`,style:{backgroundColor:"rgba(255, 255, 255, 0.08)"},"aria-hidden":"true",children:p(xo,{className:"w-[62%] h-[62%] fill-current",strokeWidth:2.2})});const s=yo[n];return n==="jackpot"?p(s,{className:e,fill:"currentColor","aria-hidden":"true"}):p(s,{className:e,"aria-hidden":"true"})}const wr=({prizeType:t,isJackpot:e=!1,x:o,y:n,rotateDeg:s,size:i,color:r="#FFFFFF",boltCircleBg:f="#FFFFFF",boltIconColor:d="#0A1A3F"})=>{const l=vo(t,e),h=l==="bolts",x=i??(l==="jackpot"?24:h?16:20),S=-x/2,v=yo[l];return V("g",{transform:`translate(${o}, ${n}) rotate(${s})`,children:[h&&p("circle",{cx:"0",cy:"0",r:Math.round(x*.85),fill:f}),p(v,{width:x,height:x,x:S,y:S,stroke:h?d:r,fill:l==="jackpot"?r:h?d:"none",strokeWidth:l==="jackpot"?1.6:2.2})]})},tn={common:["#94A3B8","#CBD5E1","#E2E8F0"],uncommon:["#10B981","#34D399","#A7F3D0","#E2E8F0"],rare:["#22D3EE","#38BDF8","#A5F3FC","#8B5CF6"],epic:["#A855F7","#C084FC","#22D3EE","#F0ABFC","#FFFFFF"],legendary:["#F59E0B","#FBBF24","#FDE68A","#FFFFFF","#FB923C"],mythic:["#F43F5E","#FBBF24","#FDE047","#22D3EE","#A855F7","#FFFFFF"]},_r=({active:t,rarity:e,triggerKey:o})=>{const n=g.useRef(null),s=Dt[e],i=e==="legendary"||e==="mythic",r=e==="mythic";return g.useEffect(()=>{if(!t||typeof window<"u"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;const d=n.current;if(!d)return;const l=d.getContext("2d");if(!l)return;let h=0;const x=()=>{d.width=window.innerWidth*Math.min(window.devicePixelRatio||1,2),d.height=window.innerHeight*Math.min(window.devicePixelRatio||1,2),l.setTransform(Math.min(window.devicePixelRatio||1,2),0,0,Math.min(window.devicePixelRatio||1,2),0,0)};x(),window.addEventListener("resize",x);const S=window.innerWidth,v=window.innerHeight,k=tn[e],P=[],L=r?200:i?135:e==="epic"?88:e==="rare"?44:e==="uncommon"?28:18,Y=e==="epic"||i,A=(Z,X,se,$=1)=>{for(let N=0;N<se;N++){const W=Math.random()*Math.PI*2,H=(2.6+Math.random()*(i?11.5:8.5))*$,ve=Math.random(),m=Y&&ve<=.52;P.push({x:Z,y:X,vx:Math.cos(W)*H,vy:Math.sin(W)*H-(i?4.8:2.2),size:m?6+Math.random()*7:2.6+Math.random()*3.8,color:k[Math.floor(Math.random()*k.length)],alpha:1,decay:(Y?.006:.011)+Math.random()*.008,rotation:Math.random()*Math.PI*2,vRot:(Math.random()-.5)*.25,tilt:Math.random()*Math.PI*2,vTilt:.08+Math.random()*.14,shape:m?"ribbon":"spark",gravity:m?.2:.12})}};A(S/2,v*.45,L,r?1.25:1);let C=null;(e==="epic"||i)&&(C=window.setTimeout(()=>{A(S*.12,v*.8,Math.floor(L*.45),1.35),A(S*.88,v*.8,Math.floor(L*.45),1.35)},220));const K=performance.now(),O=Z=>{l.clearRect(0,0,S,v);const X=Z-K;if(X<700){const $=X/700,N=20+Math.pow($,.6)*Math.max(S,v)*(i?.52:.32);l.save(),l.beginPath(),l.arc(S/2,v*.45,N,0,Math.PI*2),l.strokeStyle=s.color,l.globalAlpha=(1-$)*(i?.65:.35),l.lineWidth=(1-$)*(r?18:10),l.stroke(),l.restore()}let se=0;for(const $ of P)if(!($.alpha<=.01)){if(se++,$.vx*=.985,$.vy+=$.gravity,$.x+=$.vx,$.y+=$.vy,$.rotation+=$.vRot,$.tilt+=$.vTilt,$.alpha-=$.decay,l.save(),l.globalAlpha=Math.max(0,$.alpha),l.translate($.x,$.y),l.rotate($.rotation),l.fillStyle=$.color,$.shape==="ribbon"){const N=Math.cos($.tilt);l.fillRect(-$.size/2,-$.size*.45*N/2,$.size,Math.max(1.5,Math.abs($.size*.45*N)))}else l.shadowBlur=i?12:6,l.shadowColor=$.color,l.beginPath(),l.arc(0,0,$.size*.55,0,Math.PI*2),l.fill();l.restore()}(se>0||X<750)&&(h=requestAnimationFrame(O))};return h=requestAnimationFrame(O),()=>{cancelAnimationFrame(h),C&&window.clearTimeout(C),window.removeEventListener("resize",x)}},[t,e,o,i,r,s.color]),p(bo,{children:t&&V(We.div,{className:"pointer-events-none fixed inset-0 z-[90] overflow-hidden",initial:{opacity:0},animate:{opacity:1},exit:{opacity:0},transition:{duration:.25},children:[(e==="epic"||i)&&p(We.div,{className:"absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 w-[140vmax] h-[140vmax] rounded-full",style:{background:r?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.22) 0deg 9deg, transparent 9deg 22deg, rgba(244,63,94,0.18) 22deg 28deg, transparent 28deg 45deg)":e==="legendary"?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.18) 0deg 10deg, transparent 10deg 30deg)":"repeating-conic-gradient(from 0deg, rgba(168,85,247,0.14) 0deg 10deg, transparent 10deg 36deg)",maskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)",WebkitMaskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)"},initial:{rotate:0,scale:.4,opacity:0},animate:{rotate:r?90:45,scale:1.05,opacity:[0,.9,.55]},transition:{duration:4.5,ease:"easeOut"}}),p(We.div,{className:"absolute inset-0",style:{background:r?"radial-gradient(circle at 50% 45%, rgba(255,255,255,0.85), rgba(251,191,36,0.35) 35%, transparent 72%)":`radial-gradient(circle at 50% 45%, ${s.glow}, transparent 68%)`},initial:{opacity:i?.95:.45},animate:{opacity:0},transition:{duration:i?.65:.35,ease:"easeOut"}}),p("canvas",{ref:n,className:"w-full h-full"})]},`burst-${o}`)})},on="M466.0 847.5C468.2 847.2 470.5 846.7 472.5 845.8C484.4 840.0 495.5 832.8 507.5 827.3C512.6 825.0 518.1 823.6 523.5 822.3C528.1 821.3 532.8 820.6 537.5 820.3C543.5 820.0 549.5 820.2 555.5 820.7C566.2 821.5 576.8 823.3 587.5 824.3C594.5 825.0 601.5 825.6 608.5 825.6C637.2 825.9 665.8 824.9 694.5 825.3C699.9 825.4 705.2 826.3 710.5 827.3C719.2 829.0 727.7 832.0 736.5 833.3C743.4 834.3 750.5 834.3 757.5 834.3C760.5 834.2 763.5 833.6 766.5 833.0C789.2 828.2 811.9 823.2 834.5 818.0C837.1 817.4 839.6 816.5 842.0 815.5C844.9 814.3 847.9 813.1 850.5 811.3C853.8 808.9 857.0 806.2 859.5 803.0C861.2 800.8 862.1 798.0 862.5 795.3C862.9 792.2 862.3 788.9 861.3 785.9C858.6 778.4 853.3 772.1 849.0 765.5C845.0 759.3 840.3 753.4 837.3 746.7C835.3 742.2 834.0 737.4 833.0 732.5C831.9 727.0 831.5 721.4 831.3 715.8C831.0 708.0 831.8 700.2 831.8 692.5C831.8 686.2 831.5 679.9 830.5 673.7C829.5 667.9 827.9 662.2 825.7 656.8C823.8 652.0 821.2 647.5 818.2 643.3C815.0 638.9 811.3 634.9 807.3 631.3C798.6 623.4 788.1 617.6 777.6 612.4C767.7 607.5 757.3 603.5 747.0 599.6C739.0 596.6 730.9 593.8 723.2 590.2C719.8 588.6 716.5 586.9 713.6 584.6C711.5 582.9 709.4 580.9 708.3 578.5C707.4 576.6 707.2 574.3 707.6 572.2C708.0 569.9 709.1 567.7 710.5 565.9C712.3 563.6 714.7 561.8 717.2 560.4C720.6 558.5 724.4 557.4 728.2 556.8C732.6 556.1 737.2 556.2 741.7 556.7C746.6 557.3 751.4 558.6 756.1 560.2C761.8 562.2 767.2 564.8 772.7 567.3C776.6 569.1 780.6 571.1 784.8 572.0C787.3 572.5 790.0 572.6 792.5 572.0C794.9 571.4 797.1 570.0 798.8 568.2C800.7 566.2 802.0 563.6 802.7 560.9C803.5 557.7 803.4 554.3 802.7 551.0C801.9 547.3 800.3 543.8 798.2 540.6C795.3 536.3 791.6 532.6 787.5 529.4C782.4 525.5 776.7 522.4 770.8 520.0C763.9 517.2 756.6 515.4 749.2 514.4C741.0 513.3 732.6 513.3 724.4 514.2C715.8 515.2 707.3 517.3 699.3 520.6C691.4 523.9 683.9 528.4 677.4 534.0C671.4 539.2 666.3 545.6 662.8 552.7C659.8 558.8 658.2 565.6 657.8 572.4C657.5 578.3 658.3 584.3 660.3 589.9C662.3 595.4 665.6 600.4 669.6 604.6C674.5 609.7 680.4 613.8 686.6 617.2C693.2 620.8 700.2 623.6 707.3 626.0C716.9 629.2 726.8 631.6 736.4 634.7C742.6 636.7 748.8 638.8 754.6 641.9C758.0 643.7 761.3 645.8 764.0 648.6C766.0 650.7 767.6 653.3 768.4 656.1C769.2 658.8 769.2 661.8 768.5 664.5C767.7 667.4 766.0 670.0 763.8 672.0C761.0 674.6 757.5 676.2 753.9 677.2C749.5 678.4 744.8 678.6 740.2 678.3C734.3 677.9 728.5 676.6 722.9 674.8C715.8 672.5 709.0 669.3 702.4 665.8C698.0 663.5 693.6 661.0 688.9 659.4C686.4 658.6 683.7 658.0 681.1 658.4C678.6 658.8 676.2 660.0 674.4 661.8C672.3 663.9 670.9 666.6 670.1 669.4C669.1 672.9 669.0 676.6 669.4 680.2C669.9 684.4 671.2 688.5 673.2 692.2C675.8 697.0 679.5 701.1 683.6 704.6C689.5 709.6 696.4 713.3 703.6 716.1C711.6 719.2 720.0 721.1 728.5 722.0C737.9 723.0 747.5 722.7 756.8 721.0C764.3 719.6 771.6 717.3 778.3 713.6C784.5 710.3 790.1 705.8 794.6 700.4C798.4 695.8 801.4 690.5 803.3 684.8C804.9 679.9 805.6 674.7 805.6 669.6C805.6 666.5 805.4 663.4 805.8 660.3C806.0 658.8 806.4 657.2 807.4 656.1C808.1 655.3 809.1 654.8 810.2 654.8C811.3 654.9 812.3 655.6 813.1 656.4C814.8 658.3 815.7 660.8 816.4 663.2C817.5 667.2 817.9 671.4 818.0 675.5C818.1 680.8 817.4 686.1 816.2 691.3C814.7 697.6 812.4 703.7 809.6 709.6C806.6 715.8 803.0 721.8 799.1 727.5C794.5 734.2 789.4 740.6 783.6 746.4C777.3 752.7 770.3 758.3 762.8 763.1C755.1 768.0 746.7 771.9 738.0 774.8C728.5 778.0 718.6 779.9 708.6 780.8C698.4 781.7 688.1 781.5 677.9 780.4C670.0 779.6 662.2 778.1 654.6 776.0C650.3 774.8 646.0 773.4 641.8 771.7C637.7 770.0 633.6 768.0 630.1 765.2C627.7 763.3 625.6 760.9 624.4 758.1C623.5 756.1 623.2 753.9 623.1 751.7C622.9 747.8 623.4 743.9 623.5 740.0C623.6 735.4 623.1 730.7 621.6 726.4C620.6 723.5 619.0 720.7 616.9 718.5C615.1 716.7 612.7 715.4 610.2 714.9C607.6 714.4 604.8 714.8 602.3 715.7C599.3 716.8 596.6 718.6 594.2 720.7C590.8 723.6 588.0 727.2 585.4 730.9C582.4 735.2 579.8 739.8 576.8 744.1C575.2 746.3 573.4 748.5 571.2 750.1C569.6 751.2 567.7 752.0 565.8 752.0C563.8 752.1 561.8 751.3 560.2 750.1C558.1 748.5 556.6 746.2 555.5 743.8C553.8 740.1 553.0 736.0 552.5 732.0C551.8 726.3 551.8 720.5 551.8 714.8C551.7 654.4 551.9 594.0 551.6 533.6C551.6 504.1 551.6 474.6 551.5 445.1C551.5 423.4 551.6 401.7 551.0 380.0C550.8 372.0 550.4 364.0 549.4 356.1C548.7 350.6 547.6 345.0 545.7 339.8C544.4 336.1 542.6 332.5 540.2 329.4C537.9 326.4 535.0 323.8 531.8 321.7C528.0 319.2 523.8 317.4 519.4 316.2C514.0 314.6 508.4 313.9 502.8 313.6C496.0 313.3 489.1 313.8 482.4 315.0C474.9 316.4 467.5 318.6 460.5 321.9C454.3 324.8 448.3 328.5 443.4 333.3C439.2 337.4 435.8 342.3 433.6 347.7C431.4 353.0 430.6 358.8 430.2 364.5C429.7 372.5 430.0 380.6 430.0 388.6C429.8 458.4 430.2 528.1 429.9 597.9C429.8 628.7 429.5 659.5 429.1 690.3C428.9 703.5 428.6 716.7 427.4 729.9C426.8 736.6 425.9 743.4 424.3 750.0C423.1 754.9 421.4 759.8 418.8 764.1C416.6 767.8 413.6 771.0 410.2 773.6C405.4 777.3 399.9 779.8 394.3 782.0C385.7 785.4 376.6 787.9 368.1 791.6C361.3 794.6 354.6 798.3 349.4 803.6C346.7 806.4 344.4 809.6 343.1 813.2C342.0 816.3 341.6 819.6 342.0 822.8C342.4 826.3 343.7 829.6 345.8 832.3C348.5 835.8 352.3 838.3 356.3 840.1C362.6 843.0 369.4 844.4 376.2 845.3C384.1 846.4 392.0 846.8 400.0 847.1C422.0 847.8 444.0 847.9 466.0 847.5Z",nn="337 309 532 544",Lt={M:{ecc:[0,10,16,26,18,24,16,18,22,22],blocks:[0,1,1,1,2,2,4,4,4,5],bits:0},L:{ecc:[0,7,10,15,20,26,18,20,24,30],blocks:[0,1,1,1,1,1,2,2,2,2],bits:1}};function It(t,e){let o=0;for(let n=7;n>=0;n--)o=o<<1^(o>>>7)*285,o^=(e>>>n&1)*t;return o&255}function rn(t){const e=new Array(t).fill(0);e[t-1]=1;let o=1;for(let n=0;n<t;n++){for(let s=0;s<e.length;s++)e[s]=It(e[s],o),s+1<e.length&&(e[s]^=e[s+1]);o=It(o,2)}return e}function an(t,e){const o=new Array(e.length).fill(0);for(const n of t){const s=n^o.shift();o.push(0),e.forEach((i,r)=>o[r]^=It(i,s))}return o}function oo(t){let e=(16*t+128)*t+64;if(t>=2){const o=Math.floor(t/7)+2;e-=(25*o-10)*o-55,t>=7&&(e-=36)}return e}function sn(t){let e=Array.from(new TextEncoder().encode(t)),o=0,n="M";const s=(m,T)=>12+8*e.length<=(Math.floor(oo(m)/8)-Lt[T].ecc[m]*Lt[T].blocks[m])*8;for(const m of["M","L"]){for(let T=1;T<=6&&!o;T++)s(T,m)&&(o=T,n=m);if(o)break}if(!o)for(o=6,n="L";!s(6,"L");)e=e.slice(0,-1);const i=Lt[n],r=o*4+17,f=Math.floor(oo(o)/8),d=f-i.ecc[o]*i.blocks[o],l=[],h=(m,T)=>{for(let M=T-1;M>=0;M--)l.push(m>>>M&1)};h(4,4),h(e.length,8),e.forEach(m=>h(m,8)),h(0,Math.min(4,d*8-l.length)),h(0,(8-l.length%8)%8);for(let m=236;l.length<d*8;m^=253)h(m,8);const x=[];for(let m=0;m<l.length;m+=8)x.push(l.slice(m,m+8).reduce((T,M)=>T<<1|M,0));const S=i.blocks[o],v=i.ecc[o],k=S-f%S,P=Math.floor(f/S),L=rn(v),Y=[];for(let m=0,T=0;m<S;m++){const M=x.slice(T,T+P-v+(m<k?0:1));T+=M.length;const Q=an(M,L);m<k&&M.push(0),Y.push(M.concat(Q))}const A=[];for(let m=0;m<Y[0].length;m++)Y.forEach((T,M)=>(m!==P-v||M>=k)&&A.push(T[m]));const C=Array.from({length:r},()=>new Array(r).fill(!1)),K=Array.from({length:r},()=>new Array(r).fill(!1)),O=(m,T,M)=>{C[T][m]=M,K[T][m]=!0};for(let m=0;m<r;m++)O(6,m,m%2===0),O(m,6,m%2===0);const Z=(m,T)=>{for(let M=-4;M<=4;M++)for(let Q=-4;Q<=4;Q++){const j=m+Q,R=T+M,Te=Math.max(Math.abs(Q),Math.abs(M));j>=0&&j<r&&R>=0&&R<r&&O(j,R,Te!==2&&Te!==4)}};if(Z(3,3),Z(r-4,3),Z(3,r-4),o>1){const m=[6,r-7];m.forEach((T,M)=>m.forEach((Q,j)=>{if(!(M===0&&j===0||M===0&&j===1||M===1&&j===0))for(let R=-2;R<=2;R++)for(let Te=-2;Te<=2;Te++)O(T+Te,Q+R,Math.max(Math.abs(Te),Math.abs(R))!==1)}))}const X=m=>{const T=i.bits<<3|m;let M=T;for(let R=0;R<10;R++)M=M<<1^(M>>>9)*1335;const Q=(T<<10|M)^21522,j=R=>(Q>>>R&1)!==0;for(let R=0;R<=5;R++)O(8,R,j(R));O(8,7,j(6)),O(8,8,j(7)),O(7,8,j(8));for(let R=9;R<15;R++)O(14-R,8,j(R));for(let R=0;R<8;R++)O(r-1-R,8,j(R));for(let R=8;R<15;R++)O(8,r-15+R,j(R));O(8,r-8,!0)};X(0);let se=0;for(let m=r-1;m>=1;m-=2){m===6&&(m=5);for(let T=0;T<r;T++)for(let M=0;M<2;M++){const Q=m-M,j=m+1&2?T:r-1-T;!K[j][Q]&&se<A.length*8&&(C[j][Q]=(A[se>>>3]>>>7-(se&7)&1)!==0,se++)}}const $=[(m,T)=>(m+T)%2===0,(m,T)=>T%2===0,m=>m%3===0,(m,T)=>(m+T)%3===0,(m,T)=>(Math.floor(m/3)+Math.floor(T/2))%2===0,(m,T)=>m*T%2+m*T%3===0,(m,T)=>(m*T%2+m*T%3)%2===0,(m,T)=>((m+T)%2+m*T%3)%2===0],N=m=>{for(let T=0;T<r;T++)for(let M=0;M<r;M++)!K[T][M]&&$[m](M,T)&&(C[T][M]=!C[T][M])},W=()=>{let m=0,T=0;for(let M=0;M<r;M++){let Q=1,j=1;for(let R=0;R<r;R++)C[M][R]&&T++,R>0&&(Q=C[M][R]===C[M][R-1]?Q+1:1,j=C[R][M]===C[R-1][M]?j+1:1,Q===5?m+=3:Q>5&&m++,j===5?m+=3:j>5&&m++),M>0&&R>0&&C[M][R]===C[M-1][R]&&C[M][R]===C[M][R-1]&&C[M][R]===C[M-1][R-1]&&(m+=3)}return m+Math.floor(Math.abs(T*20-r*r*10)/(r*r))*10};let H=0,ve=1/0;for(let m=0;m<8;m++){N(m),X(m);const T=W();T<ve&&(ve=T,H=m),N(m)}return N(H),X(H),C}const Pt=1.4,Ot=60,yt=1/240,$t=2600,cn=[[76,0],[77,2.02],[78,5.89],[79,10.04],[80,13.95],[81,15.91],[82,18.24],[83,18.95],[84,20.62],[85,21.5],[93,21.54],[94,24.04],[95,38.26],[96,62.61],[97,78.44],[98,99.99],[99,103.29]];function no(t,e=30){const o=[{at:18/e,grab:!0},{at:19/e,turn:0},{at:20/e,turn:56.94},{at:21/e,turn:116.48,release:1760},{at:74/e,grab:!0}];return cn.forEach(([n,s])=>o.push({at:n/e,turn:n>=94?21.54+(s-21.54)*t:s})),o.push({at:104/e,turn:21.54+(103.29-21.54)*t,release:85}),o}function wo(t,e){return{th:t,w:e,held:!1,grabTh:t,holdTh:t,grabAt:0,turns:null,target:null,restUntil:0,settle:!1,t:0}}function bt(t,e,o){const n=o?360:180,s=o==="back"?180:0,i=(t-s)/n;return(e>25?Math.ceil(i):e<-25?Math.floor(i):Math.round(i))*n+s}function _o(t,e,o){if(t.held){t.th=t.holdTh,t.w=0;return}if(t.target!==null){const f=2*Math.sqrt(110)*.62;t.w+=(-110*(t.th-t.target)-f*t.w)*o,t.th+=t.w*o,Math.abs(t.th-t.target)<.03&&Math.abs(t.w)<1.5&&(t.th=t.target,t.w=0,e.autoSpin&&(t.target=null,t.restUntil=t.t+1.4));return}const n=e.autoSpin&&t.t>=t.restUntil?e.idle:0;let s=(t.w-n)*Math.exp(-e.k1*o);const i=e.k0*o;s=Math.abs(s)<=i?0:s-Math.sign(s)*i,t.w=n+s,t.th+=t.w*o,!e.autoSpin&&t.settle&&Math.abs(t.w)<160&&(t.target=bt(t.th,t.w,e.side),t.settle=!1)}function ro(t,e){const o=t.turns||[];let n=t.grabAt,s=0;for(const i of o){if(i.at>=e){const r=i.at-n;return r<=1e-9?i.turn:s+(i.turn-s)*(e-n)/r}n=i.at,s=i.turn}return s}function So(t,e,o,n){for(let s=0;s<e.length;s++){const i=e[s];if(!(i.at<=o||i.at>n)){if(i.grab){t.held=!0,t.target=null,t.grabTh=t.th,t.holdTh=t.th,t.grabAt=i.at;const r=[];for(let f=s+1;f<e.length&&!(e[f].grab||(typeof e[f].turn=="number"&&r.push(e[f]),typeof e[f].release=="number"));f++);t.turns=r}typeof i.release=="number"&&t.held&&(t.holdTh=t.grabTh+(typeof i.turn=="number"?i.turn:ro(t,i.at)),t.th=t.holdTh,t.held=!1,t.w=i.release,t.turns=null)}}t.held&&t.turns&&(t.holdTh=t.grabTh+ro(t,n))}let Vt=null;function ln(){if(Vt)return Vt;const t={idle:42,k1:Pt,k0:Ot,autoSpin:!0,side:null},e=s=>{const i=no(s),r=wo(0,42),f=Math.round(12/yt);for(let d=1;d<=f;d++){const l=d/240;So(r,i,(d-1)/240,l),r.t=l,_o(r,t,yt)}return r.th};let o=.5,n=4;for(let s=0;s<40;s++){const i=(o+n)/2;e(i)<1800?o=i:n=i}return Vt={length:12,steps:no((o+n)/2)},Vt}const un=[{label:"DATE",value:"FRI DEC 12"},{label:"TIME",value:"7:30 PM GMT+1:00"},{label:"USERNAME",value:"LOUIS.STUDIOS"}],ao=["#ecc94a","#f0a862","#f095ba","#e18ada","#b893f2"],io=1.328,ce=2,mt=1.2,fn=3*mt/360,wt=.866,_t=.5,To=(t,e)=>({left:-(mt*t*wt+4),top:-(mt*t*_t+4),width:t*(1+mt*wt)+12,height:e+mt*t*_t+12});function dn(t,e){const o=To(t,e),n=o.width*wt+o.height*_t,s=o.left+o.width/2,i=o.top+o.height/2;return(s-n/2*wt)*wt+(i-n/2*_t)*_t}function hn(t){const e=t.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);if(!e){const n=t.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);return n?[+n[1],+n[2],+n[3]]:[255,255,255]}let o=e[1];return o.length===3&&(o=o.split("").map(n=>n+n).join("")),[parseInt(o.slice(0,2),16),parseInt(o.slice(2,4),16),parseInt(o.slice(4,6),16)]}const Qe=(t,e)=>{const[o,n,s]=hn(t);return`rgba(${o}, ${n}, ${s}, ${e})`};function pn(t,e){const o=.034*t,n=.057*t,s=t/2,i=ce,r=f=>f.toFixed(2);return`M${r(i+o)} ${r(i)}H${r(i+s-n)}A${r(n)} ${r(n)} 0 0 0 ${r(i+s+n)} ${r(i)}H${r(i+t-o)}A${r(o)} ${r(o)} 0 0 1 ${r(i+t)} ${r(i+o)}V${r(i+e-o)}A${r(o)} ${r(o)} 0 0 1 ${r(i+t-o)} ${r(i+e)}H${r(i+s+n)}A${r(n)} ${r(n)} 0 0 0 ${r(i+s-n)} ${r(i+e)}H${r(i+o)}A${r(o)} ${r(o)} 0 0 1 ${r(i)} ${r(i+e-o)}V${r(i+o)}A${r(o)} ${r(o)} 0 0 1 ${r(i+o)} ${r(i)}Z`}function mn(t,e){const[o,n,s,i]=e.split(/[\s,]+/).map(Number),r=60/Math.max(s,i),f=(100-s*r)/2,d=(100-i*r)/2,l=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path transform='translate(${f.toFixed(2)} ${d.toFixed(2)}) scale(${r.toFixed(5)}) translate(${-o} ${-n})' d='${t}' fill='none' stroke='#000' stroke-width='${(4.6/r).toFixed(1)}' stroke-linejoin='round'/></svg>`;return`url("data:image/svg+xml,${encodeURIComponent(l)}")`}const gn=`
.lsp-root{position:relative;overflow:hidden;isolation:isolate;touch-action:pan-y;cursor:grab;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;outline:none}
.lsp-root:active{cursor:grabbing}
.lsp-root:focus-visible .lsp-ring{opacity:1}
.lsp-ring{position:absolute;inset:6px;border-radius:14px;box-shadow:0 0 0 2px var(--lsp-ring);opacity:0;transition:opacity .2s;pointer-events:none}
.lsp-face{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.lsp-face *{box-sizing:border-box}
.lsp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes lsp-shine-pass{0%{transform:translate3d(-140%,0,0) skewX(-24deg);opacity:0}18%{opacity:.85}82%{opacity:.75}100%{transform:translate3d(240%,0,0) skewX(-24deg);opacity:0}}
.lsp-shine-sweep{position:absolute;inset:-10%;width:48%;background:linear-gradient(90deg,transparent 0%,rgba(255,255,255,0.68) 50%,transparent 100%);pointer-events:none;opacity:0;animation:lsp-shine-pass 0.78s cubic-bezier(0.22,1,0.36,1) 0.42s 1 forwards}
@media (prefers-reduced-motion: reduce){.lsp-shine-sweep{display:none}}
`;function xn({fields:t=un,link:e="https://louisstudios.dev",badge:o="LS",footer:n="louisstudios.dev",serial:s="#0042",markPath:i=on,markViewBox:r=nn,autoSpin:f=!0,gentleIdle:d=!1,maxIdleTilt:l=5.5,pointerTilt:h=!1,shineOnce:x=!1,cardFill:S=.66,spinSpeed:v=42,friction:k=1,defaultAngle:P=20,side:L,defaultSide:Y="front",onSideChange:A,onFlick:C,demo:K=!1,demoScript:O,background:Z="#000000",cardColor:X="#fffcff",groundColor:se="#cbc6cb",inkColor:$="#0b0b0c",badgeTextColor:N="#ffffff",lineColor:W="#cfccd2",colors:H=ao,sheen:ve=1,font:m='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',monoFont:T='ui-monospace, "SF Mono", SFMono-Regular, Menlo, "Roboto Mono", Consolas, "Liberation Mono", monospace',ariaLabel:M="Invite pass",className:Q,style:j}){const R=g.useRef(null),Te=g.useRef(null),Pe=[g.useRef(null),g.useRef(null)],ge=[g.useRef(null),g.useRef(null)],_e=[g.useRef(null),g.useRef(null)],ze=[g.useRef(null),g.useRef(null)],Me=g.useRef(null),Oe=g.useId().replace(/:/g,""),[tt,ot]=g.useState({w:0,h:0}),[he,ut]=g.useState(!1),Ke=P+((L??Y)==="back"?180:0),F=g.useRef(wo(Ke,f?v:0)),c=g.useRef({params:{idle:v,k1:Pt*k,k0:Ot*k,autoSpin:f,side:L??null},gentleIdle:d,maxIdleTilt:Math.min(6,Math.max(0,l)),pointerTilt:h,hovering:!1,hoverTargetX:0,hoverTargetY:0,hoverX:0,hoverY:0,demo:K,script:O||null,demoN:0,userAt:-1e9,side:Math.cos(Ke*Math.PI/180)>=0?"front":"back",onSideChange:A,onFlick:C,wake:()=>{},reduced:!1,grabX:0,pid:-1,samples:[]}).current;c.params={idle:v,k1:Pt*Math.max(.05,k),k0:Ot*Math.max(.05,k),autoSpin:f&&!d&&!he,side:L??null},c.gentleIdle=d&&!he,c.maxIdleTilt=Math.min(6,Math.max(0,l)),c.pointerTilt=h&&!he,c.demo=K&&!he,c.script=O||null,c.onSideChange=A,c.onFlick=C,c.reduced=he,g.useLayoutEffect(()=>{const y=R.current;if(!y)return;const b=()=>ot({w:y.clientWidth,h:y.clientHeight});b();const u=new ResizeObserver(b);return u.observe(y),()=>u.disconnect()},[]),g.useEffect(()=>{const y=window.matchMedia?.("(prefers-reduced-motion: reduce)");if(!y)return;const b=()=>ut(y.matches);return b(),y.addEventListener?.("change",b),()=>y.removeEventListener?.("change",b)},[]);const ae=Math.max(0,Math.min(tt.h*S,tt.w*.86*io)),E=ae/io,Xe=Math.max(1.5,E*.006),U=g.useCallback((y,b=0)=>{const u=Te.current;if(!u||!E)return;u.style.transform=Math.abs(b)>.01?`rotateX(${b.toFixed(3)}deg) rotateY(${y.toFixed(3)}deg)`:`rotateY(${y.toFixed(3)}deg)`;const a=y*Math.PI/180,w=Math.sin(a),_=Math.cos(a)>=0,q=_?0:1,J=_?-w:w,te=.5+.8*J,oe=ge[q].current;oe&&(oe.style.transform=`translate3d(${((te-1.1)*E).toFixed(2)}px,0,0)`);const ee=_e[q].current;if(ee){const Re=mt*E,Ie=((((_?.6:.025)-fn*y)*E-dn(E,ae))%Re+Re)%Re;ee.style.transform=`translate3d(${(Ie*wt).toFixed(2)}px,${(Ie*_t).toFixed(2)}px,0)`}const ue=ze[q].current;ue&&(ue.style.opacity=(Math.min(1,Math.abs(w)*1.15)*.55).toFixed(3),ue.style.transform=`scaleX(${J<0?1:-1})`);const ke=_?"front":"back";ke!==c.side&&(c.side=ke,c.onSideChange?.(ke))},[E]);g.useEffect(()=>{const y=R.current;if(!y||!E)return;let b=0,u=-1,a=0,w=!0;const _=F.current,q=ee=>{b=0;const ue=ee/1e3;for(u<0&&(u=ue),a+=Math.min(.1,Math.max(0,ue-u)),u=ue;a>=yt;){a-=yt;const Ae=_.t+yt;if(c.demo&&(_.turns||!_.held&&Ae-c.userAt>6)){const je=c.script||ln(),He=Math.max(1,Math.round(je.length*240)),Ye=c.demoN;c.demoN=Ye+1,So(_,je.steps,Ye/240,c.demoN/240),c.demoN>=He&&(c.demoN=0)}_.t=Ae,_o(_,c.params,yt)}if(!_.held&&Math.abs(_.th)>7200){const Ae=Math.trunc(_.th/360)*360;_.th-=Ae,_.grabTh-=Ae,_.holdTh-=Ae,_.target!==null&&(_.target-=Ae)}const ke=_.th+(_.held?0:_.w*a);let Re=ke,Le=0;if(!_.held&&_.target===null&&Math.abs(_.w)<.05){if(c.pointerTilt){const je=c.hovering?c.hoverTargetY:0,He=c.hovering?c.hoverTargetX:0;c.hoverY+=(je-c.hoverY)*.14,c.hoverX+=(He-c.hoverX)*.14,Le=c.hoverX}else c.hoverX=0,c.hoverY=0;const Ae=c.gentleIdle&&!c.hovering?Math.sin(_.t*.98)*c.maxIdleTilt:0;Re=ke+Ae+c.hoverY}U(Re,Le);const Ie=c.pointerTilt&&(c.hovering||Math.abs(c.hoverX)>.02||Math.abs(c.hoverY)>.02),ht=_.held||_.target!==null||Math.abs(_.w)>.001||c.params.autoSpin||c.gentleIdle||Ie||c.demo;w&&ht&&!document.hidden&&(b=requestAnimationFrame(q))},J=()=>{b||!w||document.hidden||(u=-1,b=requestAnimationFrame(q))};c.wake=J,U(_.th),J();const te=new IntersectionObserver(([ee])=>{w=ee.isIntersecting,w?J():b&&(cancelAnimationFrame(b),b=0)});te.observe(y);const oe=()=>{document.hidden&&b?(cancelAnimationFrame(b),b=0):J()};return document.addEventListener("visibilitychange",oe),()=>{te.disconnect(),document.removeEventListener("visibilitychange",oe),b&&cancelAnimationFrame(b),c.wake=()=>{}}},[E,U]),g.useEffect(()=>{c.wake()},[f,K,he,v,k,c]),g.useEffect(()=>{if(!L)return;const y=F.current;L===c.side&&!y.held||(y.held=!1,y.target=bt(y.th,y.w>=0?100:-100,L),c.wake())},[L,c]),g.useEffect(()=>{if(!he)return;const y=F.current;y.w=0,c.wake()},[he,c]);const xe=()=>{c.userAt=F.current.t,c.demoN=0,F.current.held&&F.current.turns&&(F.current.held=!1,F.current.turns=null)},be=y=>{if(y.button!==0||c.pid!==-1)return;const b=F.current;xe(),c.pid=y.pointerId,c.grabX=y.clientX,b.held=!0,b.turns=null,b.target=null,b.grabTh=b.th,b.holdTh=b.th,c.samples=[{t:performance.now(),th:b.th}];try{y.currentTarget.setPointerCapture(y.pointerId)}catch{}c.wake()},pe=y=>{if(y.pointerId!==c.pid){if(c.pointerTilt&&y.pointerType==="mouse"&&c.pid===-1&&R.current){const w=R.current.getBoundingClientRect();if(w.width>0&&w.height>0){const _=((y.clientX-w.left)/w.width-.5)*2,q=((y.clientY-w.top)/w.height-.5)*2;c.hovering=!0,c.hoverTargetY=Math.max(-6,Math.min(6,_*6)),c.hoverTargetX=Math.max(-4.5,Math.min(4.5,-q*4.5)),c.wake()}}return}const b=F.current,u=200/Math.max(120,E);b.holdTh=b.grabTh+(y.clientX-c.grabX)*u;const a=performance.now();for(c.samples.push({t:a,th:b.holdTh});c.samples.length>2&&a-c.samples[0].t>100;)c.samples.shift();c.userAt=b.t},G=()=>{c.pointerTilt&&(c.hovering=!1,c.hoverTargetX=0,c.hoverTargetY=0,c.wake())},me=y=>{if(y.pointerId!==c.pid)return;c.pid=-1;const b=F.current,u=performance.now(),a=c.samples.filter(_=>u-_.t<=90);let w=0;if(a.length>=2&&u-a[a.length-1].t<60){const _=a[0],q=a[a.length-1];w=(q.th-_.th)/Math.max(16,q.t-_.t)*1e3}w=Math.max(-$t,Math.min($t,w)),b.th=b.holdTh,b.held=!1,b.settle=!0,c.reduced?(b.w=0,b.target=bt(b.th,w,c.params.side)):b.w=w,Math.abs(w)>200&&c.onFlick?.(w),c.userAt=b.t,c.wake()},ye=y=>{Me.current&&(Me.current.textContent=y)},$e=y=>{const b=F.current,u=y.key;if(["ArrowLeft","ArrowRight","Enter"," ","Home","End"].includes(u)){if(y.preventDefault(),xe(),b.held=!1,u==="ArrowLeft"||u==="ArrowRight"){const a=u==="ArrowRight"?1:-1;if(c.reduced)b.target=bt(b.th+a*100,a,null);else{b.target=null;const w=a*(y.shiftKey?1500:720);b.w=(Math.sign(b.w)===a?b.w:0)+w,b.w=Math.max(-$t,Math.min($t,b.w)),b.settle=!0,c.onFlick?.(b.w)}}else{const a=u==="Home"?"front":u==="End"||c.side==="front"?"back":"front";b.target=bt(b.th+(b.w>=0?1:-1)*.001,b.w>=0?1:-1,a),(u==="Enter"||u===" ")&&(b.target=bt(b.th+(b.w>=0?90:-90),b.w>=0?1:-1,a)),ye(a==="front"?"Front of the pass":"Back of the pass")}c.wake()}},Se=g.useMemo(()=>e?sn(e):null,[e]),ct=g.useMemo(()=>{if(!Se)return"";let y="";return Se.forEach((b,u)=>b.forEach((a,w)=>a&&(y+=`M${w} ${u}h1v1h-1z`))),y},[Se]),De=g.useMemo(()=>mn(i,r),[i,r]),nt=E?`path("${pn(E,ae)}")`:void 0,rt=H.length?H:ao,xt=mt*E,ft=[...rt,...rt.slice(0,-1).reverse()],St=`repeating-linear-gradient(120deg, ${ft.map((y,b)=>`${y} ${(b/(ft.length-1)*xt).toFixed(1)}px`).join(", ")})`,lt=To(E,ae),Ze=Math.max(11,E*.041),qe=Math.max(16,E*.09),dt=Math.max(12,E*.043),at=(y,b)=>y-.145*b,z=[[.098,.15],[.27,.322],[.444,.496]],D=y=>({left:-ce,top:-ce,width:E+ce*2,height:ae+ce*2,clipPath:nt,WebkitClipPath:nt,background:se,transform:`${y?"rotateY(180deg) ":""}translateZ(${(Xe/2).toFixed(2)}px)`}),fe=y=>V(Mt,{children:[p("div",{style:{position:"absolute",inset:0,WebkitMaskImage:De,maskImage:De,WebkitMaskSize:`${(E*.0455).toFixed(2)}px`,maskSize:`${(E*.0455).toFixed(2)}px`,WebkitMaskPosition:`${ce}px ${ce}px`,maskPosition:`${ce}px ${ce}px`,overflow:"hidden"},children:p("div",{ref:_e[y],style:{position:"absolute",left:ce+lt.left,top:ce+lt.top,width:lt.width,height:lt.height,background:St}})}),p("div",{ref:ge[y],style:{position:"absolute",left:ce,top:ce+.5*ae-ae,width:E*2.2,height:ae*2,opacity:Math.max(0,Math.min(1,ve)),background:`radial-gradient(${(E*.6).toFixed(1)}px ${(ae*.86).toFixed(1)}px at 50% 50%, ${X} 0%, ${X} 58%, ${Qe(X,.75)} 72%, ${Qe(X,.25)} 88%, ${Qe(X,0)} 100%)`}}),p("div",{ref:ze[y],style:{position:"absolute",inset:0,opacity:0,background:`linear-gradient(90deg, ${Qe($,0)} 0%, ${Qe($,0)} 30%, ${Qe($,.24)} 100%)`}}),y===0&&p("div",{"aria-hidden":"true",style:{position:"absolute",inset:0,pointerEvents:"none",background:`linear-gradient(90deg, ${Qe(X,.42)} 0%, ${Qe(X,.68)} 52%, ${Qe(X,.8)} 100%)`}}),y===0&&x&&p("div",{"aria-hidden":"true",className:"lsp-shine-sweep"}),p("div",{style:{position:"absolute",left:ce,width:E,top:ce+.785*ae,height:Math.max(1,E*.0026),background:`repeating-linear-gradient(90deg, ${W} 0 ${(E*.016).toFixed(1)}px, transparent ${(E*.016).toFixed(1)}px ${(E*.027).toFixed(1)}px)`}})]}),I=(y,b,u)=>{const[,,a,w]=r.split(/[\s,]+/).map(Number),_=y,q=y*a/w;return p("svg",{viewBox:r,width:q,height:_,style:{position:"absolute",left:ce+b-q/2,top:ce+u-_/2,overflow:"visible"},"aria-hidden":"true",children:p("path",{d:i,fill:$})})},le={width:"100%",height:"100%",minHeight:360,background:Z,perspective:`${(E*2.98).toFixed(1)}px`,perspectiveOrigin:"50% 50%",["--lsp-ring"]:Qe(X,.85),...j},re=`${Oe}-hint`;return V("div",{ref:R,className:`lsp-root${Q?" "+Q:""}`,style:le,role:"group","aria-roledescription":"invite pass","aria-label":M,"aria-describedby":re,tabIndex:0,onPointerDown:be,onPointerMove:pe,onPointerLeave:G,onPointerUp:me,onPointerCancel:me,onLostPointerCapture:me,onKeyDown:$e,children:[p("style",{children:gn}),E>0&&V("div",{ref:Te,style:{position:"absolute",left:"50%",top:"50%",width:E,height:ae,marginLeft:-E/2,marginTop:-ae/2,transformStyle:"preserve-3d",transform:`rotateY(${F.current.th}deg)`},children:[[-1,1].map(y=>p("div",{"aria-hidden":"true",style:{position:"absolute",left:(E-Xe)/2,top:.034*E,width:Xe,height:ae-.068*E,background:W,transform:`translateX(${(y*E/2).toFixed(2)}px) rotateY(90deg)`}},y)),V("div",{ref:Pe[0],className:"lsp-face",style:D(0),children:[fe(0),t.slice(0,3).map((y,b)=>V(g.Fragment,{children:[p("div",{style:{position:"absolute",left:ce+.078*E,top:ce+at(z[b][0]*ae,Ze),fontFamily:T,fontSize:Ze,fontWeight:700,letterSpacing:E*.0024,lineHeight:1,whiteSpace:"nowrap",color:Qe($,.78)},children:y.label}),p("div",{style:{position:"absolute",left:ce+.0765*E,top:ce+at(z[b][1]*ae,qe),maxWidth:b===0?E*.68:E*.84,overflow:"hidden",textOverflow:"ellipsis",fontFamily:T,fontSize:y.value.length>15?Math.max(14,qe*.82):qe,fontWeight:600,letterSpacing:"-0.02em",lineHeight:1.05,whiteSpace:"nowrap",color:$},children:y.value})]},b)),I(.13*E,.861*E,.16*ae),Se&&p("svg",{viewBox:`0 0 ${Se.length} ${Se.length}`,width:.141*E,height:.141*E,shapeRendering:"crispEdges",style:{position:"absolute",left:ce+.0815*E,top:ce+.605*ae},role:"img","aria-label":`QR code: ${e}`,children:p("path",{d:ct,fill:$})}),p("div",{style:{position:"absolute",left:ce+.122*E-.0455*E,top:ce+.871*ae-.0455*E,width:.091*E,height:.091*E,borderRadius:"50%",background:$,color:N,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:m,fontWeight:800,fontSize:Math.max(11,E*.05),letterSpacing:-.04*E*.05},children:o}),p("div",{style:{position:"absolute",left:ce+.213*E,top:ce+.871*ae,transform:"translateY(-50%)",maxWidth:Math.max(0,E*(1-.072-.213-.035)-s.length*.62*Ze),overflow:"hidden",textOverflow:"ellipsis",padding:"0.2em 0",fontFamily:m,fontWeight:600,fontSize:dt,lineHeight:1,whiteSpace:"nowrap",color:$},children:n}),p("div",{style:{position:"absolute",right:ce+.072*E,top:ce+.866*ae,transform:"translateY(-50%)",fontFamily:T,fontWeight:500,fontSize:Ze,lineHeight:1,whiteSpace:"nowrap",color:$},children:s})]}),V("div",{ref:Pe[1],className:"lsp-face",style:D(1),"aria-hidden":"true",children:[fe(1),I(.32*ae,.5*E,.415*ae)]})]}),p("span",{className:"lsp-ring","aria-hidden":"true"}),p("span",{id:re,className:"lsp-sr",children:"Drag or use the arrow keys to spin it. Enter turns it over."}),p("span",{ref:Me,className:"lsp-sr","aria-live":"polite"})]})}var bn=`#version 300 es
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
}`,so=1920*1080*4,vn=class{constructor(t,e,o,n,s=0,i=0,r=2,f=so,d=[]){B(this,"parentElement");B(this,"canvasElement");B(this,"gl");B(this,"program",null);B(this,"uniformLocations",{});B(this,"fragmentShader");B(this,"rafId",null);B(this,"lastRenderTime",0);B(this,"currentFrame",0);B(this,"speed",0);B(this,"currentSpeed",0);B(this,"providedUniforms");B(this,"mipmaps",[]);B(this,"hasBeenDisposed",!1);B(this,"resolutionChanged",!0);B(this,"textures",new Map);B(this,"minPixelRatio");B(this,"maxPixelCount");B(this,"isSafari",_n());B(this,"uniformCache",{});B(this,"textureUnitMap",new Map);B(this,"initProgram",()=>{const t=yn(this.gl,bn,this.fragmentShader);t&&(this.program=t)});B(this,"setupPositionAttribute",()=>{const t=this.gl.getAttribLocation(this.program,"a_position"),e=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,e);const o=[-1,-1,1,-1,-1,1,-1,1,1,-1,1,1];this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array(o),this.gl.STATIC_DRAW),this.gl.enableVertexAttribArray(t),this.gl.vertexAttribPointer(t,2,this.gl.FLOAT,!1,0,0)});B(this,"setupUniforms",()=>{const t={u_time:this.gl.getUniformLocation(this.program,"u_time"),u_pixelRatio:this.gl.getUniformLocation(this.program,"u_pixelRatio"),u_resolution:this.gl.getUniformLocation(this.program,"u_resolution")};Object.entries(this.providedUniforms).forEach(([e,o])=>{if(t[e]=this.gl.getUniformLocation(this.program,e),o instanceof HTMLImageElement){const n=`${e}AspectRatio`;t[n]=this.gl.getUniformLocation(this.program,n)}}),this.uniformLocations=t});B(this,"renderScale",1);B(this,"parentWidth",0);B(this,"parentHeight",0);B(this,"parentDevicePixelWidth",0);B(this,"parentDevicePixelHeight",0);B(this,"devicePixelsSupported",!1);B(this,"resizeObserver",null);B(this,"setupResizeObserver",()=>{this.resizeObserver=new ResizeObserver(([t])=>{if(t?.borderBoxSize[0]){const e=t.devicePixelContentBoxSize?.[0];e!==void 0&&(this.devicePixelsSupported=!0,this.parentDevicePixelWidth=e.inlineSize,this.parentDevicePixelHeight=e.blockSize),this.parentWidth=t.borderBoxSize[0].inlineSize,this.parentHeight=t.borderBoxSize[0].blockSize}this.handleResize()}),this.resizeObserver.observe(this.parentElement)});B(this,"handleVisualViewportChange",()=>{this.resizeObserver?.disconnect(),this.setupResizeObserver()});B(this,"handleResize",()=>{let t=0,e=0;const o=Math.max(1,window.devicePixelRatio),n=visualViewport?.scale??1;if(this.devicePixelsSupported){const l=Math.max(1,this.minPixelRatio/o);t=this.parentDevicePixelWidth*l*n,e=this.parentDevicePixelHeight*l*n}else{let l=Math.max(o,this.minPixelRatio)*n;if(this.isSafari){const h=Sn();l*=Math.max(1,h)}t=Math.round(this.parentWidth)*l,e=Math.round(this.parentHeight)*l}const s=Math.sqrt(this.maxPixelCount)/Math.sqrt(t*e),i=Math.min(1,s),r=Math.round(t*i),f=Math.round(e*i),d=r/Math.round(this.parentWidth);(this.canvasElement.width!==r||this.canvasElement.height!==f||this.renderScale!==d)&&(this.renderScale=d,this.canvasElement.width=r,this.canvasElement.height=f,this.resolutionChanged=!0,this.gl.viewport(0,0,this.gl.canvas.width,this.gl.canvas.height),this.render(performance.now()))});B(this,"render",t=>{if(this.hasBeenDisposed)return;if(this.program===null){console.warn("Tried to render before program or gl was initialized");return}const e=t-this.lastRenderTime;this.lastRenderTime=t,this.currentSpeed!==0&&(this.currentFrame+=e*this.currentSpeed),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.useProgram(this.program),this.gl.uniform1f(this.uniformLocations.u_time,this.currentFrame*.001),this.resolutionChanged&&(this.gl.uniform2f(this.uniformLocations.u_resolution,this.gl.canvas.width,this.gl.canvas.height),this.gl.uniform1f(this.uniformLocations.u_pixelRatio,this.renderScale),this.resolutionChanged=!1),this.gl.drawArrays(this.gl.TRIANGLES,0,6),this.currentSpeed!==0?this.requestRender():this.rafId=null});B(this,"requestRender",()=>{this.rafId!==null&&cancelAnimationFrame(this.rafId),this.rafId=requestAnimationFrame(this.render)});B(this,"setTextureUniform",(t,e)=>{if(!e.complete||e.naturalWidth===0)throw new Error(`Paper Shaders: image for uniform ${t} must be fully loaded`);const o=this.textures.get(t);o&&this.gl.deleteTexture(o),this.textureUnitMap.has(t)||this.textureUnitMap.set(t,this.textureUnitMap.size);const n=this.textureUnitMap.get(t);this.gl.activeTexture(this.gl.TEXTURE0+n);const s=this.gl.createTexture();this.gl.bindTexture(this.gl.TEXTURE_2D,s),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.gl.RGBA,this.gl.UNSIGNED_BYTE,e),this.mipmaps.includes(t)&&(this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR));const i=this.gl.getError();if(i!==this.gl.NO_ERROR||s===null){console.error("Paper Shaders: WebGL error when uploading texture:",i);return}this.textures.set(t,s);const r=this.uniformLocations[t];if(r){this.gl.uniform1i(r,n);const f=`${t}AspectRatio`,d=this.uniformLocations[f];if(d){const l=e.naturalWidth/e.naturalHeight;this.gl.uniform1f(d,l)}}});B(this,"areUniformValuesEqual",(t,e)=>t===e?!0:Array.isArray(t)&&Array.isArray(e)&&t.length===e.length?t.every((o,n)=>this.areUniformValuesEqual(o,e[n])):!1);B(this,"setUniformValues",t=>{this.gl.useProgram(this.program),Object.entries(t).forEach(([e,o])=>{let n=o;if(o instanceof HTMLImageElement&&(n=`${o.src.slice(0,200)}|${o.naturalWidth}x${o.naturalHeight}`),this.areUniformValuesEqual(this.uniformCache[e],n))return;this.uniformCache[e]=n;const s=this.uniformLocations[e];if(!s){console.warn(`Uniform location for ${e} not found`);return}if(o instanceof HTMLImageElement)this.setTextureUniform(e,o);else if(Array.isArray(o)){let i=null,r=null;if(o[0]!==void 0&&Array.isArray(o[0])){const f=o[0].length;if(o.every(d=>d.length===f))i=o.flat(),r=f;else{console.warn(`All child arrays must be the same length for ${e}`);return}}else i=o,r=i.length;switch(r){case 2:this.gl.uniform2fv(s,i);break;case 3:this.gl.uniform3fv(s,i);break;case 4:this.gl.uniform4fv(s,i);break;case 9:this.gl.uniformMatrix3fv(s,!1,i);break;case 16:this.gl.uniformMatrix4fv(s,!1,i);break;default:console.warn(`Unsupported uniform array length: ${r}`)}}else typeof o=="number"?this.gl.uniform1f(s,o):typeof o=="boolean"?this.gl.uniform1i(s,o?1:0):console.warn(`Unsupported uniform type for ${e}: ${typeof o}`)})});B(this,"getCurrentFrame",()=>this.currentFrame);B(this,"setFrame",t=>{this.currentFrame=t,this.lastRenderTime=performance.now(),this.render(performance.now())});B(this,"setSpeed",(t=1)=>{this.speed=t,this.setCurrentSpeed(document.hidden?0:t)});B(this,"setCurrentSpeed",t=>{this.currentSpeed=t,this.rafId===null&&t!==0&&(this.lastRenderTime=performance.now(),this.rafId=requestAnimationFrame(this.render)),this.rafId!==null&&t===0&&(cancelAnimationFrame(this.rafId),this.rafId=null)});B(this,"setMaxPixelCount",(t=so)=>{this.maxPixelCount=t,this.handleResize()});B(this,"setMinPixelRatio",(t=2)=>{this.minPixelRatio=t,this.handleResize()});B(this,"setUniforms",t=>{this.setUniformValues(t),this.providedUniforms={...this.providedUniforms,...t},this.render(performance.now())});B(this,"handleDocumentVisibilityChange",()=>{this.setCurrentSpeed(document.hidden?0:this.speed)});B(this,"dispose",()=>{this.hasBeenDisposed=!0,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.gl&&this.program&&(this.textures.forEach(t=>{this.gl.deleteTexture(t)}),this.textures.clear(),this.gl.deleteProgram(this.program),this.program=null,this.gl.bindBuffer(this.gl.ARRAY_BUFFER,null),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,null),this.gl.bindRenderbuffer(this.gl.RENDERBUFFER,null),this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null),this.gl.getError()),this.resizeObserver&&(this.resizeObserver.disconnect(),this.resizeObserver=null),visualViewport?.removeEventListener("resize",this.handleVisualViewportChange),document.removeEventListener("visibilitychange",this.handleDocumentVisibilityChange),this.uniformLocations={},this.canvasElement.remove(),delete this.parentElement.paperShaderMount});if(t instanceof HTMLElement)this.parentElement=t;else throw new Error("Paper Shaders: parent element must be an HTMLElement");if(!document.querySelector("style[data-paper-shader]")){const x=document.createElement("style");x.innerHTML=wn,x.setAttribute("data-paper-shader",""),document.head.prepend(x)}const l=document.createElement("canvas");this.canvasElement=l,this.parentElement.prepend(l),this.fragmentShader=e,this.providedUniforms=o,this.mipmaps=d,this.currentFrame=i,this.minPixelRatio=r,this.maxPixelCount=f;const h=l.getContext("webgl2",n);if(!h)throw new Error("Paper Shaders: WebGL is not supported in this browser");this.gl=h,this.initProgram(),this.setupPositionAttribute(),this.setupUniforms(),this.setUniformValues(this.providedUniforms),this.setupResizeObserver(),visualViewport?.addEventListener("resize",this.handleVisualViewportChange),this.setSpeed(s),this.parentElement.setAttribute("data-paper-shader",""),this.parentElement.paperShaderMount=this,document.addEventListener("visibilitychange",this.handleDocumentVisibilityChange)}};function co(t,e,o){const n=t.createShader(e);return n?(t.shaderSource(n,o),t.compileShader(n),t.getShaderParameter(n,t.COMPILE_STATUS)?n:(console.error("An error occurred compiling the shaders: "+t.getShaderInfoLog(n)),t.deleteShader(n),null)):null}function yn(t,e,o){const n=t.getShaderPrecisionFormat(t.FRAGMENT_SHADER,t.MEDIUM_FLOAT),s=n?n.precision:null;s&&s<23&&(e=e.replace(/precision\s+(lowp|mediump)\s+float;/g,"precision highp float;"),o=o.replace(/precision\s+(lowp|mediump)\s+float/g,"precision highp float").replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g,"$1 highp $3"));const i=co(t,t.VERTEX_SHADER,e),r=co(t,t.FRAGMENT_SHADER,o);if(!i||!r)return null;const f=t.createProgram();return f?(t.attachShader(f,i),t.attachShader(f,r),t.linkProgram(f),t.getProgramParameter(f,t.LINK_STATUS)?(t.detachShader(f,i),t.detachShader(f,r),t.deleteShader(i),t.deleteShader(r),f):(console.error("Unable to initialize the shader program: "+t.getProgramInfoLog(f)),t.deleteProgram(f),t.deleteShader(i),t.deleteShader(r),null)):null}var wn=`@layer paper-shaders {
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
}`;function _n(){const t=navigator.userAgent.toLowerCase();return t.includes("safari")&&!t.includes("chrome")&&!t.includes("android")}function Sn(){const t=visualViewport?.scale??1,e=visualViewport?.width??window.innerWidth,o=window.innerWidth-document.documentElement.clientWidth,n=t*e+o,s=outerWidth/n,i=Math.round(100*s);return i%5===0?i/100:i===33?1/3:i===67?2/3:i===133?4/3:s}var Tn={fit:"contain",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},kn={fit:"none",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},ko={none:0,contain:1,cover:2},Co=`
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
`,Cn=`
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
`,Mn=`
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
`,Rn=`#version 300 es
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

${Mn}
${Co}
${Cn}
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
`,An={simplex:1,warp:2,dots:3,wave:4,ripple:5,swirl:6,sphere:7},Ro={random:1,"2x2":2,"4x4":3,"8x8":4},En=`#version 300 es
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
${Co}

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
`;function Rt(t){if(Array.isArray(t))return t.length===4?t:t.length===3?[...t,1]:Nt;if(typeof t!="string")return Nt;let e,o,n,s=1;if(t.startsWith("#"))[e,o,n,s]=$n(t);else if(t.startsWith("rgb"))[e,o,n,s]=Vn(t);else if(t.startsWith("hsl"))[e,o,n,s]=Bn(Fn(t));else return console.error("Unsupported color format",t),Nt;return[Ft(e,0,1),Ft(o,0,1),Ft(n,0,1),Ft(s,0,1)]}function $n(t){t=t.replace(/^#/,""),t.length===3&&(t=t.split("").map(i=>i+i).join("")),t.length===6&&(t=t+"ff");const e=parseInt(t.slice(0,2),16)/255,o=parseInt(t.slice(2,4),16)/255,n=parseInt(t.slice(4,6),16)/255,s=parseInt(t.slice(6,8),16)/255;return[e,o,n,s]}function Vn(t){const e=t.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\s*\)$/i);return e?[parseInt(e[1]??"0")/255,parseInt(e[2]??"0")/255,parseInt(e[3]??"0")/255,e[4]===void 0?1:parseFloat(e[4])]:[0,0,0,1]}function Fn(t){const e=t.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([0-9.]+))?\s*\)$/i);return e?[parseInt(e[1]??"0"),parseInt(e[2]??"0"),parseInt(e[3]??"0"),e[4]===void 0?1:parseFloat(e[4])]:[0,0,0,1]}function Bn(t){const[e,o,n,s]=t,i=e/360,r=o/100,f=n/100;let d,l,h;if(o===0)d=l=h=f;else{const x=(k,P,L)=>(L<0&&(L+=1),L>1&&(L-=1),L<.16666666666666666?k+(P-k)*6*L:L<.5?P:L<.6666666666666666?k+(P-k)*(.6666666666666666-L)*6:k),S=f<.5?f*(1+r):f+r-f*r,v=2*f-S;d=x(v,S,i+1/3),l=x(v,S,i),h=x(v,S,i-1/3)}return[d,l,h,s]}var Ft=(t,e,o)=>Math.min(Math.max(t,e),o),Nt=[0,0,0,1];function Un(){if(typeof window>"u"){console.warn("Paper Shaders: can’t create an image on the server");return}const t=new Image;return t.src=zn,t}var zn="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";function Ln(t){const e=g.useRef(void 0),o=g.useCallback(n=>{const s=t.map(i=>{if(i!=null){if(typeof i=="function"){const r=i,f=r(n);return typeof f=="function"?f:()=>{r(null)}}return i.current=n,()=>{i.current=null}}});return()=>{s.forEach(i=>i?.())}},t);return g.useMemo(()=>t.every(n=>n==null)?null:n=>{e.current&&(e.current(),e.current=void 0),n!=null&&(e.current=o(n))},t)}function lo(t){if(t.naturalWidth<1024&&t.naturalHeight<1024){if(t.naturalWidth<1||t.naturalHeight<1)return;const e=t.naturalWidth/t.naturalHeight;t.width=Math.round(e>1?1024*e:1024),t.height=Math.round(e>1?1024:1024/e)}}async function uo(t){const e={},o=[],n=i=>{try{return i.startsWith("/")||new URL(i),!0}catch{return!1}},s=i=>{try{return i.startsWith("/")?!1:new URL(i,window.location.origin).origin!==window.location.origin}catch{return!1}};return Object.entries(t).forEach(([i,r])=>{if(typeof r=="string"){if(!r){e[i]=Un();return}if(!n(r)){console.warn(`Uniform "${i}" has invalid URL "${r}". Skipping image loading.`);return}const f=new Promise((d,l)=>{const h=new Image;s(r)&&(h.crossOrigin="anonymous"),h.onload=()=>{lo(h),e[i]=h,d()},h.onerror=()=>{console.error(`Could not set uniforms. Failed to load image at ${r}`),l()},h.src=r});o.push(f)}else r instanceof HTMLImageElement&&lo(r),e[i]=r}),await Promise.all(o),e}var Ht=g.forwardRef(function({fragmentShader:e,uniforms:o,webGlContextAttributes:n,speed:s=0,frame:i=0,width:r,height:f,minPixelRatio:d,maxPixelCount:l,mipmaps:h,style:x,fallbackBack:S,fallbackFront:v,...k},P){const[L,Y]=g.useState(!1),[A,C]=g.useState(!1),K=g.useRef(null),O=g.useRef(null),Z=g.useRef(n);g.useEffect(()=>{let N=!1;return(async()=>{try{const H=await uo(o);if(N||!K.current||O.current)return;O.current=new vn(K.current,e,H,Z.current,s,i,d,l,h),Y(!0)}catch{N||C(!0)}})(),()=>{N=!0,O.current?.dispose(),O.current=null}},[e]),g.useEffect(()=>{let N=!1;return(async()=>{const H=await uo(o);N||O.current?.setUniforms(H)})(),()=>{N=!0}},[o,L]),g.useEffect(()=>{O.current?.setSpeed(s)},[s,L]),g.useEffect(()=>{O.current?.setMaxPixelCount(l)},[l,L]),g.useEffect(()=>{O.current?.setMinPixelRatio(d)},[d,L]),g.useEffect(()=>{O.current?.setFrame(i)},[i,L]);const X=Ln([K,P]),se=r!==void 0||f!==void 0?{width:typeof r=="string"&&isNaN(+r)===!1?+r:r,height:typeof f=="string"&&isNaN(+f)===!1?+f:f,...x}:x,$=A?{backgroundColor:S||"#1e3a8a",backgroundImage:`radial-gradient(circle at 28% 22%, ${v||"#93c5fd"}66 0%, transparent 56%), radial-gradient(circle at 78% 76%, ${v||"#93c5fd"}44 0%, transparent 58%), radial-gradient(${v||"#ffffff"}33 1px, transparent 1px)`,backgroundSize:"100% 100%, 100% 100%, 6px 6px",...se}:se;return we.jsx("div",{ref:X,"data-webgl-fallback":A?"true":void 0,style:$,...k})});Ht.displayName="ShaderMount";function Nn(t,e){for(const o in t){if(o==="colors"){const n=Array.isArray(t.colors),s=Array.isArray(e.colors);if(!n||!s){if(Object.is(t.colors,e.colors)===!1)return!1;continue}if(t.colors?.length!==e.colors?.length||!t.colors?.every((i,r)=>i===e.colors?.[r]))return!1;continue}if(Object.is(t[o],e[o])===!1)return!1}return!0}var Fe={name:"Default",params:{...kn,speed:1,frame:0,scale:.6,colorBack:"#000000",colorFront:"#00b2ff",shape:"sphere",type:"4x4",size:2}},Ao=g.memo(function({speed:e=Fe.params.speed,frame:o=Fe.params.frame,colorBack:n=Fe.params.colorBack,colorFront:s=Fe.params.colorFront,shape:i=Fe.params.shape,type:r=Fe.params.type,pxSize:f,size:d=f===void 0?Fe.params.size:f,fit:l=Fe.params.fit,scale:h=Fe.params.scale,rotation:x=Fe.params.rotation,originX:S=Fe.params.originX,originY:v=Fe.params.originY,offsetX:k=Fe.params.offsetX,offsetY:P=Fe.params.offsetY,worldWidth:L=Fe.params.worldWidth,worldHeight:Y=Fe.params.worldHeight,...A}){const C={u_colorBack:Rt(n),u_colorFront:Rt(s),u_shape:An[i],u_type:Ro[r],u_pxSize:d,u_fit:ko[l],u_scale:h,u_rotation:x,u_offsetX:k,u_offsetY:P,u_originX:S,u_originY:v,u_worldWidth:L,u_worldHeight:Y};return we.jsx(Ht,{...A,speed:e,frame:o,fragmentShader:Rn,uniforms:C,fallbackBack:n,fallbackFront:s})}),Ce={name:"Default",params:{...Tn,fit:"cover",speed:0,frame:0,colorFront:"#94ffaf",colorBack:"#000c38",colorHighlight:"#eaff94",type:"8x8",size:2,colorSteps:2,originalColors:!1,inverted:!1}},In=g.memo(function({speed:e=Ce.params.speed,frame:o=Ce.params.frame,colorFront:n=Ce.params.colorFront,colorBack:s=Ce.params.colorBack,colorHighlight:i=Ce.params.colorHighlight,image:r="",type:f=Ce.params.type,colorSteps:d=Ce.params.colorSteps,originalColors:l=Ce.params.originalColors,inverted:h=Ce.params.inverted,pxSize:x,size:S=x===void 0?Ce.params.size:x,fit:v=Ce.params.fit,scale:k=Ce.params.scale,rotation:P=Ce.params.rotation,originX:L=Ce.params.originX,originY:Y=Ce.params.originY,offsetX:A=Ce.params.offsetX,offsetY:C=Ce.params.offsetY,worldWidth:K=Ce.params.worldWidth,worldHeight:O=Ce.params.worldHeight,...Z}){const X={u_image:r,u_colorFront:Rt(n),u_colorBack:Rt(s),u_colorHighlight:Rt(i),u_type:Ro[f],u_pxSize:S,u_colorSteps:d,u_originalColors:l,u_inverted:h,u_fit:ko[v],u_rotation:P,u_scale:k,u_offsetX:A,u_offsetY:C,u_originX:L,u_originY:Y,u_worldWidth:K,u_worldHeight:O};return we.jsx(Ht,{...Z,speed:e,frame:o,fragmentShader:En,uniforms:X})},Nn),Be=741,gt={aspect:741/425,cornerRadius:25/Be,notchRadius:21/Be,perforation:562/Be},Ue={padding:57/Be,labelTop:58/Be,labelSize:19.72/Be,labelLead:28/Be,labelTracking:.016,nameTop:185/Be,nameSize:64.79/Be,nameLead:65/Be,nameTracking:-.01,footerTop:348/Be,footerSize:19.72/Be,footerTracking:.016,stubSize:67.61/Be,stubTracking:0,stubOpacity:.88,watermarkSize:144/Be,watermarkOpacity:.6,watermarkColor:"#ffdcbe",inkColor:"#5a3520"},kt={engine:"generative",colorBack:"#ef671c",colorFront:"#ffc691",colorHighlight:"#fe9046",shape:"warp",type:"random",size:.5,colorSteps:4,originalColors:!0,scale:1,rotation:0,offsetX:0,offsetY:0,speed:.4},Ct={centreX:.62,centreY:.3,radius:.58,midStop:.45,colorLight:"#ffc691",colorMid:"#fe9046",colorDark:"#ef671c"};function Eo(t,e,o=gt){const n=o.cornerRadius*t,s=o.notchRadius*t,i=o.perforation*t;return[`M ${n} 0`,`L ${i-s} 0`,`A ${s} ${s} 0 0 0 ${i+s} 0`,`L ${t-n} 0`,`A ${n} ${n} 0 0 0 ${t} ${n}`,`L ${t} ${e-n}`,`A ${n} ${n} 0 0 0 ${t-n} ${e}`,`L ${i+s} ${e}`,`A ${s} ${s} 0 0 0 ${i-s} ${e}`,`L ${n} ${e}`,`A ${n} ${n} 0 0 0 0 ${e-n}`,`L 0 ${n}`,`A ${n} ${n} 0 0 0 ${n} 0`,"Z"].join(" ")}function Pn(t,e=3){const o=t.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=[];for(const s of o.split(" "))n.length<e?n.push(s):n[n.length-1]=`${n[n.length-1]} ${s}`;return n}function On(t,e){if(t.length===0)return 1;const{availableWidth:o,availableHeight:n,fontSize:s,lineHeight:i,tracking:r}=e;if(s<=0||o<=0)return 1;const f=Math.max(...t.map(h=>h.length)),d=(.6+r)*s,l=t.length*i;return Math.max(.05,Math.min(1,d>0?o/(f*d):1,l>0&&n>0?n/l:1))}var fo="(prefers-reduced-motion: reduce)";function $o(){return g.useSyncExternalStore(t=>{const e=window.matchMedia(fo);return e.addEventListener("change",t),()=>e.removeEventListener("change",t)},()=>window.matchMedia(fo).matches,()=>!1)}function Dn(t){const[e,o]=g.useState({x:0,y:0}),n=$o(),s=t>0&&!n;return g.useEffect(()=>{if(!s)return;let i=0,r=0;const f=l=>{if(document.hidden){i=0;return}r||(r=l);const h=(l-r)/1e3*t;o({x:.06*Math.sin(.37*h),y:.045*Math.cos(.23*h)}),i=requestAnimationFrame(f)},d=()=>{document.hidden?i&&(cancelAnimationFrame(i),i=0):i||(i=requestAnimationFrame(f))};return document.addEventListener("visibilitychange",d),document.hidden||(i=requestAnimationFrame(f)),()=>{i&&cancelAnimationFrame(i),document.removeEventListener("visibilitychange",d)}},[s,t]),s?e:{x:0,y:0}}function qn(t,e){if(typeof document>"u")return"";const o=512,n=Math.max(1,Math.round(o/e)),s=document.createElement("canvas");s.width=o,s.height=n;const i=s.getContext("2d");if(!i)return"";i.fillStyle=t.colorDark,i.fillRect(0,0,o,n);const r=i.createRadialGradient(o*t.centreX,n*t.centreY,0,o*t.centreX,n*t.centreY,Math.max(1,o*t.radius));return r.addColorStop(0,t.colorLight),r.addColorStop(Math.min(.99,Math.max(.01,t.midStop)),t.colorMid),r.addColorStop(1,t.colorDark),i.fillStyle=r,i.fillRect(0,0,o,n),s.toDataURL("image/png")}function ho({name:t,presenter:e,event:o,venue:n,dates:s,stubText:i,watermark:r,width:f=Be,geometry:d=gt,layout:l=Ue,texture:h=kt,gradient:x=Ct,className:S}){const v=f/d.aspect,k=d.perforation*f,P=$o(),L=Dn(h.engine==="image"?h.speed:0),Y=Pn(t),A=On(Y,{availableWidth:k-l.padding*f-.03*f,availableHeight:l.footerTop*f-l.nameTop*f-.02*f,fontSize:l.nameSize*f,lineHeight:l.nameLead*f,tracking:l.nameTracking}),C=g.useMemo(()=>h.engine==="image"?qn(x,d.aspect):"",[h.engine,x,d.aspect]),K={position:"absolute",inset:0,width:f,height:v};return we.jsxs("div",{className:`relative select-none ${S??""}`,style:{width:f,height:v,clipPath:`path('${Eo(f,v,d)}')`},children:[we.jsx("div",{className:"absolute inset-0",style:{background:h.colorBack}}),h.engine==="image"&&C?we.jsx(In,{image:C,colorBack:h.colorBack,colorFront:h.colorFront,colorHighlight:h.colorHighlight,type:h.type,size:h.size,colorSteps:h.colorSteps,originalColors:h.originalColors,scale:h.scale,rotation:h.rotation,offsetX:h.offsetX+L.x,offsetY:h.offsetY+L.y,fit:"cover",style:K}):we.jsx(Ao,{colorBack:h.colorBack,colorFront:h.colorFront,shape:h.shape,type:h.type,size:h.size,scale:h.scale,rotation:h.rotation,offsetX:h.offsetX,offsetY:h.offsetY,speed:P?0:h.speed,style:K}),we.jsx("div",{className:"absolute top-0 bottom-0",style:{left:k,width:Math.max(1,.0022*f),backgroundImage:`repeating-linear-gradient(to bottom, ${l.inkColor}55 0 ${.012*f}px, transparent ${.012*f}px ${.024*f}px)`}}),we.jsx("div",{className:"pointer-events-none absolute grid place-items-center font-bold tabular-nums",style:{left:k,top:0,width:f-k,height:v,color:l.watermarkColor,opacity:l.watermarkOpacity},children:we.jsx("span",{style:{writingMode:"vertical-rl",fontSize:l.watermarkSize*f,lineHeight:1,letterSpacing:"-0.04em"},children:r})}),we.jsxs("div",{className:"absolute inset-0",style:{color:l.inkColor},children:[we.jsxs("div",{className:"absolute whitespace-pre uppercase",style:{left:l.padding*f,top:l.labelTop*f,fontSize:l.labelSize*f,lineHeight:`${l.labelLead*f}px`,letterSpacing:`${l.labelTracking}em`},children:[e,`
`,o]}),we.jsx("div",{className:"absolute font-medium",style:{left:l.padding*f,top:l.nameTop*f,fontSize:l.nameSize*f*A,lineHeight:`${l.nameLead*f*A}px`,letterSpacing:`${l.nameTracking}em`},children:Y.map((O,Z)=>we.jsx("div",{children:O},Z))}),we.jsxs("div",{className:"absolute whitespace-nowrap uppercase",style:{left:l.padding*f,top:l.footerTop*f,fontSize:l.footerSize*f,letterSpacing:`${l.footerTracking}em`},children:[n," · ",s]}),we.jsx("div",{className:"absolute grid place-items-center font-medium whitespace-nowrap uppercase",style:{left:k,top:0,width:f-k,height:v,fontSize:l.stubSize*f,letterSpacing:`${l.stubTracking}em`,opacity:l.stubOpacity},children:we.jsx("span",{style:{writingMode:"vertical-rl"},children:i})})]})]})}function Hn({children:t,clipPath:e,maxTilt:o=9,scale:n=1.02,glare:s=.16,className:i}){const r=g.useRef(null),f=g.useRef(null),[d,l]=g.useState(!1),h=g.useCallback(S=>{const v=r.current;if(!v)return;const k=v.getBoundingClientRect(),P=(S.clientX-k.left)/k.width-.5,L=(S.clientY-k.top)/k.height-.5;v.style.transform=`perspective(1200px) rotateX(${-(L*2)*o}deg) rotateY(${P*2*o}deg) scale(${n})`,f.current&&(f.current.style.background=`radial-gradient(38% 55% at ${(P+.5)*100}% ${(L+.5)*100}%, rgba(255,255,255,${s}) 0%, rgba(255,255,255,0) 70%)`)},[o,n,s]),x=g.useCallback(()=>{l(!1),r.current&&(r.current.style.transform="perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)"),f.current&&(f.current.style.background="transparent")},[]);return we.jsxs("div",{ref:r,onPointerEnter:()=>l(!0),onPointerMove:h,onPointerLeave:x,className:`relative w-fit will-change-transform ${i??""}`,style:{transition:d?"none":"transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",transform:"perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)",transformStyle:"preserve-3d"},children:[t,s>0&&we.jsx("div",{ref:f,"aria-hidden":!0,className:"pointer-events-none absolute inset-0",style:{clipPath:e,transition:d?"none":"background 420ms ease-out"}})]})}function Wn({tilt:t,...e}){const o=e.width??Be,n=e.geometry??gt;return t===!1?we.jsx(ho,{...e}):we.jsx(Hn,{clipPath:`path('${Eo(o,o/n.aspect,n)}')`,...t,children:we.jsx(ho,{...e})})}const Xn='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Helvetica Neue", Arial, sans-serif',ie=t=>`calc(var(--bc-u, 1px) * ${t})`;function Ve(t,e){const o=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((t||"").trim());if(!o)return e;let n=o[1];n.length===3&&(n=n[0]+n[0]+n[1]+n[1]+n[2]+n[2]);const s=parseInt(n,16);return[(s>>16&255)/255,(s>>8&255)/255,(s&255)/255]}const Ee=(t,e)=>`rgba(${Math.round(t[0]*255)}, ${Math.round(t[1]*255)}, ${Math.round(t[2]*255)}, ${e})`,vt=(t,e,o)=>Math.min(o,Math.max(e,t)),Tt=(t,e,o)=>{const n=vt((o-t)/(e-t),0,1);return n*n*(3-2*n)},jn="attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }",Yn=`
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
}`;function Gn({children:t,after:e,label:o="Hold to burn",holdMs:n=1600,burnMs:s=4e3,restoreMs:i=2400,burned:r,defaultBurned:f=!1,onBurnedChange:d,onConfirm:l,onCancel:h,onAfterAction:x,colors:S=["#6e0f14","#ee4136","#ff9a2e","#fffaf2"],glow:v="#5a3df2",background:k="#ffffff",afterBackground:P="#050507",font:L=Xn,disabled:Y=!1,demo:A=!1,className:C,style:K}){const O=g.useRef(null),Z=g.useRef(null),X=g.useRef(null),se=g.useRef(null),$=g.useRef(null),N=g.useRef(null),W=r!==void 0?r:f,[H,ve]=g.useState(W?"after":"before"),[m,T]=g.useState(!1),[M,Q]=g.useState(!1),[j,R]=g.useState(""),Te=g.useId(),Pe=g.useRef({phase:W?"burned":"idle",c:0,p:W?1:0,hold:!1,demoHold:!1,demoT:0,since:1e9,ox:0,oy:0,w:0,h:0,t0:0,last:0,raf:0,lastTouch:-1e9,seed:3.7}),ge=g.useRef({holdMs:n,burnMs:s,restoreMs:i,onBurnedChange:d,onConfirm:l,onCancel:h,colors:S,glow:v,background:k,afterBackground:P,demo:A,disabled:Y,controlled:r!==void 0});ge.current={holdMs:n,burnMs:s,restoreMs:i,onBurnedChange:d,onConfirm:l,onCancel:h,colors:S,glow:v,background:k,afterBackground:P,demo:A,disabled:Y,controlled:r!==void 0};const _e=g.useRef({kick(){},burn(){},restore(){}});g.useEffect(()=>{if(typeof window>"u"||!window.matchMedia)return;const F=window.matchMedia("(prefers-reduced-motion: reduce)"),ne=()=>T(F.matches);return ne(),F.addEventListener?.("change",ne),()=>F.removeEventListener?.("change",ne)},[]),g.useEffect(()=>{const F=O.current,ne=se.current;if(!F)return;const c=Pe.current;let ae=!1,E=!0,Xe=!1,U=null,xe=null,be={},pe=1;if(ne&&!m){try{if(window.__burnConfirm2d||(U=ne.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,powerPreference:"low-power"})),U){const z=(fe,I)=>{const le=U.createShader(fe);return U.shaderSource(le,I),U.compileShader(le),le},D=U.createProgram();if(U.attachShader(D,z(U.VERTEX_SHADER,jn)),U.attachShader(D,z(U.FRAGMENT_SHADER,Yn)),U.linkProgram(D),!U.getProgramParameter(D,U.LINK_STATUS))U=null;else{U.useProgram(D);const fe=U.createBuffer();U.bindBuffer(U.ARRAY_BUFFER,fe),U.bufferData(U.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),U.STATIC_DRAW);const I=U.getAttribLocation(D,"p");U.enableVertexAttribArray(I),U.vertexAttribPointer(I,2,U.FLOAT,!1,0,0);for(const le of["u_res","u_org","u_s","u_t","u_r","u_heat","u_mode","u_fl","u_smoke","u_stars","u_seed","u_c0","u_c1","u_c2","u_c3","u_glow","u_dark","u_paper"])be[le]=U.getUniformLocation(D,le)}}}catch{U=null}if(!U)try{xe=ne.getContext("2d")}catch{xe=null}Q(!U&&!xe)}else Q(!0);const G=!!(U||xe),me=z=>{z.preventDefault(),Xe=!0},ye=()=>{Xe=!1,_e.current.kick()};ne?.addEventListener("webglcontextlost",me),ne?.addEventListener("webglcontextrestored",ye);const $e=()=>{const z=F.getBoundingClientRect();c.w=z.width,c.h=z.height;const D=vt(Math.min(z.width,z.height)/600,1,1.6);F.style.setProperty("--bc-u",`${D}px`);const fe=$.current;if(fe){const I=fe.getBoundingClientRect();I.width&&(c.ox=I.left-z.left+I.width/2,c.oy=I.top-z.top+I.height/2)}else c.ox=z.width/2,c.oy=z.height*.56;if(ne&&G){pe=Math.min(window.devicePixelRatio||1,2);const I=Math.sqrt(22e5/Math.max(1,z.width*z.height));pe=Math.max(.75,Math.min(pe,I));const le=Math.max(1,Math.round(z.width*pe)),re=Math.max(1,Math.round(z.height*pe));(ne.width!==le||ne.height!==re)&&(ne.width=le,ne.height=re)}};$e();const Se=typeof ResizeObserver<"u"?new ResizeObserver(()=>{$e(),_e.current.kick()}):null;Se?.observe(F);const ct=z=>{let D=0;for(const[le,re]of[[0,0],[c.w,0],[0,c.h],[c.w,c.h]])D=Math.max(D,Math.hypot((le-c.ox)/z*.86,(re-c.oy)/z));const fe=D*1.12+.05,I=c.p;return c.phase==="burning"?fe*(.11*(1-Math.pow(1-Math.min(1,I/.12),2))+.6*I+.29*Math.pow(I,8)):c.phase==="restoring"?fe*(.65*I+.35*Math.pow(I,10)):c.phase==="burned"?fe:0},De=z=>{const D=ge.current,fe=Ve(D.colors[0],[.43,.06,.08]),I=Ve(D.colors[1],[.93,.25,.21]),le=Ve(D.colors[2],[1,.6,.18]),re=Ve(D.glow,[.35,.24,.95]),y=N.current,b=$.current,u=X.current,a=Z.current,w=c.phase==="idle"?vt(1-c.since/950,0,1):0;if(y&&b){const _=c.phase==="idle"?Math.max(c.c,0):1,q=w>0?0:(1-_)*100;y.style.clipPath=`inset(0 ${q.toFixed(2)}% 0 0)`,y.style.opacity=w>0?String(Math.min(1,w*1.6)):_>.001?"1":"0";const J=w>0?1:_;y.style.background=w>0?`linear-gradient(90deg, ${Ee(I,1)}, ${Ee(le,1)} 60%, ${Ee([1,.84,.35],1)})`:`linear-gradient(90deg, ${Ee(fe,1)} 0%, ${Ee(I,1)} ${(J*52).toFixed(1)}%, ${Ee(le,1)} ${(J*93).toFixed(1)}%, ${Ee([1,.84,.35],1)} ${(J*99.5).toFixed(1)}%)`;const te=c.phase==="idle"?Math.max(Tt(.3,1,c.c),w*.8):0;b.style.boxShadow=te>.01?`0 0 ${(4+16*te).toFixed(1)}px ${Ee(le,.55*te)}, 0 0 ${(10+30*te).toFixed(1)}px ${Ee(re,.35*te)}`:"none";const oe=c.hold||c.demoHold?1:0,ee=m?0:c.c*c.c*.9*oe,ue=Math.sin(z*.09)*ee,ke=Math.cos(z*.13)*ee;b.style.transform=`translate(${ue.toFixed(2)}px, ${ke.toFixed(2)}px) scale(${(1-.035*oe).toFixed(3)})`}if(u&&a){const _=Math.max(1,Math.min(c.w,c.h));if(m||!G){const q=c.phase==="burned"||c.phase==="burning"?1:0;u.style.opacity=String(q),u.style.visibility="visible",u.style.background=D.afterBackground,u.style.webkitMaskImage=u.style.maskImage="none",a.style.visibility="visible"}else if(u.style.opacity="1",u.style.background="transparent",c.phase==="idle")u.style.visibility="hidden",a.style.visibility="visible";else if(c.phase==="burned")u.style.visibility="visible",u.style.webkitMaskImage=u.style.maskImage="none",a.style.visibility="hidden";else{const q=ct(_)*_,J=`radial-gradient(ellipse ${(q/.86*.78).toFixed(1)}px ${(q*.76).toFixed(1)}px at ${c.ox.toFixed(1)}px ${c.oy.toFixed(1)}px, #000 84%, transparent 100%)`;u.style.visibility="visible",a.style.visibility="visible",u.style.webkitMaskImage=u.style.maskImage=J}}},nt=z=>{if(!ne||!G||Xe)return;const D=ge.current,fe=Math.max(1,Math.min(c.w,c.h)),I=ct(fe),le=c.phase==="idle"?Math.max(Tt(.6,1,c.c),Math.pow(vt(1-c.since/700,0,1),2)*.55):1,re=c.phase==="restoring"?Tt(.05,.6,1-c.p):c.phase==="idle"?Math.pow(vt(1-c.since/2600,0,1),1.5):0,y=c.phase==="burning"?1-Tt(.86,1,c.p):c.phase==="restoring"?Tt(0,.08,1-c.p):0,b=c.phase==="idle"&&le<=0&&re<=0;if(U){if(U.viewport(0,0,ne.width,ne.height),b){c.t0=z,U.clearColor(0,0,0,0),U.clear(U.COLOR_BUFFER_BIT);return}const u=(a,w)=>U.uniform3f(be[a],w[0],w[1],w[2]);U.uniform2f(be.u_res,ne.width,ne.height),U.uniform2f(be.u_org,c.ox*pe,c.oy*pe),U.uniform1f(be.u_s,fe*pe),U.uniform1f(be.u_t,(z-c.t0)%6e5/1e3+4),U.uniform1f(be.u_r,I),U.uniform1f(be.u_heat,le),U.uniform1f(be.u_mode,c.phase==="restoring"?1:0),U.uniform1f(be.u_fl,y),U.uniform1f(be.u_smoke,re),U.uniform1f(be.u_stars,c.phase==="burned"?.35:1),U.uniform1f(be.u_seed,c.seed),u("u_c0",Ve(D.colors[0],[.43,.06,.08])),u("u_c1",Ve(D.colors[1],[.93,.25,.21])),u("u_c2",Ve(D.colors[2],[1,.6,.18])),u("u_c3",Ve(D.colors[3],[1,.96,.92])),u("u_glow",Ve(D.glow,[.35,.24,.95])),u("u_dark",Ve(D.afterBackground,[.02,.02,.03])),u("u_paper",Ve(D.background,[1,1,1])),U.drawArrays(U.TRIANGLE_STRIP,0,4)}else if(xe){const u=xe;if(u.setTransform(pe,0,0,pe,0,0),u.clearRect(0,0,c.w,c.h),b)return;const a=I*fe,w=te=>1+.1*Math.sin(te*3+c.seed)+.055*Math.sin(te*5+1.3+z*5e-4)+.03*Math.sin(te*9+2.1-z*8e-4),_=te=>{u.beginPath();for(let oe=0;oe<=200;oe++){const ee=oe/200*Math.PI*2,ue=a*w(ee)*te,ke=c.ox+Math.cos(ee)*ue/.86,Re=c.oy+Math.sin(ee)*ue;oe?u.lineTo(ke,Re):u.moveTo(ke,Re)}u.closePath()};if(a<2){const te=10+60*le,oe=u.createRadialGradient(c.ox,c.oy,0,c.ox,c.oy,te);oe.addColorStop(0,Ee(Ve(D.colors[3],[1,.96,.92]),le)),oe.addColorStop(.6,Ee(Ve(D.colors[2],[1,.6,.18]),.35*le)),oe.addColorStop(1,Ee(Ve(D.colors[2],[1,.6,.18]),0)),u.fillStyle=oe,u.fillRect(c.ox-te,c.oy-te,te*2,te*2);return}u.lineJoin="round";const q=Ve(D.colors[3],[1,.98,.95]),J=Ve(D.glow,[.35,.24,.95]);_(1),u.shadowColor=Ee(q,1),u.shadowBlur=34,u.fillStyle=Ee(q,1),u.fill(),u.fill(),u.shadowBlur=0,_(.985),u.fillStyle=D.afterBackground,u.fill(),u.save(),_(.985),u.clip(),_(.985),u.shadowColor=Ee(J,1),u.shadowBlur=30,u.strokeStyle=Ee(J,.9),u.lineWidth=10,u.stroke(),u.shadowColor=Ee(Ve(D.colors[1],[.93,.25,.21]),1),u.shadowBlur=10,u.strokeStyle=Ee(q,1),u.lineWidth=4,u.stroke(),u.restore(),u.shadowBlur=0}},rt=z=>{c.phase=z,ve(z==="idle"?"before":z==="burned"?"after":"moving")},xt=()=>{$e(),c.c=1,c.p=0,c.hold=!1,c.demoHold=!1,c.demoT=0,rt("burning")},ft=()=>{$e(),c.phase==="burned"&&(c.p=1),c.demoT=0,rt("restoring")},St=z=>{const D=ge.current,fe=D.demo&&!m&&c.last-c.lastTouch>3e3;fe||(c.demoHold=!1);let I=z,le=0;for(c.since+=z;I>0&&le++<8;)if(c.phase==="idle")if(c.hold||c.demoHold){const re=(1-c.c)*D.holdMs;if(I>=re){I-=re;const y=c.hold;xt(),y&&(D.onConfirm?.(),D.onBurnedChange?.(!0));continue}c.c+=I/D.holdMs,I=0}else if(fe&&c.c<=0){const re=2700-c.demoT;if(I>=re){I-=re,c.demoT=0,$e(),c.demoHold=!0;continue}c.demoT+=I,I=0}else c.c=Math.max(0,c.c-I/420),I=0;else if(c.phase==="burning"){const re=m||!G?260:D.burnMs,y=(1-c.p)*re;if(I>=y){I-=y,c.p=1,rt("burned");continue}c.p+=I/re,I=0}else if(c.phase==="burned"){if(fe){const re=900-c.demoT;if(I>=re){I-=re,ft();continue}c.demoT+=I}I=0}else{const re=m||!G?260:D.restoreMs,y=c.p*re;if(I>=y){I-=y,c.p=0,c.c=0,c.since=m||!G?1e9:I,c.demoT=0,rt("idle");continue}c.p-=I/re,I=0}},lt=()=>{const z=ge.current;return c.phase==="burning"||c.phase==="restoring"?!0:c.phase==="burned"?G||z.demo:c.hold||c.demoHold||c.c>0||c.since<2700||z.demo&&!m},Ze=z=>{if(c.raf=0,ae)return;const D=c.last?vt(z-c.last,0,100):0;c.last=z,St(D),De(z),nt(z),E&&!document.hidden&&lt()?c.raf=requestAnimationFrame(Ze):c.last=0},qe=()=>{!c.raf&&!ae&&(c.raf=requestAnimationFrame(Ze))};_e.current={kick:qe,burn:()=>{if(c.phase==="idle"||c.phase==="restoring"){const z=c.phase==="restoring"?c.p:0;xt(),c.p=z,qe()}},restore:()=>{(c.phase==="burned"||c.phase==="burning")&&(ft(),qe())}};const dt=typeof IntersectionObserver<"u"?new IntersectionObserver(z=>{E=z[0]?.isIntersecting??!0,E&&qe()}):null;dt?.observe(F);const at=()=>{document.hidden||qe()};return document.addEventListener("visibilitychange",at),De(0),nt(0),qe(),()=>{ae=!0,c.raf&&cancelAnimationFrame(c.raf),c.raf=0,c.last=0,Se?.disconnect(),dt?.disconnect(),document.removeEventListener("visibilitychange",at),ne?.removeEventListener("webglcontextlost",me),ne?.removeEventListener("webglcontextrestored",ye)}},[m]),g.useEffect(()=>{r!==void 0&&(r?_e.current.burn():_e.current.restore())},[r]),g.useEffect(()=>{_e.current.kick()},[A,S,v,k,P]),g.useEffect(()=>{const F=Z.current,ne=X.current;F&&(H==="before"?F.removeAttribute("inert"):F.setAttribute("inert","")),ne&&(H==="after"?ne.removeAttribute("inert"):ne.setAttribute("inert",""))},[H]);const ze=()=>{Pe.current.lastTouch=Pe.current.last||performance.now(),Pe.current.demoHold=!1},Me=()=>{if(Y)return;const F=Pe.current;ze(),F.phase==="idle"&&(F.hold=!0,_e.current.kick())},Oe=()=>{const F=Pe.current;F.hold&&(F.hold=!1,F.phase==="idle"&&F.c>.02&&F.c<1&&h?.(),_e.current.kick())},tt=()=>{ze(),r===void 0&&_e.current.restore(),d?.(!1)},ot="#6f6f76",he=V(Mt,{children:[p("div",{style:{fontSize:ie(11),lineHeight:1.3,color:ot,letterSpacing:"0.01em"},children:"Project, Harbor Notes"}),p("div",{role:"heading","aria-level":2,style:{fontSize:ie(24),lineHeight:1.2,fontWeight:650,color:"#111113",letterSpacing:"-0.02em",marginTop:ie(7)},children:"Burn this project?"}),p("div",{style:{fontSize:ie(12),lineHeight:1.35,color:ot,marginTop:ie(7)},children:"Every page, draft and share link goes up in smoke."})]}),ut=V("form",{onSubmit:F=>{F.preventDefault(),x?.(j)},style:{display:"flex",flexDirection:"column",alignItems:"center",width:ie(240),maxWidth:"100%",margin:0},children:[p("div",{role:"heading","aria-level":2,style:{fontSize:ie(26),lineHeight:1.2,fontWeight:600,color:"#ffffff",letterSpacing:"-0.02em"},children:"All clear"}),p("div",{style:{fontSize:ie(12),lineHeight:1.35,color:"#8e8e96",marginTop:ie(6)},children:"Nothing left but ash."}),p("input",{className:"ls-bc-field",value:j,onChange:F=>R(F.target.value),placeholder:"Name the next one","aria-label":"Name of the next project",style:{marginTop:ie(22),width:"100%",height:ie(31),boxSizing:"border-box",borderRadius:ie(10),border:"1px solid #232327",background:"#19191c",color:"#f2f2f4",font:"inherit",fontSize:ie(12),textAlign:"center",padding:`0 ${ie(12)}`}}),p("button",{type:"submit",className:"ls-bc-go",style:{marginTop:ie(8),width:"100%",height:ie(33),borderRadius:ie(999),border:0,background:"#ffffff",color:"#111113",font:"inherit",fontSize:ie(11.5),fontWeight:600,cursor:"pointer"},children:"Start fresh"}),p("button",{type:"button",className:"ls-bc-link",onClick:tt,style:{marginTop:ie(14),border:0,background:"transparent",color:"#8e8e96",font:"inherit",fontSize:ie(11),cursor:"pointer",padding:`${ie(4)} ${ie(8)}`,borderRadius:ie(6)},children:"Undo and restore"})]}),Ke={position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center",padding:ie(20),boxSizing:"border-box"};return V("div",{ref:O,className:C,onPointerDown:ze,onKeyDown:ze,style:{position:"relative",width:"100%",height:"100%",minHeight:360,overflow:"hidden",background:k,fontFamily:L,WebkitFontSmoothing:"antialiased",isolation:"isolate",...K},children:[p("style",{children:`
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
      `}),V("div",{ref:Z,style:{...Ke,zIndex:1,background:k},children:[t??he,V("button",{ref:$,type:"button",className:"ls-bc-hold",disabled:Y,"aria-describedby":Te,onPointerDown:F=>{if(F.button===0){try{F.currentTarget.setPointerCapture(F.pointerId)}catch{}Me()}},onPointerUp:Oe,onPointerCancel:Oe,onLostPointerCapture:Oe,onContextMenu:F=>F.preventDefault(),onKeyDown:F=>{(F.key===" "||F.key==="Enter")&&!F.repeat?(F.preventDefault(),Me()):(F.key===" "||F.key==="Enter")&&F.preventDefault()},onKeyUp:F=>{(F.key===" "||F.key==="Enter")&&Oe()},onBlur:Oe,style:{position:"relative",marginTop:ie(18),minWidth:ie(126),height:ie(33),padding:`0 ${ie(22)}`,borderRadius:ie(999),border:0,background:"#18181b",color:"#ffffff",font:"inherit",fontSize:ie(11.5),fontWeight:600,letterSpacing:"0.005em",cursor:"pointer",overflow:"hidden",flex:"none"},children:[p("span",{style:{position:"relative"},children:o}),p("span",{ref:N,"aria-hidden":"true",style:{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",color:"#2a0705",clipPath:"inset(0 100% 0 0)",opacity:0,borderRadius:"inherit"},children:o})]}),V("span",{id:Te,style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:["Press and hold for ",Math.round(n/100)/10," seconds to confirm. Release early to cancel."]})]}),p("canvas",{ref:se,"aria-hidden":"true",style:{position:"absolute",inset:0,width:"100%",height:"100%",zIndex:2,pointerEvents:"none",display:m||M?"none":"block"}}),M&&!m&&p("div",{"aria-hidden":"true","data-webgl-fallback":"true",style:{position:"absolute",inset:0,zIndex:2,pointerEvents:"none",background:`radial-gradient(circle at 50% 62%, ${v}33 0%, ${S[1]}22 38%, transparent 72%)`,opacity:H==="before"?.55:.85,transition:"opacity 260ms ease"}}),p("div",{ref:X,className:m||M?"ls-bc-fade":void 0,style:{...Ke,zIndex:3,color:"#ffffff",pointerEvents:H==="after"?"auto":"none",visibility:W?"visible":"hidden",background:m||M?P:"transparent",opacity:(m||M)&&H==="before"?0:1},children:e??ut}),p("span",{"aria-live":"polite",style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:H==="after"?"Confirmed.":""})]})}const po={stiffness:220,damping:24,mass:.6},Kn=2400,Zn=8,Qn=.78,Jn=.17,Ne=(t,e,o)=>Math.min(o,Math.max(e,t)),er=t=>t*Math.PI/180,tr=t=>Math.atan2(Math.sin(t),Math.cos(t)),or=t=>{let e=t|0;return()=>{e=e+1831565813|0;let o=Math.imul(e^e>>>15,1|e);return o=o+Math.imul(o^o>>>7,61|o)^o,((o^o>>>14)>>>0)/4294967296}},de=t=>t.toFixed(2),nr=(t,e,o,n,s,i,r,f,d)=>{const l=d?e:t,h=d?t:e,x=l-o,S=i/2,v=Math.max(1,Math.round(s)),k=h-2*r,P=Math.max(2,(k-v*i)/(v+1)),L=or(v*7919+Math.round(h)),Y=(N,W)=>d?{x:W,y:N}:{x:N,y:W},A=(N,W)=>d?`${de(W)},${de(N)}`:`${de(N)},${de(W)}`,C=(N,W,H,ve)=>`A${de(N)},${de(N)} 0 0 ${d?1-W:W} ${A(H,ve)}`,K=[];for(let N=0;N<=v;N+=1){const W=r+N*(P+i),H=W+P,ve=Math.max(2,Math.round(P/2.2)),m=[];for(let T=1;T<ve;T+=1)m.push([x+(L()-.5)*2*f,W+P*T/ve]);K.push({y0:W,y1:H,mid:(W+H)/2,pts:m,...Y(x,(W+H)/2)})}let O=`M${A(n,0)}L${A(x-r,0)}${C(r,0,x,r)}`;K.forEach((N,W)=>{N.pts.forEach(H=>{O+=`L${A(H[0],H[1])}`}),O+=`L${A(x,N.y1)}`,W<v&&(O+=C(S,0,x,N.y1+i))}),O+=`${C(r,0,x-r,h)}L${A(n,h)}${C(n,1,0,h-n)}L${A(0,n)}${C(n,1,n,0)}Z`;let Z=`M${A(x+r,0)}L${A(l-n,0)}${C(n,1,l,n)}L${A(l,h-n)}${C(n,1,l-n,h)}L${A(x+r,h)}${C(r,0,x,h-r)}`;for(let N=v;N>=0;N-=1){const W=K[N];for(let H=W.pts.length-1;H>=0;H-=1)Z+=`L${A(W.pts[H][0],W.pts[H][1])}`;Z+=`L${A(x,W.y0)}`,N>0&&(Z+=C(S,0,x,W.y0-i))}Z+=`${C(r,0,x+r,0)}Z`;const X=[{...Y(x,r),v:r},{...Y(x,h-r),v:h-r}],se=`M${A(x,h-r)}${C(r,0,x-r,h)}L${A(n,h)}${C(n,1,0,h-n)}L${A(0,n)}${C(n,1,n,0)}L${A(x-r,0)}${C(r,0,x,r)}`,$=`M${A(x,r)}${C(r,0,x+r,0)}L${A(l-n,0)}${C(n,1,l,n)}L${A(l,h-n)}${C(n,1,l-n,h)}L${A(x+r,h)}${C(r,0,x,h-r)}`;return{vertical:d,cross:h,body:O,stub:Z,bridges:K,ends:X,bodyOutline:se,stubOutline:$}};function rr({children:t=null,stub:e=null,image:o="",imageAlt:n="",scrim:s=!0,imageRadius:i=8,orientation:r="horizontal",torn:f,defaultTorn:d=!1,onTear:l,onDragStateChange:h,width:x=460,height:S=250,stubSize:v=150,radius:k=16,holes:P=12,holeSize:L=6,notch:Y=3,roughness:A=0,tearAngle:C=30,stretch:K=30,resistance:O=.45,rotate:Z=4,tilt:X=!0,tiltMax:se=9,tiltReach:$=260,parallax:N=6,perspective:W=1e3,background:H="#1c1c1e",color:ve="#f5f5f5",border:m=!0,borderColor:T="",borderWidth:M=1,stubBackground:Q="",fibreColor:j="",bodyBackgroundLayer:R=null,stubBackgroundLayer:Te=null,recenter:Pe=!0,disabled:ge=!1,ariaLabel:_e="Tear off the stub",className:ze=""}){const Me=!!qt(),Oe=f!==void 0,[tt,ot]=g.useState(d),he=Oe?!!f:tt,[ut,Ke]=g.useState(!1),[F,ne]=g.useState(he),[c,ae]=g.useState(1),E=g.useRef(null),Xe=g.useRef(null),U=g.useRef(null),xe=g.useRef(null),be=g.useRef([]),pe=r==="vertical",G=g.useMemo(()=>nr(x,S,v,k,P,L,Y,A,pe),[x,S,v,k,P,L,Y,A,pe]),me=g.useRef({geo:G,tearAngle:C,stretch:K,resistance:O,height:S,notch:Y,reduce:Me,onTear:l,controlled:Oe});me.current={geo:G,tearAngle:C,stretch:K,resistance:O,height:S,notch:Y,reduce:Me,onTear:l,controlled:Oe};const ye=g.useRef({raf:0,last:0,phase:"idle",id:null,sign:1,hinge:{x:0,y:0},hingeV:0,grab:{x:0,y:0},start:{x:0,y:0},point:{x:0,y:0},a0:0,theta:0,thetaV:0,sx:0,sy:0,vx:0,vy:0,spin:0,pvx:0,pvy:0,pt:0,fade:1,age:0,bx:0,bv:0,snapped:[],snapAt:[],span:[]}),$e=eo(0,po),Se=eo(0,po),ct=zt`perspective(${W}px) rotate(${Z}deg) rotateX(${$e}deg) rotateY(${Se}deg)`,De=se>0?N/se:0,nt=Et(Se,u=>-u*De),rt=Et($e,u=>u*De),xt=zt`translate(${nt}px, ${rt}px)`,ft=Et(Se,u=>u*De*.22),St=Et($e,u=>-u*De*.22),lt=zt`translate(${ft}px, ${St}px)`;g.useLayoutEffect(()=>{const u=E.current;if(!u)return;const a=()=>ae(Math.min(1,u.clientWidth/x)||1);a();const w=new ResizeObserver(a);return w.observe(u),()=>w.disconnect()},[x]);const Ze=u=>{const a=ye.current,w=me.current,_=xe.current,q=U.current;_&&(_.style.transform=`translate(${a.sx.toFixed(2)}px, ${a.sy.toFixed(2)}px) rotate(${(a.theta*a.sign*180/Math.PI).toFixed(3)}deg)`,_.style.opacity=a.fade.toFixed(3));const J=w.geo.vertical;q&&(q.style.transform=`translate${J?"Y":"X"}(${a.bx.toFixed(2)}px)`);const te=Math.cos(a.theta*a.sign),oe=Math.sin(a.theta*a.sign),ee=J?1.6:0,ue=J?0:1.6;let ke=!1;return w.geo.bridges.forEach((Re,Le)=>{const Ie=Re.x-a.hinge.x,ht=Re.y-a.hinge.y,Ae=a.hinge.x+Ie*te-ht*oe+a.sx,je=a.hinge.y+Ie*oe+ht*te+a.sy,He=Re.x+(J?0:a.bx),Ye=Re.y+(J?a.bx:0),pt=Ae-He,Je=je-Ye,Ge=Math.hypot(pt,Je),et=be.current[Le*2],it=be.current[Le*2+1];if(!et||!it)return;const Wt=a.phase!=="idle"&&!w.reduce;if(!a.snapped[Le]){if(!Wt||Ge<.35){et.style.opacity="0",it.style.opacity="0";return}const Vo=Ne(Ge/w.stretch,0,1),Yt=Ge*.18,Gt=(1.7-1.15*Vo).toFixed(2),Kt=(J?Yt:0)+pt/2,Zt=(J?0:Yt)+Je/2;et.setAttribute("d",`M${de(He-ee)},${de(Ye-ue)}Q${de(He-ee+Kt)},${de(Ye-ue+Zt)} ${de(Ae-ee)},${de(je-ue)}`),it.setAttribute("d",`M${de(He+ee)},${de(Ye+ue)}Q${de(He+ee+pt-Kt)},${de(Ye+ue+Je-Zt)} ${de(Ae+ee)},${de(je+ue)}`),et.style.strokeWidth=Gt,it.style.strokeWidth=Gt,et.style.opacity="1",it.style.opacity="1",a.span[Le]=Ge;return}const Bt=(u-a.snapAt[Le])/1e3/Jn;if(!Wt||Bt>=1||!a.snapAt[Le]){et.style.opacity="0",it.style.opacity="0";return}ke=!0;const Ut=(1-Bt)*(1-Bt),At=(a.span[Le]||w.stretch)*.5*Ut,Xt=Ge>.01?pt/Ge:1,jt=Ge>.01?Je/Ge:0;et.setAttribute("d",`M${de(He)},${de(Ye)}L${de(He+Xt*At)},${de(Ye+jt*At)}`),it.setAttribute("d",`M${de(Ae)},${de(je)}L${de(Ae-Xt*At)},${de(je-jt*At)}`),et.style.strokeWidth="0.9",it.style.strokeWidth="0.9",et.style.opacity=Ut.toFixed(2),it.style.opacity=Ut.toFixed(2)}),ke},qe=()=>{const u=me.current;xe.current&&(xe.current.style.visibility="hidden"),u.controlled||ot(!0),u.onTear?.()},dt=u=>{const a=ye.current,w=me.current,_=Ne((u-a.last)/1e3,.001,.034);a.last=u;const q=er(w.tearAngle);if(a.phase==="held"){const oe=w.geo.bridges.length;let ee=0;for(let Je=0;Je<oe;Je+=1)a.snapped[Je]||(ee+=1);const ue=oe?ee/oe:0,ke=.92*(1-Ne(w.resistance,0,.95)*ue),Re=Math.atan2(a.point.y-a.hinge.y,a.point.x-a.hinge.x),Le=Ne(tr(Re-a.a0)*a.sign*ke,0,q+.1);a.theta+=(Le-a.theta)*(1-Math.exp(-_/.035));const Ie=w.geo.vertical,ht=Ne(((Ie?a.point.y-a.start.y:a.point.x-a.start.x)||0)*.05,-2,4),Ae=Ne(((Ie?a.point.x-a.start.x:a.point.y-a.start.y)||0)*.05,-3,3),je=Ie?Ae:ht,He=Ie?ht:Ae;a.sx+=(je-a.sx)*(1-Math.exp(-_/.05)),a.sy+=(He-a.sy)*(1-Math.exp(-_/.05));const Ye=Math.hypot(a.sx,a.sy);let pt=0;w.geo.bridges.forEach((Je,Ge)=>{if(a.snapped[Ge])return;2*Math.abs(Je.mid-a.hingeV)*Math.sin(a.theta/2)+Ye>w.stretch||a.theta>=q?(a.snapped[Ge]=!0,a.snapAt[Ge]=u,a.bv-=560/w.geo.bridges.length):pt+=1}),pt===0&&(a.phase="free",a.bv-=150)}else if(a.phase==="free"){const oe=Math.cos(a.theta*a.sign),ee=Math.sin(a.theta*a.sign),ue=a.grab.x-a.hinge.x,ke=a.grab.y-a.hinge.y,Re=a.point.x-a.hinge.x-(ue*oe-ke*ee),Le=a.point.y-a.hinge.y-(ue*ee+ke*oe);a.sx+=(Re-a.sx)*(1-Math.exp(-_/.045)),a.sy+=(Le-a.sy)*(1-Math.exp(-_/.045));const Ie=q*.55+Ne(a.pvx*9e-4*a.sign,-.3,.3);a.theta+=(Ie-a.theta)*(1-Math.exp(-_/.12))}else a.phase==="drop"?(a.age+=_,a.vy+=Kn*_,a.sx+=a.vx*_,a.sy+=a.vy*_,a.theta+=a.spin*_,a.age>.16&&(a.fade=Ne(1-(a.age-.16)/.42,0,1)),a.fade<=0&&(a.phase="idle",qe())):a.phase==="return"&&(a.thetaV+=(-300*a.theta-24*a.thetaV)*_,a.theta+=a.thetaV*_,a.sx+=(0-a.sx)*(1-Math.exp(-_/.07)),a.sy+=(0-a.sy)*(1-Math.exp(-_/.07)),Math.abs(a.theta)<8e-4&&Math.abs(a.thetaV)<.01&&Math.hypot(a.sx,a.sy)<.05&&(a.theta=0,a.thetaV=0,a.sx=0,a.sy=0,a.snapped=[],a.snapAt=[],a.span=[],a.phase="idle"));a.bv+=(-520*a.bx-30*a.bv)*_,a.bx+=a.bv*_;const J=Ze(u),te=Math.abs(a.bx)>.02||Math.abs(a.bv)>.5;a.phase!=="idle"||te||J?a.raf=requestAnimationFrame(dt):(a.bx=0,a.bv=0,Ze(u),a.raf=0)},at=()=>{const u=ye.current;u.raf||(u.last=performance.now(),u.raf=requestAnimationFrame(dt))},z=()=>{const u=ye.current;cancelAnimationFrame(u.raf),Object.assign(u,{raf:0,phase:"idle",id:null,theta:0,thetaV:0,sx:0,sy:0,fade:1,age:0,bx:0,bv:0}),u.snapped=[],u.snapAt=[],u.span=[],xe.current&&(xe.current.style.visibility=""),Ze(performance.now())};g.useEffect(()=>{if(he){ye.current.phase==="idle"&&xe.current&&(xe.current.style.visibility="hidden");return}ne(!1),z()},[he]),g.useEffect(()=>{z()},[G]),g.useEffect(()=>{const u=ye.current;return()=>cancelAnimationFrame(u.raf)},[]);const D=u=>{const a=Xe.current?.getBoundingClientRect();if(!a)return{x:0,y:0};const w=a.width/x||1;return{x:(u.clientX-a.left)/w,y:(u.clientY-a.top)/w}},fe=()=>{const u=ye.current;cancelAnimationFrame(u.raf),u.raf=0,u.phase="idle",ne(!0),qe()},I=u=>{const a=ye.current;if(ge||he||u.button!==0||a.id!==null||a.phase==="drop")return;try{u.currentTarget.setPointerCapture(u.pointerId)}catch{}a.phase==="return"&&a.snapped.some(Boolean)&&z();const w=D(u);if(a.id=u.pointerId,a.start=w,a.point=w,a.pt=performance.now(),a.pvx=0,a.pvy=0,a.theta<.01){const oe=(G.vertical?w.x:w.y)<G.cross/2,ee=G.ends[oe?1:0];a.sign=(oe?1:-1)*(G.vertical?-1:1),a.hinge={x:ee.x,y:ee.y},a.hingeV=ee.v,xe.current&&(xe.current.style.transformOrigin=`${a.hinge.x}px ${a.hinge.y}px`)}const _=Math.cos(-a.theta*a.sign),q=Math.sin(-a.theta*a.sign),J=w.x-a.sx-a.hinge.x,te=w.y-a.sy-a.hinge.y;a.grab={x:a.hinge.x+J*_-te*q,y:a.hinge.y+J*q+te*_},a.a0=Math.atan2(a.grab.y-a.hinge.y,a.grab.x-a.hinge.x)-a.theta*a.sign/.92,a.phase="held",a.thetaV=0,$e.set(0),Se.set(0),Ke(!0),h?.(!0,.15),me.current.reduce||at()},le=u=>{const a=ye.current;if(a.id!==u.pointerId)return;const w=D(u),_=performance.now(),q=Math.max(.004,(_-a.pt)/1e3);a.pvx+=((w.x-a.point.x)/q-a.pvx)*.35,a.pvy+=((w.y-a.point.y)/q-a.pvy)*.35,a.pt=_,a.point=w;const J=Ne(Math.hypot(a.pvx,a.pvy)/900,0,1);h?.(!0,J)},re=u=>{const a=ye.current;if(a.id===u.pointerId){a.id=null;try{u.currentTarget.hasPointerCapture(u.pointerId)&&u.currentTarget.releasePointerCapture(u.pointerId)}catch{}if(Ke(!1),h?.(!1,0),me.current.reduce){u.type==="pointerup"&&Math.hypot(a.point.x-a.start.x,a.point.y-a.start.y)>28?fe():z();return}if(a.phase==="free"&&u.type!=="pointerup")a.phase="return";else if(a.phase==="free"){const w=performance.now()-a.pt>80;a.vx=w?0:Ne(a.pvx,-1600,1600),a.vy=w?0:Ne(a.pvy,-1600,1200),a.spin=Ne(a.vx*.004,-6,6)+1.2*a.sign,a.age=0,a.phase="drop"}else a.phase==="held"&&(a.phase="return");at()}},y=u=>{const a=ye.current;if(u.key==="Escape"&&a.id!==null){u.stopPropagation();const w=a.id;a.id=null,u.currentTarget.hasPointerCapture(w)&&u.currentTarget.releasePointerCapture(w),Ke(!1),me.current.reduce?z():(a.phase="return",at());return}ge||he||a.id!==null||a.phase==="drop"||u.key!=="Enter"&&u.key!==" "||(u.preventDefault(),u.repeat||fe())};g.useEffect(()=>{const u=()=>{$e.set(0),Se.set(0)};if(!X||Me||ge){u();return}const a=w=>{const _=E.current;if(!_||w.pointerType==="touch"||ye.current.id!==null)return;const q=_.getBoundingClientRect(),J=w.clientX-q.left-q.width/2,te=w.clientY-q.top-q.height/2,oe=Math.hypot(Math.max(0,Math.abs(J)-q.width/2),Math.max(0,Math.abs(te)-q.height/2)),ee=1-Ne(oe/Math.max(1,$),0,1),ue=se*ee*ee*(3-2*ee);Se.set(Ne(J/(q.width/2+$*.4),-1,1)*ue),$e.set(-Ne(te/(q.height/2+$*.4),-1,1)*ue)};return window.addEventListener("pointermove",a),document.addEventListener("pointerleave",u),window.addEventListener("blur",u),()=>{window.removeEventListener("pointermove",a),document.removeEventListener("pointerleave",u),window.removeEventListener("blur",u)}},[X,Me,ge,se,$,$e,Se]);const b={"--tt-w":`${x}px`,"--tt-h":`${S}px`,"--tt-stub":`${v}px`,"--tt-bg":H,"--tt-stub-bg":Q||H,"--tt-fibre":j||H,"--tt-ink":ve,"--tt-edge":T||`color-mix(in srgb, ${ve} 16%, transparent)`,"--tt-edge-w":M,"--tt-parallax":`${N}px`,"--tt-body-w":`${pe?x:x-v}px`,"--tt-body-h":`${pe?S-v:S}px`,"--tt-inset":`${Zn}px`,"--tt-span":Qn,"--tt-art-radius":`${i}px`,"--tt-fit":c,height:`${S*c}px`};return V("div",{ref:E,className:`tear-ticket${ze?` ${ze}`:""}`,"data-used":he?"":void 0,"data-orientation":r,"data-shift":he&&Pe?pe?"y":"x":void 0,"data-instant":F?"":void 0,"data-grabbing":ut?"":void 0,"data-disabled":ge?"":void 0,style:b,children:[p("div",{ref:Xe,className:"tear-ticket__stage",children:V(We.div,{className:"tear-ticket__plane",style:{transform:ct},children:[V("div",{ref:U,className:"tear-ticket__piece",children:[m?p("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${x} ${S}`,"aria-hidden":"true",children:p("path",{d:G.bodyOutline})}):null,V("div",{className:"tear-ticket__paper",style:{clipPath:`path('${G.body}')`},children:[R?p("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:R}):null,o?V("div",{className:"tear-ticket__art",children:[p(We.img,{className:"tear-ticket__image",src:o,alt:n,draggable:!1,style:Me?void 0:{transform:xt}}),s?p("div",{className:"tear-ticket__scrim"}):null]}):null,p(We.div,{className:"tear-ticket__content",style:Me?void 0:{transform:lt},children:t})]})]}),p("svg",{className:"tear-ticket__fibres","aria-hidden":"true",children:G.bridges.map((u,a)=>V("g",{children:[p("path",{ref:w=>{be.current[a*2]=w}}),p("path",{ref:w=>{be.current[a*2+1]=w}})]},a))}),V("div",{ref:xe,className:"tear-ticket__piece tear-ticket__piece--stub",role:"button",tabIndex:ge||he?-1:0,"aria-label":_e,"aria-hidden":he||void 0,"aria-disabled":ge||void 0,onPointerDown:I,onPointerMove:le,onPointerUp:re,onPointerCancel:re,onLostPointerCapture:re,onKeyDown:y,onDragStart:u=>u.preventDefault(),children:[m?p("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${x} ${S}`,"aria-hidden":"true",children:p("path",{d:G.stubOutline})}):null,V("div",{className:"tear-ticket__paper tear-ticket__paper--stub",style:{clipPath:`path('${G.stub}')`},children:[Te?p("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:Te}):null,p("div",{className:"tear-ticket__stub",children:e})]})]})]})}),p("span",{className:"tear-ticket__sr",role:"status",children:he?"Used":""})]})}function ar(t,e=2){const o=t.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=o.split(" ");if(n.length<=e)return n;const s=[],i=Math.ceil(n.length/e);for(let r=0;r<n.length;r+=i)s.push(n.slice(r,r+i).join(" "));return s}function ir(t,e,o,n,s){if(!t.length||n<=0||e<=0)return 1;const i=Math.max(...t.map(d=>d.length)),r=.61*n,f=t.length*s;return Math.max(.35,Math.min(1,r>0?e/(i*r):1,f>0&&o>0?o/f:1))}const mo=({presenter:t,event:e,title:o,footerLeft:n,footerRight:s,stubLabel:i,stubHint:r="DRAG STUB",watermark:f,width:d=660,theme:l,disabled:h=!1,torn:x,onTear:S,ariaLabel:v="Tear off the right ticket stub to activate reward"})=>{const k=!!qt(),P=gt.aspect,L=Math.round(d/P),Y=Math.round((1-gt.perforation)*d),A=d-Y,C=Math.round(gt.cornerRadius*d),K=Math.max(10,Math.round(gt.notchRadius*d*.88)),O=Ue.padding*d,Z=Ue.labelTop*d,X=Math.max(11,Ue.labelSize*d),se=Math.max(15,Ue.labelLead*d),$=Ue.nameTop*d*.94,N=Ue.nameSize*d*.95,W=Ue.nameLead*d*.95,H=Ue.footerTop*d,ve=g.useMemo(()=>ar(o,2),[o]),m=g.useMemo(()=>ir(ve,A-O*1.45,H-$-d*.025,N,W),[ve,A,O,H,$,d,N,W]),T={position:"absolute",inset:0,width:d,height:L},M=()=>p(Ao,{colorBack:l.colorBack,colorFront:l.colorFront,shape:l.shape,type:l.type,size:l.size,scale:l.scale,rotation:14,speed:k?0:l.speed,style:T}),Q=g.useCallback((j,R)=>{j?(st.startRipLoop(),st.updateRipSpeed(R)):st.stopRipLoop()},[]);return g.useEffect(()=>()=>st.stopRipLoop(),[]),p("div",{className:"w-full flex justify-center drop-shadow-[0_26px_54px_rgba(0,0,0,0.68)]",children:p(rr,{orientation:"horizontal",width:d,height:L,stubSize:Y,radius:C,notch:K,holes:13,holeSize:Math.max(5,Math.round(d*.0095)),roughness:.8,tearAngle:28,stretch:28,resistance:.42,rotate:0,tilt:!0,tiltMax:8,parallax:5,background:l.colorBack,stubBackground:l.colorBack,fibreColor:l.fibreColor,color:l.inkColor,border:!0,borderColor:l.borderColor,borderWidth:1.25,recenter:!0,disabled:h,torn:x,onTear:()=>{st.stopRipLoop(),st.playStamp(),S()},onDragStateChange:Q,ariaLabel:v,bodyBackgroundLayer:M(),stubBackgroundLayer:M(),stub:V("div",{className:"relative w-full h-full flex items-center justify-center select-none overflow-hidden",style:{color:l.inkColor},children:[p("div",{"aria-hidden":"true",className:"pointer-events-none absolute left-0 top-5 bottom-5 w-[2px]",style:{backgroundImage:`repeating-linear-gradient(to bottom, ${l.inkColor}45 0 8px, transparent 8px 16px)`}}),p("div",{"aria-hidden":"true",className:"pointer-events-none absolute inset-0 grid place-items-center font-black tabular-nums",style:{color:l.watermarkColor,opacity:.45},children:p("span",{style:{writingMode:"vertical-rl",fontSize:Math.round(Ue.watermarkSize*d*.88),lineHeight:1,letterSpacing:"-0.04em"},children:f})}),V("div",{className:"relative z-10 flex items-center gap-2",children:[p("span",{className:"font-black uppercase whitespace-nowrap",style:{writingMode:"vertical-rl",fontSize:Math.max(18,Math.round(Ue.stubSize*d*.52)),letterSpacing:"0.04em"},children:i}),!h&&p("span",{className:"font-mono font-bold uppercase whitespace-nowrap opacity-80",style:{writingMode:"vertical-rl",fontSize:Math.max(9,Math.round(d*.016)),letterSpacing:"0.16em",color:l.secondaryInkColor},children:r})]})]}),children:V("div",{className:"relative w-full h-full select-none",style:{color:l.inkColor},children:[V("div",{className:"absolute uppercase font-bold tracking-[0.04em]",style:{left:O,top:Z,fontSize:X,lineHeight:`${se}px`},children:[p("div",{style:{color:l.secondaryInkColor},children:t}),p("div",{children:e})]}),p("div",{className:"absolute font-black uppercase",style:{left:O,top:$,fontSize:N*m,lineHeight:`${W*m}px`,letterSpacing:"-0.025em"},children:ve.map((j,R)=>p("div",{children:j},R))}),V("div",{className:"absolute uppercase font-bold whitespace-nowrap flex items-center gap-2",style:{left:O,top:H,fontSize:Math.max(10.5,Ue.footerSize*d*.92),letterSpacing:"0.03em",color:l.secondaryInkColor},children:[p("span",{children:n}),p("span",{"aria-hidden":"true",children:"·"}),p("span",{className:"font-mono",children:s})]})]})})})},sr="m9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0",cr="0 0 245.25 214.5";function lr(t){return t==="mythic"?"MYTHIC JACKPOT":`${Dt[t].label.toUpperCase()} DROP`}const ur={common:{cardColor:"#f8fafc",groundColor:"#cbd5e1",inkColor:"#0f172a",badgeTextColor:"#ffffff",lineColor:"#94a3b8",colors:["#94a3b8","#cbd5e1","#e2e8f0","#93c5fd","#cbd5e1"]},uncommon:{cardColor:"#ecfdf5",groundColor:"#a7f3d0",inkColor:"#064e3b",badgeTextColor:"#ecfdf5",lineColor:"#34d399",colors:["#10b981","#34d399","#6ee7b7","#2dd4bf","#a7f3d0"]},rare:{cardColor:"#f0f9ff",groundColor:"#bae6fd",inkColor:"#0c4a6e",badgeTextColor:"#ffffff",lineColor:"#38bdf8",colors:["#06b6d4","#38bdf8","#818cf8","#67e8f9","#3b82f6"]},epic:{cardColor:"#faf5ff",groundColor:"#ddd6fe",inkColor:"#2e1065",badgeTextColor:"#ffffff",lineColor:"#a855f7",colors:["#a855f7","#d946ef","#818cf8","#f472b6","#c084fc"]},legendary:{cardColor:"#fffbeb",groundColor:"#fde68a",inkColor:"#451a03",badgeTextColor:"#fffbeb",lineColor:"#f59e0b",colors:["#f59e0b","#fbbf24","#fef08a","#fb923c","#facc15"]},mythic:{cardColor:"#fff7ed",groundColor:"#fed7aa",inkColor:"#450a19",badgeTextColor:"#fffbeb",lineColor:"#f43f5e",colors:["#f43f5e","#fbbf24","#ec4899","#fde047","#fb923c"]}};function fr(t,e){return t==="mythic"||e>=30?{texture:{...kt,colorBack:"#f43f5e",colorFront:"#fef08a",colorHighlight:"#fda4af",shape:"warp",type:"random",size:.55,scale:1.4,speed:.45},gradient:{...Ct,colorLight:"#fef9c3",colorMid:"#fb7185",colorDark:"#e11d48"},layout:{...Ue,inkColor:"#3b0614",watermarkColor:"#fffbeb",watermarkOpacity:.55}}:t==="legendary"||e>=25?{texture:{...kt,colorBack:"#ea580c",colorFront:"#fef3c7",colorHighlight:"#fbbf24",shape:"warp",type:"random",size:.55,scale:1.35,speed:.4},gradient:{...Ct,colorLight:"#fffbeb",colorMid:"#fbbf24",colorDark:"#d97706"},layout:{...Ue,inkColor:"#361503",watermarkColor:"#fffbeb",watermarkOpacity:.58}}:t==="epic"||e>=20?{texture:{...kt,colorBack:"#9333ea",colorFront:"#f5d0fe",colorHighlight:"#e9d5ff",shape:"warp",type:"random",size:.55,scale:1.45,speed:.38},gradient:{...Ct,colorLight:"#fdf4ff",colorMid:"#d8b4fe",colorDark:"#9333ea"},layout:{...Ue,inkColor:"#240747",watermarkColor:"#fdf4ff",watermarkOpacity:.56}}:{texture:{...kt,colorBack:"#0284c7",colorFront:"#e0f2fe",colorHighlight:"#7dd3fc",shape:"wave",type:"random",size:.55,scale:1.3,speed:.36},gradient:{...Ct,colorLight:"#f0f9ff",colorMid:"#7dd3fc",colorDark:"#0284c7"},layout:{...Ue,inkColor:"#062238",watermarkColor:"#f0f9ff",watermarkOpacity:.56}}}function go(t,e){return t==="nano"||e==="legendary"||e==="mythic"?{colorBack:"#d97706",colorFront:"#fef3c7",inkColor:"#2e1203",secondaryInkColor:"#5c2608",watermarkColor:"#fffbeb",fibreColor:"#fef3c7",borderColor:"rgba(253, 230, 138, 0.65)",shape:"warp",type:"random",size:.6,scale:1.4,speed:.42}:e==="epic"?{colorBack:"#9333ea",colorFront:"#f3e8ff",inkColor:"#210740",secondaryInkColor:"#4a1278",watermarkColor:"#faf5ff",fibreColor:"#f3e8ff",borderColor:"rgba(233, 213, 255, 0.6)",shape:"warp",type:"random",size:.6,scale:1.45,speed:.38}:{colorBack:"#0284c7",colorFront:"#e0f2fe",inkColor:"#062338",secondaryInkColor:"#0b3e63",watermarkColor:"#f0f9ff",fibreColor:"#e0f2fe",borderColor:"rgba(186, 230, 253, 0.6)",shape:"wave",type:"random",size:.58,scale:1.35,speed:.36}}function dr(t,e){if(e?.discount_percent)return e.discount_percent;const o=t.match(/(\d+)\s*%/);return o?parseInt(o[1],10):15}function hr(t,e){if(e?.days)return e.days;const o=t.match(/\+?(\d+)\s*(?:Free\s*)?(?:VPS\s*)?Day/i);return o?parseInt(o[1],10):3}function pr(t){const e=t.replace(/[^A-Z0-9#]/gi,"").toUpperCase();return e.length<=6?e:`#${e.slice(-4)}`}const mr=({servers:t,selectedId:e,onChange:o,isPreview:n})=>{const[s,i]=g.useState(!1),r=g.useRef(null),f=t.find(d=>d.id===e)||t[0];return g.useEffect(()=>{if(!s)return;const d=h=>{r.current&&!r.current.contains(h.target)&&i(!1)},l=h=>{h.key==="Escape"&&i(!1)};return document.addEventListener("mousedown",d),document.addEventListener("keydown",l),()=>{document.removeEventListener("mousedown",d),document.removeEventListener("keydown",l)}},[s]),t.length===0?V("div",{className:"inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-slate-300",children:[p(Jt,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),p("span",{children:n?"Preview Target: vps-demo-01":"No active VPS — saved in Loot Bag"})]}):V("div",{ref:r,className:"relative",children:[V("button",{type:"button",onClick:()=>i(d=>!d),"aria-haspopup":"listbox","aria-expanded":s,className:"inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0c111e]/90 hover:bg-[#131a2d] px-4 py-2.5 text-xs font-bold text-white shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition cursor-pointer",children:[p("span",{className:"w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]"}),p(Jt,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),p("span",{className:"max-w-[180px] truncate",children:f?.name}),p(Ko,{className:`w-4 h-4 text-slate-400 transition-transform duration-150 ${s?"rotate-180 text-white":""}`})]}),p(bo,{children:s&&V(We.div,{role:"listbox",initial:{opacity:0,y:6,scale:.96},animate:{opacity:1,y:0,scale:1},exit:{opacity:0,y:4,scale:.96},transition:{duration:.16,ease:[.23,1,.32,1]},className:"absolute left-0 bottom-full mb-2 z-50 min-w-[230px] max-h-[210px] overflow-y-auto rounded-2xl border border-white/15 bg-[#0b0f1b]/98 backdrop-blur-xl p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.9)]",children:[p("div",{className:"px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400",children:"Select Target Server"}),t.map(d=>{const l=d.id===f?.id;return V("button",{type:"button",role:"option","aria-selected":l,onClick:()=>{o(d.id),i(!1)},className:`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition cursor-pointer ${l?"bg-white/12 text-white":"text-slate-300 hover:bg-white/[0.06] hover:text-white"}`,children:[V("span",{className:"flex items-center gap-2 min-w-0",children:[p("span",{className:`w-1.5 h-1.5 rounded-full shrink-0 ${l?"bg-cyan-400":"bg-slate-600"}`}),p("span",{className:"truncate",children:d.name})]}),l&&p(Zo,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"})]},d.id)})]})})]})},Sr=({rarity:t,prizeLabel:e,prizeType:o,finalBolts:n,bonusBolts:s=0,multiplierApplied:i=1,sourceTag:r="VERTEX DROP",serial:f="#2027",notice:d,badgeAwarded:l,delivery:h,isPreview:x=!1,servers:S=[],fromGiftBox:v=!1,onClose:k,onBurnRecharge:P,onActivateFreeVps:L,onRedeemVpsDays:Y})=>{const A=!!qt(),C=Dt[t],K=t==="mythic",[O,Z]=g.useState(()=>A?Math.round(n):0),[X,se]=g.useState(!1),[$,N]=g.useState(!1),[W,H]=g.useState(!1),[ve,m]=g.useState(!1),[T,M]=g.useState(!1),[Q,j]=g.useState(S[0]?.id??0),R=g.useRef(null),[Te,Pe]=g.useState(680);g.useEffect(()=>{S.length>0&&!Q&&j(S[0].id)},[S,Q]),g.useEffect(()=>{const G=Math.max(0,Math.round(n));if(se(!1),G<=0||A){Z(G);return}let me=0;const ye=900,$e=performance.now();Z(0);const Se=ct=>{if(document.hidden){Z(G);return}const De=Math.min(1,(ct-$e)/ye),nt=1-Math.pow(1-De,3);Z(Math.round(G*nt)),De<1?me=requestAnimationFrame(Se):(Z(G),se(!0))};return me=requestAnimationFrame(Se),()=>{me&&cancelAnimationFrame(me)}},[n,A]),g.useEffect(()=>{const G=R.current;if(!G)return;const me=()=>{Pe(Math.max(310,Math.min(720,G.clientWidth)))};me();const ye=new ResizeObserver(me);return ye.observe(G),()=>ye.disconnect()},[o]);const ge=ur[t],_e=dr(e,h),ze=hr(e,h),Me=h?.voucher_code||"VTX-LOOTBAG",Oe=h?.expires_days||(_e>=25?21:14),tt=pr(f),ot=S.find(G=>G.id===Q)?.name||(x?"vps-demo-01":"your server"),he=g.useMemo(()=>fr(t,_e),[t,_e]),ut=g.useMemo(()=>go("nano",t),[t]),Ke=g.useMemo(()=>go("days",t),[t]),F=o!=="vps_voucher"&&o!=="wheel_recharge"&&o!=="vps_nano_pass"&&o!=="vps_days",ne=g.useMemo(()=>{if(o==="two_x_token")return[{label:"BOOST",value:"2× NEXT SPIN"},{label:"LIMIT",value:"UP TO 1,000 BOLTs"},{label:"STATUS",value:"LOOT BAG READY"}];if(o==="site_slot")return[{label:"UPGRADE",value:"+1 SITE SLOT"},{label:"DURATION",value:"PERMANENT"},{label:"STATUS",value:"ACTIVE NOW"}];const G=r.replace(/\s*·\s*2027/i,"").trim(),me=K?"MYTHIC":C.label.toUpperCase();return[{label:"REWARD",value:n>0?`+${Math.round(n).toLocaleString()} BOLTs`:e.toUpperCase()},{label:"TIER",value:`${me} · ${G}`},{label:"STATUS",value:i>1?`${i}× BOOSTED`:"WALLET CREDITED"}]},[o,n,e,C.label,K,r,i]),c=()=>{typeof navigator<"u"&&navigator.clipboard&&navigator.clipboard.writeText(Me).catch(()=>{}),N(!0),setTimeout(()=>N(!1),1800)},ae=async()=>{if(!ve){m(!0);try{st.playVaultBurst("epic"),await P?.(h?.inventory_id??null,x),H(!0)}finally{m(!1)}}},E=()=>{st.playVaultBurst("legendary"),setTimeout(()=>{L?.(h?.inventory_id??null,x)},440)},Xe=async()=>{st.playVaultBurst(t),!(!Q&&!x)&&(await Y?.(h?.inventory_id??null,Q,x),M(!0))},U=Math.max(310,Math.min(700,Te)),xe=Math.max(310,Math.min(670,Te)),be=!!(l&&l.label),pe=d||be?V("div",{className:"mt-4 flex flex-col items-center gap-2 text-center max-w-md",children:[d&&V("p",{className:"inline-flex items-center gap-1.5 text-xs font-medium text-cyan-200/90 leading-relaxed",children:[p(Ho,{className:"w-4 h-4 text-cyan-300 shrink-0"}),p("span",{children:d})]}),be&&l&&V("span",{className:"inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/[0.12] px-3 py-1 text-xs font-semibold text-amber-200 shadow-[0_6px_18px_rgba(0,0,0,0.45)]",children:[p(Wo,{className:"w-3.5 h-3.5 text-amber-300 shrink-0"}),V("span",{children:["Commemorative Badge Unlocked · ",l.label]})]})]}):null;return V(We.div,{ref:R,initial:A?{opacity:1}:{opacity:0,y:v?48:22,scale:v?.88:.94},animate:{opacity:1,y:0,scale:1},exit:{opacity:0,y:14,scale:.96},transition:A?{duration:0}:{duration:.25,ease:[.23,1,.32,1]},style:{perspective:"1200px"},className:"relative w-full max-w-[720px] mx-auto flex flex-col items-center",children:[p(We.div,{"aria-hidden":"true",initial:A?{opacity:.48,scale:1}:{opacity:.22,scale:.86},animate:A?{opacity:.48,scale:1}:{opacity:[.22,.72,.48],scale:[.86,1.12,1]},transition:A?{duration:0}:{duration:.85,ease:[.22,1,.36,1]},className:"pointer-events-none absolute -inset-12 rounded-full blur-3xl",style:{background:`radial-gradient(circle, ${C.glow} 0%, transparent 66%)`}}),p(We.div,{initial:A?{opacity:1,y:0}:{opacity:0,y:-12},animate:{opacity:1,y:0},transition:A?{duration:0}:{delay:.15,duration:.28,ease:[.23,1,.32,1]},className:"relative z-10 mb-3 flex items-center justify-center",children:V("div",{className:"inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.18em] border bg-[#080c16]/[0.85] backdrop-blur-md",style:{color:C.text,borderColor:C.border,boxShadow:`0 8px 24px -6px rgba(0,0,0,0.7), 0 0 18px ${C.glow}`},children:[p(Xo,{className:"w-3.5 h-3.5 shrink-0"}),p("span",{children:lr(t)}),p("span",{className:"opacity-40",children:"·"}),p("span",{className:"text-[10px] font-mono tracking-wider text-slate-200",children:r}),x&&V(Mt,{children:[p("span",{className:"opacity-40",children:"·"}),p("span",{className:"text-[10px] font-bold text-amber-300",children:"PREVIEW"})]})]})}),V("div",{className:"relative z-10 w-full flex flex-col items-center",children:[o==="vps_voucher"&&V("div",{className:"w-full flex flex-col items-center",children:[p("div",{className:"drop-shadow-[0_28px_56px_rgba(0,0,0,0.75)]",children:p(Wn,{name:`-${_e}% OFF VPS`,presenter:"VERTEX CLOUD PRESENTS",event:"VPS DISCOUNT VOUCHER",venue:`CODE: ${Me}`,dates:`VALID ${Oe} DAYS`,stubText:"VOUCHER",watermark:`-${_e}%`,width:U,texture:he.texture,gradient:he.gradient,layout:he.layout,tilt:{maxTilt:10,scale:1.025,glare:.18}})}),V("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[p("button",{type:"button",onClick:c,className:"inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:$?V(Mt,{children:[p(jo,{className:"w-4 h-4 text-emerald-300 shrink-0"}),V("span",{children:["Copied ",Me]})]}):V(Mt,{children:[p(Yo,{className:"w-4 h-4 text-cyan-300 shrink-0"}),p("span",{children:"Copy"}),p("span",{className:"font-mono text-cyan-200",children:Me})]})}),p("button",{type:"button",onClick:()=>k(!1),className:"rounded-full px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_30px_rgba(0,0,0,0.55)] transition cursor-pointer hover:brightness-105 active:scale-[0.98]",style:{background:`linear-gradient(135deg, #FFFFFF, ${C.color})`},children:"Save & Continue"})]}),pe]}),o==="wheel_recharge"&&V("div",{className:"w-full max-w-[470px] flex flex-col items-center",children:[p("div",{className:"w-full rounded-3xl overflow-hidden border bg-[#0b0f1b]",style:{borderColor:"rgba(244, 63, 94, 0.36)",boxShadow:"0 26px 64px -12px rgba(0,0,0,0.88), 0 0 42px rgba(244,63,94,0.2)"},children:p(Gn,{label:"Hold to Burn Cooldown",holdMs:1200,burnMs:2050,background:"#0c101c",afterBackground:"#070a13",glow:"#f43f5e",colors:["#3b0764","#be123c","#f59e0b","#fef3c7"],onConfirm:ae,style:{width:"100%",minHeight:315},after:V("div",{className:"flex flex-col items-center justify-center text-center px-7 py-7",children:[p("div",{className:"w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mb-3",children:p(Qt,{className:"w-6 h-6 text-emerald-300"})}),p("div",{className:"text-xl font-black text-white",children:"Cooldown Incinerated"}),p("p",{className:"text-xs text-slate-200 mt-1.5 max-w-xs leading-relaxed",children:x?"Preview complete — in live mode this immediately wipes your Daily Wheel timer.":"Your Daily Wheel timer has been wiped clean. Spin again right now."}),p("button",{type:"button",onClick:()=>k(!0),className:"mt-5 rounded-full bg-gradient-to-r from-emerald-300 to-cyan-300 px-8 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_28px_rgba(0,0,0,0.6)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer",children:"Spin Again Now"})]}),children:V("div",{className:"flex flex-col items-center text-center px-5 pt-2",children:[p("div",{className:"w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-rose-300 mb-3",children:p(Qt,{className:"w-6 h-6"})}),p("h3",{className:"text-2xl font-black text-white tracking-tight",children:"Wheel Recharge Token"}),p("p",{className:"text-xs text-slate-300 mt-1.5 max-w-[300px] leading-relaxed",children:"Press and hold below to burn away your active wheel cooldown immediately, or store it in your Loot Bag."})]})})}),!W&&p("button",{type:"button",onClick:()=>k(!1),className:"mt-4 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer px-4 py-1.5 rounded-full hover:bg-white/[0.06]",children:"Save to Loot Bag for later"}),pe]}),o==="vps_nano_pass"&&V("div",{className:"w-full flex flex-col items-center",children:[p(mo,{presenter:"VERTEX CLOUD PRESENTS",event:"FREE 1-MONTH SERVER PASS",title:"FREE VPS NANO",footerLeft:"13GB RAM · 3 vCPU · 100GB NVMe",footerRight:"0 BOLTs",stubLabel:"TEAR TO DEPLOY",stubHint:"DRAG STUB",watermark:"NANO",width:xe,theme:ut,onTear:E,ariaLabel:"Tear off the right ticket stub to launch your Free VPS Nano"}),V("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-4",children:[V("span",{className:"text-xs font-medium text-amber-100/90",children:["Drag the right stub to launch ",p("strong",{className:"text-white",children:"VPS Nano (0 BOLTs)"})]}),p("button",{type:"button",onClick:()=>k(!1),className:"rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2 text-xs font-bold text-white transition cursor-pointer",children:"Keep in Loot Bag"})]}),pe]}),o==="vps_days"&&V("div",{className:"w-full flex flex-col items-center",children:[p(mo,{presenter:"VERTEX CLOUD PRESENTS",event:T?"EXTENSION VALIDATED":"SERVER EXPIRY EXTENSION",title:`+${ze} VPS DAYS`,footerLeft:T?`APPLIED TO ${ot.toUpperCase()}`:"EXTENDS EXPIRY & ACTIVITY",footerRight:T?"REDEEMED":tt,stubLabel:!x&&S.length===0?"LOOT BAG":"TEAR TO APPLY",stubHint:"DRAG STUB",watermark:`+${ze}D`,width:xe,theme:Ke,torn:T,disabled:!x&&S.length===0,onTear:Xe,ariaLabel:`Tear off the right ticket stub to apply +${ze} free VPS days`}),T?V(We.div,{initial:{opacity:0,y:8},animate:{opacity:1,y:0},transition:{duration:.24,ease:[.23,1,.32,1]},className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[V("span",{className:"inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200",children:[p(Go,{className:"w-4 h-4 text-emerald-300 shrink-0"}),V("span",{children:["+",ze," Days Applied to ",p("strong",{className:"text-white",children:ot}),x?" (Preview)":""]})]}),p("button",{type:"button",onClick:()=>k(!1),className:"rounded-full bg-emerald-400 hover:bg-emerald-300 px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition cursor-pointer active:scale-[0.98]",children:"Done"})]}):V("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[p(mr,{servers:S,selectedId:Q,onChange:j,isPreview:x}),p("button",{type:"button",onClick:()=>k(!1),className:"rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:"Save to Loot Bag"})]}),pe]}),F&&V("div",{className:"w-full flex flex-col items-center",children:[V(We.div,{initial:A?{opacity:1,rotateY:0,scale:1}:{opacity:0,rotateY:90,scale:.9},animate:{opacity:1,rotateY:0,scale:1},transition:A?{duration:0}:{type:"spring",stiffness:195,damping:16,mass:.9},style:{transformStyle:"preserve-3d"},className:"relative w-full max-w-[420px] h-[475px] sm:h-[500px] -my-2 flex flex-col items-center justify-center",children:[p(xn,{fields:ne,link:"https://vertexnodes.top",badge:"VT",footer:"vertexnodes.top",serial:tt,markPath:sr,markViewBox:cr,autoSpin:!1,gentleIdle:!0,maxIdleTilt:5.5,pointerTilt:!0,shineOnce:!0,cardFill:.86,defaultAngle:0,background:"transparent",cardColor:ge.cardColor,groundColor:ge.groundColor,inkColor:ge.inkColor,badgeTextColor:ge.badgeTextColor,lineColor:ge.lineColor,colors:ge.colors,style:{width:"100%",height:"100%"},ariaLabel:`Vertex ${e} Pass`}),p("div",{"aria-hidden":"true",className:"pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[260px] sm:w-[300px] h-7 rounded-full blur-xl opacity-70",style:{background:"radial-gradient(ellipse at center, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.32) 55%, transparent 78%)"}})]}),V("div",{className:"mt-3 flex flex-wrap items-center justify-center gap-4",children:[n>0?V(We.div,{animate:X&&!A?{scale:[1,1.06,1]}:{scale:1},transition:{duration:.36,ease:[.22,1,.36,1]},className:"inline-flex items-center gap-2",children:[p(Qo,{className:"w-6 h-6 text-amber-400 shrink-0"}),V("span",{className:"text-3xl font-black tabular-nums tracking-tight transition-[text-shadow] duration-300",style:{color:K?"#FEF08A":C.text,textShadow:X?`0 0 22px ${C.glow}, 0 0 8px rgba(254,240,138,0.55)`:"none"},children:["+",O.toLocaleString()]}),p("span",{className:"text-xs font-extrabold uppercase tracking-wider text-amber-300",children:"BOLTs"})]}):p("span",{className:"text-lg font-black text-white",children:e}),p("button",{type:"button",onClick:()=>k(!1),className:"rounded-full px-8 py-3 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_14px_34px_rgba(0,0,0,0.65)] hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[0_18px_38px_rgba(0,0,0,0.72)] active:translate-y-0 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080c16] transition-all duration-150 cursor-pointer",style:{background:K?"linear-gradient(135deg, #FEF08A, #F59E0B, #FB7185)":`linear-gradient(135deg, #FFFFFF, ${C.color})`},children:x?"Close preview":"Claim"})]}),s>0&&V("p",{className:"mt-2 text-xs font-semibold text-cyan-200",children:["Includes +",Math.round(s).toLocaleString()," Booster Bonus (",i,"×)"]}),pe]})]})]})};export{wr as P,Sr as R,_r as a,lr as f,yr as g,st as s};
