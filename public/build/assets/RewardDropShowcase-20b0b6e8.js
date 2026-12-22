var Fo=Object.defineProperty;var zo=(t,e,o)=>e in t?Fo(t,e,{enumerable:!0,configurable:!0,writable:!0,value:o}):t[e]=o;var E=(t,e,o)=>(zo(t,typeof e!="symbol"?e+"":e,o),o);import{D as u,dc as bo,E as A,dd as Lo,d0 as No,d5 as Io,ae as Po,cL as Oo,de as Do,cG as Wo,df as Ho,d7 as qo,r as g,O as Bt,j as _e,bX as jo,dg as Xo,bP as Yo,bQ as Go,dh as Qt,d4 as Ko,ao as Jt,di as Zo,ct as Qo}from"./vendor-react-352914ea.js";import{R as Dt}from"./main-451a4fdd.js";import{m as st,A as yo,u as Wt,a as eo,b as zt,c as At}from"./vendor-ui-heavy-a5e97739.js";const to="vertex_rewards_sfx_muted",Jo=["charge","tick","pop","chime_hi","whoosh","impact_low","boom_sub","riser","shimmer","pad_swell","choir_pad","coins_shower","coins_cascade","land","count_tick","count_done","rip","stamp","coin","error","ui_click"];class en{constructor(){E(this,"ctx",null);E(this,"masterGain",null);E(this,"compressor",null);E(this,"muted",!1);E(this,"buffers",new Map);E(this,"loadingUrls",new Map);E(this,"warnedMissing",new Set);E(this,"lastRateByCue",new Map);E(this,"preloadedDefault",!1);E(this,"lastCountTickMs",0);E(this,"chargeLoop",null);E(this,"ripLoop",null);try{this.muted=typeof window<"u"&&window.localStorage.getItem(to)==="true"}catch{this.muted=!1}typeof window<"u"&&this.bindGestureUnlock()}bindGestureUnlock(){const e=()=>{this.muted||(this.ensureContext(),this.ensureDefaultPreload()),window.removeEventListener("pointerdown",e,!0),window.removeEventListener("keydown",e,!0)};window.addEventListener("pointerdown",e,{capture:!0,passive:!0}),window.addEventListener("keydown",e,{capture:!0,passive:!0})}isMuted(){return this.muted}setMuted(e){this.muted=e,e&&(this.stopChargeHum(),this.stopRipLoop()),this.masterGain&&this.ctx&&this.masterGain.gain.setTargetAtTime(e?0:.5,this.ctx.currentTime,.015);try{typeof window<"u"&&window.localStorage.setItem(to,String(e))}catch{}}toggleMute(){const e=!this.muted;return this.setMuted(e),e}ensureContext(){if(this.muted||typeof window>"u")return null;const e=window.AudioContext||window.webkitAudioContext;return e?(this.ctx||(this.ctx=new e,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=.5,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=20,this.compressor.ratio.value=6,this.compressor.attack.value=.004,this.compressor.release.value=.18,this.masterGain.connect(this.compressor),this.compressor.connect(this.ctx.destination)),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}getOutputNode(){return!this.ensureContext()||!this.masterGain?null:this.masterGain}pickPreferredExt(){try{if(document.createElement("audio").canPlayType('audio/ogg; codecs="vorbis"'))return"ogg"}catch{}return"mp3"}preload(e){if(typeof window>"u")return;const o=Object.entries(e);if(o.length===0)return;(window.requestIdleCallback||(a=>window.setTimeout(a,120)))(()=>{const a=window.AudioContext||window.webkitAudioContext;if(!a)return;if(!this.ctx)try{this.ctx=new a,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=this.muted?0:.5,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=20,this.compressor.ratio.value=6,this.compressor.attack.value=.004,this.compressor.release.value=.18,this.masterGain.connect(this.compressor),this.compressor.connect(this.ctx.destination)}catch{return}const i=this.ctx;o.forEach(([r,l])=>{this.buffers.has(r)||this.loadingUrls.has(r)||(this.loadingUrls.set(r,l),fetch(l).then(f=>{if(!f.ok)throw new Error(`HTTP ${f.status}`);return f.arrayBuffer()}).then(f=>i.decodeAudioData(f.slice(0))).then(f=>{this.buffers.set(r,f)}).catch(()=>{this.warnMissingOnce(r,l)}).finally(()=>{this.loadingUrls.delete(r)}))})})}ensureDefaultPreload(){if(this.preloadedDefault||typeof window>"u")return;this.preloadedDefault=!0;const e=this.pickPreferredExt(),o={};for(const n of Jo)o[n]=`/sfx/${n}.${e}?v=2`;this.preload(o)}warnMissingOnce(e,o){this.warnedMissing.has(e)||(this.warnedMissing.add(e),console.warn(`[soundEngine] SFX sample "${e}" unavailable${o?` (${o})`:""}; falling back to synthesized cue.`))}nextVariedRate(e,o=1,n=.06){if(n<=0)return o;const a=this.lastRateByCue.get(e);let i=o;for(let r=0;r<5;r++){const l=(Math.random()*2-1)*n;if(i=Math.max(.4,Math.min(2.4,o*(1+l))),a===void 0||Math.abs(i-a)>=.025)break}return this.lastRateByCue.set(e,i),i}playSample(e,o={}){const n=this.ensureContext(),a=this.getOutputNode();if(!n||!a)return!1;this.ensureDefaultPreload();const i=this.buffers.get(e);if(!i)return this.loadingUrls.has(e)||this.warnMissingOnce(e),!1;const{gain:r=.75,rate:l=1,pitchVar:f=.06,loop:c=!1,filterFreq:h}=o,x=n.createBufferSource();x.buffer=i,x.loop=c,x.playbackRate.value=this.nextVariedRate(e,l,f);const y=n.createGain();if(y.gain.value=Math.max(.001,Math.min(1.5,r)),h&&h>0){const v=n.createBiquadFilter();v.type="lowpass",v.frequency.value=h,x.connect(v),v.connect(y)}else x.connect(y);return y.connect(a),x.start(n.currentTime),!0}vibrate(e=20){try{typeof navigator<"u"&&typeof navigator.vibrate=="function"&&navigator.vibrate(e)}catch{}}playTick(e=.5){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const a=Math.min(1,Math.max(0,e)),i=.16+a*.44,r=.88+a*.36;if(this.playSample("tick",{gain:i,rate:r,pitchVar:.07}))return;const l=o.currentTime,f=o.createOscillator(),c=o.createGain(),h=(620+a*520)*this.nextVariedRate("synth_tick",1,.06);f.type="triangle",f.frequency.setValueAtTime(h,l),f.frequency.exponentialRampToValueAtTime(220,l+.032),c.gain.setValueAtTime(.035+a*.085,l),c.gain.exponentialRampToValueAtTime(1e-4,l+.04),f.connect(c),c.connect(n),f.start(l),f.stop(l+.045)}playSpinWhoosh(){if(this.playSample("whoosh",{gain:.55,rate:1,pitchVar:.06}))return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,a=e.createOscillator(),i=e.createGain(),r=e.createBiquadFilter();a.type="sawtooth",a.frequency.setValueAtTime(140,n),a.frequency.exponentialRampToValueAtTime(520,n+.32),a.frequency.exponentialRampToValueAtTime(180,n+.65),r.type="lowpass",r.frequency.setValueAtTime(300,n),r.frequency.exponentialRampToValueAtTime(1800,n+.3),r.frequency.exponentialRampToValueAtTime(400,n+.65),i.gain.setValueAtTime(.001,n),i.gain.linearRampToValueAtTime(.09,n+.14),i.gain.exponentialRampToValueAtTime(1e-4,n+.68),a.connect(r),r.connect(i),i.connect(o),a.start(n),a.stop(n+.7)}playNearMiss(){const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,a=e.createOscillator(),i=e.createGain();a.type="sine",a.frequency.setValueAtTime(310,n),a.frequency.exponentialRampToValueAtTime(195,n+.18),i.gain.setValueAtTime(.08,n),i.gain.exponentialRampToValueAtTime(1e-4,n+.2),a.connect(i),i.connect(o),a.start(n),a.stop(n+.22)}startChargeHum(){if(this.chargeLoop)return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;this.ensureDefaultPreload();const n=e.createBiquadFilter();n.type="lowpass",n.frequency.setValueAtTime(300,e.currentTime),n.Q.value=1.6;const a=e.createGain();a.gain.setValueAtTime(.001,e.currentTime),a.gain.linearRampToValueAtTime(.32,e.currentTime+.08),n.connect(a),a.connect(o);const i=this.buffers.get("charge");if(i){const r=e.createBufferSource();r.buffer=i,r.loop=!0,r.playbackRate.setValueAtTime(.8,e.currentTime),r.connect(n),r.start(e.currentTime),this.chargeLoop={source:r,gain:a,filter:n,isSample:!0}}else{const r=e.createOscillator();r.type="sawtooth",r.frequency.setValueAtTime(110,e.currentTime),r.connect(n),r.start(e.currentTime),this.chargeLoop={source:r,gain:a,filter:n,isSample:!1}}}updateChargeHum(e){if(!this.chargeLoop||!this.ctx)return;const o=Math.min(1,Math.max(0,e)),n=this.ctx.currentTime,a=300+Math.pow(o,1.35)*(5500-300),i=.8+o*.8;this.chargeLoop.filter.frequency.setTargetAtTime(a,n,.025),this.chargeLoop.gain.gain.setTargetAtTime(.18+o*.34,n,.025),this.chargeLoop.isSample?this.chargeLoop.source.playbackRate.setTargetAtTime(i,n,.025):this.chargeLoop.source.frequency.setTargetAtTime(110*i,n,.025)}stopChargeHum(){if(!this.chargeLoop)return;const e=this.chargeLoop;this.chargeLoop=null;try{if(this.ctx){const o=this.ctx.currentTime;e.gain.gain.cancelScheduledValues(o),e.gain.gain.setTargetAtTime(1e-4,o,.03),window.setTimeout(()=>{try{e.source.stop(),e.source.disconnect(),e.filter.disconnect(),e.gain.disconnect()}catch{}},120)}else e.source.stop()}catch{}}playChargeTick(e){const o=Math.min(1,Math.max(0,e));if(this.playSample("tick",{gain:.22+o*.32,rate:.85+o*.65,pitchVar:.06}))return;const n=this.ensureContext(),a=this.getOutputNode();if(!n||!a)return;const i=n.currentTime,r=n.createOscillator(),l=n.createGain();r.type="sine";const f=220+o*o*540;r.frequency.setValueAtTime(f,i),r.frequency.exponentialRampToValueAtTime(f*1.12,i+.08),l.gain.setValueAtTime(.025+o*.065,i),l.gain.exponentialRampToValueAtTime(1e-4,i+.095),r.connect(l),l.connect(a),r.start(i),r.stop(i+.1)}playVaultRattle(e){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const a=o.currentTime,i=o.createOscillator(),r=o.createGain();i.type="square";const l=95+e*240;i.frequency.setValueAtTime(l,a),i.frequency.exponentialRampToValueAtTime(l*1.45,a+.05),r.gain.setValueAtTime(.03+e*.05,a),r.gain.exponentialRampToValueAtTime(1e-4,a+.07),i.connect(r),r.connect(n),i.start(a),i.stop(a+.08)}playRiser(){if(this.playSample("riser",{gain:.72,rate:1,pitchVar:.04}))return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,a=e.createOscillator(),i=e.createGain();a.type="sawtooth",a.frequency.setValueAtTime(160,n),a.frequency.exponentialRampToValueAtTime(1400,n+.62),i.gain.setValueAtTime(.005,n),i.gain.linearRampToValueAtTime(.12,n+.56),i.gain.exponentialRampToValueAtTime(1e-4,n+.64),a.connect(i),i.connect(o),a.start(n),a.stop(n+.66)}playRarityLock(e){const o=e==="epic"||e==="legendary"||e==="mythic",n=this.playSample("stamp",{gain:o?.62:.45,rate:o?.94:1.06,pitchVar:.05}),a=o?this.playSample("chime_hi",{gain:e==="mythic"?.42:.3,rate:e==="mythic"?1.08:.98,pitchVar:.04}):!1;n||a||this.playChargeTick(o?.9:.65)}playVaultBurst(e){const o=(y,v,k)=>y<=0?this.playSample(v,k):this.buffers.has(v)?(window.setTimeout(()=>{this.muted||this.playSample(v,k)},y),!0):!1;let n=!1;if(e==="common"){const y=o(0,"pop",{gain:.72,pitchVar:.06}),v=o(55,"coin",{gain:.35,rate:1,pitchVar:.05});n=y||v}else if(e==="uncommon"||e==="rare"){const y=o(0,"pop",{gain:.7,pitchVar:.06}),v=o(45,"chime_hi",{gain:e==="rare"?.68:.52,pitchVar:.05});n=y||v}else if(e==="epic"){const y=o(0,"impact_low",{gain:.8,pitchVar:.05}),v=o(25,"whoosh",{gain:.52,pitchVar:.06}),k=o(60,"chime_hi",{gain:.66,pitchVar:.05}),F=o(90,"pad_swell",{gain:.56,pitchVar:.04});n=y||v||k||F}else if(e==="legendary"){const y=o(0,"impact_low",{gain:.88,pitchVar:.05}),v=o(25,"whoosh",{gain:.55,pitchVar:.06}),k=o(55,"shimmer",{gain:.72,pitchVar:.05}),F=o(95,"choir_pad",{gain:.58,pitchVar:.03}),D=o(135,"coins_shower",{gain:.68,pitchVar:.05});n=y||v||k||F||D}else{const y=o(0,"boom_sub",{gain:.96,pitchVar:.04}),v=o(15,"impact_low",{gain:.82,pitchVar:.05}),k=o(55,"shimmer",{gain:.8,pitchVar:.05}),F=o(90,"choir_pad",{gain:.72,pitchVar:.03}),D=o(145,"coins_cascade",{gain:.76,pitchVar:.05});n=y||v||k||F||D}if(n)return;const a=this.ensureContext(),i=this.getOutputNode();if(!a||!i)return;const r=a.currentTime,l=e==="legendary"||e==="mythic"||e==="epic",f=a.createOscillator(),c=a.createGain();f.type="sine",f.frequency.setValueAtTime(l?180:140,r),f.frequency.exponentialRampToValueAtTime(38,r+(l?.55:.28)),c.gain.setValueAtTime(l?.28:.16,r),c.gain.exponentialRampToValueAtTime(1e-4,r+(l?.6:.3)),f.connect(c),c.connect(i),f.start(r),f.stop(r+.62);const h=a.createOscillator(),x=a.createGain();h.type="triangle",h.frequency.setValueAtTime(520,r),h.frequency.exponentialRampToValueAtTime(l?2100:1200,r+.35),x.gain.setValueAtTime(.07,r),x.gain.exponentialRampToValueAtTime(1e-4,r+.38),h.connect(x),x.connect(i),h.start(r),h.stop(r+.4)}playWinFanfare(e){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const a=o.currentTime,i={common:[440,554.37],uncommon:[440,554.37,659.25],rare:[523.25,659.25,783.99,1046.5],epic:[440,554.37,659.25,880,1108.73],legendary:[392,493.88,587.33,783.99,987.77,1174.66],mythic:[261.63,329.63,392,523.25,659.25,783.99,1046.5,1318.51]},r=i[e]||i.common,l=e==="mythic"?.065:e==="legendary"?.075:.06,f=this.buffers.has("chime_hi")||this.buffers.has("shimmer"),c=o.createBiquadFilter();c.type="lowpass",c.frequency.value=f?2800:6e3,c.connect(n);const h=f?e==="mythic"?.065:.042:e==="mythic"?.14:.1;r.forEach((x,y)=>{const v=o.createOscillator(),k=o.createGain(),F=a+y*l;v.type=e==="mythic"||e==="legendary"?"triangle":"sine",v.frequency.setValueAtTime(x,F),k.gain.setValueAtTime(.001,F),k.gain.linearRampToValueAtTime(h,F+.025),k.gain.exponentialRampToValueAtTime(1e-4,F+(e==="mythic"?.95:.52)),v.connect(k),k.connect(c),v.start(F),v.stop(F+1)}),e==="mythic"?this.vibrate([40,30,60,30,100]):(e==="legendary"||e==="epic")&&this.vibrate([30,20,45])}playCountTick(e){const o=performance.now();if(o-this.lastCountTickMs<45)return;this.lastCountTickMs=o;const n=Math.min(1,Math.max(0,e)),a=.88+n*.48;this.playSample("count_tick",{gain:.38,rate:a,pitchVar:.05})||this.playTick(.4+n*.5)}playCountDone(){this.playSample("count_done",{gain:.55,rate:1,pitchVar:.05})||this.playChargeTick(.95)}playLand(){this.playSample("land",{gain:.62,rate:1,pitchVar:.06})||this.playTick(.25)}playStamp(){this.playSample("stamp",{gain:.72,rate:1,pitchVar:.06})||this.playVaultBurst("common")}playCoin(){this.playSample("coin",{gain:.65,rate:1,pitchVar:.07})||this.playChargeTick(.88)}playError(){this.playSample("error",{gain:.58,rate:1,pitchVar:.05})||this.playNearMiss()}playUiClick(){this.playSample("ui_click",{gain:.42,rate:1,pitchVar:.08})||this.playTick(.75)}startRipLoop(){if(this.ripLoop)return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;this.ensureDefaultPreload();const n=e.createBiquadFilter();n.type="bandpass",n.frequency.setValueAtTime(1600,e.currentTime),n.Q.value=.8;const a=e.createGain();a.gain.setValueAtTime(.001,e.currentTime),a.gain.linearRampToValueAtTime(.35,e.currentTime+.04),n.connect(a),a.connect(o);const i=this.buffers.get("rip");if(i){const r=e.createBufferSource();r.buffer=i,r.loop=!0,r.playbackRate.setValueAtTime(.9,e.currentTime),r.connect(n),r.start(e.currentTime),this.ripLoop={source:r,gain:a,filter:n,isSample:!0}}else{const r=e.createOscillator();r.type="sawtooth",r.frequency.setValueAtTime(180,e.currentTime),r.connect(n),r.start(e.currentTime),this.ripLoop={source:r,gain:a,filter:n,isSample:!1}}}updateRipSpeed(e){if(!this.ripLoop||!this.ctx)return;const o=Math.min(1,Math.max(0,e)),n=this.ctx.currentTime,a=.75+o*1.15;this.ripLoop.gain.gain.setTargetAtTime(.08+o*.42,n,.02),this.ripLoop.isSample?this.ripLoop.source.playbackRate.setTargetAtTime(a,n,.02):this.ripLoop.source.frequency.setTargetAtTime(140+o*220,n,.02)}stopRipLoop(){if(!this.ripLoop)return;const e=this.ripLoop;this.ripLoop=null;try{if(this.ctx){const o=this.ctx.currentTime;e.gain.gain.cancelScheduledValues(o),e.gain.gain.setTargetAtTime(1e-4,o,.025),window.setTimeout(()=>{try{e.source.stop(),e.source.disconnect(),e.filter.disconnect(),e.gain.disconnect()}catch{}},100)}else e.source.stop()}catch{}}}const at=new en;function _o(t,e=!1){if(e||t==="jackpot"||t==="bolts_8000")return"jackpot";switch(t){case"bolts":return"bolts";case"vps_days":return"vps_days";case"vps_voucher":return"vps_voucher";case"lucky_crate":return"lucky_crate";case"two_x_token":return"two_x_token";case"wheel_recharge":return"wheel_recharge";case"site_slot":return"site_slot";case"vps_nano_pass":return"vps_nano_pass";case"badge":case"badge_2027":return"badge";default:return"lucky_crate"}}const wo={bolts:bo,vps_days:Lo,vps_voucher:No,lucky_crate:Io,two_x_token:Po,wheel_recharge:Oo,site_slot:Do,vps_nano_pass:Wo,jackpot:Ho,badge:qo};function xr(t,e="w-5 h-5",o){const n=_o(t,!!o?.isJackpot);if(n==="bolts")return u("span",{className:`inline-flex items-center justify-center rounded-full border border-current shrink-0 ${e}`,style:{backgroundColor:"rgba(255, 255, 255, 0.08)"},"aria-hidden":"true",children:u(bo,{className:"w-[62%] h-[62%] fill-current",strokeWidth:2.2})});const a=wo[n];return n==="jackpot"?u(a,{className:e,fill:"currentColor","aria-hidden":"true"}):u(a,{className:e,"aria-hidden":"true"})}const vr=({prizeType:t,isJackpot:e=!1,x:o,y:n,rotateDeg:a,size:i,color:r="#FFFFFF",strokeWidth:l,plain:f=!1,boltCircleBg:c="#FFFFFF",boltIconColor:h="#0A1A3F"})=>{const x=_o(t,e),y=x==="bolts",v=i??(f?20:x==="jackpot"?24:y?16:20),k=-v/2,F=wo[x];return f?u("g",{transform:`translate(${o}, ${n}) rotate(${a})`,children:u(F,{width:v,height:v,x:k,y:k,stroke:r,fill:"none",strokeWidth:l??1.5})}):A("g",{transform:`translate(${o}, ${n}) rotate(${a})`,children:[y&&u("circle",{cx:"0",cy:"0",r:Math.round(v*.85),fill:c}),u(F,{width:v,height:v,x:k,y:k,stroke:y?h:r,fill:x==="jackpot"?r:y?h:"none",strokeWidth:l??(x==="jackpot"?1.6:2.2)})]})},tn={common:["#94A3B8","#CBD5E1","#E2E8F0"],uncommon:["#10B981","#34D399","#A7F3D0","#E2E8F0"],rare:["#22D3EE","#38BDF8","#A5F3FC","#8B5CF6"],epic:["#A855F7","#C084FC","#22D3EE","#F0ABFC","#FFFFFF"],legendary:["#F59E0B","#FBBF24","#FDE68A","#FFFFFF","#FB923C"],mythic:["#F43F5E","#FBBF24","#FDE047","#22D3EE","#A855F7","#FFFFFF"]},br=({active:t,rarity:e,triggerKey:o})=>{const n=g.useRef(null),a=Dt[e],i=e==="legendary"||e==="mythic",r=e==="mythic";return g.useEffect(()=>{if(!t||typeof window<"u"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;const f=n.current;if(!f)return;const c=f.getContext("2d");if(!c)return;let h=0;const x=()=>{f.width=window.innerWidth*Math.min(window.devicePixelRatio||1,2),f.height=window.innerHeight*Math.min(window.devicePixelRatio||1,2),c.setTransform(Math.min(window.devicePixelRatio||1,2),0,0,Math.min(window.devicePixelRatio||1,2),0,0)};x(),window.addEventListener("resize",x);const y=window.innerWidth,v=window.innerHeight,k=tn[e],F=[],D=r?200:i?135:e==="epic"?88:e==="rare"?44:e==="uncommon"?28:18,K=e==="epic"||i,B=(ee,ce,fe,z=1)=>{for(let U=0;U<fe;U++){const q=Math.random()*Math.PI*2,W=(2.6+Math.random()*(i?11.5:8.5))*z,ve=Math.random(),m=K&&ve<=.52;F.push({x:ee,y:ce,vx:Math.cos(q)*W,vy:Math.sin(q)*W-(i?4.8:2.2),size:m?6+Math.random()*7:2.6+Math.random()*3.8,color:k[Math.floor(Math.random()*k.length)],alpha:1,decay:(K?.006:.011)+Math.random()*.008,rotation:Math.random()*Math.PI*2,vRot:(Math.random()-.5)*.25,tilt:Math.random()*Math.PI*2,vTilt:.08+Math.random()*.14,shape:m?"ribbon":"spark",gravity:m?.2:.12})}};B(y/2,v*.45,D,r?1.25:1);let R=null;(e==="epic"||i)&&(R=window.setTimeout(()=>{B(y*.12,v*.8,Math.floor(D*.45),1.35),B(y*.88,v*.8,Math.floor(D*.45),1.35)},220));const j=performance.now(),P=ee=>{c.clearRect(0,0,y,v);const ce=ee-j;if(ce<700){const z=ce/700,U=20+Math.pow(z,.6)*Math.max(y,v)*(i?.52:.32);c.save(),c.beginPath(),c.arc(y/2,v*.45,U,0,Math.PI*2),c.strokeStyle=a.color,c.globalAlpha=(1-z)*(i?.65:.35),c.lineWidth=(1-z)*(r?18:10),c.stroke(),c.restore()}let fe=0;for(const z of F)if(!(z.alpha<=.01)){if(fe++,z.vx*=.985,z.vy+=z.gravity,z.x+=z.vx,z.y+=z.vy,z.rotation+=z.vRot,z.tilt+=z.vTilt,z.alpha-=z.decay,c.save(),c.globalAlpha=Math.max(0,z.alpha),c.translate(z.x,z.y),c.rotate(z.rotation),c.fillStyle=z.color,z.shape==="ribbon"){const U=Math.cos(z.tilt);c.fillRect(-z.size/2,-z.size*.45*U/2,z.size,Math.max(1.5,Math.abs(z.size*.45*U)))}else c.shadowBlur=i?12:6,c.shadowColor=z.color,c.beginPath(),c.arc(0,0,z.size*.55,0,Math.PI*2),c.fill();c.restore()}(fe>0||ce<750)&&(h=requestAnimationFrame(P))};return h=requestAnimationFrame(P),()=>{cancelAnimationFrame(h),R&&window.clearTimeout(R),window.removeEventListener("resize",x)}},[t,e,o,i,r,a.color]),u(yo,{children:t&&A(st.div,{className:"pointer-events-none fixed inset-0 z-[90] overflow-hidden",initial:{opacity:0},animate:{opacity:1},exit:{opacity:0},transition:{duration:.25},children:[(e==="epic"||i)&&u(st.div,{className:"absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 w-[140vmax] h-[140vmax] rounded-full",style:{background:r?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.22) 0deg 9deg, transparent 9deg 22deg, rgba(244,63,94,0.18) 22deg 28deg, transparent 28deg 45deg)":e==="legendary"?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.18) 0deg 10deg, transparent 10deg 30deg)":"repeating-conic-gradient(from 0deg, rgba(168,85,247,0.14) 0deg 10deg, transparent 10deg 36deg)",maskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)",WebkitMaskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)"},initial:{rotate:0,scale:.4,opacity:0},animate:{rotate:r?90:45,scale:1.05,opacity:[0,.9,.55]},transition:{duration:4.5,ease:"easeOut"}}),u(st.div,{className:"absolute inset-0",style:{background:r?"radial-gradient(circle at 50% 45%, rgba(255,255,255,0.85), rgba(251,191,36,0.35) 35%, transparent 72%)":`radial-gradient(circle at 50% 45%, ${a.glow}, transparent 68%)`},initial:{opacity:i?.95:.45},animate:{opacity:0},transition:{duration:i?.65:.35,ease:"easeOut"}}),u("canvas",{ref:n,className:"w-full h-full"})]},`burst-${o}`)})},on="M466.0 847.5C468.2 847.2 470.5 846.7 472.5 845.8C484.4 840.0 495.5 832.8 507.5 827.3C512.6 825.0 518.1 823.6 523.5 822.3C528.1 821.3 532.8 820.6 537.5 820.3C543.5 820.0 549.5 820.2 555.5 820.7C566.2 821.5 576.8 823.3 587.5 824.3C594.5 825.0 601.5 825.6 608.5 825.6C637.2 825.9 665.8 824.9 694.5 825.3C699.9 825.4 705.2 826.3 710.5 827.3C719.2 829.0 727.7 832.0 736.5 833.3C743.4 834.3 750.5 834.3 757.5 834.3C760.5 834.2 763.5 833.6 766.5 833.0C789.2 828.2 811.9 823.2 834.5 818.0C837.1 817.4 839.6 816.5 842.0 815.5C844.9 814.3 847.9 813.1 850.5 811.3C853.8 808.9 857.0 806.2 859.5 803.0C861.2 800.8 862.1 798.0 862.5 795.3C862.9 792.2 862.3 788.9 861.3 785.9C858.6 778.4 853.3 772.1 849.0 765.5C845.0 759.3 840.3 753.4 837.3 746.7C835.3 742.2 834.0 737.4 833.0 732.5C831.9 727.0 831.5 721.4 831.3 715.8C831.0 708.0 831.8 700.2 831.8 692.5C831.8 686.2 831.5 679.9 830.5 673.7C829.5 667.9 827.9 662.2 825.7 656.8C823.8 652.0 821.2 647.5 818.2 643.3C815.0 638.9 811.3 634.9 807.3 631.3C798.6 623.4 788.1 617.6 777.6 612.4C767.7 607.5 757.3 603.5 747.0 599.6C739.0 596.6 730.9 593.8 723.2 590.2C719.8 588.6 716.5 586.9 713.6 584.6C711.5 582.9 709.4 580.9 708.3 578.5C707.4 576.6 707.2 574.3 707.6 572.2C708.0 569.9 709.1 567.7 710.5 565.9C712.3 563.6 714.7 561.8 717.2 560.4C720.6 558.5 724.4 557.4 728.2 556.8C732.6 556.1 737.2 556.2 741.7 556.7C746.6 557.3 751.4 558.6 756.1 560.2C761.8 562.2 767.2 564.8 772.7 567.3C776.6 569.1 780.6 571.1 784.8 572.0C787.3 572.5 790.0 572.6 792.5 572.0C794.9 571.4 797.1 570.0 798.8 568.2C800.7 566.2 802.0 563.6 802.7 560.9C803.5 557.7 803.4 554.3 802.7 551.0C801.9 547.3 800.3 543.8 798.2 540.6C795.3 536.3 791.6 532.6 787.5 529.4C782.4 525.5 776.7 522.4 770.8 520.0C763.9 517.2 756.6 515.4 749.2 514.4C741.0 513.3 732.6 513.3 724.4 514.2C715.8 515.2 707.3 517.3 699.3 520.6C691.4 523.9 683.9 528.4 677.4 534.0C671.4 539.2 666.3 545.6 662.8 552.7C659.8 558.8 658.2 565.6 657.8 572.4C657.5 578.3 658.3 584.3 660.3 589.9C662.3 595.4 665.6 600.4 669.6 604.6C674.5 609.7 680.4 613.8 686.6 617.2C693.2 620.8 700.2 623.6 707.3 626.0C716.9 629.2 726.8 631.6 736.4 634.7C742.6 636.7 748.8 638.8 754.6 641.9C758.0 643.7 761.3 645.8 764.0 648.6C766.0 650.7 767.6 653.3 768.4 656.1C769.2 658.8 769.2 661.8 768.5 664.5C767.7 667.4 766.0 670.0 763.8 672.0C761.0 674.6 757.5 676.2 753.9 677.2C749.5 678.4 744.8 678.6 740.2 678.3C734.3 677.9 728.5 676.6 722.9 674.8C715.8 672.5 709.0 669.3 702.4 665.8C698.0 663.5 693.6 661.0 688.9 659.4C686.4 658.6 683.7 658.0 681.1 658.4C678.6 658.8 676.2 660.0 674.4 661.8C672.3 663.9 670.9 666.6 670.1 669.4C669.1 672.9 669.0 676.6 669.4 680.2C669.9 684.4 671.2 688.5 673.2 692.2C675.8 697.0 679.5 701.1 683.6 704.6C689.5 709.6 696.4 713.3 703.6 716.1C711.6 719.2 720.0 721.1 728.5 722.0C737.9 723.0 747.5 722.7 756.8 721.0C764.3 719.6 771.6 717.3 778.3 713.6C784.5 710.3 790.1 705.8 794.6 700.4C798.4 695.8 801.4 690.5 803.3 684.8C804.9 679.9 805.6 674.7 805.6 669.6C805.6 666.5 805.4 663.4 805.8 660.3C806.0 658.8 806.4 657.2 807.4 656.1C808.1 655.3 809.1 654.8 810.2 654.8C811.3 654.9 812.3 655.6 813.1 656.4C814.8 658.3 815.7 660.8 816.4 663.2C817.5 667.2 817.9 671.4 818.0 675.5C818.1 680.8 817.4 686.1 816.2 691.3C814.7 697.6 812.4 703.7 809.6 709.6C806.6 715.8 803.0 721.8 799.1 727.5C794.5 734.2 789.4 740.6 783.6 746.4C777.3 752.7 770.3 758.3 762.8 763.1C755.1 768.0 746.7 771.9 738.0 774.8C728.5 778.0 718.6 779.9 708.6 780.8C698.4 781.7 688.1 781.5 677.9 780.4C670.0 779.6 662.2 778.1 654.6 776.0C650.3 774.8 646.0 773.4 641.8 771.7C637.7 770.0 633.6 768.0 630.1 765.2C627.7 763.3 625.6 760.9 624.4 758.1C623.5 756.1 623.2 753.9 623.1 751.7C622.9 747.8 623.4 743.9 623.5 740.0C623.6 735.4 623.1 730.7 621.6 726.4C620.6 723.5 619.0 720.7 616.9 718.5C615.1 716.7 612.7 715.4 610.2 714.9C607.6 714.4 604.8 714.8 602.3 715.7C599.3 716.8 596.6 718.6 594.2 720.7C590.8 723.6 588.0 727.2 585.4 730.9C582.4 735.2 579.8 739.8 576.8 744.1C575.2 746.3 573.4 748.5 571.2 750.1C569.6 751.2 567.7 752.0 565.8 752.0C563.8 752.1 561.8 751.3 560.2 750.1C558.1 748.5 556.6 746.2 555.5 743.8C553.8 740.1 553.0 736.0 552.5 732.0C551.8 726.3 551.8 720.5 551.8 714.8C551.7 654.4 551.9 594.0 551.6 533.6C551.6 504.1 551.6 474.6 551.5 445.1C551.5 423.4 551.6 401.7 551.0 380.0C550.8 372.0 550.4 364.0 549.4 356.1C548.7 350.6 547.6 345.0 545.7 339.8C544.4 336.1 542.6 332.5 540.2 329.4C537.9 326.4 535.0 323.8 531.8 321.7C528.0 319.2 523.8 317.4 519.4 316.2C514.0 314.6 508.4 313.9 502.8 313.6C496.0 313.3 489.1 313.8 482.4 315.0C474.9 316.4 467.5 318.6 460.5 321.9C454.3 324.8 448.3 328.5 443.4 333.3C439.2 337.4 435.8 342.3 433.6 347.7C431.4 353.0 430.6 358.8 430.2 364.5C429.7 372.5 430.0 380.6 430.0 388.6C429.8 458.4 430.2 528.1 429.9 597.9C429.8 628.7 429.5 659.5 429.1 690.3C428.9 703.5 428.6 716.7 427.4 729.9C426.8 736.6 425.9 743.4 424.3 750.0C423.1 754.9 421.4 759.8 418.8 764.1C416.6 767.8 413.6 771.0 410.2 773.6C405.4 777.3 399.9 779.8 394.3 782.0C385.7 785.4 376.6 787.9 368.1 791.6C361.3 794.6 354.6 798.3 349.4 803.6C346.7 806.4 344.4 809.6 343.1 813.2C342.0 816.3 341.6 819.6 342.0 822.8C342.4 826.3 343.7 829.6 345.8 832.3C348.5 835.8 352.3 838.3 356.3 840.1C362.6 843.0 369.4 844.4 376.2 845.3C384.1 846.4 392.0 846.8 400.0 847.1C422.0 847.8 444.0 847.9 466.0 847.5Z",nn="337 309 532 544",Lt={M:{ecc:[0,10,16,26,18,24,16,18,22,22],blocks:[0,1,1,1,2,2,4,4,4,5],bits:0},L:{ecc:[0,7,10,15,20,26,18,20,24,30],blocks:[0,1,1,1,1,1,2,2,2,2],bits:1}};function It(t,e){let o=0;for(let n=7;n>=0;n--)o=o<<1^(o>>>7)*285,o^=(e>>>n&1)*t;return o&255}function rn(t){const e=new Array(t).fill(0);e[t-1]=1;let o=1;for(let n=0;n<t;n++){for(let a=0;a<e.length;a++)e[a]=It(e[a],o),a+1<e.length&&(e[a]^=e[a+1]);o=It(o,2)}return e}function an(t,e){const o=new Array(e.length).fill(0);for(const n of t){const a=n^o.shift();o.push(0),e.forEach((i,r)=>o[r]^=It(i,a))}return o}function oo(t){let e=(16*t+128)*t+64;if(t>=2){const o=Math.floor(t/7)+2;e-=(25*o-10)*o-55,t>=7&&(e-=36)}return e}function sn(t){let e=Array.from(new TextEncoder().encode(t)),o=0,n="M";const a=(m,w)=>12+8*e.length<=(Math.floor(oo(m)/8)-Lt[w].ecc[m]*Lt[w].blocks[m])*8;for(const m of["M","L"]){for(let w=1;w<=6&&!o;w++)a(w,m)&&(o=w,n=m);if(o)break}if(!o)for(o=6,n="L";!a(6,"L");)e=e.slice(0,-1);const i=Lt[n],r=o*4+17,l=Math.floor(oo(o)/8),f=l-i.ecc[o]*i.blocks[o],c=[],h=(m,w)=>{for(let S=w-1;S>=0;S--)c.push(m>>>S&1)};h(4,4),h(e.length,8),e.forEach(m=>h(m,8)),h(0,Math.min(4,f*8-c.length)),h(0,(8-c.length%8)%8);for(let m=236;c.length<f*8;m^=253)h(m,8);const x=[];for(let m=0;m<c.length;m+=8)x.push(c.slice(m,m+8).reduce((w,S)=>w<<1|S,0));const y=i.blocks[o],v=i.ecc[o],k=y-l%y,F=Math.floor(l/y),D=rn(v),K=[];for(let m=0,w=0;m<y;m++){const S=x.slice(w,w+F-v+(m<k?0:1));w+=S.length;const oe=an(S,D);m<k&&S.push(0),K.push(S.concat(oe))}const B=[];for(let m=0;m<K[0].length;m++)K.forEach((w,S)=>(m!==F-v||S>=k)&&B.push(w[m]));const R=Array.from({length:r},()=>new Array(r).fill(!1)),j=Array.from({length:r},()=>new Array(r).fill(!1)),P=(m,w,S)=>{R[w][m]=S,j[w][m]=!0};for(let m=0;m<r;m++)P(6,m,m%2===0),P(m,6,m%2===0);const ee=(m,w)=>{for(let S=-4;S<=4;S++)for(let oe=-4;oe<=4;oe++){const Y=m+oe,M=w+S,Te=Math.max(Math.abs(oe),Math.abs(S));Y>=0&&Y<r&&M>=0&&M<r&&P(Y,M,Te!==2&&Te!==4)}};if(ee(3,3),ee(r-4,3),ee(3,r-4),o>1){const m=[6,r-7];m.forEach((w,S)=>m.forEach((oe,Y)=>{if(!(S===0&&Y===0||S===0&&Y===1||S===1&&Y===0))for(let M=-2;M<=2;M++)for(let Te=-2;Te<=2;Te++)P(w+Te,oe+M,Math.max(Math.abs(Te),Math.abs(M))!==1)}))}const ce=m=>{const w=i.bits<<3|m;let S=w;for(let M=0;M<10;M++)S=S<<1^(S>>>9)*1335;const oe=(w<<10|S)^21522,Y=M=>(oe>>>M&1)!==0;for(let M=0;M<=5;M++)P(8,M,Y(M));P(8,7,Y(6)),P(8,8,Y(7)),P(7,8,Y(8));for(let M=9;M<15;M++)P(14-M,8,Y(M));for(let M=0;M<8;M++)P(r-1-M,8,Y(M));for(let M=8;M<15;M++)P(8,r-15+M,Y(M));P(8,r-8,!0)};ce(0);let fe=0;for(let m=r-1;m>=1;m-=2){m===6&&(m=5);for(let w=0;w<r;w++)for(let S=0;S<2;S++){const oe=m-S,Y=m+1&2?w:r-1-w;!j[Y][oe]&&fe<B.length*8&&(R[Y][oe]=(B[fe>>>3]>>>7-(fe&7)&1)!==0,fe++)}}const z=[(m,w)=>(m+w)%2===0,(m,w)=>w%2===0,m=>m%3===0,(m,w)=>(m+w)%3===0,(m,w)=>(Math.floor(m/3)+Math.floor(w/2))%2===0,(m,w)=>m*w%2+m*w%3===0,(m,w)=>(m*w%2+m*w%3)%2===0,(m,w)=>((m+w)%2+m*w%3)%2===0],U=m=>{for(let w=0;w<r;w++)for(let S=0;S<r;S++)!j[w][S]&&z[m](S,w)&&(R[w][S]=!R[w][S])},q=()=>{let m=0,w=0;for(let S=0;S<r;S++){let oe=1,Y=1;for(let M=0;M<r;M++)R[S][M]&&w++,M>0&&(oe=R[S][M]===R[S][M-1]?oe+1:1,Y=R[M][S]===R[M-1][S]?Y+1:1,oe===5?m+=3:oe>5&&m++,Y===5?m+=3:Y>5&&m++),S>0&&M>0&&R[S][M]===R[S-1][M]&&R[S][M]===R[S][M-1]&&R[S][M]===R[S-1][M-1]&&(m+=3)}return m+Math.floor(Math.abs(w*20-r*r*10)/(r*r))*10};let W=0,ve=1/0;for(let m=0;m<8;m++){U(m),ce(m);const w=q();w<ve&&(ve=w,W=m),U(m)}return U(W),ce(W),R}const Pt=1.4,Ot=60,yt=1/240,Et=2600,cn=[[76,0],[77,2.02],[78,5.89],[79,10.04],[80,13.95],[81,15.91],[82,18.24],[83,18.95],[84,20.62],[85,21.5],[93,21.54],[94,24.04],[95,38.26],[96,62.61],[97,78.44],[98,99.99],[99,103.29]];function no(t,e=30){const o=[{at:18/e,grab:!0},{at:19/e,turn:0},{at:20/e,turn:56.94},{at:21/e,turn:116.48,release:1760},{at:74/e,grab:!0}];return cn.forEach(([n,a])=>o.push({at:n/e,turn:n>=94?21.54+(a-21.54)*t:a})),o.push({at:104/e,turn:21.54+(103.29-21.54)*t,release:85}),o}function So(t,e){return{th:t,w:e,held:!1,grabTh:t,holdTh:t,grabAt:0,turns:null,target:null,restUntil:0,settle:!1,t:0}}function vt(t,e,o){const n=o?360:180,a=o==="back"?180:0,i=(t-a)/n;return(e>25?Math.ceil(i):e<-25?Math.floor(i):Math.round(i))*n+a}function ko(t,e,o){if(t.held){t.th=t.holdTh,t.w=0;return}if(t.target!==null){const l=2*Math.sqrt(110)*.62;t.w+=(-110*(t.th-t.target)-l*t.w)*o,t.th+=t.w*o,Math.abs(t.th-t.target)<.03&&Math.abs(t.w)<1.5&&(t.th=t.target,t.w=0,e.autoSpin&&(t.target=null,t.restUntil=t.t+1.4));return}const n=e.autoSpin&&t.t>=t.restUntil?e.idle:0;let a=(t.w-n)*Math.exp(-e.k1*o);const i=e.k0*o;a=Math.abs(a)<=i?0:a-Math.sign(a)*i,t.w=n+a,t.th+=t.w*o,!e.autoSpin&&t.settle&&Math.abs(t.w)<160&&(t.target=vt(t.th,t.w,e.side),t.settle=!1)}function ro(t,e){const o=t.turns||[];let n=t.grabAt,a=0;for(const i of o){if(i.at>=e){const r=i.at-n;return r<=1e-9?i.turn:a+(i.turn-a)*(e-n)/r}n=i.at,a=i.turn}return a}function Co(t,e,o,n){for(let a=0;a<e.length;a++){const i=e[a];if(!(i.at<=o||i.at>n)){if(i.grab){t.held=!0,t.target=null,t.grabTh=t.th,t.holdTh=t.th,t.grabAt=i.at;const r=[];for(let l=a+1;l<e.length&&!(e[l].grab||(typeof e[l].turn=="number"&&r.push(e[l]),typeof e[l].release=="number"));l++);t.turns=r}typeof i.release=="number"&&t.held&&(t.holdTh=t.grabTh+(typeof i.turn=="number"?i.turn:ro(t,i.at)),t.th=t.holdTh,t.held=!1,t.w=i.release,t.turns=null)}}t.held&&t.turns&&(t.holdTh=t.grabTh+ro(t,n))}let $t=null;function ln(){if($t)return $t;const t={idle:42,k1:Pt,k0:Ot,autoSpin:!0,side:null},e=a=>{const i=no(a),r=So(0,42),l=Math.round(12/yt);for(let f=1;f<=l;f++){const c=f/240;Co(r,i,(f-1)/240,c),r.t=c,ko(r,t,yt)}return r.th};let o=.5,n=4;for(let a=0;a<40;a++){const i=(o+n)/2;e(i)<1800?o=i:n=i}return $t={length:12,steps:no((o+n)/2)},$t}const un=[{label:"DATE",value:"FRI DEC 12"},{label:"TIME",value:"7:30 PM GMT+1:00"},{label:"USERNAME",value:"LOUIS.STUDIOS"}],io=["#ecc94a","#f0a862","#f095ba","#e18ada","#b893f2"],ao=1.328,ue=2,pt=1.2,fn=3*pt/360,_t=.866,wt=.5,To=(t,e)=>({left:-(pt*t*_t+4),top:-(pt*t*wt+4),width:t*(1+pt*_t)+12,height:e+pt*t*wt+12});function dn(t,e){const o=To(t,e),n=o.width*_t+o.height*wt,a=o.left+o.width/2,i=o.top+o.height/2;return(a-n/2*_t)*_t+(i-n/2*wt)*wt}function pn(t){const e=t.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);if(!e){const n=t.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);return n?[+n[1],+n[2],+n[3]]:[255,255,255]}let o=e[1];return o.length===3&&(o=o.split("").map(n=>n+n).join("")),[parseInt(o.slice(0,2),16),parseInt(o.slice(2,4),16),parseInt(o.slice(4,6),16)]}const Qe=(t,e)=>{const[o,n,a]=pn(t);return`rgba(${o}, ${n}, ${a}, ${e})`};function hn(t,e){const o=.034*t,n=.057*t,a=t/2,i=ue,r=l=>l.toFixed(2);return`M${r(i+o)} ${r(i)}H${r(i+a-n)}A${r(n)} ${r(n)} 0 0 0 ${r(i+a+n)} ${r(i)}H${r(i+t-o)}A${r(o)} ${r(o)} 0 0 1 ${r(i+t)} ${r(i+o)}V${r(i+e-o)}A${r(o)} ${r(o)} 0 0 1 ${r(i+t-o)} ${r(i+e)}H${r(i+a+n)}A${r(n)} ${r(n)} 0 0 0 ${r(i+a-n)} ${r(i+e)}H${r(i+o)}A${r(o)} ${r(o)} 0 0 1 ${r(i)} ${r(i+e-o)}V${r(i+o)}A${r(o)} ${r(o)} 0 0 1 ${r(i+o)} ${r(i)}Z`}function mn(t,e){const[o,n,a,i]=e.split(/[\s,]+/).map(Number),r=60/Math.max(a,i),l=(100-a*r)/2,f=(100-i*r)/2,c=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path transform='translate(${l.toFixed(2)} ${f.toFixed(2)}) scale(${r.toFixed(5)}) translate(${-o} ${-n})' d='${t}' fill='none' stroke='#000' stroke-width='${(4.6/r).toFixed(1)}' stroke-linejoin='round'/></svg>`;return`url("data:image/svg+xml,${encodeURIComponent(c)}")`}const gn=`
.lsp-root{position:relative;overflow:hidden;isolation:isolate;touch-action:pan-y;cursor:grab;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;outline:none}
.lsp-root:active{cursor:grabbing}
.lsp-root:focus-visible .lsp-ring{opacity:1}
.lsp-ring{position:absolute;inset:6px;border-radius:14px;box-shadow:0 0 0 2px var(--lsp-ring);opacity:0;transition:opacity .2s;pointer-events:none}
.lsp-face{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.lsp-face *{box-sizing:border-box}
.lsp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;function xn({fields:t=un,link:e="https://louisstudios.dev",badge:o="LS",footer:n="louisstudios.dev",serial:a="#0042",markPath:i=on,markViewBox:r=nn,autoSpin:l=!0,spinSpeed:f=42,friction:c=1,defaultAngle:h=20,side:x,defaultSide:y="front",onSideChange:v,onFlick:k,demo:F=!1,demoScript:D,background:K="#000000",cardColor:B="#fffcff",groundColor:R="#cbc6cb",inkColor:j="#0b0b0c",badgeTextColor:P="#ffffff",lineColor:ee="#cfccd2",colors:ce=io,sheen:fe=1,font:z='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',monoFont:U='ui-monospace, "SF Mono", SFMono-Regular, Menlo, "Roboto Mono", Consolas, "Liberation Mono", monospace',ariaLabel:q="Invite pass",className:W,style:ve}){const m=g.useRef(null),w=g.useRef(null),S=[g.useRef(null),g.useRef(null)],oe=[g.useRef(null),g.useRef(null)],Y=[g.useRef(null),g.useRef(null)],M=[g.useRef(null),g.useRef(null)],Te=g.useRef(null),Ve=g.useId().replace(/:/g,""),[be,Ee]=g.useState({w:0,h:0}),[Me,Pe]=g.useState(!1),Le=h+((x??y)==="back"?180:0),ke=g.useRef(So(Le,l?f:0)),C=g.useRef({params:{idle:f,k1:Pt*c,k0:Ot*c,autoSpin:l,side:x??null},demo:F,script:D||null,demoN:0,userAt:-1e9,side:Math.cos(Le*Math.PI/180)>=0?"front":"back",onSideChange:v,onFlick:k,wake:()=>{},reduced:!1,grabX:0,pid:-1,samples:[]}).current;C.params={idle:f,k1:Pt*Math.max(.05,c),k0:Ot*Math.max(.05,c),autoSpin:l&&!Me,side:x??null},C.demo=F&&!Me,C.script=D||null,C.onSideChange=v,C.onFlick=k,C.reduced=Me,g.useLayoutEffect(()=>{const T=m.current;if(!T)return;const _=()=>Ee({w:T.clientWidth,h:T.clientHeight});_();const X=new ResizeObserver(_);return X.observe(T),()=>X.disconnect()},[]),g.useEffect(()=>{const T=window.matchMedia?.("(prefers-reduced-motion: reduce)");if(!T)return;const _=()=>Pe(T.matches);return _(),T.addEventListener?.("change",_),()=>T.removeEventListener?.("change",_)},[]);const le=Math.max(0,Math.min(be.h*.66,be.w*.78*ao)),I=le/ao,O=Math.max(1.5,I*.006),J=g.useCallback(T=>{const _=w.current;if(!_||!I)return;_.style.transform=`rotateY(${T.toFixed(3)}deg)`;const X=T*Math.PI/180,G=Math.sin(X),ie=Math.cos(X)>=0,b=ie?0:1,$=ie?-G:G,ae=.5+.8*$,N=oe[b].current;N&&(N.style.transform=`translate3d(${((ae-1.1)*I).toFixed(2)}px,0,0)`);const re=Y[b].current;if(re){const Oe=pt*I,s=((((ie?.6:.025)-fn*T)*I-dn(I,le))%Oe+Oe)%Oe;re.style.transform=`translate3d(${(s*_t).toFixed(2)}px,${(s*wt).toFixed(2)}px,0)`}const Z=M[b].current;Z&&(Z.style.opacity=(Math.min(1,Math.abs(G)*1.15)*.55).toFixed(3),Z.style.transform=`scaleX(${$<0?1:-1})`);const xe=ie?"front":"back";xe!==C.side&&(C.side=xe,C.onSideChange?.(xe))},[I]);g.useEffect(()=>{const T=m.current;if(!T||!I)return;let _=0,X=-1,G=0,ie=!0;const b=ke.current,$=Z=>{_=0;const xe=Z/1e3;for(X<0&&(X=xe),G+=Math.min(.1,Math.max(0,xe-X)),X=xe;G>=yt;){G-=yt;const d=b.t+yt;if(C.demo&&(b.turns||!b.held&&d-C.userAt>6)){const s=C.script||ln(),V=Math.max(1,Math.round(s.length*240)),H=C.demoN;C.demoN=H+1,Co(b,s.steps,H/240,C.demoN/240),C.demoN>=V&&(C.demoN=0)}b.t=d,ko(b,C.params,yt)}if(!b.held&&Math.abs(b.th)>7200){const d=Math.trunc(b.th/360)*360;b.th-=d,b.grabTh-=d,b.holdTh-=d,b.target!==null&&(b.target-=d)}J(b.th+(b.held?0:b.w*G));const Oe=b.held||b.target!==null||Math.abs(b.w)>.001||C.params.autoSpin||C.demo;ie&&Oe&&!document.hidden&&(_=requestAnimationFrame($))},ae=()=>{_||!ie||document.hidden||(X=-1,_=requestAnimationFrame($))};C.wake=ae,J(b.th),ae();const N=new IntersectionObserver(([Z])=>{ie=Z.isIntersecting,ie?ae():_&&(cancelAnimationFrame(_),_=0)});N.observe(T);const re=()=>{document.hidden&&_?(cancelAnimationFrame(_),_=0):ae()};return document.addEventListener("visibilitychange",re),()=>{N.disconnect(),document.removeEventListener("visibilitychange",re),_&&cancelAnimationFrame(_),C.wake=()=>{}}},[I,J]),g.useEffect(()=>{C.wake()},[l,F,Me,f,c,C]),g.useEffect(()=>{if(!x)return;const T=ke.current;x===C.side&&!T.held||(T.held=!1,T.target=vt(T.th,T.w>=0?100:-100,x),C.wake())},[x,C]),g.useEffect(()=>{if(!Me)return;const T=ke.current;T.w=0,C.wake()},[Me,C]);const p=()=>{C.userAt=ke.current.t,C.demoN=0,ke.current.held&&ke.current.turns&&(ke.current.held=!1,ke.current.turns=null)},et=T=>{if(T.button!==0||C.pid!==-1)return;const _=ke.current;p(),C.pid=T.pointerId,C.grabX=T.clientX,_.held=!0,_.turns=null,_.target=null,_.grabTh=_.th,_.holdTh=_.th,C.samples=[{t:performance.now(),th:_.th}];try{T.currentTarget.setPointerCapture(T.pointerId)}catch{}C.wake()},Xe=T=>{if(T.pointerId!==C.pid)return;const _=ke.current,X=200/Math.max(120,I);_.holdTh=_.grabTh+(T.clientX-C.grabX)*X;const G=performance.now();for(C.samples.push({t:G,th:_.holdTh});C.samples.length>2&&G-C.samples[0].t>100;)C.samples.shift();C.userAt=_.t},We=T=>{if(T.pointerId!==C.pid)return;C.pid=-1;const _=ke.current,X=performance.now(),G=C.samples.filter(b=>X-b.t<=90);let ie=0;if(G.length>=2&&X-G[G.length-1].t<60){const b=G[0],$=G[G.length-1];ie=($.th-b.th)/Math.max(16,$.t-b.t)*1e3}ie=Math.max(-Et,Math.min(Et,ie)),_.th=_.holdTh,_.held=!1,_.settle=!0,C.reduced?(_.w=0,_.target=vt(_.th,ie,C.params.side)):_.w=ie,Math.abs(ie)>200&&C.onFlick?.(ie),C.userAt=_.t,C.wake()},L=T=>{Te.current&&(Te.current.textContent=T)},ye=T=>{const _=ke.current,X=T.key;if(["ArrowLeft","ArrowRight","Enter"," ","Home","End"].includes(X)){if(T.preventDefault(),p(),_.held=!1,X==="ArrowLeft"||X==="ArrowRight"){const G=X==="ArrowRight"?1:-1;if(C.reduced)_.target=vt(_.th+G*100,G,null);else{_.target=null;const ie=G*(T.shiftKey?1500:720);_.w=(Math.sign(_.w)===G?_.w:0)+ie,_.w=Math.max(-Et,Math.min(Et,_.w)),_.settle=!0,C.onFlick?.(_.w)}}else{const G=X==="Home"?"front":X==="End"||C.side==="front"?"back":"front";_.target=vt(_.th+(_.w>=0?1:-1)*.001,_.w>=0?1:-1,G),(X==="Enter"||X===" ")&&(_.target=vt(_.th+(_.w>=0?90:-90),_.w>=0?1:-1,G)),L(G==="front"?"Front of the pass":"Back of the pass")}C.wake()}},ne=g.useMemo(()=>e?sn(e):null,[e]),Ce=g.useMemo(()=>{if(!ne)return"";let T="";return ne.forEach((_,X)=>_.forEach((G,ie)=>G&&(T+=`M${ie} ${X}h1v1h-1z`))),T},[ne]),Q=g.useMemo(()=>mn(i,r),[i,r]),we=I?`path("${hn(I,le)}")`:void 0,Se=ce.length?ce:io,Ne=pt*I,De=[...Se,...Se.slice(0,-1).reverse()],mt=`repeating-linear-gradient(120deg, ${De.map((T,_)=>`${T} ${(_/(De.length-1)*Ne).toFixed(1)}px`).join(", ")})`,He=To(I,le),lt=T=>({left:-ue,top:-ue,width:I+ue*2,height:le+ue*2,clipPath:we,WebkitClipPath:we,background:R,transform:`${T?"rotateY(180deg) ":""}translateZ(${(O/2).toFixed(2)}px)`}),tt=T=>A(Bt,{children:[u("div",{style:{position:"absolute",left:0,right:0,top:T===0?ue+.785*le:0,bottom:0,WebkitMaskImage:Q,maskImage:Q,WebkitMaskSize:`${(I*.0455).toFixed(2)}px`,maskSize:`${(I*.0455).toFixed(2)}px`,WebkitMaskPosition:`${ue}px ${ue}px`,maskPosition:`${ue}px ${ue}px`,overflow:"hidden"},children:u("div",{ref:Y[T],style:{position:"absolute",left:ue+He.left,top:(T===0?-(ue+.785*le):0)+ue+He.top,width:He.width,height:He.height,background:mt}})}),u("div",{ref:oe[T],style:{position:"absolute",left:ue,top:ue+.5*le-le,width:I*2.2,height:le*2,opacity:Math.max(0,Math.min(1,fe)),background:`radial-gradient(${(I*.6).toFixed(1)}px ${(le*.86).toFixed(1)}px at 50% 50%, ${B} 0%, ${B} 58%, ${Qe(B,.75)} 72%, ${Qe(B,.25)} 88%, ${Qe(B,0)} 100%)`}}),u("div",{ref:M[T],style:{position:"absolute",inset:0,opacity:0,background:`linear-gradient(90deg, ${Qe(j,0)} 0%, ${Qe(j,0)} 30%, ${Qe(j,.34)} 100%)`}}),u("div",{style:{position:"absolute",left:ue,width:I,top:ue+.785*le,height:Math.max(1,I*.0026),background:`repeating-linear-gradient(90deg, ${ee} 0 ${(I*.016).toFixed(1)}px, transparent ${(I*.016).toFixed(1)}px ${(I*.027).toFixed(1)}px)`}})]}),ut=(T,_,X)=>{const[,,G,ie]=r.split(/[\s,]+/).map(Number),b=T,$=T*G/ie;return u("svg",{viewBox:r,width:$,height:b,style:{position:"absolute",left:ue+_-$/2,top:ue+X-b/2,overflow:"visible"},"aria-hidden":"true",children:u("path",{d:i,fill:j})})},gt={width:"100%",height:"100%",minHeight:360,background:K,perspective:`${(I*2.98).toFixed(1)}px`,perspectiveOrigin:"50% 50%",["--lsp-ring"]:Qe(B,.85),...ve},xt=`${Ve}-hint`;return A("div",{ref:m,className:`lsp-root${W?" "+W:""}`,style:gt,role:"group","aria-roledescription":"invite pass","aria-label":q,"aria-describedby":xt,tabIndex:0,onPointerDown:et,onPointerMove:Xe,onPointerUp:We,onPointerCancel:We,onLostPointerCapture:We,onKeyDown:ye,children:[u("style",{children:gn}),I>0&&A("div",{ref:w,style:{position:"absolute",left:"50%",top:"50%",width:I,height:le,marginLeft:-I/2,marginTop:-le/2,transformStyle:"preserve-3d",transform:`rotateY(${ke.current.th}deg)`},children:[[-1,1].map(T=>u("div",{"aria-hidden":"true",style:{position:"absolute",left:(I-O)/2,top:.034*I,width:O,height:le-.068*I,background:ee,transform:`translateX(${(T*I/2).toFixed(2)}px) rotateY(90deg)`}},T)),A("div",{ref:S[0],className:"lsp-face",style:lt(0),children:[tt(0),u("div",{style:{position:"absolute",left:Math.round((ue+.08*I)/4)*4,top:Math.round((ue+.1*le)/4)*4,display:"flex",flexDirection:"column",gap:16},children:t.slice(0,3).map((T,_)=>A("div",{style:{display:"flex",flexDirection:"column",gap:4},children:[u("div",{style:{fontFamily:U,fontSize:9,fontWeight:500,textTransform:"uppercase",letterSpacing:"0.12em",lineHeight:1,whiteSpace:"nowrap",color:Qe(j,.55)},children:T.label}),u("div",{style:{fontFamily:U,fontSize:15,fontWeight:600,lineHeight:1.15,whiteSpace:"nowrap",color:j},children:T.value})]},_))}),ut(.13*I,.861*I,.16*le),ne&&u("svg",{viewBox:`0 0 ${ne.length} ${ne.length}`,width:Math.round(.141*I/4)*4,height:Math.round(.141*I/4)*4,shapeRendering:"crispEdges",style:{position:"absolute",left:Math.round((ue+.08*I)/4)*4,top:Math.round((ue+.61*le)/4)*4,opacity:.5},role:"img","aria-label":`QR code: ${e}`,children:u("path",{d:Ce,fill:j})}),u("div",{style:{position:"absolute",left:Math.round((ue+.08*I)/4)*4,top:Math.round((ue+.871*le-14)/4)*4,width:28,height:28,borderRadius:"50%",background:j,color:P,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:z,fontWeight:600,fontSize:11,letterSpacing:"-0.02em"},children:o}),u("div",{style:{position:"absolute",left:Math.round((ue+.08*I)/4)*4+36,top:Math.round((ue+.871*le)/4)*4,transform:"translateY(-50%)",maxWidth:Math.max(0,I*(1-.08-.22)-a.length*6),overflow:"hidden",textOverflow:"ellipsis",padding:"0.2em 0",fontFamily:U,fontWeight:500,fontSize:9,lineHeight:1,whiteSpace:"nowrap",color:Qe(j,.5)},children:n}),u("div",{style:{position:"absolute",right:Math.round((ue+.08*I)/4)*4,top:Math.round((ue+.871*le)/4)*4,transform:"translateY(-50%)",fontFamily:U,fontWeight:500,fontSize:9,lineHeight:1,whiteSpace:"nowrap",color:Qe(j,.5)},children:a})]}),A("div",{ref:S[1],className:"lsp-face",style:lt(1),"aria-hidden":"true",children:[tt(1),ut(.32*le,.5*I,.415*le)]})]}),u("span",{className:"lsp-ring","aria-hidden":"true"}),u("span",{id:xt,className:"lsp-sr",children:"Drag or use the arrow keys to spin it. Enter turns it over."}),u("span",{ref:Te,className:"lsp-sr","aria-live":"polite"})]})}var vn=`#version 300 es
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
}`,so=1920*1080*4,bn=class{constructor(t,e,o,n,a=0,i=0,r=2,l=so,f=[]){E(this,"parentElement");E(this,"canvasElement");E(this,"gl");E(this,"program",null);E(this,"uniformLocations",{});E(this,"fragmentShader");E(this,"rafId",null);E(this,"lastRenderTime",0);E(this,"currentFrame",0);E(this,"speed",0);E(this,"currentSpeed",0);E(this,"providedUniforms");E(this,"mipmaps",[]);E(this,"hasBeenDisposed",!1);E(this,"resolutionChanged",!0);E(this,"textures",new Map);E(this,"minPixelRatio");E(this,"maxPixelCount");E(this,"isSafari",wn());E(this,"uniformCache",{});E(this,"textureUnitMap",new Map);E(this,"initProgram",()=>{const t=yn(this.gl,vn,this.fragmentShader);t&&(this.program=t)});E(this,"setupPositionAttribute",()=>{const t=this.gl.getAttribLocation(this.program,"a_position"),e=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,e);const o=[-1,-1,1,-1,-1,1,-1,1,1,-1,1,1];this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array(o),this.gl.STATIC_DRAW),this.gl.enableVertexAttribArray(t),this.gl.vertexAttribPointer(t,2,this.gl.FLOAT,!1,0,0)});E(this,"setupUniforms",()=>{const t={u_time:this.gl.getUniformLocation(this.program,"u_time"),u_pixelRatio:this.gl.getUniformLocation(this.program,"u_pixelRatio"),u_resolution:this.gl.getUniformLocation(this.program,"u_resolution")};Object.entries(this.providedUniforms).forEach(([e,o])=>{if(t[e]=this.gl.getUniformLocation(this.program,e),o instanceof HTMLImageElement){const n=`${e}AspectRatio`;t[n]=this.gl.getUniformLocation(this.program,n)}}),this.uniformLocations=t});E(this,"renderScale",1);E(this,"parentWidth",0);E(this,"parentHeight",0);E(this,"parentDevicePixelWidth",0);E(this,"parentDevicePixelHeight",0);E(this,"devicePixelsSupported",!1);E(this,"resizeObserver",null);E(this,"setupResizeObserver",()=>{this.resizeObserver=new ResizeObserver(([t])=>{if(t?.borderBoxSize[0]){const e=t.devicePixelContentBoxSize?.[0];e!==void 0&&(this.devicePixelsSupported=!0,this.parentDevicePixelWidth=e.inlineSize,this.parentDevicePixelHeight=e.blockSize),this.parentWidth=t.borderBoxSize[0].inlineSize,this.parentHeight=t.borderBoxSize[0].blockSize}this.handleResize()}),this.resizeObserver.observe(this.parentElement)});E(this,"handleVisualViewportChange",()=>{this.resizeObserver?.disconnect(),this.setupResizeObserver()});E(this,"handleResize",()=>{let t=0,e=0;const o=Math.max(1,window.devicePixelRatio),n=visualViewport?.scale??1;if(this.devicePixelsSupported){const c=Math.max(1,this.minPixelRatio/o);t=this.parentDevicePixelWidth*c*n,e=this.parentDevicePixelHeight*c*n}else{let c=Math.max(o,this.minPixelRatio)*n;if(this.isSafari){const h=Sn();c*=Math.max(1,h)}t=Math.round(this.parentWidth)*c,e=Math.round(this.parentHeight)*c}const a=Math.sqrt(this.maxPixelCount)/Math.sqrt(t*e),i=Math.min(1,a),r=Math.round(t*i),l=Math.round(e*i),f=r/Math.round(this.parentWidth);(this.canvasElement.width!==r||this.canvasElement.height!==l||this.renderScale!==f)&&(this.renderScale=f,this.canvasElement.width=r,this.canvasElement.height=l,this.resolutionChanged=!0,this.gl.viewport(0,0,this.gl.canvas.width,this.gl.canvas.height),this.render(performance.now()))});E(this,"render",t=>{if(this.hasBeenDisposed)return;if(this.program===null){console.warn("Tried to render before program or gl was initialized");return}const e=t-this.lastRenderTime;this.lastRenderTime=t,this.currentSpeed!==0&&(this.currentFrame+=e*this.currentSpeed),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.useProgram(this.program),this.gl.uniform1f(this.uniformLocations.u_time,this.currentFrame*.001),this.resolutionChanged&&(this.gl.uniform2f(this.uniformLocations.u_resolution,this.gl.canvas.width,this.gl.canvas.height),this.gl.uniform1f(this.uniformLocations.u_pixelRatio,this.renderScale),this.resolutionChanged=!1),this.gl.drawArrays(this.gl.TRIANGLES,0,6),this.currentSpeed!==0?this.requestRender():this.rafId=null});E(this,"requestRender",()=>{this.rafId!==null&&cancelAnimationFrame(this.rafId),this.rafId=requestAnimationFrame(this.render)});E(this,"setTextureUniform",(t,e)=>{if(!e.complete||e.naturalWidth===0)throw new Error(`Paper Shaders: image for uniform ${t} must be fully loaded`);const o=this.textures.get(t);o&&this.gl.deleteTexture(o),this.textureUnitMap.has(t)||this.textureUnitMap.set(t,this.textureUnitMap.size);const n=this.textureUnitMap.get(t);this.gl.activeTexture(this.gl.TEXTURE0+n);const a=this.gl.createTexture();this.gl.bindTexture(this.gl.TEXTURE_2D,a),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.gl.RGBA,this.gl.UNSIGNED_BYTE,e),this.mipmaps.includes(t)&&(this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR));const i=this.gl.getError();if(i!==this.gl.NO_ERROR||a===null){console.error("Paper Shaders: WebGL error when uploading texture:",i);return}this.textures.set(t,a);const r=this.uniformLocations[t];if(r){this.gl.uniform1i(r,n);const l=`${t}AspectRatio`,f=this.uniformLocations[l];if(f){const c=e.naturalWidth/e.naturalHeight;this.gl.uniform1f(f,c)}}});E(this,"areUniformValuesEqual",(t,e)=>t===e?!0:Array.isArray(t)&&Array.isArray(e)&&t.length===e.length?t.every((o,n)=>this.areUniformValuesEqual(o,e[n])):!1);E(this,"setUniformValues",t=>{this.gl.useProgram(this.program),Object.entries(t).forEach(([e,o])=>{let n=o;if(o instanceof HTMLImageElement&&(n=`${o.src.slice(0,200)}|${o.naturalWidth}x${o.naturalHeight}`),this.areUniformValuesEqual(this.uniformCache[e],n))return;this.uniformCache[e]=n;const a=this.uniformLocations[e];if(!a){console.warn(`Uniform location for ${e} not found`);return}if(o instanceof HTMLImageElement)this.setTextureUniform(e,o);else if(Array.isArray(o)){let i=null,r=null;if(o[0]!==void 0&&Array.isArray(o[0])){const l=o[0].length;if(o.every(f=>f.length===l))i=o.flat(),r=l;else{console.warn(`All child arrays must be the same length for ${e}`);return}}else i=o,r=i.length;switch(r){case 2:this.gl.uniform2fv(a,i);break;case 3:this.gl.uniform3fv(a,i);break;case 4:this.gl.uniform4fv(a,i);break;case 9:this.gl.uniformMatrix3fv(a,!1,i);break;case 16:this.gl.uniformMatrix4fv(a,!1,i);break;default:console.warn(`Unsupported uniform array length: ${r}`)}}else typeof o=="number"?this.gl.uniform1f(a,o):typeof o=="boolean"?this.gl.uniform1i(a,o?1:0):console.warn(`Unsupported uniform type for ${e}: ${typeof o}`)})});E(this,"getCurrentFrame",()=>this.currentFrame);E(this,"setFrame",t=>{this.currentFrame=t,this.lastRenderTime=performance.now(),this.render(performance.now())});E(this,"setSpeed",(t=1)=>{this.speed=t,this.setCurrentSpeed(document.hidden?0:t)});E(this,"setCurrentSpeed",t=>{this.currentSpeed=t,this.rafId===null&&t!==0&&(this.lastRenderTime=performance.now(),this.rafId=requestAnimationFrame(this.render)),this.rafId!==null&&t===0&&(cancelAnimationFrame(this.rafId),this.rafId=null)});E(this,"setMaxPixelCount",(t=so)=>{this.maxPixelCount=t,this.handleResize()});E(this,"setMinPixelRatio",(t=2)=>{this.minPixelRatio=t,this.handleResize()});E(this,"setUniforms",t=>{this.setUniformValues(t),this.providedUniforms={...this.providedUniforms,...t},this.render(performance.now())});E(this,"handleDocumentVisibilityChange",()=>{this.setCurrentSpeed(document.hidden?0:this.speed)});E(this,"dispose",()=>{this.hasBeenDisposed=!0,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.gl&&this.program&&(this.textures.forEach(t=>{this.gl.deleteTexture(t)}),this.textures.clear(),this.gl.deleteProgram(this.program),this.program=null,this.gl.bindBuffer(this.gl.ARRAY_BUFFER,null),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,null),this.gl.bindRenderbuffer(this.gl.RENDERBUFFER,null),this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null),this.gl.getError()),this.resizeObserver&&(this.resizeObserver.disconnect(),this.resizeObserver=null),visualViewport?.removeEventListener("resize",this.handleVisualViewportChange),document.removeEventListener("visibilitychange",this.handleDocumentVisibilityChange),this.uniformLocations={},this.canvasElement.remove(),delete this.parentElement.paperShaderMount});if(t instanceof HTMLElement)this.parentElement=t;else throw new Error("Paper Shaders: parent element must be an HTMLElement");if(!document.querySelector("style[data-paper-shader]")){const x=document.createElement("style");x.innerHTML=_n,x.setAttribute("data-paper-shader",""),document.head.prepend(x)}const c=document.createElement("canvas");this.canvasElement=c,this.parentElement.prepend(c),this.fragmentShader=e,this.providedUniforms=o,this.mipmaps=f,this.currentFrame=i,this.minPixelRatio=r,this.maxPixelCount=l;const h=c.getContext("webgl2",n);if(!h)throw new Error("Paper Shaders: WebGL is not supported in this browser");this.gl=h,this.initProgram(),this.setupPositionAttribute(),this.setupUniforms(),this.setUniformValues(this.providedUniforms),this.setupResizeObserver(),visualViewport?.addEventListener("resize",this.handleVisualViewportChange),this.setSpeed(a),this.parentElement.setAttribute("data-paper-shader",""),this.parentElement.paperShaderMount=this,document.addEventListener("visibilitychange",this.handleDocumentVisibilityChange)}};function co(t,e,o){const n=t.createShader(e);return n?(t.shaderSource(n,o),t.compileShader(n),t.getShaderParameter(n,t.COMPILE_STATUS)?n:(console.error("An error occurred compiling the shaders: "+t.getShaderInfoLog(n)),t.deleteShader(n),null)):null}function yn(t,e,o){const n=t.getShaderPrecisionFormat(t.FRAGMENT_SHADER,t.MEDIUM_FLOAT),a=n?n.precision:null;a&&a<23&&(e=e.replace(/precision\s+(lowp|mediump)\s+float;/g,"precision highp float;"),o=o.replace(/precision\s+(lowp|mediump)\s+float/g,"precision highp float").replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g,"$1 highp $3"));const i=co(t,t.VERTEX_SHADER,e),r=co(t,t.FRAGMENT_SHADER,o);if(!i||!r)return null;const l=t.createProgram();return l?(t.attachShader(l,i),t.attachShader(l,r),t.linkProgram(l),t.getProgramParameter(l,t.LINK_STATUS)?(t.detachShader(l,i),t.detachShader(l,r),t.deleteShader(i),t.deleteShader(r),l):(console.error("Unable to initialize the shader program: "+t.getProgramInfoLog(l)),t.deleteProgram(l),t.deleteShader(i),t.deleteShader(r),null)):null}var _n=`@layer paper-shaders {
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
}`;function wn(){const t=navigator.userAgent.toLowerCase();return t.includes("safari")&&!t.includes("chrome")&&!t.includes("android")}function Sn(){const t=visualViewport?.scale??1,e=visualViewport?.width??window.innerWidth,o=window.innerWidth-document.documentElement.clientWidth,n=t*e+o,a=outerWidth/n,i=Math.round(100*a);return i%5===0?i/100:i===33?1/3:i===67?2/3:i===133?4/3:a}var kn={fit:"contain",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},Cn={fit:"none",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},Mo={none:0,contain:1,cover:2},Ro=`
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
`,Tn=`
  float hash11(float p) {
    p = fract(p * 0.3183099) + 0.1;
    p *= p + 19.19;
    return fract(p * p);
  }
`,Ao=`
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
${Ro}
${Tn}
${Ao}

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
`,An={simplex:1,warp:2,dots:3,wave:4,ripple:5,swirl:6,sphere:7},Eo={random:1,"2x2":2,"4x4":3,"8x8":4},En=`#version 300 es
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


${Ao}
${Ro}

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
`;function Mt(t){if(Array.isArray(t))return t.length===4?t:t.length===3?[...t,1]:Nt;if(typeof t!="string")return Nt;let e,o,n,a=1;if(t.startsWith("#"))[e,o,n,a]=$n(t);else if(t.startsWith("rgb"))[e,o,n,a]=Vn(t);else if(t.startsWith("hsl"))[e,o,n,a]=Un(Bn(t));else return console.error("Unsupported color format",t),Nt;return[Vt(e,0,1),Vt(o,0,1),Vt(n,0,1),Vt(a,0,1)]}function $n(t){t=t.replace(/^#/,""),t.length===3&&(t=t.split("").map(i=>i+i).join("")),t.length===6&&(t=t+"ff");const e=parseInt(t.slice(0,2),16)/255,o=parseInt(t.slice(2,4),16)/255,n=parseInt(t.slice(4,6),16)/255,a=parseInt(t.slice(6,8),16)/255;return[e,o,n,a]}function Vn(t){const e=t.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\s*\)$/i);return e?[parseInt(e[1]??"0")/255,parseInt(e[2]??"0")/255,parseInt(e[3]??"0")/255,e[4]===void 0?1:parseFloat(e[4])]:[0,0,0,1]}function Bn(t){const e=t.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([0-9.]+))?\s*\)$/i);return e?[parseInt(e[1]??"0"),parseInt(e[2]??"0"),parseInt(e[3]??"0"),e[4]===void 0?1:parseFloat(e[4])]:[0,0,0,1]}function Un(t){const[e,o,n,a]=t,i=e/360,r=o/100,l=n/100;let f,c,h;if(o===0)f=c=h=l;else{const x=(k,F,D)=>(D<0&&(D+=1),D>1&&(D-=1),D<.16666666666666666?k+(F-k)*6*D:D<.5?F:D<.6666666666666666?k+(F-k)*(.6666666666666666-D)*6:k),y=l<.5?l*(1+r):l+r-l*r,v=2*l-y;f=x(v,y,i+1/3),c=x(v,y,i),h=x(v,y,i-1/3)}return[f,c,h,a]}var Vt=(t,e,o)=>Math.min(Math.max(t,e),o),Nt=[0,0,0,1];function Fn(){if(typeof window>"u"){console.warn("Paper Shaders: can’t create an image on the server");return}const t=new Image;return t.src=zn,t}var zn="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";function Ln(t){const e=g.useRef(void 0),o=g.useCallback(n=>{const a=t.map(i=>{if(i!=null){if(typeof i=="function"){const r=i,l=r(n);return typeof l=="function"?l:()=>{r(null)}}return i.current=n,()=>{i.current=null}}});return()=>{a.forEach(i=>i?.())}},t);return g.useMemo(()=>t.every(n=>n==null)?null:n=>{e.current&&(e.current(),e.current=void 0),n!=null&&(e.current=o(n))},t)}function lo(t){if(t.naturalWidth<1024&&t.naturalHeight<1024){if(t.naturalWidth<1||t.naturalHeight<1)return;const e=t.naturalWidth/t.naturalHeight;t.width=Math.round(e>1?1024*e:1024),t.height=Math.round(e>1?1024:1024/e)}}async function uo(t){const e={},o=[],n=i=>{try{return i.startsWith("/")||new URL(i),!0}catch{return!1}},a=i=>{try{return i.startsWith("/")?!1:new URL(i,window.location.origin).origin!==window.location.origin}catch{return!1}};return Object.entries(t).forEach(([i,r])=>{if(typeof r=="string"){if(!r){e[i]=Fn();return}if(!n(r)){console.warn(`Uniform "${i}" has invalid URL "${r}". Skipping image loading.`);return}const l=new Promise((f,c)=>{const h=new Image;a(r)&&(h.crossOrigin="anonymous"),h.onload=()=>{lo(h),e[i]=h,f()},h.onerror=()=>{console.error(`Could not set uniforms. Failed to load image at ${r}`),c()},h.src=r});o.push(l)}else r instanceof HTMLImageElement&&lo(r),e[i]=r}),await Promise.all(o),e}var Ht=g.forwardRef(function({fragmentShader:e,uniforms:o,webGlContextAttributes:n,speed:a=0,frame:i=0,width:r,height:l,minPixelRatio:f,maxPixelCount:c,mipmaps:h,style:x,fallbackBack:y,fallbackFront:v,...k},F){const[D,K]=g.useState(!1),[B,R]=g.useState(!1),j=g.useRef(null),P=g.useRef(null),ee=g.useRef(n);g.useEffect(()=>{let U=!1;return(async()=>{try{const W=await uo(o);if(U||!j.current||P.current)return;P.current=new bn(j.current,e,W,ee.current,a,i,f,c,h),K(!0)}catch{U||R(!0)}})(),()=>{U=!0,P.current?.dispose(),P.current=null}},[e]),g.useEffect(()=>{let U=!1;return(async()=>{const W=await uo(o);U||P.current?.setUniforms(W)})(),()=>{U=!0}},[o,D]),g.useEffect(()=>{P.current?.setSpeed(a)},[a,D]),g.useEffect(()=>{P.current?.setMaxPixelCount(c)},[c,D]),g.useEffect(()=>{P.current?.setMinPixelRatio(f)},[f,D]),g.useEffect(()=>{P.current?.setFrame(i)},[i,D]);const ce=Ln([j,F]),fe=r!==void 0||l!==void 0?{width:typeof r=="string"&&isNaN(+r)===!1?+r:r,height:typeof l=="string"&&isNaN(+l)===!1?+l:l,...x}:x,z=B?{backgroundColor:y||"#1e3a8a",backgroundImage:`radial-gradient(circle at 28% 22%, ${v||"#93c5fd"}66 0%, transparent 56%), radial-gradient(circle at 78% 76%, ${v||"#93c5fd"}44 0%, transparent 58%), radial-gradient(${v||"#ffffff"}33 1px, transparent 1px)`,backgroundSize:"100% 100%, 100% 100%, 6px 6px",...fe}:fe;return _e.jsx("div",{ref:ce,"data-webgl-fallback":B?"true":void 0,style:z,...k})});Ht.displayName="ShaderMount";function Nn(t,e){for(const o in t){if(o==="colors"){const n=Array.isArray(t.colors),a=Array.isArray(e.colors);if(!n||!a){if(Object.is(t.colors,e.colors)===!1)return!1;continue}if(t.colors?.length!==e.colors?.length||!t.colors?.every((i,r)=>i===e.colors?.[r]))return!1;continue}if(Object.is(t[o],e[o])===!1)return!1}return!0}var Ue={name:"Default",params:{...Cn,speed:1,frame:0,scale:.6,colorBack:"#000000",colorFront:"#00b2ff",shape:"sphere",type:"4x4",size:2}},$o=g.memo(function({speed:e=Ue.params.speed,frame:o=Ue.params.frame,colorBack:n=Ue.params.colorBack,colorFront:a=Ue.params.colorFront,shape:i=Ue.params.shape,type:r=Ue.params.type,pxSize:l,size:f=l===void 0?Ue.params.size:l,fit:c=Ue.params.fit,scale:h=Ue.params.scale,rotation:x=Ue.params.rotation,originX:y=Ue.params.originX,originY:v=Ue.params.originY,offsetX:k=Ue.params.offsetX,offsetY:F=Ue.params.offsetY,worldWidth:D=Ue.params.worldWidth,worldHeight:K=Ue.params.worldHeight,...B}){const R={u_colorBack:Mt(n),u_colorFront:Mt(a),u_shape:An[i],u_type:Eo[r],u_pxSize:f,u_fit:Mo[c],u_scale:h,u_rotation:x,u_offsetX:k,u_offsetY:F,u_originX:y,u_originY:v,u_worldWidth:D,u_worldHeight:K};return _e.jsx(Ht,{...B,speed:e,frame:o,fragmentShader:Rn,uniforms:R,fallbackBack:n,fallbackFront:a})}),Ae={name:"Default",params:{...kn,fit:"cover",speed:0,frame:0,colorFront:"#94ffaf",colorBack:"#000c38",colorHighlight:"#eaff94",type:"8x8",size:2,colorSteps:2,originalColors:!1,inverted:!1}},In=g.memo(function({speed:e=Ae.params.speed,frame:o=Ae.params.frame,colorFront:n=Ae.params.colorFront,colorBack:a=Ae.params.colorBack,colorHighlight:i=Ae.params.colorHighlight,image:r="",type:l=Ae.params.type,colorSteps:f=Ae.params.colorSteps,originalColors:c=Ae.params.originalColors,inverted:h=Ae.params.inverted,pxSize:x,size:y=x===void 0?Ae.params.size:x,fit:v=Ae.params.fit,scale:k=Ae.params.scale,rotation:F=Ae.params.rotation,originX:D=Ae.params.originX,originY:K=Ae.params.originY,offsetX:B=Ae.params.offsetX,offsetY:R=Ae.params.offsetY,worldWidth:j=Ae.params.worldWidth,worldHeight:P=Ae.params.worldHeight,...ee}){const ce={u_image:r,u_colorFront:Mt(n),u_colorBack:Mt(a),u_colorHighlight:Mt(i),u_type:Eo[l],u_pxSize:y,u_colorSteps:f,u_originalColors:c,u_inverted:h,u_fit:Mo[v],u_rotation:F,u_scale:k,u_offsetX:B,u_offsetY:R,u_originX:D,u_originY:K,u_worldWidth:j,u_worldHeight:P};return _e.jsx(Ht,{...ee,speed:e,frame:o,fragmentShader:En,uniforms:ce})},Nn),Fe=741,ht={aspect:741/425,cornerRadius:25/Fe,notchRadius:21/Fe,perforation:562/Fe},ze={padding:57/Fe,labelTop:58/Fe,labelSize:19.72/Fe,labelLead:28/Fe,labelTracking:.016,nameTop:185/Fe,nameSize:64.79/Fe,nameLead:65/Fe,nameTracking:-.01,footerTop:348/Fe,footerSize:19.72/Fe,footerTracking:.016,stubSize:67.61/Fe,stubTracking:0,stubOpacity:.88,watermarkSize:144/Fe,watermarkOpacity:.6,watermarkColor:"#ffdcbe",inkColor:"#5a3520"},Ct={engine:"generative",colorBack:"#ef671c",colorFront:"#ffc691",colorHighlight:"#fe9046",shape:"warp",type:"random",size:.5,colorSteps:4,originalColors:!0,scale:1,rotation:0,offsetX:0,offsetY:0,speed:.4},Tt={centreX:.62,centreY:.3,radius:.58,midStop:.45,colorLight:"#ffc691",colorMid:"#fe9046",colorDark:"#ef671c"};function Vo(t,e,o=ht){const n=o.cornerRadius*t,a=o.notchRadius*t,i=o.perforation*t;return[`M ${n} 0`,`L ${i-a} 0`,`A ${a} ${a} 0 0 0 ${i+a} 0`,`L ${t-n} 0`,`A ${n} ${n} 0 0 0 ${t} ${n}`,`L ${t} ${e-n}`,`A ${n} ${n} 0 0 0 ${t-n} ${e}`,`L ${i+a} ${e}`,`A ${a} ${a} 0 0 0 ${i-a} ${e}`,`L ${n} ${e}`,`A ${n} ${n} 0 0 0 0 ${e-n}`,`L 0 ${n}`,`A ${n} ${n} 0 0 0 ${n} 0`,"Z"].join(" ")}function Pn(t,e=3){const o=t.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=[];for(const a of o.split(" "))n.length<e?n.push(a):n[n.length-1]=`${n[n.length-1]} ${a}`;return n}function On(t,e){if(t.length===0)return 1;const{availableWidth:o,availableHeight:n,fontSize:a,lineHeight:i,tracking:r}=e;if(a<=0||o<=0)return 1;const l=Math.max(...t.map(h=>h.length)),f=(.6+r)*a,c=t.length*i;return Math.max(.05,Math.min(1,f>0?o/(l*f):1,c>0&&n>0?n/c:1))}var fo="(prefers-reduced-motion: reduce)";function Bo(){return g.useSyncExternalStore(t=>{const e=window.matchMedia(fo);return e.addEventListener("change",t),()=>e.removeEventListener("change",t)},()=>window.matchMedia(fo).matches,()=>!1)}function Dn(t){const[e,o]=g.useState({x:0,y:0}),n=Bo(),a=t>0&&!n;return g.useEffect(()=>{if(!a)return;let i=0,r=0;const l=c=>{if(document.hidden){i=0;return}r||(r=c);const h=(c-r)/1e3*t;o({x:.06*Math.sin(.37*h),y:.045*Math.cos(.23*h)}),i=requestAnimationFrame(l)},f=()=>{document.hidden?i&&(cancelAnimationFrame(i),i=0):i||(i=requestAnimationFrame(l))};return document.addEventListener("visibilitychange",f),document.hidden||(i=requestAnimationFrame(l)),()=>{i&&cancelAnimationFrame(i),document.removeEventListener("visibilitychange",f)}},[a,t]),a?e:{x:0,y:0}}function Wn(t,e){if(typeof document>"u")return"";const o=512,n=Math.max(1,Math.round(o/e)),a=document.createElement("canvas");a.width=o,a.height=n;const i=a.getContext("2d");if(!i)return"";i.fillStyle=t.colorDark,i.fillRect(0,0,o,n);const r=i.createRadialGradient(o*t.centreX,n*t.centreY,0,o*t.centreX,n*t.centreY,Math.max(1,o*t.radius));return r.addColorStop(0,t.colorLight),r.addColorStop(Math.min(.99,Math.max(.01,t.midStop)),t.colorMid),r.addColorStop(1,t.colorDark),i.fillStyle=r,i.fillRect(0,0,o,n),a.toDataURL("image/png")}function po({name:t,presenter:e,event:o,venue:n,dates:a,stubText:i,watermark:r,width:l=Fe,geometry:f=ht,layout:c=ze,texture:h=Ct,gradient:x=Tt,className:y}){const v=l/f.aspect,k=f.perforation*l,F=Bo(),D=Dn(h.engine==="image"?h.speed:0),K=Pn(t),B=On(K,{availableWidth:k-c.padding*l-.03*l,availableHeight:c.footerTop*l-c.nameTop*l-.02*l,fontSize:c.nameSize*l,lineHeight:c.nameLead*l,tracking:c.nameTracking}),R=g.useMemo(()=>h.engine==="image"?Wn(x,f.aspect):"",[h.engine,x,f.aspect]),j={position:"absolute",inset:0,width:l,height:v};return _e.jsxs("div",{className:`relative select-none ${y??""}`,style:{width:l,height:v,clipPath:`path('${Vo(l,v,f)}')`},children:[_e.jsx("div",{className:"absolute inset-0",style:{background:h.colorBack}}),h.engine==="image"&&R?_e.jsx(In,{image:R,colorBack:h.colorBack,colorFront:h.colorFront,colorHighlight:h.colorHighlight,type:h.type,size:h.size,colorSteps:h.colorSteps,originalColors:h.originalColors,scale:h.scale,rotation:h.rotation,offsetX:h.offsetX+D.x,offsetY:h.offsetY+D.y,fit:"cover",style:j}):_e.jsx($o,{colorBack:h.colorBack,colorFront:h.colorFront,shape:h.shape,type:h.type,size:h.size,scale:h.scale,rotation:h.rotation,offsetX:h.offsetX,offsetY:h.offsetY,speed:F?0:h.speed,style:j}),_e.jsx("div",{className:"absolute top-0 bottom-0",style:{left:k,width:Math.max(1,.0022*l),backgroundImage:`repeating-linear-gradient(to bottom, ${c.inkColor}55 0 ${.012*l}px, transparent ${.012*l}px ${.024*l}px)`}}),_e.jsx("div",{className:"pointer-events-none absolute grid place-items-center font-bold tabular-nums",style:{left:k,top:0,width:l-k,height:v,color:c.watermarkColor,opacity:c.watermarkOpacity},children:_e.jsx("span",{style:{writingMode:"vertical-rl",fontSize:c.watermarkSize*l,lineHeight:1,letterSpacing:"-0.04em"},children:r})}),_e.jsxs("div",{className:"absolute inset-0",style:{color:c.inkColor},children:[_e.jsxs("div",{className:"absolute whitespace-pre uppercase",style:{left:c.padding*l,top:c.labelTop*l,fontSize:c.labelSize*l,lineHeight:`${c.labelLead*l}px`,letterSpacing:`${c.labelTracking}em`},children:[e,`
`,o]}),_e.jsx("div",{className:"absolute font-medium",style:{left:c.padding*l,top:c.nameTop*l,fontSize:c.nameSize*l*B,lineHeight:`${c.nameLead*l*B}px`,letterSpacing:`${c.nameTracking}em`},children:K.map((P,ee)=>_e.jsx("div",{children:P},ee))}),_e.jsxs("div",{className:"absolute whitespace-nowrap uppercase",style:{left:c.padding*l,top:c.footerTop*l,fontSize:c.footerSize*l,letterSpacing:`${c.footerTracking}em`},children:[n," · ",a]}),_e.jsx("div",{className:"absolute grid place-items-center font-medium whitespace-nowrap uppercase",style:{left:k,top:0,width:l-k,height:v,fontSize:c.stubSize*l,letterSpacing:`${c.stubTracking}em`,opacity:c.stubOpacity},children:_e.jsx("span",{style:{writingMode:"vertical-rl"},children:i})})]})]})}function Hn({children:t,clipPath:e,maxTilt:o=9,scale:n=1.02,glare:a=.16,className:i}){const r=g.useRef(null),l=g.useRef(null),[f,c]=g.useState(!1),h=g.useCallback(y=>{const v=r.current;if(!v)return;const k=v.getBoundingClientRect(),F=(y.clientX-k.left)/k.width-.5,D=(y.clientY-k.top)/k.height-.5;v.style.transform=`perspective(1200px) rotateX(${-(D*2)*o}deg) rotateY(${F*2*o}deg) scale(${n})`,l.current&&(l.current.style.background=`radial-gradient(38% 55% at ${(F+.5)*100}% ${(D+.5)*100}%, rgba(255,255,255,${a}) 0%, rgba(255,255,255,0) 70%)`)},[o,n,a]),x=g.useCallback(()=>{c(!1),r.current&&(r.current.style.transform="perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)"),l.current&&(l.current.style.background="transparent")},[]);return _e.jsxs("div",{ref:r,onPointerEnter:()=>c(!0),onPointerMove:h,onPointerLeave:x,className:`relative w-fit will-change-transform ${i??""}`,style:{transition:f?"none":"transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",transform:"perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)",transformStyle:"preserve-3d"},children:[t,a>0&&_e.jsx("div",{ref:l,"aria-hidden":!0,className:"pointer-events-none absolute inset-0",style:{clipPath:e,transition:f?"none":"background 420ms ease-out"}})]})}function qn({tilt:t,...e}){const o=e.width??Fe,n=e.geometry??ht;return t===!1?_e.jsx(po,{...e}):_e.jsx(Hn,{clipPath:`path('${Vo(o,o/n.aspect,n)}')`,...t,children:_e.jsx(po,{...e})})}const jn='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Helvetica Neue", Arial, sans-serif',se=t=>`calc(var(--bc-u, 1px) * ${t})`;function Be(t,e){const o=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((t||"").trim());if(!o)return e;let n=o[1];n.length===3&&(n=n[0]+n[0]+n[1]+n[1]+n[2]+n[2]);const a=parseInt(n,16);return[(a>>16&255)/255,(a>>8&255)/255,(a&255)/255]}const $e=(t,e)=>`rgba(${Math.round(t[0]*255)}, ${Math.round(t[1]*255)}, ${Math.round(t[2]*255)}, ${e})`,bt=(t,e,o)=>Math.min(o,Math.max(e,t)),kt=(t,e,o)=>{const n=bt((o-t)/(e-t),0,1);return n*n*(3-2*n)},Xn="attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }",Yn=`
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
}`;function Gn({children:t,after:e,label:o="Hold to burn",holdMs:n=1600,burnMs:a=4e3,restoreMs:i=2400,burned:r,defaultBurned:l=!1,onBurnedChange:f,onConfirm:c,onCancel:h,onAfterAction:x,colors:y=["#6e0f14","#ee4136","#ff9a2e","#fffaf2"],glow:v="#5a3df2",background:k="#ffffff",afterBackground:F="#050507",font:D=jn,disabled:K=!1,demo:B=!1,className:R,style:j}){const P=g.useRef(null),ee=g.useRef(null),ce=g.useRef(null),fe=g.useRef(null),z=g.useRef(null),U=g.useRef(null),q=r!==void 0?r:l,[W,ve]=g.useState(q?"after":"before"),[m,w]=g.useState(!1),[S,oe]=g.useState(!1),[Y,M]=g.useState(""),Te=g.useId(),Ve=g.useRef({phase:q?"burned":"idle",c:0,p:q?1:0,hold:!1,demoHold:!1,demoT:0,since:1e9,ox:0,oy:0,w:0,h:0,t0:0,last:0,raf:0,lastTouch:-1e9,seed:3.7}),be=g.useRef({holdMs:n,burnMs:a,restoreMs:i,onBurnedChange:f,onConfirm:c,onCancel:h,colors:y,glow:v,background:k,afterBackground:F,demo:B,disabled:K,controlled:r!==void 0});be.current={holdMs:n,burnMs:a,restoreMs:i,onBurnedChange:f,onConfirm:c,onCancel:h,colors:y,glow:v,background:k,afterBackground:F,demo:B,disabled:K,controlled:r!==void 0};const Ee=g.useRef({kick(){},burn(){},restore(){}});g.useEffect(()=>{if(typeof window>"u"||!window.matchMedia)return;const O=window.matchMedia("(prefers-reduced-motion: reduce)"),J=()=>w(O.matches);return J(),O.addEventListener?.("change",J),()=>O.removeEventListener?.("change",J)},[]),g.useEffect(()=>{const O=P.current,J=fe.current;if(!O)return;const p=Ve.current;let et=!1,Xe=!0,We=!1,L=null,ye=null,ne={},Ce=1;if(J&&!m){try{if(window.__burnConfirm2d||(L=J.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,powerPreference:"low-power"})),L){const b=(ae,N)=>{const re=L.createShader(ae);return L.shaderSource(re,N),L.compileShader(re),re},$=L.createProgram();if(L.attachShader($,b(L.VERTEX_SHADER,Xn)),L.attachShader($,b(L.FRAGMENT_SHADER,Yn)),L.linkProgram($),!L.getProgramParameter($,L.LINK_STATUS))L=null;else{L.useProgram($);const ae=L.createBuffer();L.bindBuffer(L.ARRAY_BUFFER,ae),L.bufferData(L.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),L.STATIC_DRAW);const N=L.getAttribLocation($,"p");L.enableVertexAttribArray(N),L.vertexAttribPointer(N,2,L.FLOAT,!1,0,0);for(const re of["u_res","u_org","u_s","u_t","u_r","u_heat","u_mode","u_fl","u_smoke","u_stars","u_seed","u_c0","u_c1","u_c2","u_c3","u_glow","u_dark","u_paper"])ne[re]=L.getUniformLocation($,re)}}}catch{L=null}if(!L)try{ye=J.getContext("2d")}catch{ye=null}oe(!L&&!ye)}else oe(!0);const Q=!!(L||ye),we=b=>{b.preventDefault(),We=!0},Se=()=>{We=!1,Ee.current.kick()};J?.addEventListener("webglcontextlost",we),J?.addEventListener("webglcontextrestored",Se);const Ne=()=>{const b=O.getBoundingClientRect();p.w=b.width,p.h=b.height;const $=bt(Math.min(b.width,b.height)/600,1,1.6);O.style.setProperty("--bc-u",`${$}px`);const ae=z.current;if(ae){const N=ae.getBoundingClientRect();N.width&&(p.ox=N.left-b.left+N.width/2,p.oy=N.top-b.top+N.height/2)}else p.ox=b.width/2,p.oy=b.height*.56;if(J&&Q){Ce=Math.min(window.devicePixelRatio||1,2);const N=Math.sqrt(22e5/Math.max(1,b.width*b.height));Ce=Math.max(.75,Math.min(Ce,N));const re=Math.max(1,Math.round(b.width*Ce)),Z=Math.max(1,Math.round(b.height*Ce));(J.width!==re||J.height!==Z)&&(J.width=re,J.height=Z)}};Ne();const De=typeof ResizeObserver<"u"?new ResizeObserver(()=>{Ne(),Ee.current.kick()}):null;De?.observe(O);const mt=b=>{let $=0;for(const[re,Z]of[[0,0],[p.w,0],[0,p.h],[p.w,p.h]])$=Math.max($,Math.hypot((re-p.ox)/b*.86,(Z-p.oy)/b));const ae=$*1.12+.05,N=p.p;return p.phase==="burning"?ae*(.11*(1-Math.pow(1-Math.min(1,N/.12),2))+.6*N+.29*Math.pow(N,8)):p.phase==="restoring"?ae*(.65*N+.35*Math.pow(N,10)):p.phase==="burned"?ae:0},He=b=>{const $=be.current,ae=Be($.colors[0],[.43,.06,.08]),N=Be($.colors[1],[.93,.25,.21]),re=Be($.colors[2],[1,.6,.18]),Z=Be($.glow,[.35,.24,.95]),xe=U.current,Oe=z.current,d=ce.current,s=ee.current,V=p.phase==="idle"?bt(1-p.since/950,0,1):0;if(xe&&Oe){const H=p.phase==="idle"?Math.max(p.c,0):1,te=V>0?0:(1-H)*100;xe.style.clipPath=`inset(0 ${te.toFixed(2)}% 0 0)`,xe.style.opacity=V>0?String(Math.min(1,V*1.6)):H>.001?"1":"0";const me=V>0?1:H;xe.style.background=V>0?`linear-gradient(90deg, ${$e(N,1)}, ${$e(re,1)} 60%, ${$e([1,.84,.35],1)})`:`linear-gradient(90deg, ${$e(ae,1)} 0%, ${$e(N,1)} ${(me*52).toFixed(1)}%, ${$e(re,1)} ${(me*93).toFixed(1)}%, ${$e([1,.84,.35],1)} ${(me*99.5).toFixed(1)}%)`;const de=p.phase==="idle"?Math.max(kt(.3,1,p.c),V*.8):0;Oe.style.boxShadow=de>.01?`0 0 ${(4+16*de).toFixed(1)}px ${$e(re,.55*de)}, 0 0 ${(10+30*de).toFixed(1)}px ${$e(Z,.35*de)}`:"none";const pe=p.hold||p.demoHold?1:0,he=m?0:p.c*p.c*.9*pe,Re=Math.sin(b*.09)*he,qe=Math.cos(b*.13)*he;Oe.style.transform=`translate(${Re.toFixed(2)}px, ${qe.toFixed(2)}px) scale(${(1-.035*pe).toFixed(3)})`}if(d&&s){const H=Math.max(1,Math.min(p.w,p.h));if(m||!Q){const te=p.phase==="burned"||p.phase==="burning"?1:0;d.style.opacity=String(te),d.style.visibility="visible",d.style.background=$.afterBackground,d.style.webkitMaskImage=d.style.maskImage="none",s.style.visibility="visible"}else if(d.style.opacity="1",d.style.background="transparent",p.phase==="idle")d.style.visibility="hidden",s.style.visibility="visible";else if(p.phase==="burned")d.style.visibility="visible",d.style.webkitMaskImage=d.style.maskImage="none",s.style.visibility="hidden";else{const te=mt(H)*H,me=`radial-gradient(ellipse ${(te/.86*.78).toFixed(1)}px ${(te*.76).toFixed(1)}px at ${p.ox.toFixed(1)}px ${p.oy.toFixed(1)}px, #000 84%, transparent 100%)`;d.style.visibility="visible",s.style.visibility="visible",d.style.webkitMaskImage=d.style.maskImage=me}}},lt=b=>{if(!J||!Q||We)return;const $=be.current,ae=Math.max(1,Math.min(p.w,p.h)),N=mt(ae),re=p.phase==="idle"?Math.max(kt(.6,1,p.c),Math.pow(bt(1-p.since/700,0,1),2)*.55):1,Z=p.phase==="restoring"?kt(.05,.6,1-p.p):p.phase==="idle"?Math.pow(bt(1-p.since/2600,0,1),1.5):0,xe=p.phase==="burning"?1-kt(.86,1,p.p):p.phase==="restoring"?kt(0,.08,1-p.p):0,Oe=p.phase==="idle"&&re<=0&&Z<=0;if(L){if(L.viewport(0,0,J.width,J.height),Oe){p.t0=b,L.clearColor(0,0,0,0),L.clear(L.COLOR_BUFFER_BIT);return}const d=(s,V)=>L.uniform3f(ne[s],V[0],V[1],V[2]);L.uniform2f(ne.u_res,J.width,J.height),L.uniform2f(ne.u_org,p.ox*Ce,p.oy*Ce),L.uniform1f(ne.u_s,ae*Ce),L.uniform1f(ne.u_t,(b-p.t0)%6e5/1e3+4),L.uniform1f(ne.u_r,N),L.uniform1f(ne.u_heat,re),L.uniform1f(ne.u_mode,p.phase==="restoring"?1:0),L.uniform1f(ne.u_fl,xe),L.uniform1f(ne.u_smoke,Z),L.uniform1f(ne.u_stars,p.phase==="burned"?.35:1),L.uniform1f(ne.u_seed,p.seed),d("u_c0",Be($.colors[0],[.43,.06,.08])),d("u_c1",Be($.colors[1],[.93,.25,.21])),d("u_c2",Be($.colors[2],[1,.6,.18])),d("u_c3",Be($.colors[3],[1,.96,.92])),d("u_glow",Be($.glow,[.35,.24,.95])),d("u_dark",Be($.afterBackground,[.02,.02,.03])),d("u_paper",Be($.background,[1,1,1])),L.drawArrays(L.TRIANGLE_STRIP,0,4)}else if(ye){const d=ye;if(d.setTransform(Ce,0,0,Ce,0,0),d.clearRect(0,0,p.w,p.h),Oe)return;const s=N*ae,V=de=>1+.1*Math.sin(de*3+p.seed)+.055*Math.sin(de*5+1.3+b*5e-4)+.03*Math.sin(de*9+2.1-b*8e-4),H=de=>{d.beginPath();for(let pe=0;pe<=200;pe++){const he=pe/200*Math.PI*2,Re=s*V(he)*de,qe=p.ox+Math.cos(he)*Re/.86,Ye=p.oy+Math.sin(he)*Re;pe?d.lineTo(qe,Ye):d.moveTo(qe,Ye)}d.closePath()};if(s<2){const de=10+60*re,pe=d.createRadialGradient(p.ox,p.oy,0,p.ox,p.oy,de);pe.addColorStop(0,$e(Be($.colors[3],[1,.96,.92]),re)),pe.addColorStop(.6,$e(Be($.colors[2],[1,.6,.18]),.35*re)),pe.addColorStop(1,$e(Be($.colors[2],[1,.6,.18]),0)),d.fillStyle=pe,d.fillRect(p.ox-de,p.oy-de,de*2,de*2);return}d.lineJoin="round";const te=Be($.colors[3],[1,.98,.95]),me=Be($.glow,[.35,.24,.95]);H(1),d.shadowColor=$e(te,1),d.shadowBlur=34,d.fillStyle=$e(te,1),d.fill(),d.fill(),d.shadowBlur=0,H(.985),d.fillStyle=$.afterBackground,d.fill(),d.save(),H(.985),d.clip(),H(.985),d.shadowColor=$e(me,1),d.shadowBlur=30,d.strokeStyle=$e(me,.9),d.lineWidth=10,d.stroke(),d.shadowColor=$e(Be($.colors[1],[.93,.25,.21]),1),d.shadowBlur=10,d.strokeStyle=$e(te,1),d.lineWidth=4,d.stroke(),d.restore(),d.shadowBlur=0}},tt=b=>{p.phase=b,ve(b==="idle"?"before":b==="burned"?"after":"moving")},ut=()=>{Ne(),p.c=1,p.p=0,p.hold=!1,p.demoHold=!1,p.demoT=0,tt("burning")},gt=()=>{Ne(),p.phase==="burned"&&(p.p=1),p.demoT=0,tt("restoring")},xt=b=>{const $=be.current,ae=$.demo&&!m&&p.last-p.lastTouch>3e3;ae||(p.demoHold=!1);let N=b,re=0;for(p.since+=b;N>0&&re++<8;)if(p.phase==="idle")if(p.hold||p.demoHold){const Z=(1-p.c)*$.holdMs;if(N>=Z){N-=Z;const xe=p.hold;ut(),xe&&($.onConfirm?.(),$.onBurnedChange?.(!0));continue}p.c+=N/$.holdMs,N=0}else if(ae&&p.c<=0){const Z=2700-p.demoT;if(N>=Z){N-=Z,p.demoT=0,Ne(),p.demoHold=!0;continue}p.demoT+=N,N=0}else p.c=Math.max(0,p.c-N/420),N=0;else if(p.phase==="burning"){const Z=m||!Q?260:$.burnMs,xe=(1-p.p)*Z;if(N>=xe){N-=xe,p.p=1,tt("burned");continue}p.p+=N/Z,N=0}else if(p.phase==="burned"){if(ae){const Z=900-p.demoT;if(N>=Z){N-=Z,gt();continue}p.demoT+=N}N=0}else{const Z=m||!Q?260:$.restoreMs,xe=p.p*Z;if(N>=xe){N-=xe,p.p=0,p.c=0,p.since=m||!Q?1e9:N,p.demoT=0,tt("idle");continue}p.p-=N/Z,N=0}},T=()=>{const b=be.current;return p.phase==="burning"||p.phase==="restoring"?!0:p.phase==="burned"?Q||b.demo:p.hold||p.demoHold||p.c>0||p.since<2700||b.demo&&!m},_=b=>{if(p.raf=0,et)return;const $=p.last?bt(b-p.last,0,100):0;p.last=b,xt($),He(b),lt(b),Xe&&!document.hidden&&T()?p.raf=requestAnimationFrame(_):p.last=0},X=()=>{!p.raf&&!et&&(p.raf=requestAnimationFrame(_))};Ee.current={kick:X,burn:()=>{if(p.phase==="idle"||p.phase==="restoring"){const b=p.phase==="restoring"?p.p:0;ut(),p.p=b,X()}},restore:()=>{(p.phase==="burned"||p.phase==="burning")&&(gt(),X())}};const G=typeof IntersectionObserver<"u"?new IntersectionObserver(b=>{Xe=b[0]?.isIntersecting??!0,Xe&&X()}):null;G?.observe(O);const ie=()=>{document.hidden||X()};return document.addEventListener("visibilitychange",ie),He(0),lt(0),X(),()=>{et=!0,p.raf&&cancelAnimationFrame(p.raf),p.raf=0,p.last=0,De?.disconnect(),G?.disconnect(),document.removeEventListener("visibilitychange",ie),J?.removeEventListener("webglcontextlost",we),J?.removeEventListener("webglcontextrestored",Se)}},[m]),g.useEffect(()=>{r!==void 0&&(r?Ee.current.burn():Ee.current.restore())},[r]),g.useEffect(()=>{Ee.current.kick()},[B,y,v,k,F]),g.useEffect(()=>{const O=ee.current,J=ce.current;O&&(W==="before"?O.removeAttribute("inert"):O.setAttribute("inert","")),J&&(W==="after"?J.removeAttribute("inert"):J.setAttribute("inert",""))},[W]);const Me=()=>{Ve.current.lastTouch=Ve.current.last||performance.now(),Ve.current.demoHold=!1},Pe=()=>{if(K)return;const O=Ve.current;Me(),O.phase==="idle"&&(O.hold=!0,Ee.current.kick())},Le=()=>{const O=Ve.current;O.hold&&(O.hold=!1,O.phase==="idle"&&O.c>.02&&O.c<1&&h?.(),Ee.current.kick())},ke=()=>{Me(),r===void 0&&Ee.current.restore(),f?.(!1)},Je="#6f6f76",C=A(Bt,{children:[u("div",{style:{fontSize:se(11),lineHeight:1.3,color:Je,letterSpacing:"0.01em"},children:"Project, Harbor Notes"}),u("div",{role:"heading","aria-level":2,style:{fontSize:se(24),lineHeight:1.2,fontWeight:650,color:"#111113",letterSpacing:"-0.02em",marginTop:se(7)},children:"Burn this project?"}),u("div",{style:{fontSize:se(12),lineHeight:1.35,color:Je,marginTop:se(7)},children:"Every page, draft and share link goes up in smoke."})]}),le=A("form",{onSubmit:O=>{O.preventDefault(),x?.(Y)},style:{display:"flex",flexDirection:"column",alignItems:"center",width:se(240),maxWidth:"100%",margin:0},children:[u("div",{role:"heading","aria-level":2,style:{fontSize:se(26),lineHeight:1.2,fontWeight:600,color:"#ffffff",letterSpacing:"-0.02em"},children:"All clear"}),u("div",{style:{fontSize:se(12),lineHeight:1.35,color:"#8e8e96",marginTop:se(6)},children:"Nothing left but ash."}),u("input",{className:"ls-bc-field",value:Y,onChange:O=>M(O.target.value),placeholder:"Name the next one","aria-label":"Name of the next project",style:{marginTop:se(22),width:"100%",height:se(31),boxSizing:"border-box",borderRadius:se(10),border:"1px solid #232327",background:"#19191c",color:"#f2f2f4",font:"inherit",fontSize:se(12),textAlign:"center",padding:`0 ${se(12)}`}}),u("button",{type:"submit",className:"ls-bc-go",style:{marginTop:se(8),width:"100%",height:se(33),borderRadius:se(999),border:0,background:"#ffffff",color:"#111113",font:"inherit",fontSize:se(11.5),fontWeight:600,cursor:"pointer"},children:"Start fresh"}),u("button",{type:"button",className:"ls-bc-link",onClick:ke,style:{marginTop:se(14),border:0,background:"transparent",color:"#8e8e96",font:"inherit",fontSize:se(11),cursor:"pointer",padding:`${se(4)} ${se(8)}`,borderRadius:se(6)},children:"Undo and restore"})]}),I={position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center",padding:se(20),boxSizing:"border-box"};return A("div",{ref:P,className:R,onPointerDown:Me,onKeyDown:Me,style:{position:"relative",width:"100%",height:"100%",minHeight:360,overflow:"hidden",background:k,fontFamily:D,WebkitFontSmoothing:"antialiased",isolation:"isolate",...j},children:[u("style",{children:`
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
      `}),A("div",{ref:ee,style:{...I,zIndex:1,background:k},children:[t??C,A("button",{ref:z,type:"button",className:"ls-bc-hold",disabled:K,"aria-describedby":Te,onPointerDown:O=>{if(O.button===0){try{O.currentTarget.setPointerCapture(O.pointerId)}catch{}Pe()}},onPointerUp:Le,onPointerCancel:Le,onLostPointerCapture:Le,onContextMenu:O=>O.preventDefault(),onKeyDown:O=>{(O.key===" "||O.key==="Enter")&&!O.repeat?(O.preventDefault(),Pe()):(O.key===" "||O.key==="Enter")&&O.preventDefault()},onKeyUp:O=>{(O.key===" "||O.key==="Enter")&&Le()},onBlur:Le,style:{position:"relative",marginTop:se(18),minWidth:se(126),height:se(33),padding:`0 ${se(22)}`,borderRadius:se(999),border:0,background:"#18181b",color:"#ffffff",font:"inherit",fontSize:se(11.5),fontWeight:600,letterSpacing:"0.005em",cursor:"pointer",overflow:"hidden",flex:"none"},children:[u("span",{style:{position:"relative"},children:o}),u("span",{ref:U,"aria-hidden":"true",style:{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",color:"#2a0705",clipPath:"inset(0 100% 0 0)",opacity:0,borderRadius:"inherit"},children:o})]}),A("span",{id:Te,style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:["Press and hold for ",Math.round(n/100)/10," seconds to confirm. Release early to cancel."]})]}),u("canvas",{ref:fe,"aria-hidden":"true",style:{position:"absolute",inset:0,width:"100%",height:"100%",zIndex:2,pointerEvents:"none",display:m||S?"none":"block"}}),S&&!m&&u("div",{"aria-hidden":"true","data-webgl-fallback":"true",style:{position:"absolute",inset:0,zIndex:2,pointerEvents:"none",background:`radial-gradient(circle at 50% 62%, ${v}33 0%, ${y[1]}22 38%, transparent 72%)`,opacity:W==="before"?.55:.85,transition:"opacity 260ms ease"}}),u("div",{ref:ce,className:m||S?"ls-bc-fade":void 0,style:{...I,zIndex:3,color:"#ffffff",pointerEvents:W==="after"?"auto":"none",visibility:q?"visible":"hidden",background:m||S?F:"transparent",opacity:(m||S)&&W==="before"?0:1},children:e??le}),u("span",{"aria-live":"polite",style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:W==="after"?"Confirmed.":""})]})}const ho={stiffness:220,damping:24,mass:.6},Kn=2400,Zn=8,Qn=.78,Jn=.17,Ie=(t,e,o)=>Math.min(o,Math.max(e,t)),er=t=>t*Math.PI/180,tr=t=>Math.atan2(Math.sin(t),Math.cos(t)),or=t=>{let e=t|0;return()=>{e=e+1831565813|0;let o=Math.imul(e^e>>>15,1|e);return o=o+Math.imul(o^o>>>7,61|o)^o,((o^o>>>14)>>>0)/4294967296}},ge=t=>t.toFixed(2),nr=(t,e,o,n,a,i,r,l,f)=>{const c=f?e:t,h=f?t:e,x=c-o,y=i/2,v=Math.max(1,Math.round(a)),k=h-2*r,F=Math.max(2,(k-v*i)/(v+1)),D=or(v*7919+Math.round(h)),K=(U,q)=>f?{x:q,y:U}:{x:U,y:q},B=(U,q)=>f?`${ge(q)},${ge(U)}`:`${ge(U)},${ge(q)}`,R=(U,q,W,ve)=>`A${ge(U)},${ge(U)} 0 0 ${f?1-q:q} ${B(W,ve)}`,j=[];for(let U=0;U<=v;U+=1){const q=r+U*(F+i),W=q+F,ve=Math.max(2,Math.round(F/2.2)),m=[];for(let w=1;w<ve;w+=1)m.push([x+(D()-.5)*2*l,q+F*w/ve]);j.push({y0:q,y1:W,mid:(q+W)/2,pts:m,...K(x,(q+W)/2)})}let P=`M${B(n,0)}L${B(x-r,0)}${R(r,0,x,r)}`;j.forEach((U,q)=>{U.pts.forEach(W=>{P+=`L${B(W[0],W[1])}`}),P+=`L${B(x,U.y1)}`,q<v&&(P+=R(y,0,x,U.y1+i))}),P+=`${R(r,0,x-r,h)}L${B(n,h)}${R(n,1,0,h-n)}L${B(0,n)}${R(n,1,n,0)}Z`;let ee=`M${B(x+r,0)}L${B(c-n,0)}${R(n,1,c,n)}L${B(c,h-n)}${R(n,1,c-n,h)}L${B(x+r,h)}${R(r,0,x,h-r)}`;for(let U=v;U>=0;U-=1){const q=j[U];for(let W=q.pts.length-1;W>=0;W-=1)ee+=`L${B(q.pts[W][0],q.pts[W][1])}`;ee+=`L${B(x,q.y0)}`,U>0&&(ee+=R(y,0,x,q.y0-i))}ee+=`${R(r,0,x+r,0)}Z`;const ce=[{...K(x,r),v:r},{...K(x,h-r),v:h-r}],fe=`M${B(x,h-r)}${R(r,0,x-r,h)}L${B(n,h)}${R(n,1,0,h-n)}L${B(0,n)}${R(n,1,n,0)}L${B(x-r,0)}${R(r,0,x,r)}`,z=`M${B(x,r)}${R(r,0,x+r,0)}L${B(c-n,0)}${R(n,1,c,n)}L${B(c,h-n)}${R(n,1,c-n,h)}L${B(x+r,h)}${R(r,0,x,h-r)}`;return{vertical:f,cross:h,body:P,stub:ee,bridges:j,ends:ce,bodyOutline:fe,stubOutline:z}};function rr({children:t=null,stub:e=null,image:o="",imageAlt:n="",scrim:a=!0,imageRadius:i=8,orientation:r="horizontal",torn:l,defaultTorn:f=!1,onTear:c,onDragStateChange:h,width:x=460,height:y=250,stubSize:v=150,radius:k=16,holes:F=12,holeSize:D=6,notch:K=3,roughness:B=0,tearAngle:R=30,stretch:j=30,resistance:P=.45,rotate:ee=4,tilt:ce=!0,tiltMax:fe=9,tiltReach:z=260,parallax:U=6,perspective:q=1e3,background:W="#1c1c1e",color:ve="#f5f5f5",border:m=!0,borderColor:w="",borderWidth:S=1,stubBackground:oe="",fibreColor:Y="",bodyBackgroundLayer:M=null,stubBackgroundLayer:Te=null,recenter:Ve=!0,disabled:be=!1,ariaLabel:Ee="Tear off the stub",className:Me=""}){const Pe=!!Wt(),Le=l!==void 0,[ke,Je]=g.useState(f),C=Le?!!l:ke,[le,I]=g.useState(!1),[O,J]=g.useState(C),[p,et]=g.useState(1),Xe=g.useRef(null),We=g.useRef(null),L=g.useRef(null),ye=g.useRef(null),ne=g.useRef([]),Ce=r==="vertical",Q=g.useMemo(()=>nr(x,y,v,k,F,D,K,B,Ce),[x,y,v,k,F,D,K,B,Ce]),we=g.useRef({geo:Q,tearAngle:R,stretch:j,resistance:P,height:y,notch:K,reduce:Pe,onTear:c,controlled:Le});we.current={geo:Q,tearAngle:R,stretch:j,resistance:P,height:y,notch:K,reduce:Pe,onTear:c,controlled:Le};const Se=g.useRef({raf:0,last:0,phase:"idle",id:null,sign:1,hinge:{x:0,y:0},hingeV:0,grab:{x:0,y:0},start:{x:0,y:0},point:{x:0,y:0},a0:0,theta:0,thetaV:0,sx:0,sy:0,vx:0,vy:0,spin:0,pvx:0,pvy:0,pt:0,fade:1,age:0,bx:0,bv:0,snapped:[],snapAt:[],span:[]}),Ne=eo(0,ho),De=eo(0,ho),mt=zt`perspective(${q}px) rotate(${ee}deg) rotateX(${Ne}deg) rotateY(${De}deg)`,He=fe>0?U/fe:0,lt=At(De,d=>-d*He),tt=At(Ne,d=>d*He),ut=zt`translate(${lt}px, ${tt}px)`,gt=At(De,d=>d*He*.22),xt=At(Ne,d=>-d*He*.22),T=zt`translate(${gt}px, ${xt}px)`;g.useLayoutEffect(()=>{const d=Xe.current;if(!d)return;const s=()=>et(Math.min(1,d.clientWidth/x)||1);s();const V=new ResizeObserver(s);return V.observe(d),()=>V.disconnect()},[x]);const _=d=>{const s=Se.current,V=we.current,H=ye.current,te=L.current;H&&(H.style.transform=`translate(${s.sx.toFixed(2)}px, ${s.sy.toFixed(2)}px) rotate(${(s.theta*s.sign*180/Math.PI).toFixed(3)}deg)`,H.style.opacity=s.fade.toFixed(3));const me=V.geo.vertical;te&&(te.style.transform=`translate${me?"Y":"X"}(${s.bx.toFixed(2)}px)`);const de=Math.cos(s.theta*s.sign),pe=Math.sin(s.theta*s.sign),he=me?1.6:0,Re=me?0:1.6;let qe=!1;return V.geo.bridges.forEach((Ye,Ge)=>{const ot=Ye.x-s.hinge.x,St=Ye.y-s.hinge.y,ct=s.hinge.x+ot*de-St*pe+s.sx,ft=s.hinge.y+ot*pe+St*de+s.sy,nt=Ye.x+(me?0:s.bx),rt=Ye.y+(me?s.bx:0),dt=ct-nt,Ke=ft-rt,je=Math.hypot(dt,Ke),Ze=ne.current[Ge*2],it=ne.current[Ge*2+1];if(!Ze||!it)return;const qt=s.phase!=="idle"&&!V.reduce;if(!s.snapped[Ge]){if(!qt||je<.35){Ze.style.opacity="0",it.style.opacity="0";return}const Uo=Ie(je/V.stretch,0,1),Yt=je*.18,Gt=(1.7-1.15*Uo).toFixed(2),Kt=(me?Yt:0)+dt/2,Zt=(me?0:Yt)+Ke/2;Ze.setAttribute("d",`M${ge(nt-he)},${ge(rt-Re)}Q${ge(nt-he+Kt)},${ge(rt-Re+Zt)} ${ge(ct-he)},${ge(ft-Re)}`),it.setAttribute("d",`M${ge(nt+he)},${ge(rt+Re)}Q${ge(nt+he+dt-Kt)},${ge(rt+Re+Ke-Zt)} ${ge(ct+he)},${ge(ft+Re)}`),Ze.style.strokeWidth=Gt,it.style.strokeWidth=Gt,Ze.style.opacity="1",it.style.opacity="1",s.span[Ge]=je;return}const Ut=(d-s.snapAt[Ge])/1e3/Jn;if(!qt||Ut>=1||!s.snapAt[Ge]){Ze.style.opacity="0",it.style.opacity="0";return}qe=!0;const Ft=(1-Ut)*(1-Ut),Rt=(s.span[Ge]||V.stretch)*.5*Ft,jt=je>.01?dt/je:1,Xt=je>.01?Ke/je:0;Ze.setAttribute("d",`M${ge(nt)},${ge(rt)}L${ge(nt+jt*Rt)},${ge(rt+Xt*Rt)}`),it.setAttribute("d",`M${ge(ct)},${ge(ft)}L${ge(ct-jt*Rt)},${ge(ft-Xt*Rt)}`),Ze.style.strokeWidth="0.9",it.style.strokeWidth="0.9",Ze.style.opacity=Ft.toFixed(2),it.style.opacity=Ft.toFixed(2)}),qe},X=()=>{const d=we.current;ye.current&&(ye.current.style.visibility="hidden"),d.controlled||Je(!0),d.onTear?.()},G=d=>{const s=Se.current,V=we.current,H=Ie((d-s.last)/1e3,.001,.034);s.last=d;const te=er(V.tearAngle);if(s.phase==="held"){const pe=V.geo.bridges.length;let he=0;for(let Ke=0;Ke<pe;Ke+=1)s.snapped[Ke]||(he+=1);const Re=pe?he/pe:0,qe=.92*(1-Ie(V.resistance,0,.95)*Re),Ye=Math.atan2(s.point.y-s.hinge.y,s.point.x-s.hinge.x),Ge=Ie(tr(Ye-s.a0)*s.sign*qe,0,te+.1);s.theta+=(Ge-s.theta)*(1-Math.exp(-H/.035));const ot=V.geo.vertical,St=Ie(((ot?s.point.y-s.start.y:s.point.x-s.start.x)||0)*.05,-2,4),ct=Ie(((ot?s.point.x-s.start.x:s.point.y-s.start.y)||0)*.05,-3,3),ft=ot?ct:St,nt=ot?St:ct;s.sx+=(ft-s.sx)*(1-Math.exp(-H/.05)),s.sy+=(nt-s.sy)*(1-Math.exp(-H/.05));const rt=Math.hypot(s.sx,s.sy);let dt=0;V.geo.bridges.forEach((Ke,je)=>{if(s.snapped[je])return;2*Math.abs(Ke.mid-s.hingeV)*Math.sin(s.theta/2)+rt>V.stretch||s.theta>=te?(s.snapped[je]=!0,s.snapAt[je]=d,s.bv-=560/V.geo.bridges.length):dt+=1}),dt===0&&(s.phase="free",s.bv-=150)}else if(s.phase==="free"){const pe=Math.cos(s.theta*s.sign),he=Math.sin(s.theta*s.sign),Re=s.grab.x-s.hinge.x,qe=s.grab.y-s.hinge.y,Ye=s.point.x-s.hinge.x-(Re*pe-qe*he),Ge=s.point.y-s.hinge.y-(Re*he+qe*pe);s.sx+=(Ye-s.sx)*(1-Math.exp(-H/.045)),s.sy+=(Ge-s.sy)*(1-Math.exp(-H/.045));const ot=te*.55+Ie(s.pvx*9e-4*s.sign,-.3,.3);s.theta+=(ot-s.theta)*(1-Math.exp(-H/.12))}else s.phase==="drop"?(s.age+=H,s.vy+=Kn*H,s.sx+=s.vx*H,s.sy+=s.vy*H,s.theta+=s.spin*H,s.age>.16&&(s.fade=Ie(1-(s.age-.16)/.42,0,1)),s.fade<=0&&(s.phase="idle",X())):s.phase==="return"&&(s.thetaV+=(-300*s.theta-24*s.thetaV)*H,s.theta+=s.thetaV*H,s.sx+=(0-s.sx)*(1-Math.exp(-H/.07)),s.sy+=(0-s.sy)*(1-Math.exp(-H/.07)),Math.abs(s.theta)<8e-4&&Math.abs(s.thetaV)<.01&&Math.hypot(s.sx,s.sy)<.05&&(s.theta=0,s.thetaV=0,s.sx=0,s.sy=0,s.snapped=[],s.snapAt=[],s.span=[],s.phase="idle"));s.bv+=(-520*s.bx-30*s.bv)*H,s.bx+=s.bv*H;const me=_(d),de=Math.abs(s.bx)>.02||Math.abs(s.bv)>.5;s.phase!=="idle"||de||me?s.raf=requestAnimationFrame(G):(s.bx=0,s.bv=0,_(d),s.raf=0)},ie=()=>{const d=Se.current;d.raf||(d.last=performance.now(),d.raf=requestAnimationFrame(G))},b=()=>{const d=Se.current;cancelAnimationFrame(d.raf),Object.assign(d,{raf:0,phase:"idle",id:null,theta:0,thetaV:0,sx:0,sy:0,fade:1,age:0,bx:0,bv:0}),d.snapped=[],d.snapAt=[],d.span=[],ye.current&&(ye.current.style.visibility=""),_(performance.now())};g.useEffect(()=>{if(C){Se.current.phase==="idle"&&ye.current&&(ye.current.style.visibility="hidden");return}J(!1),b()},[C]),g.useEffect(()=>{b()},[Q]),g.useEffect(()=>{const d=Se.current;return()=>cancelAnimationFrame(d.raf)},[]);const $=d=>{const s=We.current?.getBoundingClientRect();if(!s)return{x:0,y:0};const V=s.width/x||1;return{x:(d.clientX-s.left)/V,y:(d.clientY-s.top)/V}},ae=()=>{const d=Se.current;cancelAnimationFrame(d.raf),d.raf=0,d.phase="idle",J(!0),X()},N=d=>{const s=Se.current;if(be||C||d.button!==0||s.id!==null||s.phase==="drop")return;try{d.currentTarget.setPointerCapture(d.pointerId)}catch{}s.phase==="return"&&s.snapped.some(Boolean)&&b();const V=$(d);if(s.id=d.pointerId,s.start=V,s.point=V,s.pt=performance.now(),s.pvx=0,s.pvy=0,s.theta<.01){const pe=(Q.vertical?V.x:V.y)<Q.cross/2,he=Q.ends[pe?1:0];s.sign=(pe?1:-1)*(Q.vertical?-1:1),s.hinge={x:he.x,y:he.y},s.hingeV=he.v,ye.current&&(ye.current.style.transformOrigin=`${s.hinge.x}px ${s.hinge.y}px`)}const H=Math.cos(-s.theta*s.sign),te=Math.sin(-s.theta*s.sign),me=V.x-s.sx-s.hinge.x,de=V.y-s.sy-s.hinge.y;s.grab={x:s.hinge.x+me*H-de*te,y:s.hinge.y+me*te+de*H},s.a0=Math.atan2(s.grab.y-s.hinge.y,s.grab.x-s.hinge.x)-s.theta*s.sign/.92,s.phase="held",s.thetaV=0,Ne.set(0),De.set(0),I(!0),h?.(!0,.15),we.current.reduce||ie()},re=d=>{const s=Se.current;if(s.id!==d.pointerId)return;const V=$(d),H=performance.now(),te=Math.max(.004,(H-s.pt)/1e3);s.pvx+=((V.x-s.point.x)/te-s.pvx)*.35,s.pvy+=((V.y-s.point.y)/te-s.pvy)*.35,s.pt=H,s.point=V;const me=Ie(Math.hypot(s.pvx,s.pvy)/900,0,1);h?.(!0,me)},Z=d=>{const s=Se.current;if(s.id===d.pointerId){s.id=null;try{d.currentTarget.hasPointerCapture(d.pointerId)&&d.currentTarget.releasePointerCapture(d.pointerId)}catch{}if(I(!1),h?.(!1,0),we.current.reduce){d.type==="pointerup"&&Math.hypot(s.point.x-s.start.x,s.point.y-s.start.y)>28?ae():b();return}if(s.phase==="free"&&d.type!=="pointerup")s.phase="return";else if(s.phase==="free"){const V=performance.now()-s.pt>80;s.vx=V?0:Ie(s.pvx,-1600,1600),s.vy=V?0:Ie(s.pvy,-1600,1200),s.spin=Ie(s.vx*.004,-6,6)+1.2*s.sign,s.age=0,s.phase="drop"}else s.phase==="held"&&(s.phase="return");ie()}},xe=d=>{const s=Se.current;if(d.key==="Escape"&&s.id!==null){d.stopPropagation();const V=s.id;s.id=null,d.currentTarget.hasPointerCapture(V)&&d.currentTarget.releasePointerCapture(V),I(!1),we.current.reduce?b():(s.phase="return",ie());return}be||C||s.id!==null||s.phase==="drop"||d.key!=="Enter"&&d.key!==" "||(d.preventDefault(),d.repeat||ae())};g.useEffect(()=>{const d=()=>{Ne.set(0),De.set(0)};if(!ce||Pe||be){d();return}const s=V=>{const H=Xe.current;if(!H||V.pointerType==="touch"||Se.current.id!==null)return;const te=H.getBoundingClientRect(),me=V.clientX-te.left-te.width/2,de=V.clientY-te.top-te.height/2,pe=Math.hypot(Math.max(0,Math.abs(me)-te.width/2),Math.max(0,Math.abs(de)-te.height/2)),he=1-Ie(pe/Math.max(1,z),0,1),Re=fe*he*he*(3-2*he);De.set(Ie(me/(te.width/2+z*.4),-1,1)*Re),Ne.set(-Ie(de/(te.height/2+z*.4),-1,1)*Re)};return window.addEventListener("pointermove",s),document.addEventListener("pointerleave",d),window.addEventListener("blur",d),()=>{window.removeEventListener("pointermove",s),document.removeEventListener("pointerleave",d),window.removeEventListener("blur",d)}},[ce,Pe,be,fe,z,Ne,De]);const Oe={"--tt-w":`${x}px`,"--tt-h":`${y}px`,"--tt-stub":`${v}px`,"--tt-bg":W,"--tt-stub-bg":oe||W,"--tt-fibre":Y||W,"--tt-ink":ve,"--tt-edge":w||`color-mix(in srgb, ${ve} 16%, transparent)`,"--tt-edge-w":S,"--tt-parallax":`${U}px`,"--tt-body-w":`${Ce?x:x-v}px`,"--tt-body-h":`${Ce?y-v:y}px`,"--tt-inset":`${Zn}px`,"--tt-span":Qn,"--tt-art-radius":`${i}px`,"--tt-fit":p,height:`${y*p}px`};return A("div",{ref:Xe,className:`tear-ticket${Me?` ${Me}`:""}`,"data-used":C?"":void 0,"data-orientation":r,"data-shift":C&&Ve?Ce?"y":"x":void 0,"data-instant":O?"":void 0,"data-grabbing":le?"":void 0,"data-disabled":be?"":void 0,style:Oe,children:[u("div",{ref:We,className:"tear-ticket__stage",children:A(st.div,{className:"tear-ticket__plane",style:{transform:mt},children:[A("div",{ref:L,className:"tear-ticket__piece",children:[m?u("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${x} ${y}`,"aria-hidden":"true",children:u("path",{d:Q.bodyOutline})}):null,A("div",{className:"tear-ticket__paper",style:{clipPath:`path('${Q.body}')`},children:[M?u("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:M}):null,o?A("div",{className:"tear-ticket__art",children:[u(st.img,{className:"tear-ticket__image",src:o,alt:n,draggable:!1,style:Pe?void 0:{transform:ut}}),a?u("div",{className:"tear-ticket__scrim"}):null]}):null,u(st.div,{className:"tear-ticket__content",style:Pe?void 0:{transform:T},children:t})]})]}),u("svg",{className:"tear-ticket__fibres","aria-hidden":"true",children:Q.bridges.map((d,s)=>A("g",{children:[u("path",{ref:V=>{ne.current[s*2]=V}}),u("path",{ref:V=>{ne.current[s*2+1]=V}})]},s))}),A("div",{ref:ye,className:"tear-ticket__piece tear-ticket__piece--stub",role:"button",tabIndex:be||C?-1:0,"aria-label":Ee,"aria-hidden":C||void 0,"aria-disabled":be||void 0,onPointerDown:N,onPointerMove:re,onPointerUp:Z,onPointerCancel:Z,onLostPointerCapture:Z,onKeyDown:xe,onDragStart:d=>d.preventDefault(),children:[m?u("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${x} ${y}`,"aria-hidden":"true",children:u("path",{d:Q.stubOutline})}):null,A("div",{className:"tear-ticket__paper tear-ticket__paper--stub",style:{clipPath:`path('${Q.stub}')`},children:[Te?u("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:Te}):null,u("div",{className:"tear-ticket__stub",children:e})]})]})]})}),u("span",{className:"tear-ticket__sr",role:"status",children:C?"Used":""})]})}function ir(t,e=2){const o=t.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=o.split(" ");if(n.length<=e)return n;const a=[],i=Math.ceil(n.length/e);for(let r=0;r<n.length;r+=i)a.push(n.slice(r,r+i).join(" "));return a}function ar(t,e,o,n,a){if(!t.length||n<=0||e<=0)return 1;const i=Math.max(...t.map(f=>f.length)),r=.61*n,l=t.length*a;return Math.max(.35,Math.min(1,r>0?e/(i*r):1,l>0&&o>0?o/l:1))}const mo=({presenter:t,event:e,title:o,footerLeft:n,footerRight:a,stubLabel:i,stubHint:r="DRAG STUB",watermark:l,width:f=660,theme:c,disabled:h=!1,torn:x,onTear:y,ariaLabel:v="Tear off the right ticket stub to activate reward"})=>{const k=!!Wt(),F=ht.aspect,D=Math.round(f/F),K=Math.round((1-ht.perforation)*f),B=f-K,R=Math.round(ht.cornerRadius*f),j=Math.max(10,Math.round(ht.notchRadius*f*.88)),P=ze.padding*f,ee=ze.labelTop*f,ce=Math.max(11,ze.labelSize*f),fe=Math.max(15,ze.labelLead*f),z=ze.nameTop*f*.94,U=ze.nameSize*f*.95,q=ze.nameLead*f*.95,W=ze.footerTop*f,ve=g.useMemo(()=>ir(o,2),[o]),m=g.useMemo(()=>ar(ve,B-P*1.45,W-z-f*.025,U,q),[ve,B,P,W,z,f,U,q]),w={position:"absolute",inset:0,width:f,height:D},S=()=>u($o,{colorBack:c.colorBack,colorFront:c.colorFront,shape:c.shape,type:c.type,size:c.size,scale:c.scale,rotation:14,speed:k?0:c.speed,style:w}),oe=g.useCallback((Y,M)=>{Y?(at.startRipLoop(),at.updateRipSpeed(M)):at.stopRipLoop()},[]);return g.useEffect(()=>()=>at.stopRipLoop(),[]),u("div",{className:"w-full flex justify-center drop-shadow-[0_26px_54px_rgba(0,0,0,0.68)]",children:u(rr,{orientation:"horizontal",width:f,height:D,stubSize:K,radius:R,notch:j,holes:13,holeSize:Math.max(5,Math.round(f*.0095)),roughness:.8,tearAngle:28,stretch:28,resistance:.42,rotate:0,tilt:!0,tiltMax:8,parallax:5,background:c.colorBack,stubBackground:c.colorBack,fibreColor:c.fibreColor,color:c.inkColor,border:!0,borderColor:c.borderColor,borderWidth:1.25,recenter:!0,disabled:h,torn:x,onTear:()=>{at.stopRipLoop(),at.playStamp(),y()},onDragStateChange:oe,ariaLabel:v,bodyBackgroundLayer:S(),stubBackgroundLayer:S(),stub:A("div",{className:"relative w-full h-full flex items-center justify-center select-none overflow-hidden",style:{color:c.inkColor},children:[u("div",{"aria-hidden":"true",className:"pointer-events-none absolute left-0 top-5 bottom-5 w-[2px]",style:{backgroundImage:`repeating-linear-gradient(to bottom, ${c.inkColor}45 0 8px, transparent 8px 16px)`}}),u("div",{"aria-hidden":"true",className:"pointer-events-none absolute inset-0 grid place-items-center font-black tabular-nums",style:{color:c.watermarkColor,opacity:.45},children:u("span",{style:{writingMode:"vertical-rl",fontSize:Math.round(ze.watermarkSize*f*.88),lineHeight:1,letterSpacing:"-0.04em"},children:l})}),A("div",{className:"relative z-10 flex items-center gap-2",children:[u("span",{className:"font-black uppercase whitespace-nowrap",style:{writingMode:"vertical-rl",fontSize:Math.max(18,Math.round(ze.stubSize*f*.52)),letterSpacing:"0.04em"},children:i}),!h&&u("span",{className:"font-mono font-bold uppercase whitespace-nowrap opacity-80",style:{writingMode:"vertical-rl",fontSize:Math.max(9,Math.round(f*.016)),letterSpacing:"0.16em",color:c.secondaryInkColor},children:r})]})]}),children:A("div",{className:"relative w-full h-full select-none",style:{color:c.inkColor},children:[A("div",{className:"absolute uppercase font-bold tracking-[0.04em]",style:{left:P,top:ee,fontSize:ce,lineHeight:`${fe}px`},children:[u("div",{style:{color:c.secondaryInkColor},children:t}),u("div",{children:e})]}),u("div",{className:"absolute font-black uppercase",style:{left:P,top:z,fontSize:U*m,lineHeight:`${q*m}px`,letterSpacing:"-0.025em"},children:ve.map((Y,M)=>u("div",{children:Y},M))}),A("div",{className:"absolute uppercase font-bold whitespace-nowrap flex items-center gap-2",style:{left:P,top:W,fontSize:Math.max(10.5,ze.footerSize*f*.92),letterSpacing:"0.03em",color:c.secondaryInkColor},children:[u("span",{children:n}),u("span",{"aria-hidden":"true",children:"·"}),u("span",{className:"font-mono",children:a})]})]})})})};const go="m9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0",xo="0 0 245.25 214.5";function yr(t){return t==="mythic"?"MYTHIC JACKPOT":`${Dt[t].label.toUpperCase()} DROP`}const sr={common:{cardColor:"#f8fafc",groundColor:"#cbd5e1",inkColor:"#0f172a",badgeTextColor:"#ffffff",lineColor:"#94a3b8",colors:["#94a3b8","#cbd5e1","#e2e8f0","#93c5fd","#cbd5e1"]},uncommon:{cardColor:"#ecfdf5",groundColor:"#a7f3d0",inkColor:"#064e3b",badgeTextColor:"#ecfdf5",lineColor:"#34d399",colors:["#10b981","#34d399","#6ee7b7","#2dd4bf","#a7f3d0"]},rare:{cardColor:"#f0f9ff",groundColor:"#bae6fd",inkColor:"#0c4a6e",badgeTextColor:"#ffffff",lineColor:"#38bdf8",colors:["#06b6d4","#38bdf8","#818cf8","#67e8f9","#3b82f6"]},epic:{cardColor:"#faf5ff",groundColor:"#ddd6fe",inkColor:"#2e1065",badgeTextColor:"#ffffff",lineColor:"#a855f7",colors:["#a855f7","#d946ef","#818cf8","#f472b6","#c084fc"]},legendary:{cardColor:"#fffbeb",groundColor:"#fde68a",inkColor:"#451a03",badgeTextColor:"#fffbeb",lineColor:"#f59e0b",colors:["#f59e0b","#fbbf24","#fef08a","#fb923c","#facc15"]},mythic:{cardColor:"#fff7ed",groundColor:"#fed7aa",inkColor:"#450a19",badgeTextColor:"#fffbeb",lineColor:"#f43f5e",colors:["#f43f5e","#fbbf24","#ec4899","#fde047","#fb923c"]}};function cr(t,e){return t==="mythic"||e>=30?{texture:{...Ct,colorBack:"#f43f5e",colorFront:"#fef08a",colorHighlight:"#fda4af",shape:"warp",type:"random",size:.55,scale:1.4,speed:.45},gradient:{...Tt,colorLight:"#fef9c3",colorMid:"#fb7185",colorDark:"#e11d48"},layout:{...ze,inkColor:"#3b0614",watermarkColor:"#fffbeb",watermarkOpacity:.55}}:t==="legendary"||e>=25?{texture:{...Ct,colorBack:"#ea580c",colorFront:"#fef3c7",colorHighlight:"#fbbf24",shape:"warp",type:"random",size:.55,scale:1.35,speed:.4},gradient:{...Tt,colorLight:"#fffbeb",colorMid:"#fbbf24",colorDark:"#d97706"},layout:{...ze,inkColor:"#361503",watermarkColor:"#fffbeb",watermarkOpacity:.58}}:t==="epic"||e>=20?{texture:{...Ct,colorBack:"#9333ea",colorFront:"#f5d0fe",colorHighlight:"#e9d5ff",shape:"warp",type:"random",size:.55,scale:1.45,speed:.38},gradient:{...Tt,colorLight:"#fdf4ff",colorMid:"#d8b4fe",colorDark:"#9333ea"},layout:{...ze,inkColor:"#240747",watermarkColor:"#fdf4ff",watermarkOpacity:.56}}:{texture:{...Ct,colorBack:"#0284c7",colorFront:"#e0f2fe",colorHighlight:"#7dd3fc",shape:"wave",type:"random",size:.55,scale:1.3,speed:.36},gradient:{...Tt,colorLight:"#f0f9ff",colorMid:"#7dd3fc",colorDark:"#0284c7"},layout:{...ze,inkColor:"#062238",watermarkColor:"#f0f9ff",watermarkOpacity:.56}}}function vo(t,e){return t==="nano"||e==="legendary"||e==="mythic"?{colorBack:"#d97706",colorFront:"#fef3c7",inkColor:"#2e1203",secondaryInkColor:"#5c2608",watermarkColor:"#fffbeb",fibreColor:"#fef3c7",borderColor:"rgba(253, 230, 138, 0.65)",shape:"warp",type:"random",size:.6,scale:1.4,speed:.42}:e==="epic"?{colorBack:"#9333ea",colorFront:"#f3e8ff",inkColor:"#210740",secondaryInkColor:"#4a1278",watermarkColor:"#faf5ff",fibreColor:"#f3e8ff",borderColor:"rgba(233, 213, 255, 0.6)",shape:"warp",type:"random",size:.6,scale:1.45,speed:.38}:{colorBack:"#0284c7",colorFront:"#e0f2fe",inkColor:"#062338",secondaryInkColor:"#0b3e63",watermarkColor:"#f0f9ff",fibreColor:"#e0f2fe",borderColor:"rgba(186, 230, 253, 0.6)",shape:"wave",type:"random",size:.58,scale:1.35,speed:.36}}function lr(t,e){if(e?.discount_percent)return e.discount_percent;const o=t.match(/(\d+)\s*%/);return o?parseInt(o[1],10):15}function ur(t,e){if(e?.days)return e.days;const o=t.match(/\+?(\d+)\s*(?:Free\s*)?(?:VPS\s*)?Day/i);return o?parseInt(o[1],10):3}function fr(t){const e=t.replace(/[^A-Z0-9#]/gi,"").toUpperCase();return e.length<=6?e:`#${e.slice(-4)}`}const dr=({servers:t,selectedId:e,onChange:o,isPreview:n})=>{const[a,i]=g.useState(!1),r=g.useRef(null),l=t.find(f=>f.id===e)||t[0];return g.useEffect(()=>{if(!a)return;const f=h=>{r.current&&!r.current.contains(h.target)&&i(!1)},c=h=>{h.key==="Escape"&&i(!1)};return document.addEventListener("mousedown",f),document.addEventListener("keydown",c),()=>{document.removeEventListener("mousedown",f),document.removeEventListener("keydown",c)}},[a]),t.length===0?A("div",{className:"h-12 inline-flex items-center gap-2 rounded-[12px] border px-4 text-[13px] font-medium backdrop-blur-[12px]",style:{backgroundColor:"var(--glass)",borderColor:"var(--line)",color:"var(--ink-2)"},children:[u(Jt,{className:"w-3.5 h-3.5 shrink-0",strokeWidth:1.5,style:{color:"var(--ink-3)"}}),u("span",{children:n?"Preview target: vps-demo-01":"No active VPS — saved in Loot Bag"})]}):A("div",{ref:r,className:"relative w-full min-[481px]:w-auto",children:[A("button",{type:"button",onClick:()=>i(f=>!f),"aria-haspopup":"listbox","aria-expanded":a,className:"rr-focusable w-full min-[481px]:w-auto h-12 inline-flex items-center justify-between gap-2.5 rounded-[12px] border px-4 text-[14px] font-medium backdrop-blur-[12px] transition-colors hover:bg-white/[0.06] cursor-pointer",style:{backgroundColor:"var(--glass)",borderColor:"var(--line)",color:"var(--ink-1)"},children:[A("span",{className:"inline-flex items-center gap-2 min-w-0",children:[u(Jt,{className:"w-4 h-4 shrink-0",strokeWidth:1.5,style:{color:"var(--ink-3)"}}),u("span",{className:"max-w-[180px] truncate",children:l?.name})]}),u(Zo,{className:`w-4 h-4 shrink-0 transition-transform duration-150 ${a?"rotate-180":""}`,strokeWidth:1.5,style:{color:"var(--ink-3)"}})]}),u(yo,{children:a&&A(st.div,{role:"listbox",initial:{opacity:0,y:6,scale:.96},animate:{opacity:1,y:0,scale:1},exit:{opacity:0,y:4,scale:.96},transition:{duration:.16,ease:[.23,1,.32,1]},className:"absolute left-0 bottom-full mb-2 z-50 min-w-[230px] max-h-[210px] overflow-y-auto rounded-[12px] border backdrop-blur-[12px] p-1.5 shadow-[0_16px_40px_-8px_rgba(0,0,0,0.75)]",style:{backgroundColor:"rgba(10, 12, 20, 0.92)",borderColor:"var(--line)"},children:[u("div",{className:"px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]",style:{color:"var(--ink-3)"},children:"Select target server"}),t.map(f=>{const c=f.id===l?.id;return A("button",{type:"button",role:"option","aria-selected":c,onClick:()=>{o(f.id),i(!1)},className:"rr-focusable w-full min-h-[40px] flex items-center justify-between gap-2.5 px-3 py-2 rounded-[8px] text-left text-[13px] font-medium transition-colors cursor-pointer hover:bg-white/[0.06]",style:{backgroundColor:c?"rgba(255,255,255,0.08)":void 0,color:c?"var(--ink-1)":"var(--ink-2)"},children:[A("span",{className:"flex items-center gap-2 min-w-0",children:[u("span",{className:"w-1.5 h-1.5 rounded-full shrink-0",style:{backgroundColor:c?"var(--accent)":"rgba(255,255,255,0.22)"}}),u("span",{className:"truncate",children:f.name})]}),c&&u(Qo,{className:"w-3.5 h-3.5 shrink-0",strokeWidth:1.5,style:{color:"var(--ink-1)"}})]},f.id)})]})})]})},_r=({rarity:t,prizeLabel:e,prizeType:o,finalBolts:n,bonusBolts:a=0,multiplierApplied:i=1,sourceTag:r="VERTEX DROP",serial:l="#2027",notice:f,badgeAwarded:c,delivery:h,isPreview:x=!1,servers:y=[],fromGiftBox:v=!1,onClose:k,onBurnRecharge:F,onActivateFreeVps:D,onRedeemVpsDays:K})=>{const B=!!Wt(),R=Dt[t],j=t==="epic"||t==="legendary"||t==="mythic",P=t==="mythic",[ee,ce]=g.useState(0),[fe,z]=g.useState(!1),[U,q]=g.useState(!1),[W,ve]=g.useState(!1),[m,w]=g.useState(!1),[S,oe]=g.useState(y[0]?.id??0),Y=g.useRef(null),[M,Te]=g.useState(680);g.useEffect(()=>{y.length>0&&!S&&oe(y[0].id)},[y,S]),g.useEffect(()=>{const Q=setTimeout(()=>ce(Math.round(n)),140);return()=>clearTimeout(Q)},[n]),g.useEffect(()=>{const Q=Y.current;if(!Q)return;const we=()=>{Te(Math.max(310,Math.min(720,Q.clientWidth)))};we();const Se=new ResizeObserver(we);return Se.observe(Q),()=>Se.disconnect()},[o]);const Ve=sr[t],be=lr(e,h),Ee=ur(e,h),Me=h?.voucher_code||"VTX-LOOTBAG",Pe=h?.expires_days||(be>=25?21:14),Le=fr(l),ke=y.find(Q=>Q.id===S)?.name||(x?"vps-demo-01":"your server"),Je=g.useMemo(()=>cr(t,be),[t,be]),C=g.useMemo(()=>vo("nano",t),[t]),le=g.useMemo(()=>vo("days",t),[t]),I=o!=="vps_voucher"&&o!=="wheel_recharge"&&o!=="vps_nano_pass"&&o!=="vps_days",O=g.useMemo(()=>{if(o==="two_x_token")return[{label:"BOOST",value:"2× NEXT SPIN"},{label:"LIMIT",value:"UP TO 1,000 BOLTs"},{label:"STATUS",value:"LOOT BAG READY"}];if(o==="site_slot")return[{label:"UPGRADE",value:"+1 SITE SLOT"},{label:"DURATION",value:"PERMANENT"},{label:"STATUS",value:"ACTIVE NOW"}];const Q=r.replace(/\s*·\s*2027/i,"").trim(),we=P?"MYTHIC":R.label.toUpperCase();return[{label:"REWARD",value:n>0?`+${Math.round(n).toLocaleString()} BOLTs`:e.toUpperCase()},{label:"TIER",value:`${we} · ${Q}`},{label:"STATUS",value:i>1?`${i}× BOOSTED`:"WALLET CREDITED"}]},[o,n,e,R.label,P,r,i]),J=()=>{typeof navigator<"u"&&navigator.clipboard&&navigator.clipboard.writeText(Me).catch(()=>{}),z(!0),setTimeout(()=>z(!1),1800)},p=async()=>{if(!W){ve(!0);try{at.playVaultBurst("epic"),await F?.(h?.inventory_id??null,x),q(!0)}finally{ve(!1)}}},et=()=>{at.playVaultBurst("legendary"),setTimeout(()=>{D?.(h?.inventory_id??null,x)},440)},Xe=async()=>{at.playVaultBurst(t),!(!S&&!x)&&(await K?.(h?.inventory_id??null,S,x),w(!0))},We=Math.max(310,Math.min(700,M)),L=Math.max(310,Math.min(670,M)),ye=f?f.includes("cap-protected")||f.includes("maximum economy cap")?"Jackpot payout is capped at 8,000 BOLTs.":f:null,ne=ye||c||x?A("div",{className:"mt-6 w-full max-w-[420px] rounded-[12px] border divide-y divide-white/10 text-left backdrop-blur-[12px]",style:{backgroundColor:"var(--glass)",borderColor:"var(--line)"},children:[ye&&A("div",{className:"px-4 py-3 flex items-center gap-2.5 text-[13px]",style:{color:"var(--ink-2)"},children:[u(jo,{className:"w-3.5 h-3.5 shrink-0",strokeWidth:1.5,style:{color:"var(--ink-3)"}}),u("span",{children:ye})]}),c&&u("div",{className:"px-4 py-3 flex items-center justify-between gap-2.5 text-[13px]",children:A("span",{className:"inline-flex items-center gap-2.5",style:{color:"var(--ink-2)"},children:[u(Xo,{className:"w-3.5 h-3.5 shrink-0",strokeWidth:1.5,style:{color:"var(--ink-3)"}}),A("span",{children:["Badge unlocked: ",c.label]})]})}),x&&A("div",{className:"px-4 py-3 flex items-center justify-between gap-2.5 text-[13px]",style:{color:"var(--ink-3)"},children:[u("span",{children:"Preview mode"}),u("span",{className:"tabular-nums",children:"No credits modified"})]})]}):null,Ce=Q=>{const we=Q.trim().toLowerCase();return we.charAt(0).toUpperCase()+we.slice(1)};return A(st.div,{ref:Y,initial:B?{opacity:0}:{opacity:0,y:v?64:26,scale:v?.82:.92,rotateY:j&&I?-72:0},animate:{opacity:1,y:0,scale:1,rotateY:0},exit:{opacity:0,y:16,scale:.95},transition:{type:"spring",stiffness:240,damping:23,mass:.9},style:{perspective:"1200px"},className:`rewards-reveal-root r-${t} font-sans relative w-full max-w-[720px] mx-auto px-4 sm:px-0 flex flex-col items-center`,children:[u("div",{"aria-hidden":"true",className:"pointer-events-none absolute -inset-12 rounded-full blur-3xl opacity-45",style:{background:`radial-gradient(circle, ${R.glow} 0%, transparent 66%)`}}),A("div",{className:"relative z-10 mb-6 sm:mb-8 flex items-center justify-center gap-2 flex-wrap",children:[A("div",{className:"h-7 px-3 rounded-full border backdrop-blur-[12px] inline-flex items-center gap-2",style:{backgroundColor:"var(--glass)",borderColor:"var(--line)"},children:[u("span",{className:"w-1.5 h-1.5 rounded-full shrink-0",style:{backgroundColor:"var(--accent)"},"aria-hidden":"true"}),u("span",{className:"text-[11px] leading-none font-semibold uppercase tracking-[0.14em]",style:{color:"var(--ink-1)"},children:R.label}),u("span",{className:"w-px h-2.5 bg-white/10 shrink-0","aria-hidden":"true"}),u("span",{className:"text-[11px] font-medium",style:{color:"var(--ink-2)"},children:Ce(r)})]}),x&&u("span",{className:"h-7 px-3 rounded-full border backdrop-blur-[12px] inline-flex items-center text-[11px] font-medium",style:{backgroundColor:"var(--glass)",borderColor:"var(--line)",color:"var(--ink-3)"},children:"Preview"})]}),A("div",{className:"relative z-10 w-full flex flex-col items-center",children:[o==="vps_voucher"&&A("div",{className:"w-full flex flex-col items-center",children:[u("div",{className:"drop-shadow-[0_28px_56px_rgba(0,0,0,0.75)]",children:u(qn,{name:`-${be}% OFF VPS`,presenter:"VERTEX CLOUD PRESENTS",event:"VPS DISCOUNT VOUCHER",venue:`CODE: ${Me}`,dates:`VALID ${Pe} DAYS`,stubText:"VOUCHER",watermark:`-${be}%`,width:We,texture:Je.texture,gradient:Je.gradient,layout:Je.layout,tilt:{maxTilt:10,scale:1.025,glare:.18}})}),A("div",{className:"mt-6 sm:mt-8 flex flex-col items-center text-center gap-1 max-w-[420px]",children:[u("span",{className:"text-[12px] font-medium",style:{color:"var(--ink-3)"},children:"You received"}),A("div",{className:"text-[28px] leading-tight font-semibold tracking-[-0.02em]",style:{color:"var(--ink-1)"},children:["-",be,"% VPS Voucher"]}),A("span",{className:"text-[13px] font-medium",style:{color:"var(--ink-2)"},children:["Valid ",Pe," days · Code"," ",u("span",{className:"font-mono",style:{color:"var(--ink-1)"},children:Me})]})]}),A("div",{className:"rr-btn-row mt-6",children:[u("button",{type:"button",onClick:()=>k(!1),className:"rr-btn-primary",children:x?"Close preview":"Save & continue"}),u("button",{type:"button",onClick:J,className:"rr-btn-secondary",children:fe?A(Bt,{children:[u(Yo,{className:"w-4 h-4 shrink-0 text-emerald-400",strokeWidth:1.5}),u("span",{children:"Copied"})]}):A(Bt,{children:[u(Go,{className:"w-4 h-4 shrink-0",strokeWidth:1.5,style:{color:"var(--ink-2)"}}),u("span",{className:"font-mono text-[13px]",children:Me})]})})]}),ne]}),o==="wheel_recharge"&&A("div",{className:"w-full max-w-[420px] flex flex-col items-center",children:[u("div",{className:"w-full rounded-[16px] overflow-hidden border bg-[#0b0f1b] shadow-[0_16px_40px_-12px_rgba(0,0,0,0.65)]",style:{borderColor:"var(--line)"},children:u(Gn,{label:"Hold to Burn Cooldown",holdMs:1200,burnMs:2050,background:"#0c101c",afterBackground:"#070a13",glow:"#f43f5e",colors:["#3b0764","#be123c","#f59e0b","#fef3c7"],onConfirm:p,style:{width:"100%",minHeight:315},after:W||U?A("div",{className:"flex flex-col items-center justify-center text-center px-6 py-8",children:[u("div",{className:"w-10 h-10 rounded-[12px] flex items-center justify-center mb-4",style:{backgroundColor:"rgba(255,255,255,0.04)",color:"var(--ink-1)"},children:u(Qt,{className:"w-4 h-4",strokeWidth:1.5})}),u("div",{className:"text-[22px] leading-tight font-semibold tracking-[-0.02em]",style:{color:"var(--ink-1)"},children:"Cooldown cleared"}),u("p",{className:"text-[13px] font-medium mt-2 max-w-[320px] leading-relaxed",style:{color:"var(--ink-2)"},children:x?"Preview complete. In live mode this clears your Daily Wheel timer.":"Your Daily Wheel timer has been cleared. You can spin again now."}),u("div",{className:"rr-btn-row mt-6",children:u("button",{type:"button",disabled:W,onClick:()=>k(!0),className:"rr-btn-primary",children:W?u("span",{className:"rr-spinner","aria-label":"Loading"}):"Spin again"})})]}):u("span",{"aria-hidden":"true"}),children:A("div",{className:"flex flex-col items-center text-center px-6 pt-2",children:[u("div",{className:"w-10 h-10 rounded-[12px] flex items-center justify-center mb-4",style:{backgroundColor:"rgba(255,255,255,0.04)",color:"var(--ink-1)"},children:u(Qt,{className:"w-4 h-4",strokeWidth:1.5})}),u("h3",{className:"text-[22px] leading-tight font-semibold tracking-[-0.02em]",style:{color:"var(--ink-1)"},children:"Wheel Recharge Token"}),u("p",{className:"text-[13px] font-medium mt-2 max-w-[300px] leading-relaxed",style:{color:"var(--ink-2)"},children:"Press and hold below to clear your wheel cooldown immediately, or save it in your Loot Bag."})]})})}),!U&&u("button",{type:"button",onClick:()=>k(!1),className:"rr-btn-tertiary mt-6",children:"Save to Loot Bag for later"}),ne]}),o==="vps_nano_pass"&&A("div",{className:"w-full flex flex-col items-center",children:[u(mo,{presenter:"VERTEX CLOUD PRESENTS",event:"FREE 1-MONTH SERVER PASS",title:"FREE VPS NANO",footerLeft:"13GB RAM · 3 vCPU · 100GB NVMe",footerRight:"0 BOLTs",stubLabel:"TEAR TO DEPLOY",stubHint:"DRAG STUB",watermark:"NANO",width:L,theme:C,onTear:et,ariaLabel:"Tear off the right ticket stub to launch your Free VPS Nano"}),A("div",{className:"mt-6 sm:mt-8 flex flex-col items-center text-center gap-1 max-w-[420px]",children:[u("span",{className:"text-[12px] font-medium",style:{color:"var(--ink-3)"},children:"You received"}),u("div",{className:"text-[28px] leading-tight font-semibold tracking-[-0.02em]",style:{color:"var(--ink-1)"},children:"Free VPS Nano Pass"}),u("span",{className:"text-[13px] font-medium",style:{color:"var(--ink-2)"},children:"Drag the right stub to deploy VPS Nano (0 BOLTs)"})]}),u("div",{className:"rr-btn-row mt-6",children:u("button",{type:"button",onClick:()=>k(!1),className:"rr-btn-secondary",children:"Keep in Loot Bag"})}),ne]}),o==="vps_days"&&A("div",{className:"w-full flex flex-col items-center",children:[u(mo,{presenter:"VERTEX CLOUD PRESENTS",event:m?"EXTENSION VALIDATED":"SERVER EXPIRY EXTENSION",title:`+${Ee} VPS DAYS`,footerLeft:m?`APPLIED TO ${ke.toUpperCase()}`:"EXTENDS EXPIRY & ACTIVITY",footerRight:m?"REDEEMED":Le,stubLabel:!x&&y.length===0?"LOOT BAG":"TEAR TO APPLY",stubHint:"DRAG STUB",watermark:`+${Ee}D`,width:L,theme:le,torn:m,disabled:!x&&y.length===0,onTear:Xe,ariaLabel:`Tear off the right ticket stub to apply +${Ee} free VPS days`}),A("div",{className:"mt-6 sm:mt-8 flex flex-col items-center text-center gap-1 max-w-[420px]",children:[u("span",{className:"text-[12px] font-medium",style:{color:"var(--ink-3)"},children:"You received"}),A("div",{className:"text-[28px] leading-tight font-semibold tracking-[-0.02em]",style:{color:"var(--ink-1)"},children:["+",Ee," VPS Days"]}),u("span",{className:"text-[13px] font-medium",style:{color:"var(--ink-2)"},children:m?`Applied to ${ke}${x?" (preview)":""}`:"Select a target server and drag the right stub to apply"})]}),m?u(st.div,{initial:{opacity:0,y:8},animate:{opacity:1,y:0},transition:{duration:.24,ease:[.23,1,.32,1]},className:"rr-btn-row mt-6",children:u("button",{type:"button",onClick:()=>k(!1),className:"rr-btn-primary",children:"Done"})}):A("div",{className:"rr-btn-row mt-6",children:[u(dr,{servers:y,selectedId:S,onChange:oe,isPreview:x}),u("button",{type:"button",onClick:()=>k(!1),className:"rr-btn-secondary",children:"Save to Loot Bag"})]}),ne]}),I&&A("div",{className:"w-full flex flex-col items-center",children:[u("div",{className:"w-full max-w-[460px] h-[380px] sm:h-[460px] -my-2",children:u(xn,{fields:O,link:"https://vertexnodes.top",badge:"VT",footer:"vertexnodes.top",serial:Le,markPath:go,markViewBox:xo,autoSpin:!0,spinSpeed:28,defaultAngle:16,background:"transparent",font:'"Geist", -apple-system, BlinkMacSystemFont, sans-serif',monoFont:'"Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace',cardColor:Ve.cardColor,groundColor:Ve.groundColor,inkColor:Ve.inkColor,badgeTextColor:Ve.badgeTextColor,lineColor:Ve.lineColor,colors:Ve.colors,style:{width:"100%",height:"100%"},ariaLabel:`Vertex ${e} Pass`})}),A("div",{className:"mt-6 sm:mt-8 flex flex-col items-center text-center gap-1 max-w-[420px]",children:[u("span",{className:"text-[12px] font-medium",style:{color:"var(--ink-3)"},children:"You received"}),n>0?A("div",{className:"inline-flex items-baseline justify-center gap-1.5",children:[u("svg",{viewBox:xo,width:22,height:22,className:"self-center shrink-0",style:{color:"var(--accent)"},"aria-hidden":"true",children:u("path",{d:go,fill:"currentColor"})}),u("span",{className:"text-[36px] sm:text-[44px] leading-none font-semibold tracking-[-0.03em] tabular-nums",style:{color:"var(--ink-1)"},children:u(Ko,{value:ee})}),u("span",{className:"text-[14px] font-medium",style:{color:"var(--ink-2)"},children:"BOLTs"})]}):u("div",{className:"text-[28px] leading-tight font-semibold tracking-[-0.02em]",style:{color:"var(--ink-1)"},children:e}),u("span",{className:"text-[13px] font-medium",style:{color:"var(--ink-2)"},children:a>0?`Includes +${Math.round(a).toLocaleString()} booster bonus (${i}×)`:n>0?"Added to your wallet":o==="two_x_token"?"Saved in your Loot Bag for your next eligible spin":"Activated on your account"})]}),u("div",{className:"rr-btn-row mt-6",children:u("button",{type:"button",onClick:()=>k(!1),className:"rr-btn-primary",children:x?"Close preview":"Claim reward"})}),ne]})]})]})};export{vr as P,_r as R,br as a,yr as f,xr as g,at as s};
