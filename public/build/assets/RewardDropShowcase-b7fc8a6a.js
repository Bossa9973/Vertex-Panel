var Vo=Object.defineProperty;var Bo=(t,e,o)=>e in t?Vo(t,e,{enumerable:!0,configurable:!0,writable:!0,value:o}):t[e]=o;var $=(t,e,o)=>(Bo(t,typeof e!="symbol"?e+"":e,o),o);import{D as h,d4 as go,E as R,de as Fo,d1 as Uo,d7 as zo,ae as Lo,cL as No,df as Io,cG as Po,dg as Oo,c$ as Do,r as b,O as Ct,j as xe,bX as Ho,dh as qo,am as Wo,bP as jo,bQ as Xo,di as Zt,bV as Go,d6 as Yo,ao as Qt,dj as Ko,ct as Zo}from"./vendor-react-c9b79ebf.js";import{R as Ot,d as Qo}from"./main-1fbdfc6e.js";import{m as ot,A as xo,u as Dt,a as Jt,b as Ft,c as Rt}from"./vendor-ui-heavy-8aa5fa93.js";const eo="vertex_rewards_sfx_muted",Jo=["charge","tick","pop","chime_hi","whoosh","impact_low","boom_sub","riser","shimmer","pad_swell","choir_pad","coins_shower","coins_cascade","land","count_tick","count_done","rip","stamp","coin","error","ui_click"];class en{constructor(){$(this,"ctx",null);$(this,"masterGain",null);$(this,"compressor",null);$(this,"muted",!1);$(this,"buffers",new Map);$(this,"loadingUrls",new Map);$(this,"warnedMissing",new Set);$(this,"lastRateByCue",new Map);$(this,"preloadedDefault",!1);$(this,"lastCountTickMs",0);$(this,"chargeLoop",null);$(this,"ripLoop",null);try{this.muted=typeof window<"u"&&window.localStorage.getItem(eo)==="true"}catch{this.muted=!1}typeof window<"u"&&this.bindGestureUnlock()}bindGestureUnlock(){const e=()=>{this.muted||(this.ensureContext(),this.ensureDefaultPreload()),window.removeEventListener("pointerdown",e,!0),window.removeEventListener("keydown",e,!0)};window.addEventListener("pointerdown",e,{capture:!0,passive:!0}),window.addEventListener("keydown",e,{capture:!0,passive:!0})}isMuted(){return this.muted}setMuted(e){this.muted=e,e&&(this.stopChargeHum(),this.stopRipLoop()),this.masterGain&&this.ctx&&this.masterGain.gain.setTargetAtTime(e?0:.5,this.ctx.currentTime,.015);try{typeof window<"u"&&window.localStorage.setItem(eo,String(e))}catch{}}toggleMute(){const e=!this.muted;return this.setMuted(e),e}ensureContext(){if(this.muted||typeof window>"u")return null;const e=window.AudioContext||window.webkitAudioContext;return e?(this.ctx||(this.ctx=new e,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=.5,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=20,this.compressor.ratio.value=6,this.compressor.attack.value=.004,this.compressor.release.value=.18,this.masterGain.connect(this.compressor),this.compressor.connect(this.ctx.destination)),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}getOutputNode(){return!this.ensureContext()||!this.masterGain?null:this.masterGain}pickPreferredExt(){try{if(document.createElement("audio").canPlayType('audio/ogg; codecs="vorbis"'))return"ogg"}catch{}return"mp3"}preload(e){if(typeof window>"u")return;const o=Object.entries(e);if(o.length===0)return;(window.requestIdleCallback||(s=>window.setTimeout(s,120)))(()=>{const s=window.AudioContext||window.webkitAudioContext;if(!s)return;if(!this.ctx)try{this.ctx=new s,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=this.muted?0:.5,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=20,this.compressor.ratio.value=6,this.compressor.attack.value=.004,this.compressor.release.value=.18,this.masterGain.connect(this.compressor),this.compressor.connect(this.ctx.destination)}catch{return}const a=this.ctx;o.forEach(([r,l])=>{this.buffers.has(r)||this.loadingUrls.has(r)||(this.loadingUrls.set(r,l),fetch(l).then(u=>{if(!u.ok)throw new Error(`HTTP ${u.status}`);return u.arrayBuffer()}).then(u=>a.decodeAudioData(u.slice(0))).then(u=>{this.buffers.set(r,u)}).catch(()=>{this.warnMissingOnce(r,l)}).finally(()=>{this.loadingUrls.delete(r)}))})})}ensureDefaultPreload(){if(this.preloadedDefault||typeof window>"u")return;this.preloadedDefault=!0;const e=this.pickPreferredExt(),o={};for(const n of Jo)o[n]=`/sfx/${n}.${e}`;this.preload(o)}warnMissingOnce(e,o){this.warnedMissing.has(e)||(this.warnedMissing.add(e),console.warn(`[soundEngine] SFX sample "${e}" unavailable${o?` (${o})`:""}; falling back to synthesized cue.`))}nextVariedRate(e,o=1,n=.06){if(n<=0)return o;const s=this.lastRateByCue.get(e);let a=o;for(let r=0;r<5;r++){const l=(Math.random()*2-1)*n;if(a=Math.max(.4,Math.min(2.4,o*(1+l))),s===void 0||Math.abs(a-s)>=.025)break}return this.lastRateByCue.set(e,a),a}playSample(e,o={}){const n=this.ensureContext(),s=this.getOutputNode();if(!n||!s)return!1;this.ensureDefaultPreload();const a=this.buffers.get(e);if(!a)return this.loadingUrls.has(e)||this.warnMissingOnce(e),!1;const{gain:r=.75,rate:l=1,pitchVar:u=.06,loop:c=!1,filterFreq:f}=o,x=n.createBufferSource();x.buffer=a,x.loop=c,x.playbackRate.value=this.nextVariedRate(e,l,u);const w=n.createGain();if(w.gain.value=Math.max(.001,Math.min(1.5,r)),f&&f>0){const k=n.createBiquadFilter();k.type="lowpass",k.frequency.value=f,x.connect(k),k.connect(w)}else x.connect(w);return w.connect(s),x.start(n.currentTime),!0}vibrate(e=20){try{typeof navigator<"u"&&typeof navigator.vibrate=="function"&&navigator.vibrate(e)}catch{}}playTick(e=.5){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const s=Math.min(1,Math.max(0,e)),a=.16+s*.44,r=.88+s*.36;if(this.playSample("tick",{gain:a,rate:r,pitchVar:.07}))return;const l=o.currentTime,u=o.createOscillator(),c=o.createGain(),f=(620+s*520)*this.nextVariedRate("synth_tick",1,.06);u.type="triangle",u.frequency.setValueAtTime(f,l),u.frequency.exponentialRampToValueAtTime(220,l+.032),c.gain.setValueAtTime(.035+s*.085,l),c.gain.exponentialRampToValueAtTime(1e-4,l+.04),u.connect(c),c.connect(n),u.start(l),u.stop(l+.045)}playSpinWhoosh(){if(this.playSample("whoosh",{gain:.55,rate:1,pitchVar:.06}))return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,s=e.createOscillator(),a=e.createGain(),r=e.createBiquadFilter();s.type="sawtooth",s.frequency.setValueAtTime(140,n),s.frequency.exponentialRampToValueAtTime(520,n+.32),s.frequency.exponentialRampToValueAtTime(180,n+.65),r.type="lowpass",r.frequency.setValueAtTime(300,n),r.frequency.exponentialRampToValueAtTime(1800,n+.3),r.frequency.exponentialRampToValueAtTime(400,n+.65),a.gain.setValueAtTime(.001,n),a.gain.linearRampToValueAtTime(.09,n+.14),a.gain.exponentialRampToValueAtTime(1e-4,n+.68),s.connect(r),r.connect(a),a.connect(o),s.start(n),s.stop(n+.7)}playNearMiss(){const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,s=e.createOscillator(),a=e.createGain();s.type="sine",s.frequency.setValueAtTime(310,n),s.frequency.exponentialRampToValueAtTime(195,n+.18),a.gain.setValueAtTime(.08,n),a.gain.exponentialRampToValueAtTime(1e-4,n+.2),s.connect(a),a.connect(o),s.start(n),s.stop(n+.22)}startChargeHum(){if(this.chargeLoop)return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;this.ensureDefaultPreload();const n=e.createBiquadFilter();n.type="lowpass",n.frequency.setValueAtTime(300,e.currentTime),n.Q.value=1.6;const s=e.createGain();s.gain.setValueAtTime(.001,e.currentTime),s.gain.linearRampToValueAtTime(.32,e.currentTime+.08),n.connect(s),s.connect(o);const a=this.buffers.get("charge");if(a){const r=e.createBufferSource();r.buffer=a,r.loop=!0,r.playbackRate.setValueAtTime(.8,e.currentTime),r.connect(n),r.start(e.currentTime),this.chargeLoop={source:r,gain:s,filter:n,isSample:!0}}else{const r=e.createOscillator();r.type="sawtooth",r.frequency.setValueAtTime(110,e.currentTime),r.connect(n),r.start(e.currentTime),this.chargeLoop={source:r,gain:s,filter:n,isSample:!1}}}updateChargeHum(e){if(!this.chargeLoop||!this.ctx)return;const o=Math.min(1,Math.max(0,e)),n=this.ctx.currentTime,s=300+Math.pow(o,1.35)*(5500-300),a=.8+o*.8;this.chargeLoop.filter.frequency.setTargetAtTime(s,n,.025),this.chargeLoop.gain.gain.setTargetAtTime(.18+o*.34,n,.025),this.chargeLoop.isSample?this.chargeLoop.source.playbackRate.setTargetAtTime(a,n,.025):this.chargeLoop.source.frequency.setTargetAtTime(110*a,n,.025)}stopChargeHum(){if(!this.chargeLoop)return;const e=this.chargeLoop;this.chargeLoop=null;try{if(this.ctx){const o=this.ctx.currentTime;e.gain.gain.cancelScheduledValues(o),e.gain.gain.setTargetAtTime(1e-4,o,.03),window.setTimeout(()=>{try{e.source.stop(),e.source.disconnect(),e.filter.disconnect(),e.gain.disconnect()}catch{}},120)}else e.source.stop()}catch{}}playChargeTick(e){const o=Math.min(1,Math.max(0,e));if(this.playSample("tick",{gain:.22+o*.32,rate:.85+o*.65,pitchVar:.06}))return;const n=this.ensureContext(),s=this.getOutputNode();if(!n||!s)return;const a=n.currentTime,r=n.createOscillator(),l=n.createGain();r.type="sine";const u=220+o*o*540;r.frequency.setValueAtTime(u,a),r.frequency.exponentialRampToValueAtTime(u*1.12,a+.08),l.gain.setValueAtTime(.025+o*.065,a),l.gain.exponentialRampToValueAtTime(1e-4,a+.095),r.connect(l),l.connect(s),r.start(a),r.stop(a+.1)}playVaultRattle(e){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const s=o.currentTime,a=o.createOscillator(),r=o.createGain();a.type="square";const l=95+e*240;a.frequency.setValueAtTime(l,s),a.frequency.exponentialRampToValueAtTime(l*1.45,s+.05),r.gain.setValueAtTime(.03+e*.05,s),r.gain.exponentialRampToValueAtTime(1e-4,s+.07),a.connect(r),r.connect(n),a.start(s),a.stop(s+.08)}playRiser(){if(this.playSample("riser",{gain:.72,rate:1,pitchVar:.04}))return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,s=e.createOscillator(),a=e.createGain();s.type="sawtooth",s.frequency.setValueAtTime(160,n),s.frequency.exponentialRampToValueAtTime(1400,n+.62),a.gain.setValueAtTime(.005,n),a.gain.linearRampToValueAtTime(.12,n+.56),a.gain.exponentialRampToValueAtTime(1e-4,n+.64),s.connect(a),a.connect(o),s.start(n),s.stop(n+.66)}playVaultBurst(e){let o=!1;if(e==="common")o=this.playSample("pop",{gain:.68,pitchVar:.07});else if(e==="uncommon"||e==="rare"){const x=this.playSample("pop",{gain:.65,pitchVar:.06}),w=this.playSample("chime_hi",{gain:e==="rare"?.62:.48,pitchVar:.05});o=x||w}else if(e==="epic"){const x=this.playSample("impact_low",{gain:.75,pitchVar:.05}),w=this.playSample("whoosh",{gain:.55,pitchVar:.06}),k=this.playSample("chime_hi",{gain:.62,pitchVar:.05}),V=this.playSample("pad_swell",{gain:.52,pitchVar:.04});o=x||w||k||V}else if(e==="legendary"){const x=this.playSample("impact_low",{gain:.85,pitchVar:.05}),w=this.playSample("whoosh",{gain:.58,pitchVar:.06}),k=this.playSample("shimmer",{gain:.68,pitchVar:.05}),V=this.playSample("coins_shower",{gain:.65,pitchVar:.06}),W=this.playSample("choir_pad",{gain:.58,pitchVar:.03});o=x||w||k||V||W}else{const x=this.playSample("boom_sub",{gain:.95,pitchVar:.04}),w=this.playSample("impact_low",{gain:.85,pitchVar:.05}),k=this.playSample("shimmer",{gain:.78,pitchVar:.05}),V=this.playSample("coins_cascade",{gain:.74,pitchVar:.06}),W=this.playSample("choir_pad",{gain:.68,pitchVar:.03});o=x||w||k||V||W}if(o)return;const n=this.ensureContext(),s=this.getOutputNode();if(!n||!s)return;const a=n.currentTime,r=e==="legendary"||e==="mythic"||e==="epic",l=n.createOscillator(),u=n.createGain();l.type="sine",l.frequency.setValueAtTime(r?180:140,a),l.frequency.exponentialRampToValueAtTime(38,a+(r?.55:.28)),u.gain.setValueAtTime(r?.28:.16,a),u.gain.exponentialRampToValueAtTime(1e-4,a+(r?.6:.3)),l.connect(u),u.connect(s),l.start(a),l.stop(a+.62);const c=n.createOscillator(),f=n.createGain();c.type="triangle",c.frequency.setValueAtTime(520,a),c.frequency.exponentialRampToValueAtTime(r?2100:1200,a+.35),f.gain.setValueAtTime(.07,a),f.gain.exponentialRampToValueAtTime(1e-4,a+.38),c.connect(f),f.connect(s),c.start(a),c.stop(a+.4)}playWinFanfare(e){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const s=o.currentTime,a={common:[440,554.37],uncommon:[440,554.37,659.25],rare:[523.25,659.25,783.99,1046.5],epic:[440,554.37,659.25,880,1108.73],legendary:[392,493.88,587.33,783.99,987.77,1174.66],mythic:[261.63,329.63,392,523.25,659.25,783.99,1046.5,1318.51]},r=a[e]||a.common,l=e==="mythic"?.065:e==="legendary"?.075:.06;r.forEach((u,c)=>{const f=o.createOscillator(),x=o.createGain(),w=s+c*l;f.type=e==="mythic"||e==="legendary"?"triangle":"sine",f.frequency.setValueAtTime(u,w),x.gain.setValueAtTime(.001,w),x.gain.linearRampToValueAtTime(e==="mythic"?.14:.1,w+.025),x.gain.exponentialRampToValueAtTime(1e-4,w+(e==="mythic"?.95:.52)),f.connect(x),x.connect(n),f.start(w),f.stop(w+1)}),e==="mythic"?this.vibrate([40,30,60,30,100]):(e==="legendary"||e==="epic")&&this.vibrate([30,20,45])}playCountTick(e){const o=performance.now();if(o-this.lastCountTickMs<45)return;this.lastCountTickMs=o;const n=Math.min(1,Math.max(0,e)),s=.88+n*.48;this.playSample("count_tick",{gain:.38,rate:s,pitchVar:.05})||this.playTick(.4+n*.5)}playCountDone(){this.playSample("count_done",{gain:.55,rate:1,pitchVar:.05})||this.playChargeTick(.95)}playLand(){this.playSample("land",{gain:.62,rate:1,pitchVar:.06})||this.playTick(.25)}playStamp(){this.playSample("stamp",{gain:.72,rate:1,pitchVar:.06})||this.playVaultBurst("common")}playCoin(){this.playSample("coin",{gain:.65,rate:1,pitchVar:.07})||this.playChargeTick(.88)}playError(){this.playSample("error",{gain:.58,rate:1,pitchVar:.05})||this.playNearMiss()}playUiClick(){this.playSample("ui_click",{gain:.42,rate:1,pitchVar:.08})||this.playTick(.75)}startRipLoop(){if(this.ripLoop)return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;this.ensureDefaultPreload();const n=e.createBiquadFilter();n.type="bandpass",n.frequency.setValueAtTime(1600,e.currentTime),n.Q.value=.8;const s=e.createGain();s.gain.setValueAtTime(.001,e.currentTime),s.gain.linearRampToValueAtTime(.35,e.currentTime+.04),n.connect(s),s.connect(o);const a=this.buffers.get("rip");if(a){const r=e.createBufferSource();r.buffer=a,r.loop=!0,r.playbackRate.setValueAtTime(.9,e.currentTime),r.connect(n),r.start(e.currentTime),this.ripLoop={source:r,gain:s,filter:n,isSample:!0}}else{const r=e.createOscillator();r.type="sawtooth",r.frequency.setValueAtTime(180,e.currentTime),r.connect(n),r.start(e.currentTime),this.ripLoop={source:r,gain:s,filter:n,isSample:!1}}}updateRipSpeed(e){if(!this.ripLoop||!this.ctx)return;const o=Math.min(1,Math.max(0,e)),n=this.ctx.currentTime,s=.75+o*1.15;this.ripLoop.gain.gain.setTargetAtTime(.08+o*.42,n,.02),this.ripLoop.isSample?this.ripLoop.source.playbackRate.setTargetAtTime(s,n,.02):this.ripLoop.source.frequency.setTargetAtTime(140+o*220,n,.02)}stopRipLoop(){if(!this.ripLoop)return;const e=this.ripLoop;this.ripLoop=null;try{if(this.ctx){const o=this.ctx.currentTime;e.gain.gain.cancelScheduledValues(o),e.gain.gain.setTargetAtTime(1e-4,o,.025),window.setTimeout(()=>{try{e.source.stop(),e.source.disconnect(),e.filter.disconnect(),e.gain.disconnect()}catch{}},100)}else e.source.stop()}catch{}}}const Ut=new en;function bo(t,e=!1){if(e||t==="jackpot"||t==="bolts_8000")return"jackpot";switch(t){case"bolts":return"bolts";case"vps_days":return"vps_days";case"vps_voucher":return"vps_voucher";case"lucky_crate":return"lucky_crate";case"two_x_token":return"two_x_token";case"wheel_recharge":return"wheel_recharge";case"site_slot":return"site_slot";case"vps_nano_pass":return"vps_nano_pass";case"badge":case"badge_2027":return"badge";default:return"lucky_crate"}}const vo={bolts:go,vps_days:Fo,vps_voucher:Uo,lucky_crate:zo,two_x_token:Lo,wheel_recharge:No,site_slot:Io,vps_nano_pass:Po,jackpot:Oo,badge:Do};function yr(t,e="w-5 h-5",o){const n=bo(t,!!o?.isJackpot);if(n==="bolts")return h("span",{className:`inline-flex items-center justify-center rounded-full border border-current shrink-0 ${e}`,style:{backgroundColor:"rgba(255, 255, 255, 0.08)"},"aria-hidden":"true",children:h(go,{className:"w-[62%] h-[62%] fill-current",strokeWidth:2.2})});const s=vo[n];return n==="jackpot"?h(s,{className:e,fill:"currentColor","aria-hidden":"true"}):h(s,{className:e,"aria-hidden":"true"})}const wr=({prizeType:t,isJackpot:e=!1,x:o,y:n,rotateDeg:s,size:a,color:r="#FFFFFF",boltCircleBg:l="#FFFFFF",boltIconColor:u="#0A1A3F"})=>{const c=bo(t,e),f=c==="bolts",x=a??(c==="jackpot"?24:f?16:20),w=-x/2,k=vo[c];return R("g",{transform:`translate(${o}, ${n}) rotate(${s})`,children:[f&&h("circle",{cx:"0",cy:"0",r:Math.round(x*.85),fill:l}),h(k,{width:x,height:x,x:w,y:w,stroke:f?u:r,fill:c==="jackpot"?r:f?u:"none",strokeWidth:c==="jackpot"?1.6:2.2})]})},tn={common:["#94A3B8","#CBD5E1","#E2E8F0"],uncommon:["#10B981","#34D399","#A7F3D0","#E2E8F0"],rare:["#22D3EE","#38BDF8","#A5F3FC","#8B5CF6"],epic:["#A855F7","#C084FC","#22D3EE","#F0ABFC","#FFFFFF"],legendary:["#F59E0B","#FBBF24","#FDE68A","#FFFFFF","#FB923C"],mythic:["#F43F5E","#FBBF24","#FDE047","#22D3EE","#A855F7","#FFFFFF"]},_r=({active:t,rarity:e,triggerKey:o})=>{const n=b.useRef(null),s=Ot[e],a=e==="legendary"||e==="mythic",r=e==="mythic";return b.useEffect(()=>{if(!t||typeof window<"u"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;const u=n.current;if(!u)return;const c=u.getContext("2d");if(!c)return;let f=0;const x=()=>{u.width=window.innerWidth*Math.min(window.devicePixelRatio||1,2),u.height=window.innerHeight*Math.min(window.devicePixelRatio||1,2),c.setTransform(Math.min(window.devicePixelRatio||1,2),0,0,Math.min(window.devicePixelRatio||1,2),0,0)};x(),window.addEventListener("resize",x);const w=window.innerWidth,k=window.innerHeight,V=tn[e],W=[],H=r?200:a?135:e==="epic"?88:e==="rare"?44:e==="uncommon"?28:18,J=e==="epic"||a,U=(te,ne,le,z=1)=>{for(let L=0;L<le;L++){const q=Math.random()*Math.PI*2,j=(2.6+Math.random()*(a?11.5:8.5))*z,pe=Math.random(),m=J&&pe<=.52;W.push({x:te,y:ne,vx:Math.cos(q)*j,vy:Math.sin(q)*j-(a?4.8:2.2),size:m?6+Math.random()*7:2.6+Math.random()*3.8,color:V[Math.floor(Math.random()*V.length)],alpha:1,decay:(J?.006:.011)+Math.random()*.008,rotation:Math.random()*Math.PI*2,vRot:(Math.random()-.5)*.25,tilt:Math.random()*Math.PI*2,vTilt:.08+Math.random()*.14,shape:m?"ribbon":"spark",gravity:m?.2:.12})}};U(w/2,k*.45,H,r?1.25:1);let C=null;(e==="epic"||a)&&(C=window.setTimeout(()=>{U(w*.12,k*.8,Math.floor(H*.45),1.35),U(w*.88,k*.8,Math.floor(H*.45),1.35)},220));const G=performance.now(),N=te=>{c.clearRect(0,0,w,k);const ne=te-G;if(ne<700){const z=ne/700,L=20+Math.pow(z,.6)*Math.max(w,k)*(a?.52:.32);c.save(),c.beginPath(),c.arc(w/2,k*.45,L,0,Math.PI*2),c.strokeStyle=s.color,c.globalAlpha=(1-z)*(a?.65:.35),c.lineWidth=(1-z)*(r?18:10),c.stroke(),c.restore()}let le=0;for(const z of W)if(!(z.alpha<=.01)){if(le++,z.vx*=.985,z.vy+=z.gravity,z.x+=z.vx,z.y+=z.vy,z.rotation+=z.vRot,z.tilt+=z.vTilt,z.alpha-=z.decay,c.save(),c.globalAlpha=Math.max(0,z.alpha),c.translate(z.x,z.y),c.rotate(z.rotation),c.fillStyle=z.color,z.shape==="ribbon"){const L=Math.cos(z.tilt);c.fillRect(-z.size/2,-z.size*.45*L/2,z.size,Math.max(1.5,Math.abs(z.size*.45*L)))}else c.shadowBlur=a?12:6,c.shadowColor=z.color,c.beginPath(),c.arc(0,0,z.size*.55,0,Math.PI*2),c.fill();c.restore()}(le>0||ne<750)&&(f=requestAnimationFrame(N))};return f=requestAnimationFrame(N),()=>{cancelAnimationFrame(f),C&&window.clearTimeout(C),window.removeEventListener("resize",x)}},[t,e,o,a,r,s.color]),h(xo,{children:t&&R(ot.div,{className:"pointer-events-none fixed inset-0 z-[90] overflow-hidden",initial:{opacity:0},animate:{opacity:1},exit:{opacity:0},transition:{duration:.25},children:[(e==="epic"||a)&&h(ot.div,{className:"absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 w-[140vmax] h-[140vmax] rounded-full",style:{background:r?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.22) 0deg 9deg, transparent 9deg 22deg, rgba(244,63,94,0.18) 22deg 28deg, transparent 28deg 45deg)":e==="legendary"?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.18) 0deg 10deg, transparent 10deg 30deg)":"repeating-conic-gradient(from 0deg, rgba(168,85,247,0.14) 0deg 10deg, transparent 10deg 36deg)",maskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)",WebkitMaskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)"},initial:{rotate:0,scale:.4,opacity:0},animate:{rotate:r?90:45,scale:1.05,opacity:[0,.9,.55]},transition:{duration:4.5,ease:"easeOut"}}),h(ot.div,{className:"absolute inset-0",style:{background:r?"radial-gradient(circle at 50% 45%, rgba(255,255,255,0.85), rgba(251,191,36,0.35) 35%, transparent 72%)":`radial-gradient(circle at 50% 45%, ${s.glow}, transparent 68%)`},initial:{opacity:a?.95:.45},animate:{opacity:0},transition:{duration:a?.65:.35,ease:"easeOut"}}),h("canvas",{ref:n,className:"w-full h-full"})]},`burst-${o}`)})},on="M466.0 847.5C468.2 847.2 470.5 846.7 472.5 845.8C484.4 840.0 495.5 832.8 507.5 827.3C512.6 825.0 518.1 823.6 523.5 822.3C528.1 821.3 532.8 820.6 537.5 820.3C543.5 820.0 549.5 820.2 555.5 820.7C566.2 821.5 576.8 823.3 587.5 824.3C594.5 825.0 601.5 825.6 608.5 825.6C637.2 825.9 665.8 824.9 694.5 825.3C699.9 825.4 705.2 826.3 710.5 827.3C719.2 829.0 727.7 832.0 736.5 833.3C743.4 834.3 750.5 834.3 757.5 834.3C760.5 834.2 763.5 833.6 766.5 833.0C789.2 828.2 811.9 823.2 834.5 818.0C837.1 817.4 839.6 816.5 842.0 815.5C844.9 814.3 847.9 813.1 850.5 811.3C853.8 808.9 857.0 806.2 859.5 803.0C861.2 800.8 862.1 798.0 862.5 795.3C862.9 792.2 862.3 788.9 861.3 785.9C858.6 778.4 853.3 772.1 849.0 765.5C845.0 759.3 840.3 753.4 837.3 746.7C835.3 742.2 834.0 737.4 833.0 732.5C831.9 727.0 831.5 721.4 831.3 715.8C831.0 708.0 831.8 700.2 831.8 692.5C831.8 686.2 831.5 679.9 830.5 673.7C829.5 667.9 827.9 662.2 825.7 656.8C823.8 652.0 821.2 647.5 818.2 643.3C815.0 638.9 811.3 634.9 807.3 631.3C798.6 623.4 788.1 617.6 777.6 612.4C767.7 607.5 757.3 603.5 747.0 599.6C739.0 596.6 730.9 593.8 723.2 590.2C719.8 588.6 716.5 586.9 713.6 584.6C711.5 582.9 709.4 580.9 708.3 578.5C707.4 576.6 707.2 574.3 707.6 572.2C708.0 569.9 709.1 567.7 710.5 565.9C712.3 563.6 714.7 561.8 717.2 560.4C720.6 558.5 724.4 557.4 728.2 556.8C732.6 556.1 737.2 556.2 741.7 556.7C746.6 557.3 751.4 558.6 756.1 560.2C761.8 562.2 767.2 564.8 772.7 567.3C776.6 569.1 780.6 571.1 784.8 572.0C787.3 572.5 790.0 572.6 792.5 572.0C794.9 571.4 797.1 570.0 798.8 568.2C800.7 566.2 802.0 563.6 802.7 560.9C803.5 557.7 803.4 554.3 802.7 551.0C801.9 547.3 800.3 543.8 798.2 540.6C795.3 536.3 791.6 532.6 787.5 529.4C782.4 525.5 776.7 522.4 770.8 520.0C763.9 517.2 756.6 515.4 749.2 514.4C741.0 513.3 732.6 513.3 724.4 514.2C715.8 515.2 707.3 517.3 699.3 520.6C691.4 523.9 683.9 528.4 677.4 534.0C671.4 539.2 666.3 545.6 662.8 552.7C659.8 558.8 658.2 565.6 657.8 572.4C657.5 578.3 658.3 584.3 660.3 589.9C662.3 595.4 665.6 600.4 669.6 604.6C674.5 609.7 680.4 613.8 686.6 617.2C693.2 620.8 700.2 623.6 707.3 626.0C716.9 629.2 726.8 631.6 736.4 634.7C742.6 636.7 748.8 638.8 754.6 641.9C758.0 643.7 761.3 645.8 764.0 648.6C766.0 650.7 767.6 653.3 768.4 656.1C769.2 658.8 769.2 661.8 768.5 664.5C767.7 667.4 766.0 670.0 763.8 672.0C761.0 674.6 757.5 676.2 753.9 677.2C749.5 678.4 744.8 678.6 740.2 678.3C734.3 677.9 728.5 676.6 722.9 674.8C715.8 672.5 709.0 669.3 702.4 665.8C698.0 663.5 693.6 661.0 688.9 659.4C686.4 658.6 683.7 658.0 681.1 658.4C678.6 658.8 676.2 660.0 674.4 661.8C672.3 663.9 670.9 666.6 670.1 669.4C669.1 672.9 669.0 676.6 669.4 680.2C669.9 684.4 671.2 688.5 673.2 692.2C675.8 697.0 679.5 701.1 683.6 704.6C689.5 709.6 696.4 713.3 703.6 716.1C711.6 719.2 720.0 721.1 728.5 722.0C737.9 723.0 747.5 722.7 756.8 721.0C764.3 719.6 771.6 717.3 778.3 713.6C784.5 710.3 790.1 705.8 794.6 700.4C798.4 695.8 801.4 690.5 803.3 684.8C804.9 679.9 805.6 674.7 805.6 669.6C805.6 666.5 805.4 663.4 805.8 660.3C806.0 658.8 806.4 657.2 807.4 656.1C808.1 655.3 809.1 654.8 810.2 654.8C811.3 654.9 812.3 655.6 813.1 656.4C814.8 658.3 815.7 660.8 816.4 663.2C817.5 667.2 817.9 671.4 818.0 675.5C818.1 680.8 817.4 686.1 816.2 691.3C814.7 697.6 812.4 703.7 809.6 709.6C806.6 715.8 803.0 721.8 799.1 727.5C794.5 734.2 789.4 740.6 783.6 746.4C777.3 752.7 770.3 758.3 762.8 763.1C755.1 768.0 746.7 771.9 738.0 774.8C728.5 778.0 718.6 779.9 708.6 780.8C698.4 781.7 688.1 781.5 677.9 780.4C670.0 779.6 662.2 778.1 654.6 776.0C650.3 774.8 646.0 773.4 641.8 771.7C637.7 770.0 633.6 768.0 630.1 765.2C627.7 763.3 625.6 760.9 624.4 758.1C623.5 756.1 623.2 753.9 623.1 751.7C622.9 747.8 623.4 743.9 623.5 740.0C623.6 735.4 623.1 730.7 621.6 726.4C620.6 723.5 619.0 720.7 616.9 718.5C615.1 716.7 612.7 715.4 610.2 714.9C607.6 714.4 604.8 714.8 602.3 715.7C599.3 716.8 596.6 718.6 594.2 720.7C590.8 723.6 588.0 727.2 585.4 730.9C582.4 735.2 579.8 739.8 576.8 744.1C575.2 746.3 573.4 748.5 571.2 750.1C569.6 751.2 567.7 752.0 565.8 752.0C563.8 752.1 561.8 751.3 560.2 750.1C558.1 748.5 556.6 746.2 555.5 743.8C553.8 740.1 553.0 736.0 552.5 732.0C551.8 726.3 551.8 720.5 551.8 714.8C551.7 654.4 551.9 594.0 551.6 533.6C551.6 504.1 551.6 474.6 551.5 445.1C551.5 423.4 551.6 401.7 551.0 380.0C550.8 372.0 550.4 364.0 549.4 356.1C548.7 350.6 547.6 345.0 545.7 339.8C544.4 336.1 542.6 332.5 540.2 329.4C537.9 326.4 535.0 323.8 531.8 321.7C528.0 319.2 523.8 317.4 519.4 316.2C514.0 314.6 508.4 313.9 502.8 313.6C496.0 313.3 489.1 313.8 482.4 315.0C474.9 316.4 467.5 318.6 460.5 321.9C454.3 324.8 448.3 328.5 443.4 333.3C439.2 337.4 435.8 342.3 433.6 347.7C431.4 353.0 430.6 358.8 430.2 364.5C429.7 372.5 430.0 380.6 430.0 388.6C429.8 458.4 430.2 528.1 429.9 597.9C429.8 628.7 429.5 659.5 429.1 690.3C428.9 703.5 428.6 716.7 427.4 729.9C426.8 736.6 425.9 743.4 424.3 750.0C423.1 754.9 421.4 759.8 418.8 764.1C416.6 767.8 413.6 771.0 410.2 773.6C405.4 777.3 399.9 779.8 394.3 782.0C385.7 785.4 376.6 787.9 368.1 791.6C361.3 794.6 354.6 798.3 349.4 803.6C346.7 806.4 344.4 809.6 343.1 813.2C342.0 816.3 341.6 819.6 342.0 822.8C342.4 826.3 343.7 829.6 345.8 832.3C348.5 835.8 352.3 838.3 356.3 840.1C362.6 843.0 369.4 844.4 376.2 845.3C384.1 846.4 392.0 846.8 400.0 847.1C422.0 847.8 444.0 847.9 466.0 847.5Z",nn="337 309 532 544",zt={M:{ecc:[0,10,16,26,18,24,16,18,22,22],blocks:[0,1,1,1,2,2,4,4,4,5],bits:0},L:{ecc:[0,7,10,15,20,26,18,20,24,30],blocks:[0,1,1,1,1,1,2,2,2,2],bits:1}};function Nt(t,e){let o=0;for(let n=7;n>=0;n--)o=o<<1^(o>>>7)*285,o^=(e>>>n&1)*t;return o&255}function rn(t){const e=new Array(t).fill(0);e[t-1]=1;let o=1;for(let n=0;n<t;n++){for(let s=0;s<e.length;s++)e[s]=Nt(e[s],o),s+1<e.length&&(e[s]^=e[s+1]);o=Nt(o,2)}return e}function an(t,e){const o=new Array(e.length).fill(0);for(const n of t){const s=n^o.shift();o.push(0),e.forEach((a,r)=>o[r]^=Nt(a,s))}return o}function to(t){let e=(16*t+128)*t+64;if(t>=2){const o=Math.floor(t/7)+2;e-=(25*o-10)*o-55,t>=7&&(e-=36)}return e}function sn(t){let e=Array.from(new TextEncoder().encode(t)),o=0,n="M";const s=(m,_)=>12+8*e.length<=(Math.floor(to(m)/8)-zt[_].ecc[m]*zt[_].blocks[m])*8;for(const m of["M","L"]){for(let _=1;_<=6&&!o;_++)s(_,m)&&(o=_,n=m);if(o)break}if(!o)for(o=6,n="L";!s(6,"L");)e=e.slice(0,-1);const a=zt[n],r=o*4+17,l=Math.floor(to(o)/8),u=l-a.ecc[o]*a.blocks[o],c=[],f=(m,_)=>{for(let S=_-1;S>=0;S--)c.push(m>>>S&1)};f(4,4),f(e.length,8),e.forEach(m=>f(m,8)),f(0,Math.min(4,u*8-c.length)),f(0,(8-c.length%8)%8);for(let m=236;c.length<u*8;m^=253)f(m,8);const x=[];for(let m=0;m<c.length;m+=8)x.push(c.slice(m,m+8).reduce((_,S)=>_<<1|S,0));const w=a.blocks[o],k=a.ecc[o],V=w-l%w,W=Math.floor(l/w),H=rn(k),J=[];for(let m=0,_=0;m<w;m++){const S=x.slice(_,_+W-k+(m<V?0:1));_+=S.length;const re=an(S,H);m<V&&S.push(0),J.push(S.concat(re))}const U=[];for(let m=0;m<J[0].length;m++)J.forEach((_,S)=>(m!==W-k||S>=V)&&U.push(_[m]));const C=Array.from({length:r},()=>new Array(r).fill(!1)),G=Array.from({length:r},()=>new Array(r).fill(!1)),N=(m,_,S)=>{C[_][m]=S,G[_][m]=!0};for(let m=0;m<r;m++)N(6,m,m%2===0),N(m,6,m%2===0);const te=(m,_)=>{for(let S=-4;S<=4;S++)for(let re=-4;re<=4;re++){const K=m+re,B=_+S,Se=Math.max(Math.abs(re),Math.abs(S));K>=0&&K<r&&B>=0&&B<r&&N(K,B,Se!==2&&Se!==4)}};if(te(3,3),te(r-4,3),te(3,r-4),o>1){const m=[6,r-7];m.forEach((_,S)=>m.forEach((re,K)=>{if(!(S===0&&K===0||S===0&&K===1||S===1&&K===0))for(let B=-2;B<=2;B++)for(let Se=-2;Se<=2;Se++)N(_+Se,re+B,Math.max(Math.abs(Se),Math.abs(B))!==1)}))}const ne=m=>{const _=a.bits<<3|m;let S=_;for(let B=0;B<10;B++)S=S<<1^(S>>>9)*1335;const re=(_<<10|S)^21522,K=B=>(re>>>B&1)!==0;for(let B=0;B<=5;B++)N(8,B,K(B));N(8,7,K(6)),N(8,8,K(7)),N(7,8,K(8));for(let B=9;B<15;B++)N(14-B,8,K(B));for(let B=0;B<8;B++)N(r-1-B,8,K(B));for(let B=8;B<15;B++)N(8,r-15+B,K(B));N(8,r-8,!0)};ne(0);let le=0;for(let m=r-1;m>=1;m-=2){m===6&&(m=5);for(let _=0;_<r;_++)for(let S=0;S<2;S++){const re=m-S,K=m+1&2?_:r-1-_;!G[K][re]&&le<U.length*8&&(C[K][re]=(U[le>>>3]>>>7-(le&7)&1)!==0,le++)}}const z=[(m,_)=>(m+_)%2===0,(m,_)=>_%2===0,m=>m%3===0,(m,_)=>(m+_)%3===0,(m,_)=>(Math.floor(m/3)+Math.floor(_/2))%2===0,(m,_)=>m*_%2+m*_%3===0,(m,_)=>(m*_%2+m*_%3)%2===0,(m,_)=>((m+_)%2+m*_%3)%2===0],L=m=>{for(let _=0;_<r;_++)for(let S=0;S<r;S++)!G[_][S]&&z[m](S,_)&&(C[_][S]=!C[_][S])},q=()=>{let m=0,_=0;for(let S=0;S<r;S++){let re=1,K=1;for(let B=0;B<r;B++)C[S][B]&&_++,B>0&&(re=C[S][B]===C[S][B-1]?re+1:1,K=C[B][S]===C[B-1][S]?K+1:1,re===5?m+=3:re>5&&m++,K===5?m+=3:K>5&&m++),S>0&&B>0&&C[S][B]===C[S-1][B]&&C[S][B]===C[S][B-1]&&C[S][B]===C[S-1][B-1]&&(m+=3)}return m+Math.floor(Math.abs(_*20-r*r*10)/(r*r))*10};let j=0,pe=1/0;for(let m=0;m<8;m++){L(m),ne(m);const _=q();_<pe&&(pe=_,j=m),L(m)}return L(j),ne(j),C}const It=1.4,Pt=60,bt=1/240,At=2600,cn=[[76,0],[77,2.02],[78,5.89],[79,10.04],[80,13.95],[81,15.91],[82,18.24],[83,18.95],[84,20.62],[85,21.5],[93,21.54],[94,24.04],[95,38.26],[96,62.61],[97,78.44],[98,99.99],[99,103.29]];function oo(t,e=30){const o=[{at:18/e,grab:!0},{at:19/e,turn:0},{at:20/e,turn:56.94},{at:21/e,turn:116.48,release:1760},{at:74/e,grab:!0}];return cn.forEach(([n,s])=>o.push({at:n/e,turn:n>=94?21.54+(s-21.54)*t:s})),o.push({at:104/e,turn:21.54+(103.29-21.54)*t,release:85}),o}function yo(t,e){return{th:t,w:e,held:!1,grabTh:t,holdTh:t,grabAt:0,turns:null,target:null,restUntil:0,settle:!1,t:0}}function gt(t,e,o){const n=o?360:180,s=o==="back"?180:0,a=(t-s)/n;return(e>25?Math.ceil(a):e<-25?Math.floor(a):Math.round(a))*n+s}function wo(t,e,o){if(t.held){t.th=t.holdTh,t.w=0;return}if(t.target!==null){const l=2*Math.sqrt(110)*.62;t.w+=(-110*(t.th-t.target)-l*t.w)*o,t.th+=t.w*o,Math.abs(t.th-t.target)<.03&&Math.abs(t.w)<1.5&&(t.th=t.target,t.w=0,e.autoSpin&&(t.target=null,t.restUntil=t.t+1.4));return}const n=e.autoSpin&&t.t>=t.restUntil?e.idle:0;let s=(t.w-n)*Math.exp(-e.k1*o);const a=e.k0*o;s=Math.abs(s)<=a?0:s-Math.sign(s)*a,t.w=n+s,t.th+=t.w*o,!e.autoSpin&&t.settle&&Math.abs(t.w)<160&&(t.target=gt(t.th,t.w,e.side),t.settle=!1)}function no(t,e){const o=t.turns||[];let n=t.grabAt,s=0;for(const a of o){if(a.at>=e){const r=a.at-n;return r<=1e-9?a.turn:s+(a.turn-s)*(e-n)/r}n=a.at,s=a.turn}return s}function _o(t,e,o,n){for(let s=0;s<e.length;s++){const a=e[s];if(!(a.at<=o||a.at>n)){if(a.grab){t.held=!0,t.target=null,t.grabTh=t.th,t.holdTh=t.th,t.grabAt=a.at;const r=[];for(let l=s+1;l<e.length&&!(e[l].grab||(typeof e[l].turn=="number"&&r.push(e[l]),typeof e[l].release=="number"));l++);t.turns=r}typeof a.release=="number"&&t.held&&(t.holdTh=t.grabTh+(typeof a.turn=="number"?a.turn:no(t,a.at)),t.th=t.holdTh,t.held=!1,t.w=a.release,t.turns=null)}}t.held&&t.turns&&(t.holdTh=t.grabTh+no(t,n))}let Et=null;function ln(){if(Et)return Et;const t={idle:42,k1:It,k0:Pt,autoSpin:!0,side:null},e=s=>{const a=oo(s),r=yo(0,42),l=Math.round(12/bt);for(let u=1;u<=l;u++){const c=u/240;_o(r,a,(u-1)/240,c),r.t=c,wo(r,t,bt)}return r.th};let o=.5,n=4;for(let s=0;s<40;s++){const a=(o+n)/2;e(a)<1800?o=a:n=a}return Et={length:12,steps:oo((o+n)/2)},Et}const un=[{label:"DATE",value:"FRI DEC 12"},{label:"TIME",value:"7:30 PM GMT+1:00"},{label:"USERNAME",value:"LOUIS.STUDIOS"}],ro=["#ecc94a","#f0a862","#f095ba","#e18ada","#b893f2"],io=1.328,ce=2,dt=1.2,fn=3*dt/360,vt=.866,yt=.5,So=(t,e)=>({left:-(dt*t*vt+4),top:-(dt*t*yt+4),width:t*(1+dt*vt)+12,height:e+dt*t*yt+12});function dn(t,e){const o=So(t,e),n=o.width*vt+o.height*yt,s=o.left+o.width/2,a=o.top+o.height/2;return(s-n/2*vt)*vt+(a-n/2*yt)*yt}function hn(t){const e=t.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);if(!e){const n=t.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);return n?[+n[1],+n[2],+n[3]]:[255,255,255]}let o=e[1];return o.length===3&&(o=o.split("").map(n=>n+n).join("")),[parseInt(o.slice(0,2),16),parseInt(o.slice(2,4),16),parseInt(o.slice(4,6),16)]}const ft=(t,e)=>{const[o,n,s]=hn(t);return`rgba(${o}, ${n}, ${s}, ${e})`};function pn(t,e){const o=.034*t,n=.057*t,s=t/2,a=ce,r=l=>l.toFixed(2);return`M${r(a+o)} ${r(a)}H${r(a+s-n)}A${r(n)} ${r(n)} 0 0 0 ${r(a+s+n)} ${r(a)}H${r(a+t-o)}A${r(o)} ${r(o)} 0 0 1 ${r(a+t)} ${r(a+o)}V${r(a+e-o)}A${r(o)} ${r(o)} 0 0 1 ${r(a+t-o)} ${r(a+e)}H${r(a+s+n)}A${r(n)} ${r(n)} 0 0 0 ${r(a+s-n)} ${r(a+e)}H${r(a+o)}A${r(o)} ${r(o)} 0 0 1 ${r(a)} ${r(a+e-o)}V${r(a+o)}A${r(o)} ${r(o)} 0 0 1 ${r(a+o)} ${r(a)}Z`}function mn(t,e){const[o,n,s,a]=e.split(/[\s,]+/).map(Number),r=60/Math.max(s,a),l=(100-s*r)/2,u=(100-a*r)/2,c=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path transform='translate(${l.toFixed(2)} ${u.toFixed(2)}) scale(${r.toFixed(5)}) translate(${-o} ${-n})' d='${t}' fill='none' stroke='#000' stroke-width='${(4.6/r).toFixed(1)}' stroke-linejoin='round'/></svg>`;return`url("data:image/svg+xml,${encodeURIComponent(c)}")`}const gn=`
.lsp-root{position:relative;overflow:hidden;isolation:isolate;touch-action:pan-y;cursor:grab;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;outline:none}
.lsp-root:active{cursor:grabbing}
.lsp-root:focus-visible .lsp-ring{opacity:1}
.lsp-ring{position:absolute;inset:6px;border-radius:14px;box-shadow:0 0 0 2px var(--lsp-ring);opacity:0;transition:opacity .2s;pointer-events:none}
.lsp-face{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.lsp-face *{box-sizing:border-box}
.lsp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;function xn({fields:t=un,link:e="https://louisstudios.dev",badge:o="LS",footer:n="louisstudios.dev",serial:s="#0042",markPath:a=on,markViewBox:r=nn,autoSpin:l=!0,spinSpeed:u=42,friction:c=1,defaultAngle:f=20,side:x,defaultSide:w="front",onSideChange:k,onFlick:V,demo:W=!1,demoScript:H,background:J="#000000",cardColor:U="#fffcff",groundColor:C="#cbc6cb",inkColor:G="#0b0b0c",badgeTextColor:N="#ffffff",lineColor:te="#cfccd2",colors:ne=ro,sheen:le=1,font:z='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',monoFont:L='ui-monospace, "SF Mono", SFMono-Regular, Menlo, "Roboto Mono", Consolas, "Liberation Mono", monospace',ariaLabel:q="Invite pass",className:j,style:pe}){const m=b.useRef(null),_=b.useRef(null),S=[b.useRef(null),b.useRef(null)],re=[b.useRef(null),b.useRef(null)],K=[b.useRef(null),b.useRef(null)],B=[b.useRef(null),b.useRef(null)],Se=b.useRef(null),me=b.useId().replace(/:/g,""),[Re,ye]=b.useState({w:0,h:0}),[ge,qe]=b.useState(!1),Ue=f+((x??w)==="back"?180:0),ve=b.useRef(yo(Ue,l?u:0)),A=b.useRef({params:{idle:u,k1:It*c,k0:Pt*c,autoSpin:l,side:x??null},demo:W,script:H||null,demoN:0,userAt:-1e9,side:Math.cos(Ue*Math.PI/180)>=0?"front":"back",onSideChange:k,onFlick:V,wake:()=>{},reduced:!1,grabX:0,pid:-1,samples:[]}).current;A.params={idle:u,k1:It*Math.max(.05,c),k0:Pt*Math.max(.05,c),autoSpin:l&&!ge,side:x??null},A.demo=W&&!ge,A.script=H||null,A.onSideChange=k,A.onFlick=V,A.reduced=ge,b.useLayoutEffect(()=>{const g=m.current;if(!g)return;const p=()=>ye({w:g.clientWidth,h:g.clientHeight});p();const P=new ResizeObserver(p);return P.observe(g),()=>P.disconnect()},[]),b.useEffect(()=>{const g=window.matchMedia?.("(prefers-reduced-motion: reduce)");if(!g)return;const p=()=>qe(g.matches);return p(),g.addEventListener?.("change",p),()=>g.removeEventListener?.("change",p)},[]);const ie=Math.max(0,Math.min(Re.h*.66,Re.w*.78*io)),M=ie/io,I=Math.max(1.5,M*.006),ee=b.useCallback(g=>{const p=_.current;if(!p||!M)return;p.style.transform=`rotateY(${g.toFixed(3)}deg)`;const P=g*Math.PI/180,y=Math.sin(P),O=Math.cos(P)>=0,F=O?0:1,ue=O?-y:y,v=.5+.8*ue,i=re[F].current;i&&(i.style.transform=`translate3d(${((v-1.1)*M).toFixed(2)}px,0,0)`);const E=K[F].current;if(E){const oe=dt*M,Y=((((O?.6:.025)-fn*g)*M-dn(M,ie))%oe+oe)%oe;E.style.transform=`translate3d(${(Y*vt).toFixed(2)}px,${(Y*yt).toFixed(2)}px,0)`}const D=B[F].current;D&&(D.style.opacity=(Math.min(1,Math.abs(y)*1.15)*.55).toFixed(3),D.style.transform=`scaleX(${ue<0?1:-1})`);const X=O?"front":"back";X!==A.side&&(A.side=X,A.onSideChange?.(X))},[M]);b.useEffect(()=>{const g=m.current;if(!g||!M)return;let p=0,P=-1,y=0,O=!0;const F=ve.current,ue=D=>{p=0;const X=D/1e3;for(P<0&&(P=X),y+=Math.min(.1,Math.max(0,X-P)),P=X;y>=bt;){y-=bt;const fe=F.t+bt;if(A.demo&&(F.turns||!F.held&&fe-A.userAt>6)){const Y=A.script||ln(),Q=Math.max(1,Math.round(Y.length*240)),he=A.demoN;A.demoN=he+1,_o(F,Y.steps,he/240,A.demoN/240),A.demoN>=Q&&(A.demoN=0)}F.t=fe,wo(F,A.params,bt)}if(!F.held&&Math.abs(F.th)>7200){const fe=Math.trunc(F.th/360)*360;F.th-=fe,F.grabTh-=fe,F.holdTh-=fe,F.target!==null&&(F.target-=fe)}ee(F.th+(F.held?0:F.w*y));const oe=F.held||F.target!==null||Math.abs(F.w)>.001||A.params.autoSpin||A.demo;O&&oe&&!document.hidden&&(p=requestAnimationFrame(ue))},v=()=>{p||!O||document.hidden||(P=-1,p=requestAnimationFrame(ue))};A.wake=v,ee(F.th),v();const i=new IntersectionObserver(([D])=>{O=D.isIntersecting,O?v():p&&(cancelAnimationFrame(p),p=0)});i.observe(g);const E=()=>{document.hidden&&p?(cancelAnimationFrame(p),p=0):v()};return document.addEventListener("visibilitychange",E),()=>{i.disconnect(),document.removeEventListener("visibilitychange",E),p&&cancelAnimationFrame(p),A.wake=()=>{}}},[M,ee]),b.useEffect(()=>{A.wake()},[l,W,ge,u,c,A]),b.useEffect(()=>{if(!x)return;const g=ve.current;x===A.side&&!g.held||(g.held=!1,g.target=gt(g.th,g.w>=0?100:-100,x),A.wake())},[x,A]),b.useEffect(()=>{if(!ge)return;const g=ve.current;g.w=0,A.wake()},[ge,A]);const d=()=>{A.userAt=ve.current.t,A.demoN=0,ve.current.held&&ve.current.turns&&(ve.current.held=!1,ve.current.turns=null)},De=g=>{if(g.button!==0||A.pid!==-1)return;const p=ve.current;d(),A.pid=g.pointerId,A.grabX=g.clientX,p.held=!0,p.turns=null,p.target=null,p.grabTh=p.th,p.holdTh=p.th,A.samples=[{t:performance.now(),th:p.th}];try{g.currentTarget.setPointerCapture(g.pointerId)}catch{}A.wake()},We=g=>{if(g.pointerId!==A.pid)return;const p=ve.current,P=200/Math.max(120,M);p.holdTh=p.grabTh+(g.clientX-A.grabX)*P;const y=performance.now();for(A.samples.push({t:y,th:p.holdTh});A.samples.length>2&&y-A.samples[0].t>100;)A.samples.shift();A.userAt=p.t},Ne=g=>{if(g.pointerId!==A.pid)return;A.pid=-1;const p=ve.current,P=performance.now(),y=A.samples.filter(F=>P-F.t<=90);let O=0;if(y.length>=2&&P-y[y.length-1].t<60){const F=y[0],ue=y[y.length-1];O=(ue.th-F.th)/Math.max(16,ue.t-F.t)*1e3}O=Math.max(-At,Math.min(At,O)),p.th=p.holdTh,p.held=!1,p.settle=!0,A.reduced?(p.w=0,p.target=gt(p.th,O,A.params.side)):p.w=O,Math.abs(O)>200&&A.onFlick?.(O),A.userAt=p.t,A.wake()},T=g=>{Se.current&&(Se.current.textContent=g)},we=g=>{const p=ve.current,P=g.key;if(["ArrowLeft","ArrowRight","Enter"," ","Home","End"].includes(P)){if(g.preventDefault(),d(),p.held=!1,P==="ArrowLeft"||P==="ArrowRight"){const y=P==="ArrowRight"?1:-1;if(A.reduced)p.target=gt(p.th+y*100,y,null);else{p.target=null;const O=y*(g.shiftKey?1500:720);p.w=(Math.sign(p.w)===y?p.w:0)+O,p.w=Math.max(-At,Math.min(At,p.w)),p.settle=!0,A.onFlick?.(p.w)}}else{const y=P==="Home"?"front":P==="End"||A.side==="front"?"back":"front";p.target=gt(p.th+(p.w>=0?1:-1)*.001,p.w>=0?1:-1,y),(P==="Enter"||P===" ")&&(p.target=gt(p.th+(p.w>=0?90:-90),p.w>=0?1:-1,y)),T(y==="front"?"Front of the pass":"Back of the pass")}A.wake()}},Z=b.useMemo(()=>e?sn(e):null,[e]),ae=b.useMemo(()=>{if(!Z)return"";let g="";return Z.forEach((p,P)=>p.forEach((y,O)=>y&&(g+=`M${O} ${P}h1v1h-1z`))),g},[Z]),be=b.useMemo(()=>mn(a,r),[a,r]),Ce=M?`path("${pn(M,ie)}")`:void 0,ze=ne.length?ne:ro,Ve=dt*M,st=[...ze,...ze.slice(0,-1).reverse()],Ge=`repeating-linear-gradient(120deg, ${st.map((g,p)=>`${g} ${(p/(st.length-1)*Ve).toFixed(1)}px`).join(", ")})`,Ye=So(M,ie),Ke=Math.max(11,M*.038),Ze=Math.max(14,M*.0725),pt=Math.max(11,M*.04),ct=(g,p)=>g-.145*p,mt=[[.105,.1535],[.2726,.3207],[.442,.4925]],nt=g=>({left:-ce,top:-ce,width:M+ce*2,height:ie+ce*2,clipPath:Ce,WebkitClipPath:Ce,background:C,transform:`${g?"rotateY(180deg) ":""}translateZ(${(I/2).toFixed(2)}px)`}),rt=g=>R(Ct,{children:[h("div",{style:{position:"absolute",inset:0,WebkitMaskImage:be,maskImage:be,WebkitMaskSize:`${(M*.0455).toFixed(2)}px`,maskSize:`${(M*.0455).toFixed(2)}px`,WebkitMaskPosition:`${ce}px ${ce}px`,maskPosition:`${ce}px ${ce}px`,overflow:"hidden"},children:h("div",{ref:K[g],style:{position:"absolute",left:ce+Ye.left,top:ce+Ye.top,width:Ye.width,height:Ye.height,background:Ge}})}),h("div",{ref:re[g],style:{position:"absolute",left:ce,top:ce+.5*ie-ie,width:M*2.2,height:ie*2,opacity:Math.max(0,Math.min(1,le)),background:`radial-gradient(${(M*.6).toFixed(1)}px ${(ie*.86).toFixed(1)}px at 50% 50%, ${U} 0%, ${U} 58%, ${ft(U,.75)} 72%, ${ft(U,.25)} 88%, ${ft(U,0)} 100%)`}}),h("div",{ref:B[g],style:{position:"absolute",inset:0,opacity:0,background:`linear-gradient(90deg, ${ft(G,0)} 0%, ${ft(G,0)} 30%, ${ft(G,.34)} 100%)`}}),h("div",{style:{position:"absolute",left:ce,width:M,top:ce+.785*ie,height:Math.max(1,M*.0026),background:`repeating-linear-gradient(90deg, ${te} 0 ${(M*.016).toFixed(1)}px, transparent ${(M*.016).toFixed(1)}px ${(M*.027).toFixed(1)}px)`}})]}),Ie=(g,p,P)=>{const[,,y,O]=r.split(/[\s,]+/).map(Number),F=g,ue=g*y/O;return h("svg",{viewBox:r,width:ue,height:F,style:{position:"absolute",left:ce+p-ue/2,top:ce+P-F/2,overflow:"visible"},"aria-hidden":"true",children:h("path",{d:a,fill:G})})},it={width:"100%",height:"100%",minHeight:360,background:J,perspective:`${(M*2.98).toFixed(1)}px`,perspectiveOrigin:"50% 50%",["--lsp-ring"]:ft(U,.85),...pe},He=`${me}-hint`;return R("div",{ref:m,className:`lsp-root${j?" "+j:""}`,style:it,role:"group","aria-roledescription":"invite pass","aria-label":q,"aria-describedby":He,tabIndex:0,onPointerDown:De,onPointerMove:We,onPointerUp:Ne,onPointerCancel:Ne,onLostPointerCapture:Ne,onKeyDown:we,children:[h("style",{children:gn}),M>0&&R("div",{ref:_,style:{position:"absolute",left:"50%",top:"50%",width:M,height:ie,marginLeft:-M/2,marginTop:-ie/2,transformStyle:"preserve-3d",transform:`rotateY(${ve.current.th}deg)`},children:[[-1,1].map(g=>h("div",{"aria-hidden":"true",style:{position:"absolute",left:(M-I)/2,top:.034*M,width:I,height:ie-.068*M,background:te,transform:`translateX(${(g*M/2).toFixed(2)}px) rotateY(90deg)`}},g)),R("div",{ref:S[0],className:"lsp-face",style:nt(0),children:[rt(0),t.slice(0,3).map((g,p)=>R(b.Fragment,{children:[h("div",{style:{position:"absolute",left:ce+.078*M,top:ce+ct(mt[p][0]*ie,Ke),fontFamily:L,fontSize:Ke,fontWeight:600,letterSpacing:M*.0022,lineHeight:1,whiteSpace:"nowrap",color:G},children:g.label}),h("div",{style:{position:"absolute",left:ce+.0765*M,top:ce+ct(mt[p][1]*ie,Ze),fontFamily:L,fontSize:Ze,fontWeight:400,lineHeight:1,whiteSpace:"nowrap",color:G},children:g.value})]},p)),Ie(.13*M,.861*M,.16*ie),Z&&h("svg",{viewBox:`0 0 ${Z.length} ${Z.length}`,width:.141*M,height:.141*M,shapeRendering:"crispEdges",style:{position:"absolute",left:ce+.0815*M,top:ce+.605*ie},role:"img","aria-label":`QR code: ${e}`,children:h("path",{d:ae,fill:G})}),h("div",{style:{position:"absolute",left:ce+.122*M-.0455*M,top:ce+.871*ie-.0455*M,width:.091*M,height:.091*M,borderRadius:"50%",background:G,color:N,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:z,fontWeight:800,fontSize:Math.max(11,M*.05),letterSpacing:-.04*M*.05},children:o}),h("div",{style:{position:"absolute",left:ce+.213*M,top:ce+.871*ie,transform:"translateY(-50%)",maxWidth:Math.max(0,M*(1-.072-.213-.035)-s.length*.62*Ke),overflow:"hidden",textOverflow:"ellipsis",padding:"0.2em 0",fontFamily:z,fontWeight:600,fontSize:pt,lineHeight:1,whiteSpace:"nowrap",color:G},children:n}),h("div",{style:{position:"absolute",right:ce+.072*M,top:ce+.866*ie,transform:"translateY(-50%)",fontFamily:L,fontWeight:500,fontSize:Ke,lineHeight:1,whiteSpace:"nowrap",color:G},children:s})]}),R("div",{ref:S[1],className:"lsp-face",style:nt(1),"aria-hidden":"true",children:[rt(1),Ie(.32*ie,.5*M,.415*ie)]})]}),h("span",{className:"lsp-ring","aria-hidden":"true"}),h("span",{id:He,className:"lsp-sr",children:"Drag or use the arrow keys to spin it. Enter turns it over."}),h("span",{ref:Se,className:"lsp-sr","aria-live":"polite"})]})}var bn=`#version 300 es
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
}`,ao=1920*1080*4,vn=class{constructor(t,e,o,n,s=0,a=0,r=2,l=ao,u=[]){$(this,"parentElement");$(this,"canvasElement");$(this,"gl");$(this,"program",null);$(this,"uniformLocations",{});$(this,"fragmentShader");$(this,"rafId",null);$(this,"lastRenderTime",0);$(this,"currentFrame",0);$(this,"speed",0);$(this,"currentSpeed",0);$(this,"providedUniforms");$(this,"mipmaps",[]);$(this,"hasBeenDisposed",!1);$(this,"resolutionChanged",!0);$(this,"textures",new Map);$(this,"minPixelRatio");$(this,"maxPixelCount");$(this,"isSafari",_n());$(this,"uniformCache",{});$(this,"textureUnitMap",new Map);$(this,"initProgram",()=>{const t=yn(this.gl,bn,this.fragmentShader);t&&(this.program=t)});$(this,"setupPositionAttribute",()=>{const t=this.gl.getAttribLocation(this.program,"a_position"),e=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,e);const o=[-1,-1,1,-1,-1,1,-1,1,1,-1,1,1];this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array(o),this.gl.STATIC_DRAW),this.gl.enableVertexAttribArray(t),this.gl.vertexAttribPointer(t,2,this.gl.FLOAT,!1,0,0)});$(this,"setupUniforms",()=>{const t={u_time:this.gl.getUniformLocation(this.program,"u_time"),u_pixelRatio:this.gl.getUniformLocation(this.program,"u_pixelRatio"),u_resolution:this.gl.getUniformLocation(this.program,"u_resolution")};Object.entries(this.providedUniforms).forEach(([e,o])=>{if(t[e]=this.gl.getUniformLocation(this.program,e),o instanceof HTMLImageElement){const n=`${e}AspectRatio`;t[n]=this.gl.getUniformLocation(this.program,n)}}),this.uniformLocations=t});$(this,"renderScale",1);$(this,"parentWidth",0);$(this,"parentHeight",0);$(this,"parentDevicePixelWidth",0);$(this,"parentDevicePixelHeight",0);$(this,"devicePixelsSupported",!1);$(this,"resizeObserver",null);$(this,"setupResizeObserver",()=>{this.resizeObserver=new ResizeObserver(([t])=>{if(t?.borderBoxSize[0]){const e=t.devicePixelContentBoxSize?.[0];e!==void 0&&(this.devicePixelsSupported=!0,this.parentDevicePixelWidth=e.inlineSize,this.parentDevicePixelHeight=e.blockSize),this.parentWidth=t.borderBoxSize[0].inlineSize,this.parentHeight=t.borderBoxSize[0].blockSize}this.handleResize()}),this.resizeObserver.observe(this.parentElement)});$(this,"handleVisualViewportChange",()=>{this.resizeObserver?.disconnect(),this.setupResizeObserver()});$(this,"handleResize",()=>{let t=0,e=0;const o=Math.max(1,window.devicePixelRatio),n=visualViewport?.scale??1;if(this.devicePixelsSupported){const c=Math.max(1,this.minPixelRatio/o);t=this.parentDevicePixelWidth*c*n,e=this.parentDevicePixelHeight*c*n}else{let c=Math.max(o,this.minPixelRatio)*n;if(this.isSafari){const f=Sn();c*=Math.max(1,f)}t=Math.round(this.parentWidth)*c,e=Math.round(this.parentHeight)*c}const s=Math.sqrt(this.maxPixelCount)/Math.sqrt(t*e),a=Math.min(1,s),r=Math.round(t*a),l=Math.round(e*a),u=r/Math.round(this.parentWidth);(this.canvasElement.width!==r||this.canvasElement.height!==l||this.renderScale!==u)&&(this.renderScale=u,this.canvasElement.width=r,this.canvasElement.height=l,this.resolutionChanged=!0,this.gl.viewport(0,0,this.gl.canvas.width,this.gl.canvas.height),this.render(performance.now()))});$(this,"render",t=>{if(this.hasBeenDisposed)return;if(this.program===null){console.warn("Tried to render before program or gl was initialized");return}const e=t-this.lastRenderTime;this.lastRenderTime=t,this.currentSpeed!==0&&(this.currentFrame+=e*this.currentSpeed),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.useProgram(this.program),this.gl.uniform1f(this.uniformLocations.u_time,this.currentFrame*.001),this.resolutionChanged&&(this.gl.uniform2f(this.uniformLocations.u_resolution,this.gl.canvas.width,this.gl.canvas.height),this.gl.uniform1f(this.uniformLocations.u_pixelRatio,this.renderScale),this.resolutionChanged=!1),this.gl.drawArrays(this.gl.TRIANGLES,0,6),this.currentSpeed!==0?this.requestRender():this.rafId=null});$(this,"requestRender",()=>{this.rafId!==null&&cancelAnimationFrame(this.rafId),this.rafId=requestAnimationFrame(this.render)});$(this,"setTextureUniform",(t,e)=>{if(!e.complete||e.naturalWidth===0)throw new Error(`Paper Shaders: image for uniform ${t} must be fully loaded`);const o=this.textures.get(t);o&&this.gl.deleteTexture(o),this.textureUnitMap.has(t)||this.textureUnitMap.set(t,this.textureUnitMap.size);const n=this.textureUnitMap.get(t);this.gl.activeTexture(this.gl.TEXTURE0+n);const s=this.gl.createTexture();this.gl.bindTexture(this.gl.TEXTURE_2D,s),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.gl.RGBA,this.gl.UNSIGNED_BYTE,e),this.mipmaps.includes(t)&&(this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR));const a=this.gl.getError();if(a!==this.gl.NO_ERROR||s===null){console.error("Paper Shaders: WebGL error when uploading texture:",a);return}this.textures.set(t,s);const r=this.uniformLocations[t];if(r){this.gl.uniform1i(r,n);const l=`${t}AspectRatio`,u=this.uniformLocations[l];if(u){const c=e.naturalWidth/e.naturalHeight;this.gl.uniform1f(u,c)}}});$(this,"areUniformValuesEqual",(t,e)=>t===e?!0:Array.isArray(t)&&Array.isArray(e)&&t.length===e.length?t.every((o,n)=>this.areUniformValuesEqual(o,e[n])):!1);$(this,"setUniformValues",t=>{this.gl.useProgram(this.program),Object.entries(t).forEach(([e,o])=>{let n=o;if(o instanceof HTMLImageElement&&(n=`${o.src.slice(0,200)}|${o.naturalWidth}x${o.naturalHeight}`),this.areUniformValuesEqual(this.uniformCache[e],n))return;this.uniformCache[e]=n;const s=this.uniformLocations[e];if(!s){console.warn(`Uniform location for ${e} not found`);return}if(o instanceof HTMLImageElement)this.setTextureUniform(e,o);else if(Array.isArray(o)){let a=null,r=null;if(o[0]!==void 0&&Array.isArray(o[0])){const l=o[0].length;if(o.every(u=>u.length===l))a=o.flat(),r=l;else{console.warn(`All child arrays must be the same length for ${e}`);return}}else a=o,r=a.length;switch(r){case 2:this.gl.uniform2fv(s,a);break;case 3:this.gl.uniform3fv(s,a);break;case 4:this.gl.uniform4fv(s,a);break;case 9:this.gl.uniformMatrix3fv(s,!1,a);break;case 16:this.gl.uniformMatrix4fv(s,!1,a);break;default:console.warn(`Unsupported uniform array length: ${r}`)}}else typeof o=="number"?this.gl.uniform1f(s,o):typeof o=="boolean"?this.gl.uniform1i(s,o?1:0):console.warn(`Unsupported uniform type for ${e}: ${typeof o}`)})});$(this,"getCurrentFrame",()=>this.currentFrame);$(this,"setFrame",t=>{this.currentFrame=t,this.lastRenderTime=performance.now(),this.render(performance.now())});$(this,"setSpeed",(t=1)=>{this.speed=t,this.setCurrentSpeed(document.hidden?0:t)});$(this,"setCurrentSpeed",t=>{this.currentSpeed=t,this.rafId===null&&t!==0&&(this.lastRenderTime=performance.now(),this.rafId=requestAnimationFrame(this.render)),this.rafId!==null&&t===0&&(cancelAnimationFrame(this.rafId),this.rafId=null)});$(this,"setMaxPixelCount",(t=ao)=>{this.maxPixelCount=t,this.handleResize()});$(this,"setMinPixelRatio",(t=2)=>{this.minPixelRatio=t,this.handleResize()});$(this,"setUniforms",t=>{this.setUniformValues(t),this.providedUniforms={...this.providedUniforms,...t},this.render(performance.now())});$(this,"handleDocumentVisibilityChange",()=>{this.setCurrentSpeed(document.hidden?0:this.speed)});$(this,"dispose",()=>{this.hasBeenDisposed=!0,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.gl&&this.program&&(this.textures.forEach(t=>{this.gl.deleteTexture(t)}),this.textures.clear(),this.gl.deleteProgram(this.program),this.program=null,this.gl.bindBuffer(this.gl.ARRAY_BUFFER,null),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,null),this.gl.bindRenderbuffer(this.gl.RENDERBUFFER,null),this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null),this.gl.getError()),this.resizeObserver&&(this.resizeObserver.disconnect(),this.resizeObserver=null),visualViewport?.removeEventListener("resize",this.handleVisualViewportChange),document.removeEventListener("visibilitychange",this.handleDocumentVisibilityChange),this.uniformLocations={},this.canvasElement.remove(),delete this.parentElement.paperShaderMount});if(t instanceof HTMLElement)this.parentElement=t;else throw new Error("Paper Shaders: parent element must be an HTMLElement");if(!document.querySelector("style[data-paper-shader]")){const x=document.createElement("style");x.innerHTML=wn,x.setAttribute("data-paper-shader",""),document.head.prepend(x)}const c=document.createElement("canvas");this.canvasElement=c,this.parentElement.prepend(c),this.fragmentShader=e,this.providedUniforms=o,this.mipmaps=u,this.currentFrame=a,this.minPixelRatio=r,this.maxPixelCount=l;const f=c.getContext("webgl2",n);if(!f)throw new Error("Paper Shaders: WebGL is not supported in this browser");this.gl=f,this.initProgram(),this.setupPositionAttribute(),this.setupUniforms(),this.setUniformValues(this.providedUniforms),this.setupResizeObserver(),visualViewport?.addEventListener("resize",this.handleVisualViewportChange),this.setSpeed(s),this.parentElement.setAttribute("data-paper-shader",""),this.parentElement.paperShaderMount=this,document.addEventListener("visibilitychange",this.handleDocumentVisibilityChange)}};function so(t,e,o){const n=t.createShader(e);return n?(t.shaderSource(n,o),t.compileShader(n),t.getShaderParameter(n,t.COMPILE_STATUS)?n:(console.error("An error occurred compiling the shaders: "+t.getShaderInfoLog(n)),t.deleteShader(n),null)):null}function yn(t,e,o){const n=t.getShaderPrecisionFormat(t.FRAGMENT_SHADER,t.MEDIUM_FLOAT),s=n?n.precision:null;s&&s<23&&(e=e.replace(/precision\s+(lowp|mediump)\s+float;/g,"precision highp float;"),o=o.replace(/precision\s+(lowp|mediump)\s+float/g,"precision highp float").replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g,"$1 highp $3"));const a=so(t,t.VERTEX_SHADER,e),r=so(t,t.FRAGMENT_SHADER,o);if(!a||!r)return null;const l=t.createProgram();return l?(t.attachShader(l,a),t.attachShader(l,r),t.linkProgram(l),t.getProgramParameter(l,t.LINK_STATUS)?(t.detachShader(l,a),t.detachShader(l,r),t.deleteShader(a),t.deleteShader(r),l):(console.error("Unable to initialize the shader program: "+t.getProgramInfoLog(l)),t.deleteProgram(l),t.deleteShader(a),t.deleteShader(r),null)):null}var wn=`@layer paper-shaders {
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
}`;function _n(){const t=navigator.userAgent.toLowerCase();return t.includes("safari")&&!t.includes("chrome")&&!t.includes("android")}function Sn(){const t=visualViewport?.scale??1,e=visualViewport?.width??window.innerWidth,o=window.innerWidth-document.documentElement.clientWidth,n=t*e+o,s=outerWidth/n,a=Math.round(100*s);return a%5===0?a/100:a===33?1/3:a===67?2/3:a===133?4/3:s}var kn={fit:"contain",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},Cn={fit:"none",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},ko={none:0,contain:1,cover:2},Co=`
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
`,Tn=`
  float hash11(float p) {
    p = fract(p * 0.3183099) + 0.1;
    p *= p + 19.19;
    return fract(p * p);
  }
`,To=`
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
${Tn}
${To}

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
`,An={simplex:1,warp:2,dots:3,wave:4,ripple:5,swirl:6,sphere:7},Mo={random:1,"2x2":2,"4x4":3,"8x8":4},En=`#version 300 es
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


${To}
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
`;function Tt(t){if(Array.isArray(t))return t.length===4?t:t.length===3?[...t,1]:Lt;if(typeof t!="string")return Lt;let e,o,n,s=1;if(t.startsWith("#"))[e,o,n,s]=$n(t);else if(t.startsWith("rgb"))[e,o,n,s]=Vn(t);else if(t.startsWith("hsl"))[e,o,n,s]=Fn(Bn(t));else return console.error("Unsupported color format",t),Lt;return[$t(e,0,1),$t(o,0,1),$t(n,0,1),$t(s,0,1)]}function $n(t){t=t.replace(/^#/,""),t.length===3&&(t=t.split("").map(a=>a+a).join("")),t.length===6&&(t=t+"ff");const e=parseInt(t.slice(0,2),16)/255,o=parseInt(t.slice(2,4),16)/255,n=parseInt(t.slice(4,6),16)/255,s=parseInt(t.slice(6,8),16)/255;return[e,o,n,s]}function Vn(t){const e=t.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\s*\)$/i);return e?[parseInt(e[1]??"0")/255,parseInt(e[2]??"0")/255,parseInt(e[3]??"0")/255,e[4]===void 0?1:parseFloat(e[4])]:[0,0,0,1]}function Bn(t){const e=t.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([0-9.]+))?\s*\)$/i);return e?[parseInt(e[1]??"0"),parseInt(e[2]??"0"),parseInt(e[3]??"0"),e[4]===void 0?1:parseFloat(e[4])]:[0,0,0,1]}function Fn(t){const[e,o,n,s]=t,a=e/360,r=o/100,l=n/100;let u,c,f;if(o===0)u=c=f=l;else{const x=(V,W,H)=>(H<0&&(H+=1),H>1&&(H-=1),H<.16666666666666666?V+(W-V)*6*H:H<.5?W:H<.6666666666666666?V+(W-V)*(.6666666666666666-H)*6:V),w=l<.5?l*(1+r):l+r-l*r,k=2*l-w;u=x(k,w,a+1/3),c=x(k,w,a),f=x(k,w,a-1/3)}return[u,c,f,s]}var $t=(t,e,o)=>Math.min(Math.max(t,e),o),Lt=[0,0,0,1];function Un(){if(typeof window>"u"){console.warn("Paper Shaders: can’t create an image on the server");return}const t=new Image;return t.src=zn,t}var zn="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";function Ln(t){const e=b.useRef(void 0),o=b.useCallback(n=>{const s=t.map(a=>{if(a!=null){if(typeof a=="function"){const r=a,l=r(n);return typeof l=="function"?l:()=>{r(null)}}return a.current=n,()=>{a.current=null}}});return()=>{s.forEach(a=>a?.())}},t);return b.useMemo(()=>t.every(n=>n==null)?null:n=>{e.current&&(e.current(),e.current=void 0),n!=null&&(e.current=o(n))},t)}function co(t){if(t.naturalWidth<1024&&t.naturalHeight<1024){if(t.naturalWidth<1||t.naturalHeight<1)return;const e=t.naturalWidth/t.naturalHeight;t.width=Math.round(e>1?1024*e:1024),t.height=Math.round(e>1?1024:1024/e)}}async function lo(t){const e={},o=[],n=a=>{try{return a.startsWith("/")||new URL(a),!0}catch{return!1}},s=a=>{try{return a.startsWith("/")?!1:new URL(a,window.location.origin).origin!==window.location.origin}catch{return!1}};return Object.entries(t).forEach(([a,r])=>{if(typeof r=="string"){if(!r){e[a]=Un();return}if(!n(r)){console.warn(`Uniform "${a}" has invalid URL "${r}". Skipping image loading.`);return}const l=new Promise((u,c)=>{const f=new Image;s(r)&&(f.crossOrigin="anonymous"),f.onload=()=>{co(f),e[a]=f,u()},f.onerror=()=>{console.error(`Could not set uniforms. Failed to load image at ${r}`),c()},f.src=r});o.push(l)}else r instanceof HTMLImageElement&&co(r),e[a]=r}),await Promise.all(o),e}var Ht=b.forwardRef(function({fragmentShader:e,uniforms:o,webGlContextAttributes:n,speed:s=0,frame:a=0,width:r,height:l,minPixelRatio:u,maxPixelCount:c,mipmaps:f,style:x,fallbackBack:w,fallbackFront:k,...V},W){const[H,J]=b.useState(!1),[U,C]=b.useState(!1),G=b.useRef(null),N=b.useRef(null),te=b.useRef(n);b.useEffect(()=>{let L=!1;return(async()=>{try{const j=await lo(o);if(L||!G.current||N.current)return;N.current=new vn(G.current,e,j,te.current,s,a,u,c,f),J(!0)}catch{L||C(!0)}})(),()=>{L=!0,N.current?.dispose(),N.current=null}},[e]),b.useEffect(()=>{let L=!1;return(async()=>{const j=await lo(o);L||N.current?.setUniforms(j)})(),()=>{L=!0}},[o,H]),b.useEffect(()=>{N.current?.setSpeed(s)},[s,H]),b.useEffect(()=>{N.current?.setMaxPixelCount(c)},[c,H]),b.useEffect(()=>{N.current?.setMinPixelRatio(u)},[u,H]),b.useEffect(()=>{N.current?.setFrame(a)},[a,H]);const ne=Ln([G,W]),le=r!==void 0||l!==void 0?{width:typeof r=="string"&&isNaN(+r)===!1?+r:r,height:typeof l=="string"&&isNaN(+l)===!1?+l:l,...x}:x,z=U?{backgroundColor:w||"#1e3a8a",backgroundImage:`radial-gradient(circle at 28% 22%, ${k||"#93c5fd"}66 0%, transparent 56%), radial-gradient(circle at 78% 76%, ${k||"#93c5fd"}44 0%, transparent 58%), radial-gradient(${k||"#ffffff"}33 1px, transparent 1px)`,backgroundSize:"100% 100%, 100% 100%, 6px 6px",...le}:le;return xe.jsx("div",{ref:ne,"data-webgl-fallback":U?"true":void 0,style:z,...V})});Ht.displayName="ShaderMount";function Nn(t,e){for(const o in t){if(o==="colors"){const n=Array.isArray(t.colors),s=Array.isArray(e.colors);if(!n||!s){if(Object.is(t.colors,e.colors)===!1)return!1;continue}if(t.colors?.length!==e.colors?.length||!t.colors?.every((a,r)=>a===e.colors?.[r]))return!1;continue}if(Object.is(t[o],e[o])===!1)return!1}return!0}var Ae={name:"Default",params:{...Cn,speed:1,frame:0,scale:.6,colorBack:"#000000",colorFront:"#00b2ff",shape:"sphere",type:"4x4",size:2}},Ro=b.memo(function({speed:e=Ae.params.speed,frame:o=Ae.params.frame,colorBack:n=Ae.params.colorBack,colorFront:s=Ae.params.colorFront,shape:a=Ae.params.shape,type:r=Ae.params.type,pxSize:l,size:u=l===void 0?Ae.params.size:l,fit:c=Ae.params.fit,scale:f=Ae.params.scale,rotation:x=Ae.params.rotation,originX:w=Ae.params.originX,originY:k=Ae.params.originY,offsetX:V=Ae.params.offsetX,offsetY:W=Ae.params.offsetY,worldWidth:H=Ae.params.worldWidth,worldHeight:J=Ae.params.worldHeight,...U}){const C={u_colorBack:Tt(n),u_colorFront:Tt(s),u_shape:An[a],u_type:Mo[r],u_pxSize:u,u_fit:ko[c],u_scale:f,u_rotation:x,u_offsetX:V,u_offsetY:W,u_originX:w,u_originY:k,u_worldWidth:H,u_worldHeight:J};return xe.jsx(Ht,{...U,speed:e,frame:o,fragmentShader:Rn,uniforms:C,fallbackBack:n,fallbackFront:s})}),_e={name:"Default",params:{...kn,fit:"cover",speed:0,frame:0,colorFront:"#94ffaf",colorBack:"#000c38",colorHighlight:"#eaff94",type:"8x8",size:2,colorSteps:2,originalColors:!1,inverted:!1}},In=b.memo(function({speed:e=_e.params.speed,frame:o=_e.params.frame,colorFront:n=_e.params.colorFront,colorBack:s=_e.params.colorBack,colorHighlight:a=_e.params.colorHighlight,image:r="",type:l=_e.params.type,colorSteps:u=_e.params.colorSteps,originalColors:c=_e.params.originalColors,inverted:f=_e.params.inverted,pxSize:x,size:w=x===void 0?_e.params.size:x,fit:k=_e.params.fit,scale:V=_e.params.scale,rotation:W=_e.params.rotation,originX:H=_e.params.originX,originY:J=_e.params.originY,offsetX:U=_e.params.offsetX,offsetY:C=_e.params.offsetY,worldWidth:G=_e.params.worldWidth,worldHeight:N=_e.params.worldHeight,...te}){const ne={u_image:r,u_colorFront:Tt(n),u_colorBack:Tt(s),u_colorHighlight:Tt(a),u_type:Mo[l],u_pxSize:w,u_colorSteps:u,u_originalColors:c,u_inverted:f,u_fit:ko[k],u_rotation:W,u_scale:V,u_offsetX:U,u_offsetY:C,u_originX:H,u_originY:J,u_worldWidth:G,u_worldHeight:N};return xe.jsx(Ht,{...te,speed:e,frame:o,fragmentShader:En,uniforms:ne})},Nn),Ee=741,ht={aspect:741/425,cornerRadius:25/Ee,notchRadius:21/Ee,perforation:562/Ee},$e={padding:57/Ee,labelTop:58/Ee,labelSize:19.72/Ee,labelLead:28/Ee,labelTracking:.016,nameTop:185/Ee,nameSize:64.79/Ee,nameLead:65/Ee,nameTracking:-.01,footerTop:348/Ee,footerSize:19.72/Ee,footerTracking:.016,stubSize:67.61/Ee,stubTracking:0,stubOpacity:.88,watermarkSize:144/Ee,watermarkOpacity:.6,watermarkColor:"#ffdcbe",inkColor:"#5a3520"},St={engine:"generative",colorBack:"#ef671c",colorFront:"#ffc691",colorHighlight:"#fe9046",shape:"warp",type:"random",size:.5,colorSteps:4,originalColors:!0,scale:1,rotation:0,offsetX:0,offsetY:0,speed:.4},kt={centreX:.62,centreY:.3,radius:.58,midStop:.45,colorLight:"#ffc691",colorMid:"#fe9046",colorDark:"#ef671c"};function Ao(t,e,o=ht){const n=o.cornerRadius*t,s=o.notchRadius*t,a=o.perforation*t;return[`M ${n} 0`,`L ${a-s} 0`,`A ${s} ${s} 0 0 0 ${a+s} 0`,`L ${t-n} 0`,`A ${n} ${n} 0 0 0 ${t} ${n}`,`L ${t} ${e-n}`,`A ${n} ${n} 0 0 0 ${t-n} ${e}`,`L ${a+s} ${e}`,`A ${s} ${s} 0 0 0 ${a-s} ${e}`,`L ${n} ${e}`,`A ${n} ${n} 0 0 0 0 ${e-n}`,`L 0 ${n}`,`A ${n} ${n} 0 0 0 ${n} 0`,"Z"].join(" ")}function Pn(t,e=3){const o=t.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=[];for(const s of o.split(" "))n.length<e?n.push(s):n[n.length-1]=`${n[n.length-1]} ${s}`;return n}function On(t,e){if(t.length===0)return 1;const{availableWidth:o,availableHeight:n,fontSize:s,lineHeight:a,tracking:r}=e;if(s<=0||o<=0)return 1;const l=Math.max(...t.map(f=>f.length)),u=(.6+r)*s,c=t.length*a;return Math.max(.05,Math.min(1,u>0?o/(l*u):1,c>0&&n>0?n/c:1))}var uo="(prefers-reduced-motion: reduce)";function Eo(){return b.useSyncExternalStore(t=>{const e=window.matchMedia(uo);return e.addEventListener("change",t),()=>e.removeEventListener("change",t)},()=>window.matchMedia(uo).matches,()=>!1)}function Dn(t){const[e,o]=b.useState({x:0,y:0}),n=Eo(),s=t>0&&!n;return b.useEffect(()=>{if(!s)return;let a=0,r=0;const l=c=>{if(document.hidden){a=0;return}r||(r=c);const f=(c-r)/1e3*t;o({x:.06*Math.sin(.37*f),y:.045*Math.cos(.23*f)}),a=requestAnimationFrame(l)},u=()=>{document.hidden?a&&(cancelAnimationFrame(a),a=0):a||(a=requestAnimationFrame(l))};return document.addEventListener("visibilitychange",u),document.hidden||(a=requestAnimationFrame(l)),()=>{a&&cancelAnimationFrame(a),document.removeEventListener("visibilitychange",u)}},[s,t]),s?e:{x:0,y:0}}function Hn(t,e){if(typeof document>"u")return"";const o=512,n=Math.max(1,Math.round(o/e)),s=document.createElement("canvas");s.width=o,s.height=n;const a=s.getContext("2d");if(!a)return"";a.fillStyle=t.colorDark,a.fillRect(0,0,o,n);const r=a.createRadialGradient(o*t.centreX,n*t.centreY,0,o*t.centreX,n*t.centreY,Math.max(1,o*t.radius));return r.addColorStop(0,t.colorLight),r.addColorStop(Math.min(.99,Math.max(.01,t.midStop)),t.colorMid),r.addColorStop(1,t.colorDark),a.fillStyle=r,a.fillRect(0,0,o,n),s.toDataURL("image/png")}function fo({name:t,presenter:e,event:o,venue:n,dates:s,stubText:a,watermark:r,width:l=Ee,geometry:u=ht,layout:c=$e,texture:f=St,gradient:x=kt,className:w}){const k=l/u.aspect,V=u.perforation*l,W=Eo(),H=Dn(f.engine==="image"?f.speed:0),J=Pn(t),U=On(J,{availableWidth:V-c.padding*l-.03*l,availableHeight:c.footerTop*l-c.nameTop*l-.02*l,fontSize:c.nameSize*l,lineHeight:c.nameLead*l,tracking:c.nameTracking}),C=b.useMemo(()=>f.engine==="image"?Hn(x,u.aspect):"",[f.engine,x,u.aspect]),G={position:"absolute",inset:0,width:l,height:k};return xe.jsxs("div",{className:`relative select-none ${w??""}`,style:{width:l,height:k,clipPath:`path('${Ao(l,k,u)}')`},children:[xe.jsx("div",{className:"absolute inset-0",style:{background:f.colorBack}}),f.engine==="image"&&C?xe.jsx(In,{image:C,colorBack:f.colorBack,colorFront:f.colorFront,colorHighlight:f.colorHighlight,type:f.type,size:f.size,colorSteps:f.colorSteps,originalColors:f.originalColors,scale:f.scale,rotation:f.rotation,offsetX:f.offsetX+H.x,offsetY:f.offsetY+H.y,fit:"cover",style:G}):xe.jsx(Ro,{colorBack:f.colorBack,colorFront:f.colorFront,shape:f.shape,type:f.type,size:f.size,scale:f.scale,rotation:f.rotation,offsetX:f.offsetX,offsetY:f.offsetY,speed:W?0:f.speed,style:G}),xe.jsx("div",{className:"absolute top-0 bottom-0",style:{left:V,width:Math.max(1,.0022*l),backgroundImage:`repeating-linear-gradient(to bottom, ${c.inkColor}55 0 ${.012*l}px, transparent ${.012*l}px ${.024*l}px)`}}),xe.jsx("div",{className:"pointer-events-none absolute grid place-items-center font-bold tabular-nums",style:{left:V,top:0,width:l-V,height:k,color:c.watermarkColor,opacity:c.watermarkOpacity},children:xe.jsx("span",{style:{writingMode:"vertical-rl",fontSize:c.watermarkSize*l,lineHeight:1,letterSpacing:"-0.04em"},children:r})}),xe.jsxs("div",{className:"absolute inset-0",style:{color:c.inkColor},children:[xe.jsxs("div",{className:"absolute whitespace-pre uppercase",style:{left:c.padding*l,top:c.labelTop*l,fontSize:c.labelSize*l,lineHeight:`${c.labelLead*l}px`,letterSpacing:`${c.labelTracking}em`},children:[e,`
`,o]}),xe.jsx("div",{className:"absolute font-medium",style:{left:c.padding*l,top:c.nameTop*l,fontSize:c.nameSize*l*U,lineHeight:`${c.nameLead*l*U}px`,letterSpacing:`${c.nameTracking}em`},children:J.map((N,te)=>xe.jsx("div",{children:N},te))}),xe.jsxs("div",{className:"absolute whitespace-nowrap uppercase",style:{left:c.padding*l,top:c.footerTop*l,fontSize:c.footerSize*l,letterSpacing:`${c.footerTracking}em`},children:[n," · ",s]}),xe.jsx("div",{className:"absolute grid place-items-center font-medium whitespace-nowrap uppercase",style:{left:V,top:0,width:l-V,height:k,fontSize:c.stubSize*l,letterSpacing:`${c.stubTracking}em`,opacity:c.stubOpacity},children:xe.jsx("span",{style:{writingMode:"vertical-rl"},children:a})})]})]})}function qn({children:t,clipPath:e,maxTilt:o=9,scale:n=1.02,glare:s=.16,className:a}){const r=b.useRef(null),l=b.useRef(null),[u,c]=b.useState(!1),f=b.useCallback(w=>{const k=r.current;if(!k)return;const V=k.getBoundingClientRect(),W=(w.clientX-V.left)/V.width-.5,H=(w.clientY-V.top)/V.height-.5;k.style.transform=`perspective(1200px) rotateX(${-(H*2)*o}deg) rotateY(${W*2*o}deg) scale(${n})`,l.current&&(l.current.style.background=`radial-gradient(38% 55% at ${(W+.5)*100}% ${(H+.5)*100}%, rgba(255,255,255,${s}) 0%, rgba(255,255,255,0) 70%)`)},[o,n,s]),x=b.useCallback(()=>{c(!1),r.current&&(r.current.style.transform="perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)"),l.current&&(l.current.style.background="transparent")},[]);return xe.jsxs("div",{ref:r,onPointerEnter:()=>c(!0),onPointerMove:f,onPointerLeave:x,className:`relative w-fit will-change-transform ${a??""}`,style:{transition:u?"none":"transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",transform:"perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)",transformStyle:"preserve-3d"},children:[t,s>0&&xe.jsx("div",{ref:l,"aria-hidden":!0,className:"pointer-events-none absolute inset-0",style:{clipPath:e,transition:u?"none":"background 420ms ease-out"}})]})}function Wn({tilt:t,...e}){const o=e.width??Ee,n=e.geometry??ht;return t===!1?xe.jsx(fo,{...e}):xe.jsx(qn,{clipPath:`path('${Ao(o,o/n.aspect,n)}')`,...t,children:xe.jsx(fo,{...e})})}const jn='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Helvetica Neue", Arial, sans-serif',se=t=>`calc(var(--bc-u, 1px) * ${t})`;function Me(t,e){const o=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((t||"").trim());if(!o)return e;let n=o[1];n.length===3&&(n=n[0]+n[0]+n[1]+n[1]+n[2]+n[2]);const s=parseInt(n,16);return[(s>>16&255)/255,(s>>8&255)/255,(s&255)/255]}const Te=(t,e)=>`rgba(${Math.round(t[0]*255)}, ${Math.round(t[1]*255)}, ${Math.round(t[2]*255)}, ${e})`,xt=(t,e,o)=>Math.min(o,Math.max(e,t)),_t=(t,e,o)=>{const n=xt((o-t)/(e-t),0,1);return n*n*(3-2*n)},Xn="attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }",Gn=`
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
}`;function Yn({children:t,after:e,label:o="Hold to burn",holdMs:n=1600,burnMs:s=4e3,restoreMs:a=2400,burned:r,defaultBurned:l=!1,onBurnedChange:u,onConfirm:c,onCancel:f,onAfterAction:x,colors:w=["#6e0f14","#ee4136","#ff9a2e","#fffaf2"],glow:k="#5a3df2",background:V="#ffffff",afterBackground:W="#050507",font:H=jn,disabled:J=!1,demo:U=!1,className:C,style:G}){const N=b.useRef(null),te=b.useRef(null),ne=b.useRef(null),le=b.useRef(null),z=b.useRef(null),L=b.useRef(null),q=r!==void 0?r:l,[j,pe]=b.useState(q?"after":"before"),[m,_]=b.useState(!1),[S,re]=b.useState(!1),[K,B]=b.useState(""),Se=b.useId(),me=b.useRef({phase:q?"burned":"idle",c:0,p:q?1:0,hold:!1,demoHold:!1,demoT:0,since:1e9,ox:0,oy:0,w:0,h:0,t0:0,last:0,raf:0,lastTouch:-1e9,seed:3.7}),Re=b.useRef({holdMs:n,burnMs:s,restoreMs:a,onBurnedChange:u,onConfirm:c,onCancel:f,colors:w,glow:k,background:V,afterBackground:W,demo:U,disabled:J,controlled:r!==void 0});Re.current={holdMs:n,burnMs:s,restoreMs:a,onBurnedChange:u,onConfirm:c,onCancel:f,colors:w,glow:k,background:V,afterBackground:W,demo:U,disabled:J,controlled:r!==void 0};const ye=b.useRef({kick(){},burn(){},restore(){}});b.useEffect(()=>{if(typeof window>"u"||!window.matchMedia)return;const I=window.matchMedia("(prefers-reduced-motion: reduce)"),ee=()=>_(I.matches);return ee(),I.addEventListener?.("change",ee),()=>I.removeEventListener?.("change",ee)},[]),b.useEffect(()=>{const I=N.current,ee=le.current;if(!I)return;const d=me.current;let De=!1,We=!0,Ne=!1,T=null,we=null,Z={},ae=1;if(ee&&!m){try{if(window.__burnConfirm2d||(T=ee.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,powerPreference:"low-power"})),T){const g=(P,y)=>{const O=T.createShader(P);return T.shaderSource(O,y),T.compileShader(O),O},p=T.createProgram();if(T.attachShader(p,g(T.VERTEX_SHADER,Xn)),T.attachShader(p,g(T.FRAGMENT_SHADER,Gn)),T.linkProgram(p),!T.getProgramParameter(p,T.LINK_STATUS))T=null;else{T.useProgram(p);const P=T.createBuffer();T.bindBuffer(T.ARRAY_BUFFER,P),T.bufferData(T.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),T.STATIC_DRAW);const y=T.getAttribLocation(p,"p");T.enableVertexAttribArray(y),T.vertexAttribPointer(y,2,T.FLOAT,!1,0,0);for(const O of["u_res","u_org","u_s","u_t","u_r","u_heat","u_mode","u_fl","u_smoke","u_stars","u_seed","u_c0","u_c1","u_c2","u_c3","u_glow","u_dark","u_paper"])Z[O]=T.getUniformLocation(p,O)}}}catch{T=null}if(!T)try{we=ee.getContext("2d")}catch{we=null}re(!T&&!we)}else re(!0);const be=!!(T||we),Ce=g=>{g.preventDefault(),Ne=!0},ze=()=>{Ne=!1,ye.current.kick()};ee?.addEventListener("webglcontextlost",Ce),ee?.addEventListener("webglcontextrestored",ze);const Ve=()=>{const g=I.getBoundingClientRect();d.w=g.width,d.h=g.height;const p=xt(Math.min(g.width,g.height)/600,1,1.6);I.style.setProperty("--bc-u",`${p}px`);const P=z.current;if(P){const y=P.getBoundingClientRect();y.width&&(d.ox=y.left-g.left+y.width/2,d.oy=y.top-g.top+y.height/2)}else d.ox=g.width/2,d.oy=g.height*.56;if(ee&&be){ae=Math.min(window.devicePixelRatio||1,2);const y=Math.sqrt(22e5/Math.max(1,g.width*g.height));ae=Math.max(.75,Math.min(ae,y));const O=Math.max(1,Math.round(g.width*ae)),F=Math.max(1,Math.round(g.height*ae));(ee.width!==O||ee.height!==F)&&(ee.width=O,ee.height=F)}};Ve();const st=typeof ResizeObserver<"u"?new ResizeObserver(()=>{Ve(),ye.current.kick()}):null;st?.observe(I);const Ge=g=>{let p=0;for(const[O,F]of[[0,0],[d.w,0],[0,d.h],[d.w,d.h]])p=Math.max(p,Math.hypot((O-d.ox)/g*.86,(F-d.oy)/g));const P=p*1.12+.05,y=d.p;return d.phase==="burning"?P*(.11*(1-Math.pow(1-Math.min(1,y/.12),2))+.6*y+.29*Math.pow(y,8)):d.phase==="restoring"?P*(.65*y+.35*Math.pow(y,10)):d.phase==="burned"?P:0},Ye=g=>{const p=Re.current,P=Me(p.colors[0],[.43,.06,.08]),y=Me(p.colors[1],[.93,.25,.21]),O=Me(p.colors[2],[1,.6,.18]),F=Me(p.glow,[.35,.24,.95]),ue=L.current,v=z.current,i=ne.current,E=te.current,D=d.phase==="idle"?xt(1-d.since/950,0,1):0;if(ue&&v){const X=d.phase==="idle"?Math.max(d.c,0):1,oe=D>0?0:(1-X)*100;ue.style.clipPath=`inset(0 ${oe.toFixed(2)}% 0 0)`,ue.style.opacity=D>0?String(Math.min(1,D*1.6)):X>.001?"1":"0";const fe=D>0?1:X;ue.style.background=D>0?`linear-gradient(90deg, ${Te(y,1)}, ${Te(O,1)} 60%, ${Te([1,.84,.35],1)})`:`linear-gradient(90deg, ${Te(P,1)} 0%, ${Te(y,1)} ${(fe*52).toFixed(1)}%, ${Te(O,1)} ${(fe*93).toFixed(1)}%, ${Te([1,.84,.35],1)} ${(fe*99.5).toFixed(1)}%)`;const Y=d.phase==="idle"?Math.max(_t(.3,1,d.c),D*.8):0;v.style.boxShadow=Y>.01?`0 0 ${(4+16*Y).toFixed(1)}px ${Te(O,.55*Y)}, 0 0 ${(10+30*Y).toFixed(1)}px ${Te(F,.35*Y)}`:"none";const Q=d.hold||d.demoHold?1:0,he=m?0:d.c*d.c*.9*Q,Pe=Math.sin(g*.09)*he,Le=Math.cos(g*.13)*he;v.style.transform=`translate(${Pe.toFixed(2)}px, ${Le.toFixed(2)}px) scale(${(1-.035*Q).toFixed(3)})`}if(i&&E){const X=Math.max(1,Math.min(d.w,d.h));if(m||!be){const oe=d.phase==="burned"||d.phase==="burning"?1:0;i.style.opacity=String(oe),i.style.visibility="visible",i.style.background=p.afterBackground,i.style.webkitMaskImage=i.style.maskImage="none",E.style.visibility="visible"}else if(i.style.opacity="1",i.style.background="transparent",d.phase==="idle")i.style.visibility="hidden",E.style.visibility="visible";else if(d.phase==="burned")i.style.visibility="visible",i.style.webkitMaskImage=i.style.maskImage="none",E.style.visibility="hidden";else{const oe=Ge(X)*X,fe=`radial-gradient(ellipse ${(oe/.86*.78).toFixed(1)}px ${(oe*.76).toFixed(1)}px at ${d.ox.toFixed(1)}px ${d.oy.toFixed(1)}px, #000 84%, transparent 100%)`;i.style.visibility="visible",E.style.visibility="visible",i.style.webkitMaskImage=i.style.maskImage=fe}}},Ke=g=>{if(!ee||!be||Ne)return;const p=Re.current,P=Math.max(1,Math.min(d.w,d.h)),y=Ge(P),O=d.phase==="idle"?Math.max(_t(.6,1,d.c),Math.pow(xt(1-d.since/700,0,1),2)*.55):1,F=d.phase==="restoring"?_t(.05,.6,1-d.p):d.phase==="idle"?Math.pow(xt(1-d.since/2600,0,1),1.5):0,ue=d.phase==="burning"?1-_t(.86,1,d.p):d.phase==="restoring"?_t(0,.08,1-d.p):0,v=d.phase==="idle"&&O<=0&&F<=0;if(T){if(T.viewport(0,0,ee.width,ee.height),v){d.t0=g,T.clearColor(0,0,0,0),T.clear(T.COLOR_BUFFER_BIT);return}const i=(E,D)=>T.uniform3f(Z[E],D[0],D[1],D[2]);T.uniform2f(Z.u_res,ee.width,ee.height),T.uniform2f(Z.u_org,d.ox*ae,d.oy*ae),T.uniform1f(Z.u_s,P*ae),T.uniform1f(Z.u_t,(g-d.t0)%6e5/1e3+4),T.uniform1f(Z.u_r,y),T.uniform1f(Z.u_heat,O),T.uniform1f(Z.u_mode,d.phase==="restoring"?1:0),T.uniform1f(Z.u_fl,ue),T.uniform1f(Z.u_smoke,F),T.uniform1f(Z.u_stars,d.phase==="burned"?.35:1),T.uniform1f(Z.u_seed,d.seed),i("u_c0",Me(p.colors[0],[.43,.06,.08])),i("u_c1",Me(p.colors[1],[.93,.25,.21])),i("u_c2",Me(p.colors[2],[1,.6,.18])),i("u_c3",Me(p.colors[3],[1,.96,.92])),i("u_glow",Me(p.glow,[.35,.24,.95])),i("u_dark",Me(p.afterBackground,[.02,.02,.03])),i("u_paper",Me(p.background,[1,1,1])),T.drawArrays(T.TRIANGLE_STRIP,0,4)}else if(we){const i=we;if(i.setTransform(ae,0,0,ae,0,0),i.clearRect(0,0,d.w,d.h),v)return;const E=y*P,D=Y=>1+.1*Math.sin(Y*3+d.seed)+.055*Math.sin(Y*5+1.3+g*5e-4)+.03*Math.sin(Y*9+2.1-g*8e-4),X=Y=>{i.beginPath();for(let Q=0;Q<=200;Q++){const he=Q/200*Math.PI*2,Pe=E*D(he)*Y,Le=d.ox+Math.cos(he)*Pe/.86,Be=d.oy+Math.sin(he)*Pe;Q?i.lineTo(Le,Be):i.moveTo(Le,Be)}i.closePath()};if(E<2){const Y=10+60*O,Q=i.createRadialGradient(d.ox,d.oy,0,d.ox,d.oy,Y);Q.addColorStop(0,Te(Me(p.colors[3],[1,.96,.92]),O)),Q.addColorStop(.6,Te(Me(p.colors[2],[1,.6,.18]),.35*O)),Q.addColorStop(1,Te(Me(p.colors[2],[1,.6,.18]),0)),i.fillStyle=Q,i.fillRect(d.ox-Y,d.oy-Y,Y*2,Y*2);return}i.lineJoin="round";const oe=Me(p.colors[3],[1,.98,.95]),fe=Me(p.glow,[.35,.24,.95]);X(1),i.shadowColor=Te(oe,1),i.shadowBlur=34,i.fillStyle=Te(oe,1),i.fill(),i.fill(),i.shadowBlur=0,X(.985),i.fillStyle=p.afterBackground,i.fill(),i.save(),X(.985),i.clip(),X(.985),i.shadowColor=Te(fe,1),i.shadowBlur=30,i.strokeStyle=Te(fe,.9),i.lineWidth=10,i.stroke(),i.shadowColor=Te(Me(p.colors[1],[.93,.25,.21]),1),i.shadowBlur=10,i.strokeStyle=Te(oe,1),i.lineWidth=4,i.stroke(),i.restore(),i.shadowBlur=0}},Ze=g=>{d.phase=g,pe(g==="idle"?"before":g==="burned"?"after":"moving")},pt=()=>{Ve(),d.c=1,d.p=0,d.hold=!1,d.demoHold=!1,d.demoT=0,Ze("burning")},ct=()=>{Ve(),d.phase==="burned"&&(d.p=1),d.demoT=0,Ze("restoring")},mt=g=>{const p=Re.current,P=p.demo&&!m&&d.last-d.lastTouch>3e3;P||(d.demoHold=!1);let y=g,O=0;for(d.since+=g;y>0&&O++<8;)if(d.phase==="idle")if(d.hold||d.demoHold){const F=(1-d.c)*p.holdMs;if(y>=F){y-=F;const ue=d.hold;pt(),ue&&(p.onConfirm?.(),p.onBurnedChange?.(!0));continue}d.c+=y/p.holdMs,y=0}else if(P&&d.c<=0){const F=2700-d.demoT;if(y>=F){y-=F,d.demoT=0,Ve(),d.demoHold=!0;continue}d.demoT+=y,y=0}else d.c=Math.max(0,d.c-y/420),y=0;else if(d.phase==="burning"){const F=m||!be?260:p.burnMs,ue=(1-d.p)*F;if(y>=ue){y-=ue,d.p=1,Ze("burned");continue}d.p+=y/F,y=0}else if(d.phase==="burned"){if(P){const F=900-d.demoT;if(y>=F){y-=F,ct();continue}d.demoT+=y}y=0}else{const F=m||!be?260:p.restoreMs,ue=d.p*F;if(y>=ue){y-=ue,d.p=0,d.c=0,d.since=m||!be?1e9:y,d.demoT=0,Ze("idle");continue}d.p-=y/F,y=0}},nt=()=>{const g=Re.current;return d.phase==="burning"||d.phase==="restoring"?!0:d.phase==="burned"?be||g.demo:d.hold||d.demoHold||d.c>0||d.since<2700||g.demo&&!m},rt=g=>{if(d.raf=0,De)return;const p=d.last?xt(g-d.last,0,100):0;d.last=g,mt(p),Ye(g),Ke(g),We&&!document.hidden&&nt()?d.raf=requestAnimationFrame(rt):d.last=0},Ie=()=>{!d.raf&&!De&&(d.raf=requestAnimationFrame(rt))};ye.current={kick:Ie,burn:()=>{if(d.phase==="idle"||d.phase==="restoring"){const g=d.phase==="restoring"?d.p:0;pt(),d.p=g,Ie()}},restore:()=>{(d.phase==="burned"||d.phase==="burning")&&(ct(),Ie())}};const it=typeof IntersectionObserver<"u"?new IntersectionObserver(g=>{We=g[0]?.isIntersecting??!0,We&&Ie()}):null;it?.observe(I);const He=()=>{document.hidden||Ie()};return document.addEventListener("visibilitychange",He),Ye(0),Ke(0),Ie(),()=>{De=!0,d.raf&&cancelAnimationFrame(d.raf),d.raf=0,d.last=0,st?.disconnect(),it?.disconnect(),document.removeEventListener("visibilitychange",He),ee?.removeEventListener("webglcontextlost",Ce),ee?.removeEventListener("webglcontextrestored",ze)}},[m]),b.useEffect(()=>{r!==void 0&&(r?ye.current.burn():ye.current.restore())},[r]),b.useEffect(()=>{ye.current.kick()},[U,w,k,V,W]),b.useEffect(()=>{const I=te.current,ee=ne.current;I&&(j==="before"?I.removeAttribute("inert"):I.setAttribute("inert","")),ee&&(j==="after"?ee.removeAttribute("inert"):ee.setAttribute("inert",""))},[j]);const ge=()=>{me.current.lastTouch=me.current.last||performance.now(),me.current.demoHold=!1},qe=()=>{if(J)return;const I=me.current;ge(),I.phase==="idle"&&(I.hold=!0,ye.current.kick())},Ue=()=>{const I=me.current;I.hold&&(I.hold=!1,I.phase==="idle"&&I.c>.02&&I.c<1&&f?.(),ye.current.kick())},ve=()=>{ge(),r===void 0&&ye.current.restore(),u?.(!1)},ke="#6f6f76",A=R(Ct,{children:[h("div",{style:{fontSize:se(11),lineHeight:1.3,color:ke,letterSpacing:"0.01em"},children:"Project, Harbor Notes"}),h("div",{role:"heading","aria-level":2,style:{fontSize:se(24),lineHeight:1.2,fontWeight:650,color:"#111113",letterSpacing:"-0.02em",marginTop:se(7)},children:"Burn this project?"}),h("div",{style:{fontSize:se(12),lineHeight:1.35,color:ke,marginTop:se(7)},children:"Every page, draft and share link goes up in smoke."})]}),ie=R("form",{onSubmit:I=>{I.preventDefault(),x?.(K)},style:{display:"flex",flexDirection:"column",alignItems:"center",width:se(240),maxWidth:"100%",margin:0},children:[h("div",{role:"heading","aria-level":2,style:{fontSize:se(26),lineHeight:1.2,fontWeight:600,color:"#ffffff",letterSpacing:"-0.02em"},children:"All clear"}),h("div",{style:{fontSize:se(12),lineHeight:1.35,color:"#8e8e96",marginTop:se(6)},children:"Nothing left but ash."}),h("input",{className:"ls-bc-field",value:K,onChange:I=>B(I.target.value),placeholder:"Name the next one","aria-label":"Name of the next project",style:{marginTop:se(22),width:"100%",height:se(31),boxSizing:"border-box",borderRadius:se(10),border:"1px solid #232327",background:"#19191c",color:"#f2f2f4",font:"inherit",fontSize:se(12),textAlign:"center",padding:`0 ${se(12)}`}}),h("button",{type:"submit",className:"ls-bc-go",style:{marginTop:se(8),width:"100%",height:se(33),borderRadius:se(999),border:0,background:"#ffffff",color:"#111113",font:"inherit",fontSize:se(11.5),fontWeight:600,cursor:"pointer"},children:"Start fresh"}),h("button",{type:"button",className:"ls-bc-link",onClick:ve,style:{marginTop:se(14),border:0,background:"transparent",color:"#8e8e96",font:"inherit",fontSize:se(11),cursor:"pointer",padding:`${se(4)} ${se(8)}`,borderRadius:se(6)},children:"Undo and restore"})]}),M={position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center",padding:se(20),boxSizing:"border-box"};return R("div",{ref:N,className:C,onPointerDown:ge,onKeyDown:ge,style:{position:"relative",width:"100%",height:"100%",minHeight:360,overflow:"hidden",background:V,fontFamily:H,WebkitFontSmoothing:"antialiased",isolation:"isolate",...G},children:[h("style",{children:`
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
      `}),R("div",{ref:te,style:{...M,zIndex:1,background:V},children:[t??A,R("button",{ref:z,type:"button",className:"ls-bc-hold",disabled:J,"aria-describedby":Se,onPointerDown:I=>{if(I.button===0){try{I.currentTarget.setPointerCapture(I.pointerId)}catch{}qe()}},onPointerUp:Ue,onPointerCancel:Ue,onLostPointerCapture:Ue,onContextMenu:I=>I.preventDefault(),onKeyDown:I=>{(I.key===" "||I.key==="Enter")&&!I.repeat?(I.preventDefault(),qe()):(I.key===" "||I.key==="Enter")&&I.preventDefault()},onKeyUp:I=>{(I.key===" "||I.key==="Enter")&&Ue()},onBlur:Ue,style:{position:"relative",marginTop:se(18),minWidth:se(126),height:se(33),padding:`0 ${se(22)}`,borderRadius:se(999),border:0,background:"#18181b",color:"#ffffff",font:"inherit",fontSize:se(11.5),fontWeight:600,letterSpacing:"0.005em",cursor:"pointer",overflow:"hidden",flex:"none"},children:[h("span",{style:{position:"relative"},children:o}),h("span",{ref:L,"aria-hidden":"true",style:{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",color:"#2a0705",clipPath:"inset(0 100% 0 0)",opacity:0,borderRadius:"inherit"},children:o})]}),R("span",{id:Se,style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:["Press and hold for ",Math.round(n/100)/10," seconds to confirm. Release early to cancel."]})]}),h("canvas",{ref:le,"aria-hidden":"true",style:{position:"absolute",inset:0,width:"100%",height:"100%",zIndex:2,pointerEvents:"none",display:m||S?"none":"block"}}),S&&!m&&h("div",{"aria-hidden":"true","data-webgl-fallback":"true",style:{position:"absolute",inset:0,zIndex:2,pointerEvents:"none",background:`radial-gradient(circle at 50% 62%, ${k}33 0%, ${w[1]}22 38%, transparent 72%)`,opacity:j==="before"?.55:.85,transition:"opacity 260ms ease"}}),h("div",{ref:ne,className:m||S?"ls-bc-fade":void 0,style:{...M,zIndex:3,color:"#ffffff",pointerEvents:j==="after"?"auto":"none",visibility:q?"visible":"hidden",background:m||S?W:"transparent",opacity:(m||S)&&j==="before"?0:1},children:e??ie}),h("span",{"aria-live":"polite",style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:j==="after"?"Confirmed.":""})]})}const ho={stiffness:220,damping:24,mass:.6},Kn=2400,Zn=8,Qn=.78,Jn=.17,Fe=(t,e,o)=>Math.min(o,Math.max(e,t)),er=t=>t*Math.PI/180,tr=t=>Math.atan2(Math.sin(t),Math.cos(t)),or=t=>{let e=t|0;return()=>{e=e+1831565813|0;let o=Math.imul(e^e>>>15,1|e);return o=o+Math.imul(o^o>>>7,61|o)^o,((o^o>>>14)>>>0)/4294967296}},de=t=>t.toFixed(2),nr=(t,e,o,n,s,a,r,l,u)=>{const c=u?e:t,f=u?t:e,x=c-o,w=a/2,k=Math.max(1,Math.round(s)),V=f-2*r,W=Math.max(2,(V-k*a)/(k+1)),H=or(k*7919+Math.round(f)),J=(L,q)=>u?{x:q,y:L}:{x:L,y:q},U=(L,q)=>u?`${de(q)},${de(L)}`:`${de(L)},${de(q)}`,C=(L,q,j,pe)=>`A${de(L)},${de(L)} 0 0 ${u?1-q:q} ${U(j,pe)}`,G=[];for(let L=0;L<=k;L+=1){const q=r+L*(W+a),j=q+W,pe=Math.max(2,Math.round(W/2.2)),m=[];for(let _=1;_<pe;_+=1)m.push([x+(H()-.5)*2*l,q+W*_/pe]);G.push({y0:q,y1:j,mid:(q+j)/2,pts:m,...J(x,(q+j)/2)})}let N=`M${U(n,0)}L${U(x-r,0)}${C(r,0,x,r)}`;G.forEach((L,q)=>{L.pts.forEach(j=>{N+=`L${U(j[0],j[1])}`}),N+=`L${U(x,L.y1)}`,q<k&&(N+=C(w,0,x,L.y1+a))}),N+=`${C(r,0,x-r,f)}L${U(n,f)}${C(n,1,0,f-n)}L${U(0,n)}${C(n,1,n,0)}Z`;let te=`M${U(x+r,0)}L${U(c-n,0)}${C(n,1,c,n)}L${U(c,f-n)}${C(n,1,c-n,f)}L${U(x+r,f)}${C(r,0,x,f-r)}`;for(let L=k;L>=0;L-=1){const q=G[L];for(let j=q.pts.length-1;j>=0;j-=1)te+=`L${U(q.pts[j][0],q.pts[j][1])}`;te+=`L${U(x,q.y0)}`,L>0&&(te+=C(w,0,x,q.y0-a))}te+=`${C(r,0,x+r,0)}Z`;const ne=[{...J(x,r),v:r},{...J(x,f-r),v:f-r}],le=`M${U(x,f-r)}${C(r,0,x-r,f)}L${U(n,f)}${C(n,1,0,f-n)}L${U(0,n)}${C(n,1,n,0)}L${U(x-r,0)}${C(r,0,x,r)}`,z=`M${U(x,r)}${C(r,0,x+r,0)}L${U(c-n,0)}${C(n,1,c,n)}L${U(c,f-n)}${C(n,1,c-n,f)}L${U(x+r,f)}${C(r,0,x,f-r)}`;return{vertical:u,cross:f,body:N,stub:te,bridges:G,ends:ne,bodyOutline:le,stubOutline:z}};function rr({children:t=null,stub:e=null,image:o="",imageAlt:n="",scrim:s=!0,imageRadius:a=8,orientation:r="horizontal",torn:l,defaultTorn:u=!1,onTear:c,width:f=460,height:x=250,stubSize:w=150,radius:k=16,holes:V=12,holeSize:W=6,notch:H=3,roughness:J=0,tearAngle:U=30,stretch:C=30,resistance:G=.45,rotate:N=4,tilt:te=!0,tiltMax:ne=9,tiltReach:le=260,parallax:z=6,perspective:L=1e3,background:q="#1c1c1e",color:j="#f5f5f5",border:pe=!0,borderColor:m="",borderWidth:_=1,stubBackground:S="",fibreColor:re="",bodyBackgroundLayer:K=null,stubBackgroundLayer:B=null,recenter:Se=!0,disabled:me=!1,ariaLabel:Re="Tear off the stub",className:ye=""}){const ge=!!Dt(),qe=l!==void 0,[Ue,ve]=b.useState(u),ke=qe?!!l:Ue,[A,ie]=b.useState(!1),[M,I]=b.useState(ke),[ee,d]=b.useState(1),De=b.useRef(null),We=b.useRef(null),Ne=b.useRef(null),T=b.useRef(null),we=b.useRef([]),Z=r==="vertical",ae=b.useMemo(()=>nr(f,x,w,k,V,W,H,J,Z),[f,x,w,k,V,W,H,J,Z]),be=b.useRef({geo:ae,tearAngle:U,stretch:C,resistance:G,height:x,notch:H,reduce:ge,onTear:c,controlled:qe});be.current={geo:ae,tearAngle:U,stretch:C,resistance:G,height:x,notch:H,reduce:ge,onTear:c,controlled:qe};const Ce=b.useRef({raf:0,last:0,phase:"idle",id:null,sign:1,hinge:{x:0,y:0},hingeV:0,grab:{x:0,y:0},start:{x:0,y:0},point:{x:0,y:0},a0:0,theta:0,thetaV:0,sx:0,sy:0,vx:0,vy:0,spin:0,pvx:0,pvy:0,pt:0,fade:1,age:0,bx:0,bv:0,snapped:[],snapAt:[],span:[]}),ze=Jt(0,ho),Ve=Jt(0,ho),st=Ft`perspective(${L}px) rotate(${N}deg) rotateX(${ze}deg) rotateY(${Ve}deg)`,Ge=ne>0?z/ne:0,Ye=Rt(Ve,v=>-v*Ge),Ke=Rt(ze,v=>v*Ge),Ze=Ft`translate(${Ye}px, ${Ke}px)`,pt=Rt(Ve,v=>v*Ge*.22),ct=Rt(ze,v=>-v*Ge*.22),mt=Ft`translate(${pt}px, ${ct}px)`;b.useLayoutEffect(()=>{const v=De.current;if(!v)return;const i=()=>d(Math.min(1,v.clientWidth/f)||1);i();const E=new ResizeObserver(i);return E.observe(v),()=>E.disconnect()},[f]);const nt=v=>{const i=Ce.current,E=be.current,D=T.current,X=Ne.current;D&&(D.style.transform=`translate(${i.sx.toFixed(2)}px, ${i.sy.toFixed(2)}px) rotate(${(i.theta*i.sign*180/Math.PI).toFixed(3)}deg)`,D.style.opacity=i.fade.toFixed(3));const oe=E.geo.vertical;X&&(X.style.transform=`translate${oe?"Y":"X"}(${i.bx.toFixed(2)}px)`);const fe=Math.cos(i.theta*i.sign),Y=Math.sin(i.theta*i.sign),Q=oe?1.6:0,he=oe?0:1.6;let Pe=!1;return E.geo.bridges.forEach((Le,Be)=>{const Qe=Le.x-i.hinge.x,wt=Le.y-i.hinge.y,at=i.hinge.x+Qe*fe-wt*Y+i.sx,lt=i.hinge.y+Qe*Y+wt*fe+i.sy,Je=Le.x+(oe?0:i.bx),et=Le.y+(oe?i.bx:0),ut=at-Je,je=lt-et,Oe=Math.hypot(ut,je),Xe=we.current[Be*2],tt=we.current[Be*2+1];if(!Xe||!tt)return;const qt=i.phase!=="idle"&&!E.reduce;if(!i.snapped[Be]){if(!qt||Oe<.35){Xe.style.opacity="0",tt.style.opacity="0";return}const $o=Fe(Oe/E.stretch,0,1),Xt=Oe*.18,Gt=(1.7-1.15*$o).toFixed(2),Yt=(oe?Xt:0)+ut/2,Kt=(oe?0:Xt)+je/2;Xe.setAttribute("d",`M${de(Je-Q)},${de(et-he)}Q${de(Je-Q+Yt)},${de(et-he+Kt)} ${de(at-Q)},${de(lt-he)}`),tt.setAttribute("d",`M${de(Je+Q)},${de(et+he)}Q${de(Je+Q+ut-Yt)},${de(et+he+je-Kt)} ${de(at+Q)},${de(lt+he)}`),Xe.style.strokeWidth=Gt,tt.style.strokeWidth=Gt,Xe.style.opacity="1",tt.style.opacity="1",i.span[Be]=Oe;return}const Vt=(v-i.snapAt[Be])/1e3/Jn;if(!qt||Vt>=1||!i.snapAt[Be]){Xe.style.opacity="0",tt.style.opacity="0";return}Pe=!0;const Bt=(1-Vt)*(1-Vt),Mt=(i.span[Be]||E.stretch)*.5*Bt,Wt=Oe>.01?ut/Oe:1,jt=Oe>.01?je/Oe:0;Xe.setAttribute("d",`M${de(Je)},${de(et)}L${de(Je+Wt*Mt)},${de(et+jt*Mt)}`),tt.setAttribute("d",`M${de(at)},${de(lt)}L${de(at-Wt*Mt)},${de(lt-jt*Mt)}`),Xe.style.strokeWidth="0.9",tt.style.strokeWidth="0.9",Xe.style.opacity=Bt.toFixed(2),tt.style.opacity=Bt.toFixed(2)}),Pe},rt=()=>{const v=be.current;T.current&&(T.current.style.visibility="hidden"),v.controlled||ve(!0),v.onTear?.()},Ie=v=>{const i=Ce.current,E=be.current,D=Fe((v-i.last)/1e3,.001,.034);i.last=v;const X=er(E.tearAngle);if(i.phase==="held"){const Y=E.geo.bridges.length;let Q=0;for(let je=0;je<Y;je+=1)i.snapped[je]||(Q+=1);const he=Y?Q/Y:0,Pe=.92*(1-Fe(E.resistance,0,.95)*he),Le=Math.atan2(i.point.y-i.hinge.y,i.point.x-i.hinge.x),Be=Fe(tr(Le-i.a0)*i.sign*Pe,0,X+.1);i.theta+=(Be-i.theta)*(1-Math.exp(-D/.035));const Qe=E.geo.vertical,wt=Fe(((Qe?i.point.y-i.start.y:i.point.x-i.start.x)||0)*.05,-2,4),at=Fe(((Qe?i.point.x-i.start.x:i.point.y-i.start.y)||0)*.05,-3,3),lt=Qe?at:wt,Je=Qe?wt:at;i.sx+=(lt-i.sx)*(1-Math.exp(-D/.05)),i.sy+=(Je-i.sy)*(1-Math.exp(-D/.05));const et=Math.hypot(i.sx,i.sy);let ut=0;E.geo.bridges.forEach((je,Oe)=>{if(i.snapped[Oe])return;2*Math.abs(je.mid-i.hingeV)*Math.sin(i.theta/2)+et>E.stretch||i.theta>=X?(i.snapped[Oe]=!0,i.snapAt[Oe]=v,i.bv-=560/E.geo.bridges.length):ut+=1}),ut===0&&(i.phase="free",i.bv-=150)}else if(i.phase==="free"){const Y=Math.cos(i.theta*i.sign),Q=Math.sin(i.theta*i.sign),he=i.grab.x-i.hinge.x,Pe=i.grab.y-i.hinge.y,Le=i.point.x-i.hinge.x-(he*Y-Pe*Q),Be=i.point.y-i.hinge.y-(he*Q+Pe*Y);i.sx+=(Le-i.sx)*(1-Math.exp(-D/.045)),i.sy+=(Be-i.sy)*(1-Math.exp(-D/.045));const Qe=X*.55+Fe(i.pvx*9e-4*i.sign,-.3,.3);i.theta+=(Qe-i.theta)*(1-Math.exp(-D/.12))}else i.phase==="drop"?(i.age+=D,i.vy+=Kn*D,i.sx+=i.vx*D,i.sy+=i.vy*D,i.theta+=i.spin*D,i.age>.16&&(i.fade=Fe(1-(i.age-.16)/.42,0,1)),i.fade<=0&&(i.phase="idle",rt())):i.phase==="return"&&(i.thetaV+=(-300*i.theta-24*i.thetaV)*D,i.theta+=i.thetaV*D,i.sx+=(0-i.sx)*(1-Math.exp(-D/.07)),i.sy+=(0-i.sy)*(1-Math.exp(-D/.07)),Math.abs(i.theta)<8e-4&&Math.abs(i.thetaV)<.01&&Math.hypot(i.sx,i.sy)<.05&&(i.theta=0,i.thetaV=0,i.sx=0,i.sy=0,i.snapped=[],i.snapAt=[],i.span=[],i.phase="idle"));i.bv+=(-520*i.bx-30*i.bv)*D,i.bx+=i.bv*D;const oe=nt(v),fe=Math.abs(i.bx)>.02||Math.abs(i.bv)>.5;i.phase!=="idle"||fe||oe?i.raf=requestAnimationFrame(Ie):(i.bx=0,i.bv=0,nt(v),i.raf=0)},it=()=>{const v=Ce.current;v.raf||(v.last=performance.now(),v.raf=requestAnimationFrame(Ie))},He=()=>{const v=Ce.current;cancelAnimationFrame(v.raf),Object.assign(v,{raf:0,phase:"idle",id:null,theta:0,thetaV:0,sx:0,sy:0,fade:1,age:0,bx:0,bv:0}),v.snapped=[],v.snapAt=[],v.span=[],T.current&&(T.current.style.visibility=""),nt(performance.now())};b.useEffect(()=>{if(ke){Ce.current.phase==="idle"&&T.current&&(T.current.style.visibility="hidden");return}I(!1),He()},[ke]),b.useEffect(()=>{He()},[ae]),b.useEffect(()=>{const v=Ce.current;return()=>cancelAnimationFrame(v.raf)},[]);const g=v=>{const i=We.current?.getBoundingClientRect();if(!i)return{x:0,y:0};const E=i.width/f||1;return{x:(v.clientX-i.left)/E,y:(v.clientY-i.top)/E}},p=()=>{const v=Ce.current;cancelAnimationFrame(v.raf),v.raf=0,v.phase="idle",I(!0),rt()},P=v=>{const i=Ce.current;if(me||ke||v.button!==0||i.id!==null||i.phase==="drop")return;try{v.currentTarget.setPointerCapture(v.pointerId)}catch{}i.phase==="return"&&i.snapped.some(Boolean)&&He();const E=g(v);if(i.id=v.pointerId,i.start=E,i.point=E,i.pt=performance.now(),i.pvx=0,i.pvy=0,i.theta<.01){const Y=(ae.vertical?E.x:E.y)<ae.cross/2,Q=ae.ends[Y?1:0];i.sign=(Y?1:-1)*(ae.vertical?-1:1),i.hinge={x:Q.x,y:Q.y},i.hingeV=Q.v,T.current&&(T.current.style.transformOrigin=`${i.hinge.x}px ${i.hinge.y}px`)}const D=Math.cos(-i.theta*i.sign),X=Math.sin(-i.theta*i.sign),oe=E.x-i.sx-i.hinge.x,fe=E.y-i.sy-i.hinge.y;i.grab={x:i.hinge.x+oe*D-fe*X,y:i.hinge.y+oe*X+fe*D},i.a0=Math.atan2(i.grab.y-i.hinge.y,i.grab.x-i.hinge.x)-i.theta*i.sign/.92,i.phase="held",i.thetaV=0,ze.set(0),Ve.set(0),ie(!0),be.current.reduce||it()},y=v=>{const i=Ce.current;if(i.id!==v.pointerId)return;const E=g(v),D=performance.now(),X=Math.max(.004,(D-i.pt)/1e3);i.pvx+=((E.x-i.point.x)/X-i.pvx)*.35,i.pvy+=((E.y-i.point.y)/X-i.pvy)*.35,i.pt=D,i.point=E},O=v=>{const i=Ce.current;if(i.id===v.pointerId){i.id=null;try{v.currentTarget.hasPointerCapture(v.pointerId)&&v.currentTarget.releasePointerCapture(v.pointerId)}catch{}if(ie(!1),be.current.reduce){v.type==="pointerup"&&Math.hypot(i.point.x-i.start.x,i.point.y-i.start.y)>28?p():He();return}if(i.phase==="free"&&v.type!=="pointerup")i.phase="return";else if(i.phase==="free"){const E=performance.now()-i.pt>80;i.vx=E?0:Fe(i.pvx,-1600,1600),i.vy=E?0:Fe(i.pvy,-1600,1200),i.spin=Fe(i.vx*.004,-6,6)+1.2*i.sign,i.age=0,i.phase="drop"}else i.phase==="held"&&(i.phase="return");it()}},F=v=>{const i=Ce.current;if(v.key==="Escape"&&i.id!==null){v.stopPropagation();const E=i.id;i.id=null,v.currentTarget.hasPointerCapture(E)&&v.currentTarget.releasePointerCapture(E),ie(!1),be.current.reduce?He():(i.phase="return",it());return}me||ke||i.id!==null||i.phase==="drop"||v.key!=="Enter"&&v.key!==" "||(v.preventDefault(),v.repeat||p())};b.useEffect(()=>{const v=()=>{ze.set(0),Ve.set(0)};if(!te||ge||me){v();return}const i=E=>{const D=De.current;if(!D||E.pointerType==="touch"||Ce.current.id!==null)return;const X=D.getBoundingClientRect(),oe=E.clientX-X.left-X.width/2,fe=E.clientY-X.top-X.height/2,Y=Math.hypot(Math.max(0,Math.abs(oe)-X.width/2),Math.max(0,Math.abs(fe)-X.height/2)),Q=1-Fe(Y/Math.max(1,le),0,1),he=ne*Q*Q*(3-2*Q);Ve.set(Fe(oe/(X.width/2+le*.4),-1,1)*he),ze.set(-Fe(fe/(X.height/2+le*.4),-1,1)*he)};return window.addEventListener("pointermove",i),document.addEventListener("pointerleave",v),window.addEventListener("blur",v),()=>{window.removeEventListener("pointermove",i),document.removeEventListener("pointerleave",v),window.removeEventListener("blur",v)}},[te,ge,me,ne,le,ze,Ve]);const ue={"--tt-w":`${f}px`,"--tt-h":`${x}px`,"--tt-stub":`${w}px`,"--tt-bg":q,"--tt-stub-bg":S||q,"--tt-fibre":re||q,"--tt-ink":j,"--tt-edge":m||`color-mix(in srgb, ${j} 16%, transparent)`,"--tt-edge-w":_,"--tt-parallax":`${z}px`,"--tt-body-w":`${Z?f:f-w}px`,"--tt-body-h":`${Z?x-w:x}px`,"--tt-inset":`${Zn}px`,"--tt-span":Qn,"--tt-art-radius":`${a}px`,"--tt-fit":ee,height:`${x*ee}px`};return R("div",{ref:De,className:`tear-ticket${ye?` ${ye}`:""}`,"data-used":ke?"":void 0,"data-orientation":r,"data-shift":ke&&Se?Z?"y":"x":void 0,"data-instant":M?"":void 0,"data-grabbing":A?"":void 0,"data-disabled":me?"":void 0,style:ue,children:[h("div",{ref:We,className:"tear-ticket__stage",children:R(ot.div,{className:"tear-ticket__plane",style:{transform:st},children:[R("div",{ref:Ne,className:"tear-ticket__piece",children:[pe?h("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${f} ${x}`,"aria-hidden":"true",children:h("path",{d:ae.bodyOutline})}):null,R("div",{className:"tear-ticket__paper",style:{clipPath:`path('${ae.body}')`},children:[K?h("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:K}):null,o?R("div",{className:"tear-ticket__art",children:[h(ot.img,{className:"tear-ticket__image",src:o,alt:n,draggable:!1,style:ge?void 0:{transform:Ze}}),s?h("div",{className:"tear-ticket__scrim"}):null]}):null,h(ot.div,{className:"tear-ticket__content",style:ge?void 0:{transform:mt},children:t})]})]}),h("svg",{className:"tear-ticket__fibres","aria-hidden":"true",children:ae.bridges.map((v,i)=>R("g",{children:[h("path",{ref:E=>{we.current[i*2]=E}}),h("path",{ref:E=>{we.current[i*2+1]=E}})]},i))}),R("div",{ref:T,className:"tear-ticket__piece tear-ticket__piece--stub",role:"button",tabIndex:me||ke?-1:0,"aria-label":Re,"aria-hidden":ke||void 0,"aria-disabled":me||void 0,onPointerDown:P,onPointerMove:y,onPointerUp:O,onPointerCancel:O,onLostPointerCapture:O,onKeyDown:F,onDragStart:v=>v.preventDefault(),children:[pe?h("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${f} ${x}`,"aria-hidden":"true",children:h("path",{d:ae.stubOutline})}):null,R("div",{className:"tear-ticket__paper tear-ticket__paper--stub",style:{clipPath:`path('${ae.stub}')`},children:[B?h("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:B}):null,h("div",{className:"tear-ticket__stub",children:e})]})]})]})}),h("span",{className:"tear-ticket__sr",role:"status",children:ke?"Used":""})]})}function ir(t,e=2){const o=t.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=o.split(" ");if(n.length<=e)return n;const s=[],a=Math.ceil(n.length/e);for(let r=0;r<n.length;r+=a)s.push(n.slice(r,r+a).join(" "));return s}function ar(t,e,o,n,s){if(!t.length||n<=0||e<=0)return 1;const a=Math.max(...t.map(u=>u.length)),r=.61*n,l=t.length*s;return Math.max(.35,Math.min(1,r>0?e/(a*r):1,l>0&&o>0?o/l:1))}const po=({presenter:t,event:e,title:o,footerLeft:n,footerRight:s,stubLabel:a,stubHint:r="DRAG STUB",watermark:l,width:u=660,theme:c,disabled:f=!1,torn:x,onTear:w,ariaLabel:k="Tear off the right ticket stub to activate reward"})=>{const V=!!Dt(),W=ht.aspect,H=Math.round(u/W),J=Math.round((1-ht.perforation)*u),U=u-J,C=Math.round(ht.cornerRadius*u),G=Math.max(10,Math.round(ht.notchRadius*u*.88)),N=$e.padding*u,te=$e.labelTop*u,ne=Math.max(11,$e.labelSize*u),le=Math.max(15,$e.labelLead*u),z=$e.nameTop*u*.94,L=$e.nameSize*u*.95,q=$e.nameLead*u*.95,j=$e.footerTop*u,pe=b.useMemo(()=>ir(o,2),[o]),m=b.useMemo(()=>ar(pe,U-N*1.45,j-z-u*.025,L,q),[pe,U,N,j,z,u,L,q]),_={position:"absolute",inset:0,width:u,height:H},S=()=>h(Ro,{colorBack:c.colorBack,colorFront:c.colorFront,shape:c.shape,type:c.type,size:c.size,scale:c.scale,rotation:14,speed:V?0:c.speed,style:_});return h("div",{className:"w-full flex justify-center drop-shadow-[0_26px_54px_rgba(0,0,0,0.68)]",children:h(rr,{orientation:"horizontal",width:u,height:H,stubSize:J,radius:C,notch:G,holes:13,holeSize:Math.max(5,Math.round(u*.0095)),roughness:.8,tearAngle:28,stretch:28,resistance:.42,rotate:0,tilt:!0,tiltMax:8,parallax:5,background:c.colorBack,stubBackground:c.colorBack,fibreColor:c.fibreColor,color:c.inkColor,border:!0,borderColor:c.borderColor,borderWidth:1.25,recenter:!0,disabled:f,torn:x,onTear:w,ariaLabel:k,bodyBackgroundLayer:S(),stubBackgroundLayer:S(),stub:R("div",{className:"relative w-full h-full flex items-center justify-center select-none overflow-hidden",style:{color:c.inkColor},children:[h("div",{"aria-hidden":"true",className:"pointer-events-none absolute left-0 top-5 bottom-5 w-[2px]",style:{backgroundImage:`repeating-linear-gradient(to bottom, ${c.inkColor}45 0 8px, transparent 8px 16px)`}}),h("div",{"aria-hidden":"true",className:"pointer-events-none absolute inset-0 grid place-items-center font-black tabular-nums",style:{color:c.watermarkColor,opacity:.45},children:h("span",{style:{writingMode:"vertical-rl",fontSize:Math.round($e.watermarkSize*u*.88),lineHeight:1,letterSpacing:"-0.04em"},children:l})}),R("div",{className:"relative z-10 flex items-center gap-2",children:[h("span",{className:"font-black uppercase whitespace-nowrap",style:{writingMode:"vertical-rl",fontSize:Math.max(18,Math.round($e.stubSize*u*.52)),letterSpacing:"0.04em"},children:a}),!f&&h("span",{className:"font-mono font-bold uppercase whitespace-nowrap opacity-80",style:{writingMode:"vertical-rl",fontSize:Math.max(9,Math.round(u*.016)),letterSpacing:"0.16em",color:c.secondaryInkColor},children:r})]})]}),children:R("div",{className:"relative w-full h-full select-none",style:{color:c.inkColor},children:[R("div",{className:"absolute uppercase font-bold tracking-[0.04em]",style:{left:N,top:te,fontSize:ne,lineHeight:`${le}px`},children:[h("div",{style:{color:c.secondaryInkColor},children:t}),h("div",{children:e})]}),h("div",{className:"absolute font-black uppercase",style:{left:N,top:z,fontSize:L*m,lineHeight:`${q*m}px`,letterSpacing:"-0.025em"},children:pe.map((re,K)=>h("div",{children:re},K))}),R("div",{className:"absolute uppercase font-bold whitespace-nowrap flex items-center gap-2",style:{left:N,top:j,fontSize:Math.max(10.5,$e.footerSize*u*.92),letterSpacing:"0.03em",color:c.secondaryInkColor},children:[h("span",{children:n}),h("span",{"aria-hidden":"true",children:"·"}),h("span",{className:"font-mono",children:s})]})]})})})},sr="m9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0",cr="0 0 245.25 214.5";function lr(t){return t==="mythic"?"MYTHIC JACKPOT":`${Ot[t].label.toUpperCase()} DROP`}const ur={common:{cardColor:"#f8fafc",groundColor:"#cbd5e1",inkColor:"#0f172a",badgeTextColor:"#ffffff",lineColor:"#94a3b8",colors:["#94a3b8","#cbd5e1","#e2e8f0","#93c5fd","#cbd5e1"]},uncommon:{cardColor:"#ecfdf5",groundColor:"#a7f3d0",inkColor:"#064e3b",badgeTextColor:"#ecfdf5",lineColor:"#34d399",colors:["#10b981","#34d399","#6ee7b7","#2dd4bf","#a7f3d0"]},rare:{cardColor:"#f0f9ff",groundColor:"#bae6fd",inkColor:"#0c4a6e",badgeTextColor:"#ffffff",lineColor:"#38bdf8",colors:["#06b6d4","#38bdf8","#818cf8","#67e8f9","#3b82f6"]},epic:{cardColor:"#faf5ff",groundColor:"#ddd6fe",inkColor:"#2e1065",badgeTextColor:"#ffffff",lineColor:"#a855f7",colors:["#a855f7","#d946ef","#818cf8","#f472b6","#c084fc"]},legendary:{cardColor:"#fffbeb",groundColor:"#fde68a",inkColor:"#451a03",badgeTextColor:"#fffbeb",lineColor:"#f59e0b",colors:["#f59e0b","#fbbf24","#fef08a","#fb923c","#facc15"]},mythic:{cardColor:"#fff7ed",groundColor:"#fed7aa",inkColor:"#450a19",badgeTextColor:"#fffbeb",lineColor:"#f43f5e",colors:["#f43f5e","#fbbf24","#ec4899","#fde047","#fb923c"]}};function fr(t,e){return t==="mythic"||e>=30?{texture:{...St,colorBack:"#f43f5e",colorFront:"#fef08a",colorHighlight:"#fda4af",shape:"warp",type:"random",size:.55,scale:1.4,speed:.45},gradient:{...kt,colorLight:"#fef9c3",colorMid:"#fb7185",colorDark:"#e11d48"},layout:{...$e,inkColor:"#3b0614",watermarkColor:"#fffbeb",watermarkOpacity:.55}}:t==="legendary"||e>=25?{texture:{...St,colorBack:"#ea580c",colorFront:"#fef3c7",colorHighlight:"#fbbf24",shape:"warp",type:"random",size:.55,scale:1.35,speed:.4},gradient:{...kt,colorLight:"#fffbeb",colorMid:"#fbbf24",colorDark:"#d97706"},layout:{...$e,inkColor:"#361503",watermarkColor:"#fffbeb",watermarkOpacity:.58}}:t==="epic"||e>=20?{texture:{...St,colorBack:"#9333ea",colorFront:"#f5d0fe",colorHighlight:"#e9d5ff",shape:"warp",type:"random",size:.55,scale:1.45,speed:.38},gradient:{...kt,colorLight:"#fdf4ff",colorMid:"#d8b4fe",colorDark:"#9333ea"},layout:{...$e,inkColor:"#240747",watermarkColor:"#fdf4ff",watermarkOpacity:.56}}:{texture:{...St,colorBack:"#0284c7",colorFront:"#e0f2fe",colorHighlight:"#7dd3fc",shape:"wave",type:"random",size:.55,scale:1.3,speed:.36},gradient:{...kt,colorLight:"#f0f9ff",colorMid:"#7dd3fc",colorDark:"#0284c7"},layout:{...$e,inkColor:"#062238",watermarkColor:"#f0f9ff",watermarkOpacity:.56}}}function mo(t,e){return t==="nano"||e==="legendary"||e==="mythic"?{colorBack:"#d97706",colorFront:"#fef3c7",inkColor:"#2e1203",secondaryInkColor:"#5c2608",watermarkColor:"#fffbeb",fibreColor:"#fef3c7",borderColor:"rgba(253, 230, 138, 0.65)",shape:"warp",type:"random",size:.6,scale:1.4,speed:.42}:e==="epic"?{colorBack:"#9333ea",colorFront:"#f3e8ff",inkColor:"#210740",secondaryInkColor:"#4a1278",watermarkColor:"#faf5ff",fibreColor:"#f3e8ff",borderColor:"rgba(233, 213, 255, 0.6)",shape:"warp",type:"random",size:.6,scale:1.45,speed:.38}:{colorBack:"#0284c7",colorFront:"#e0f2fe",inkColor:"#062338",secondaryInkColor:"#0b3e63",watermarkColor:"#f0f9ff",fibreColor:"#e0f2fe",borderColor:"rgba(186, 230, 253, 0.6)",shape:"wave",type:"random",size:.58,scale:1.35,speed:.36}}function dr(t,e){if(e?.discount_percent)return e.discount_percent;const o=t.match(/(\d+)\s*%/);return o?parseInt(o[1],10):15}function hr(t,e){if(e?.days)return e.days;const o=t.match(/\+?(\d+)\s*(?:Free\s*)?(?:VPS\s*)?Day/i);return o?parseInt(o[1],10):3}function pr(t){const e=t.replace(/[^A-Z0-9#]/gi,"").toUpperCase();return e.length<=6?e:`#${e.slice(-4)}`}const mr=({servers:t,selectedId:e,onChange:o,isPreview:n})=>{const[s,a]=b.useState(!1),r=b.useRef(null),l=t.find(u=>u.id===e)||t[0];return b.useEffect(()=>{if(!s)return;const u=f=>{r.current&&!r.current.contains(f.target)&&a(!1)},c=f=>{f.key==="Escape"&&a(!1)};return document.addEventListener("mousedown",u),document.addEventListener("keydown",c),()=>{document.removeEventListener("mousedown",u),document.removeEventListener("keydown",c)}},[s]),t.length===0?R("div",{className:"inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-slate-300",children:[h(Qt,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),h("span",{children:n?"Preview Target: vps-demo-01":"No active VPS — saved in Loot Bag"})]}):R("div",{ref:r,className:"relative",children:[R("button",{type:"button",onClick:()=>a(u=>!u),"aria-haspopup":"listbox","aria-expanded":s,className:"inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0c111e]/90 hover:bg-[#131a2d] px-4 py-2.5 text-xs font-bold text-white shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition cursor-pointer",children:[h("span",{className:"w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]"}),h(Qt,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),h("span",{className:"max-w-[180px] truncate",children:l?.name}),h(Ko,{className:`w-4 h-4 text-slate-400 transition-transform duration-150 ${s?"rotate-180 text-white":""}`})]}),h(xo,{children:s&&R(ot.div,{role:"listbox",initial:{opacity:0,y:6,scale:.96},animate:{opacity:1,y:0,scale:1},exit:{opacity:0,y:4,scale:.96},transition:{duration:.16,ease:[.23,1,.32,1]},className:"absolute left-0 bottom-full mb-2 z-50 min-w-[230px] max-h-[210px] overflow-y-auto rounded-2xl border border-white/15 bg-[#0b0f1b]/98 backdrop-blur-xl p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.9)]",children:[h("div",{className:"px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400",children:"Select Target Server"}),t.map(u=>{const c=u.id===l?.id;return R("button",{type:"button",role:"option","aria-selected":c,onClick:()=>{o(u.id),a(!1)},className:`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition cursor-pointer ${c?"bg-white/12 text-white":"text-slate-300 hover:bg-white/[0.06] hover:text-white"}`,children:[R("span",{className:"flex items-center gap-2 min-w-0",children:[h("span",{className:`w-1.5 h-1.5 rounded-full shrink-0 ${c?"bg-cyan-400":"bg-slate-600"}`}),h("span",{className:"truncate",children:u.name})]}),c&&h(Zo,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"})]},u.id)})]})})]})},Sr=({rarity:t,prizeLabel:e,prizeType:o,finalBolts:n,bonusBolts:s=0,multiplierApplied:a=1,sourceTag:r="VERTEX DROP",serial:l="#2027",notice:u,badgeAwarded:c,delivery:f,isPreview:x=!1,servers:w=[],fromGiftBox:k=!1,onClose:V,onBurnRecharge:W,onActivateFreeVps:H,onRedeemVpsDays:J})=>{const U=!!Dt(),C=Ot[t],G=t==="epic"||t==="legendary"||t==="mythic",N=t==="mythic",[te,ne]=b.useState(0),[le,z]=b.useState(!1),[L,q]=b.useState(!1),[j,pe]=b.useState(!1),[m,_]=b.useState(!1),[S,re]=b.useState(w[0]?.id??0),K=b.useRef(null),[B,Se]=b.useState(680);b.useEffect(()=>{w.length>0&&!S&&re(w[0].id)},[w,S]),b.useEffect(()=>{const Z=setTimeout(()=>ne(Math.round(n)),140);return()=>clearTimeout(Z)},[n]),b.useEffect(()=>{const Z=K.current;if(!Z)return;const ae=()=>{Se(Math.max(310,Math.min(720,Z.clientWidth)))};ae();const be=new ResizeObserver(ae);return be.observe(Z),()=>be.disconnect()},[o]);const me=ur[t],Re=dr(e,f),ye=hr(e,f),ge=f?.voucher_code||"VTX-LOOTBAG",qe=f?.expires_days||(Re>=25?21:14),Ue=pr(l),ve=w.find(Z=>Z.id===S)?.name||(x?"vps-demo-01":"your server"),ke=b.useMemo(()=>fr(t,Re),[t,Re]),A=b.useMemo(()=>mo("nano",t),[t]),ie=b.useMemo(()=>mo("days",t),[t]),M=o!=="vps_voucher"&&o!=="wheel_recharge"&&o!=="vps_nano_pass"&&o!=="vps_days",I=b.useMemo(()=>{if(o==="two_x_token")return[{label:"BOOST",value:"2× NEXT SPIN"},{label:"LIMIT",value:"UP TO 1,000 BOLTs"},{label:"STATUS",value:"LOOT BAG READY"}];if(o==="site_slot")return[{label:"UPGRADE",value:"+1 SITE SLOT"},{label:"DURATION",value:"PERMANENT"},{label:"STATUS",value:"ACTIVE NOW"}];const Z=r.replace(/\s*·\s*2027/i,"").trim(),ae=N?"MYTHIC":C.label.toUpperCase();return[{label:"REWARD",value:n>0?`+${Math.round(n).toLocaleString()} BOLTs`:e.toUpperCase()},{label:"TIER",value:`${ae} · ${Z}`},{label:"STATUS",value:a>1?`${a}× BOOSTED`:"WALLET CREDITED"}]},[o,n,e,C.label,N,r,a]),ee=()=>{typeof navigator<"u"&&navigator.clipboard&&navigator.clipboard.writeText(ge).catch(()=>{}),z(!0),setTimeout(()=>z(!1),1800)},d=async()=>{if(!j){pe(!0);try{Ut.playVaultBurst("epic"),await W?.(f?.inventory_id??null,x),q(!0)}finally{pe(!1)}}},De=()=>{Ut.playVaultBurst("legendary"),setTimeout(()=>{H?.(f?.inventory_id??null,x)},440)},We=async()=>{Ut.playVaultBurst(t),!(!S&&!x)&&(await J?.(f?.inventory_id??null,S,x),_(!0))},Ne=Math.max(310,Math.min(700,B)),T=Math.max(310,Math.min(670,B)),we=u||c?R("div",{className:"mt-3.5 flex flex-col items-center gap-1.5 text-center max-w-md",children:[u&&R("p",{className:"inline-flex items-center gap-1.5 text-[11px] font-medium text-cyan-200/90 leading-snug",children:[h(Ho,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),h("span",{children:u})]}),c&&R("span",{className:"inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-200/95",children:[h(qo,{className:"w-3.5 h-3.5 text-amber-300 shrink-0"}),R("span",{children:["Commemorative Badge Unlocked · ",c.label]})]})]}):null;return R(ot.div,{ref:K,initial:U?{opacity:0}:{opacity:0,y:k?64:26,scale:k?.82:.92,rotateY:G&&M?-72:0},animate:{opacity:1,y:0,scale:1,rotateY:0},exit:{opacity:0,y:16,scale:.95},transition:{type:"spring",stiffness:240,damping:23,mass:.9},style:{perspective:"1200px"},className:"relative w-full max-w-[720px] mx-auto flex flex-col items-center",children:[h("div",{"aria-hidden":"true",className:"pointer-events-none absolute -inset-12 rounded-full blur-3xl opacity-45",style:{background:`radial-gradient(circle, ${C.glow} 0%, transparent 66%)`}}),h("div",{className:"relative z-10 mb-3 flex items-center justify-center",children:R("div",{className:"inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.18em] border bg-[#080c16]/85 backdrop-blur-md",style:{color:C.text,borderColor:C.border,boxShadow:`0 8px 24px -6px rgba(0,0,0,0.7), 0 0 18px ${C.glow}`},children:[h(Wo,{className:"w-3.5 h-3.5 shrink-0"}),h("span",{children:lr(t)}),h("span",{className:"opacity-40",children:"·"}),h("span",{className:"text-[10px] font-mono tracking-wider text-slate-200",children:r}),x&&R(Ct,{children:[h("span",{className:"opacity-40",children:"·"}),h("span",{className:"text-[10px] font-bold text-amber-300",children:"PREVIEW"})]})]})}),R("div",{className:"relative z-10 w-full flex flex-col items-center",children:[o==="vps_voucher"&&R("div",{className:"w-full flex flex-col items-center",children:[h("div",{className:"drop-shadow-[0_28px_56px_rgba(0,0,0,0.75)]",children:h(Wn,{name:`-${Re}% OFF VPS`,presenter:"VERTEX CLOUD PRESENTS",event:"VPS DISCOUNT VOUCHER",venue:`CODE: ${ge}`,dates:`VALID ${qe} DAYS`,stubText:"VOUCHER",watermark:`-${Re}%`,width:Ne,texture:ke.texture,gradient:ke.gradient,layout:ke.layout,tilt:{maxTilt:10,scale:1.025,glare:.18}})}),R("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[h("button",{type:"button",onClick:ee,className:"inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:le?R(Ct,{children:[h(jo,{className:"w-4 h-4 text-emerald-300 shrink-0"}),R("span",{children:["Copied ",ge]})]}):R(Ct,{children:[h(Xo,{className:"w-4 h-4 text-cyan-300 shrink-0"}),h("span",{children:"Copy"}),h("span",{className:"font-mono text-cyan-200",children:ge})]})}),h("button",{type:"button",onClick:()=>V(!1),className:"rounded-full px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_30px_rgba(0,0,0,0.55)] transition cursor-pointer hover:brightness-105 active:scale-[0.98]",style:{background:`linear-gradient(135deg, #FFFFFF, ${C.color})`},children:"Save & Continue"})]}),we]}),o==="wheel_recharge"&&R("div",{className:"w-full max-w-[470px] flex flex-col items-center",children:[h("div",{className:"w-full rounded-3xl overflow-hidden border bg-[#0b0f1b]",style:{borderColor:"rgba(244, 63, 94, 0.36)",boxShadow:"0 26px 64px -12px rgba(0,0,0,0.88), 0 0 42px rgba(244,63,94,0.2)"},children:h(Yn,{label:"Hold to Burn Cooldown",holdMs:1200,burnMs:2050,background:"#0c101c",afterBackground:"#070a13",glow:"#f43f5e",colors:["#3b0764","#be123c","#f59e0b","#fef3c7"],onConfirm:d,style:{width:"100%",minHeight:315},after:R("div",{className:"flex flex-col items-center justify-center text-center px-7 py-7",children:[h("div",{className:"w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mb-3",children:h(Zt,{className:"w-6 h-6 text-emerald-300"})}),h("div",{className:"text-xl font-black text-white",children:"Cooldown Incinerated"}),h("p",{className:"text-xs text-slate-200 mt-1.5 max-w-xs leading-relaxed",children:x?"Preview complete — in live mode this immediately wipes your Daily Wheel timer.":"Your Daily Wheel timer has been wiped clean. Spin again right now."}),h("button",{type:"button",onClick:()=>V(!0),className:"mt-5 rounded-full bg-gradient-to-r from-emerald-300 to-cyan-300 px-8 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_28px_rgba(0,0,0,0.6)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer",children:"Spin Again Now"})]}),children:R("div",{className:"flex flex-col items-center text-center px-5 pt-2",children:[h("div",{className:"w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-rose-300 mb-3",children:h(Zt,{className:"w-6 h-6"})}),h("h3",{className:"text-2xl font-black text-white tracking-tight",children:"Wheel Recharge Token"}),h("p",{className:"text-xs text-slate-300 mt-1.5 max-w-[300px] leading-relaxed",children:"Press and hold below to burn away your active wheel cooldown immediately, or store it in your Loot Bag."})]})})}),!L&&h("button",{type:"button",onClick:()=>V(!1),className:"mt-4 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer px-4 py-1.5 rounded-full hover:bg-white/[0.06]",children:"Save to Loot Bag for later"}),we]}),o==="vps_nano_pass"&&R("div",{className:"w-full flex flex-col items-center",children:[h(po,{presenter:"VERTEX CLOUD PRESENTS",event:"FREE 1-MONTH SERVER PASS",title:"FREE VPS NANO",footerLeft:"13GB RAM · 3 vCPU · 100GB NVMe",footerRight:"0 BOLTs",stubLabel:"TEAR TO DEPLOY",stubHint:"DRAG STUB",watermark:"NANO",width:T,theme:A,onTear:De,ariaLabel:"Tear off the right ticket stub to launch your Free VPS Nano"}),R("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-4",children:[R("span",{className:"text-xs font-medium text-amber-100/90",children:["Drag the right stub to launch ",h("strong",{className:"text-white",children:"VPS Nano (0 BOLTs)"})]}),h("button",{type:"button",onClick:()=>V(!1),className:"rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2 text-xs font-bold text-white transition cursor-pointer",children:"Keep in Loot Bag"})]}),we]}),o==="vps_days"&&R("div",{className:"w-full flex flex-col items-center",children:[h(po,{presenter:"VERTEX CLOUD PRESENTS",event:m?"EXTENSION VALIDATED":"SERVER EXPIRY EXTENSION",title:`+${ye} VPS DAYS`,footerLeft:m?`APPLIED TO ${ve.toUpperCase()}`:"EXTENDS EXPIRY & ACTIVITY",footerRight:m?"REDEEMED":Ue,stubLabel:!x&&w.length===0?"LOOT BAG":"TEAR TO APPLY",stubHint:"DRAG STUB",watermark:`+${ye}D`,width:T,theme:ie,torn:m,disabled:!x&&w.length===0,onTear:We,ariaLabel:`Tear off the right ticket stub to apply +${ye} free VPS days`}),m?R(ot.div,{initial:{opacity:0,y:8},animate:{opacity:1,y:0},transition:{duration:.24,ease:[.23,1,.32,1]},className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[R("span",{className:"inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200",children:[h(Go,{className:"w-4 h-4 text-emerald-300 shrink-0"}),R("span",{children:["+",ye," Days Applied to ",h("strong",{className:"text-white",children:ve}),x?" (Preview)":""]})]}),h("button",{type:"button",onClick:()=>V(!1),className:"rounded-full bg-emerald-400 hover:bg-emerald-300 px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition cursor-pointer active:scale-[0.98]",children:"Done"})]}):R("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[h(mr,{servers:w,selectedId:S,onChange:re,isPreview:x}),h("button",{type:"button",onClick:()=>V(!1),className:"rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:"Save to Loot Bag"})]}),we]}),M&&R("div",{className:"w-full flex flex-col items-center",children:[h("div",{className:"w-full max-w-[460px] h-[495px] -my-4",children:h(xn,{fields:I,link:"https://vertexnodes.top",badge:"VT",footer:"vertexnodes.top",serial:Ue,markPath:sr,markViewBox:cr,autoSpin:!0,spinSpeed:28,defaultAngle:16,background:"transparent",cardColor:me.cardColor,groundColor:me.groundColor,inkColor:me.inkColor,badgeTextColor:me.badgeTextColor,lineColor:me.lineColor,colors:me.colors,style:{width:"100%",height:"100%"},ariaLabel:`Vertex ${e} Pass`})}),R("div",{className:"mt-2 flex flex-wrap items-center justify-center gap-4",children:[n>0?R("div",{className:"inline-flex items-center gap-2",children:[h(Qo,{className:"w-6 h-6 text-amber-400 shrink-0"}),R("span",{className:"text-3xl font-black tabular-nums tracking-tight",style:{color:N?"#FEF08A":C.text},children:["+",h(Yo,{value:te})]}),h("span",{className:"text-xs font-extrabold uppercase tracking-wider text-amber-300",children:"BOLTs"})]}):h("span",{className:"text-lg font-black text-white",children:e}),h("button",{type:"button",onClick:()=>V(!1),className:"rounded-full px-8 py-3 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_14px_34px_rgba(0,0,0,0.65)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer",style:{background:N?"linear-gradient(135deg, #FEF08A, #F59E0B, #FB7185)":`linear-gradient(135deg, #FFFFFF, ${C.color})`},children:x?"Close Preview":"Collect & Continue"})]}),s>0&&R("p",{className:"mt-1.5 text-[11px] font-semibold text-cyan-200",children:["Includes +",Math.round(s).toLocaleString()," Booster Bonus (",a,"×)"]}),we]})]})]})};export{wr as P,Sr as R,_r as a,lr as f,yr as g,Ut as s};
