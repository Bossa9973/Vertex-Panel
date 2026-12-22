var Bo=Object.defineProperty;var Uo=(t,e,o)=>e in t?Bo(t,e,{enumerable:!0,configurable:!0,writable:!0,value:o}):t[e]=o;var V=(t,e,o)=>(Uo(t,typeof e!="symbol"?e+"":e,o),o);import{D as p,d4 as xo,E as B,de as Fo,d1 as zo,d7 as Lo,ae as No,cL as Io,df as Po,cG as Oo,dg as Do,c$ as Ho,r as b,O as Bt,j as ge,bX as qo,dh as Wo,bP as jo,bQ as Xo,di as Qt,bV as Go,d6 as Yo,ao as Jt,dj as Ko,ct as Zo}from"./vendor-react-c9b79ebf.js";import{R as Dt,d as Qo}from"./main-35c8b5e3.js";import{m as it,A as bo,u as Ht,a as eo,b as zt,c as At}from"./vendor-ui-heavy-8aa5fa93.js";const to="vertex_rewards_sfx_muted",Jo=["charge","tick","pop","chime_hi","whoosh","impact_low","boom_sub","riser","shimmer","pad_swell","choir_pad","coins_shower","coins_cascade","land","count_tick","count_done","rip","stamp","coin","error","ui_click"];class en{constructor(){V(this,"ctx",null);V(this,"masterGain",null);V(this,"compressor",null);V(this,"muted",!1);V(this,"buffers",new Map);V(this,"loadingUrls",new Map);V(this,"warnedMissing",new Set);V(this,"lastRateByCue",new Map);V(this,"preloadedDefault",!1);V(this,"lastCountTickMs",0);V(this,"chargeLoop",null);V(this,"ripLoop",null);try{this.muted=typeof window<"u"&&window.localStorage.getItem(to)==="true"}catch{this.muted=!1}typeof window<"u"&&this.bindGestureUnlock()}bindGestureUnlock(){const e=()=>{this.muted||(this.ensureContext(),this.ensureDefaultPreload()),window.removeEventListener("pointerdown",e,!0),window.removeEventListener("keydown",e,!0)};window.addEventListener("pointerdown",e,{capture:!0,passive:!0}),window.addEventListener("keydown",e,{capture:!0,passive:!0})}isMuted(){return this.muted}setMuted(e){this.muted=e,e&&(this.stopChargeHum(),this.stopRipLoop()),this.masterGain&&this.ctx&&this.masterGain.gain.setTargetAtTime(e?0:.5,this.ctx.currentTime,.015);try{typeof window<"u"&&window.localStorage.setItem(to,String(e))}catch{}}toggleMute(){const e=!this.muted;return this.setMuted(e),e}ensureContext(){if(this.muted||typeof window>"u")return null;const e=window.AudioContext||window.webkitAudioContext;return e?(this.ctx||(this.ctx=new e,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=.5,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=20,this.compressor.ratio.value=6,this.compressor.attack.value=.004,this.compressor.release.value=.18,this.masterGain.connect(this.compressor),this.compressor.connect(this.ctx.destination)),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}getOutputNode(){return!this.ensureContext()||!this.masterGain?null:this.masterGain}pickPreferredExt(){try{if(document.createElement("audio").canPlayType('audio/ogg; codecs="vorbis"'))return"ogg"}catch{}return"mp3"}preload(e){if(typeof window>"u")return;const o=Object.entries(e);if(o.length===0)return;(window.requestIdleCallback||(a=>window.setTimeout(a,120)))(()=>{const a=window.AudioContext||window.webkitAudioContext;if(!a)return;if(!this.ctx)try{this.ctx=new a,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=this.muted?0:.5,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=20,this.compressor.ratio.value=6,this.compressor.attack.value=.004,this.compressor.release.value=.18,this.masterGain.connect(this.compressor),this.compressor.connect(this.ctx.destination)}catch{return}const i=this.ctx;o.forEach(([r,l])=>{this.buffers.has(r)||this.loadingUrls.has(r)||(this.loadingUrls.set(r,l),fetch(l).then(u=>{if(!u.ok)throw new Error(`HTTP ${u.status}`);return u.arrayBuffer()}).then(u=>i.decodeAudioData(u.slice(0))).then(u=>{this.buffers.set(r,u)}).catch(()=>{this.warnMissingOnce(r,l)}).finally(()=>{this.loadingUrls.delete(r)}))})})}ensureDefaultPreload(){if(this.preloadedDefault||typeof window>"u")return;this.preloadedDefault=!0;const e=this.pickPreferredExt(),o={};for(const n of Jo)o[n]=`/sfx/${n}.${e}?v=2`;this.preload(o)}warnMissingOnce(e,o){this.warnedMissing.has(e)||(this.warnedMissing.add(e),console.warn(`[soundEngine] SFX sample "${e}" unavailable${o?` (${o})`:""}; falling back to synthesized cue.`))}nextVariedRate(e,o=1,n=.06){if(n<=0)return o;const a=this.lastRateByCue.get(e);let i=o;for(let r=0;r<5;r++){const l=(Math.random()*2-1)*n;if(i=Math.max(.4,Math.min(2.4,o*(1+l))),a===void 0||Math.abs(i-a)>=.025)break}return this.lastRateByCue.set(e,i),i}playSample(e,o={}){const n=this.ensureContext(),a=this.getOutputNode();if(!n||!a)return!1;this.ensureDefaultPreload();const i=this.buffers.get(e);if(!i)return this.loadingUrls.has(e)||this.warnMissingOnce(e),!1;const{gain:r=.75,rate:l=1,pitchVar:u=.06,loop:c=!1,filterFreq:h}=o,v=n.createBufferSource();v.buffer=i,v.loop=c,v.playbackRate.value=this.nextVariedRate(e,l,u);const _=n.createGain();if(_.gain.value=Math.max(.001,Math.min(1.5,r)),h&&h>0){const y=n.createBiquadFilter();y.type="lowpass",y.frequency.value=h,v.connect(y),y.connect(_)}else v.connect(_);return _.connect(a),v.start(n.currentTime),!0}vibrate(e=20){try{typeof navigator<"u"&&typeof navigator.vibrate=="function"&&navigator.vibrate(e)}catch{}}playTick(e=.5){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const a=Math.min(1,Math.max(0,e)),i=.16+a*.44,r=.88+a*.36;if(this.playSample("tick",{gain:i,rate:r,pitchVar:.07}))return;const l=o.currentTime,u=o.createOscillator(),c=o.createGain(),h=(620+a*520)*this.nextVariedRate("synth_tick",1,.06);u.type="triangle",u.frequency.setValueAtTime(h,l),u.frequency.exponentialRampToValueAtTime(220,l+.032),c.gain.setValueAtTime(.035+a*.085,l),c.gain.exponentialRampToValueAtTime(1e-4,l+.04),u.connect(c),c.connect(n),u.start(l),u.stop(l+.045)}playSpinWhoosh(){if(this.playSample("whoosh",{gain:.55,rate:1,pitchVar:.06}))return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,a=e.createOscillator(),i=e.createGain(),r=e.createBiquadFilter();a.type="sawtooth",a.frequency.setValueAtTime(140,n),a.frequency.exponentialRampToValueAtTime(520,n+.32),a.frequency.exponentialRampToValueAtTime(180,n+.65),r.type="lowpass",r.frequency.setValueAtTime(300,n),r.frequency.exponentialRampToValueAtTime(1800,n+.3),r.frequency.exponentialRampToValueAtTime(400,n+.65),i.gain.setValueAtTime(.001,n),i.gain.linearRampToValueAtTime(.09,n+.14),i.gain.exponentialRampToValueAtTime(1e-4,n+.68),a.connect(r),r.connect(i),i.connect(o),a.start(n),a.stop(n+.7)}playNearMiss(){const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,a=e.createOscillator(),i=e.createGain();a.type="sine",a.frequency.setValueAtTime(310,n),a.frequency.exponentialRampToValueAtTime(195,n+.18),i.gain.setValueAtTime(.08,n),i.gain.exponentialRampToValueAtTime(1e-4,n+.2),a.connect(i),i.connect(o),a.start(n),a.stop(n+.22)}startChargeHum(){if(this.chargeLoop)return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;this.ensureDefaultPreload();const n=e.createBiquadFilter();n.type="lowpass",n.frequency.setValueAtTime(300,e.currentTime),n.Q.value=1.6;const a=e.createGain();a.gain.setValueAtTime(.001,e.currentTime),a.gain.linearRampToValueAtTime(.32,e.currentTime+.08),n.connect(a),a.connect(o);const i=this.buffers.get("charge");if(i){const r=e.createBufferSource();r.buffer=i,r.loop=!0,r.playbackRate.setValueAtTime(.8,e.currentTime),r.connect(n),r.start(e.currentTime),this.chargeLoop={source:r,gain:a,filter:n,isSample:!0}}else{const r=e.createOscillator();r.type="sawtooth",r.frequency.setValueAtTime(110,e.currentTime),r.connect(n),r.start(e.currentTime),this.chargeLoop={source:r,gain:a,filter:n,isSample:!1}}}updateChargeHum(e){if(!this.chargeLoop||!this.ctx)return;const o=Math.min(1,Math.max(0,e)),n=this.ctx.currentTime,a=300+Math.pow(o,1.35)*(5500-300),i=.8+o*.8;this.chargeLoop.filter.frequency.setTargetAtTime(a,n,.025),this.chargeLoop.gain.gain.setTargetAtTime(.18+o*.34,n,.025),this.chargeLoop.isSample?this.chargeLoop.source.playbackRate.setTargetAtTime(i,n,.025):this.chargeLoop.source.frequency.setTargetAtTime(110*i,n,.025)}stopChargeHum(){if(!this.chargeLoop)return;const e=this.chargeLoop;this.chargeLoop=null;try{if(this.ctx){const o=this.ctx.currentTime;e.gain.gain.cancelScheduledValues(o),e.gain.gain.setTargetAtTime(1e-4,o,.03),window.setTimeout(()=>{try{e.source.stop(),e.source.disconnect(),e.filter.disconnect(),e.gain.disconnect()}catch{}},120)}else e.source.stop()}catch{}}playChargeTick(e){const o=Math.min(1,Math.max(0,e));if(this.playSample("tick",{gain:.22+o*.32,rate:.85+o*.65,pitchVar:.06}))return;const n=this.ensureContext(),a=this.getOutputNode();if(!n||!a)return;const i=n.currentTime,r=n.createOscillator(),l=n.createGain();r.type="sine";const u=220+o*o*540;r.frequency.setValueAtTime(u,i),r.frequency.exponentialRampToValueAtTime(u*1.12,i+.08),l.gain.setValueAtTime(.025+o*.065,i),l.gain.exponentialRampToValueAtTime(1e-4,i+.095),r.connect(l),l.connect(a),r.start(i),r.stop(i+.1)}playVaultRattle(e){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const a=o.currentTime,i=o.createOscillator(),r=o.createGain();i.type="square";const l=95+e*240;i.frequency.setValueAtTime(l,a),i.frequency.exponentialRampToValueAtTime(l*1.45,a+.05),r.gain.setValueAtTime(.03+e*.05,a),r.gain.exponentialRampToValueAtTime(1e-4,a+.07),i.connect(r),r.connect(n),i.start(a),i.stop(a+.08)}playRiser(){if(this.playSample("riser",{gain:.72,rate:1,pitchVar:.04}))return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;const n=e.currentTime,a=e.createOscillator(),i=e.createGain();a.type="sawtooth",a.frequency.setValueAtTime(160,n),a.frequency.exponentialRampToValueAtTime(1400,n+.62),i.gain.setValueAtTime(.005,n),i.gain.linearRampToValueAtTime(.12,n+.56),i.gain.exponentialRampToValueAtTime(1e-4,n+.64),a.connect(i),i.connect(o),a.start(n),a.stop(n+.66)}playRarityLock(e){const o=e==="epic"||e==="legendary"||e==="mythic",n=this.playSample("stamp",{gain:o?.62:.45,rate:o?.94:1.06,pitchVar:.05}),a=o?this.playSample("chime_hi",{gain:e==="mythic"?.42:.3,rate:e==="mythic"?1.08:.98,pitchVar:.04}):!1;n||a||this.playChargeTick(o?.9:.65)}playVaultBurst(e){const o=(_,y,T)=>_<=0?this.playSample(y,T):this.buffers.has(y)?(window.setTimeout(()=>{this.muted||this.playSample(y,T)},_),!0):!1;let n=!1;if(e==="common"){const _=o(0,"pop",{gain:.72,pitchVar:.06}),y=o(55,"coin",{gain:.35,rate:1,pitchVar:.05});n=_||y}else if(e==="uncommon"||e==="rare"){const _=o(0,"pop",{gain:.7,pitchVar:.06}),y=o(45,"chime_hi",{gain:e==="rare"?.68:.52,pitchVar:.05});n=_||y}else if(e==="epic"){const _=o(0,"impact_low",{gain:.8,pitchVar:.05}),y=o(25,"whoosh",{gain:.52,pitchVar:.06}),T=o(60,"chime_hi",{gain:.66,pitchVar:.05}),N=o(90,"pad_swell",{gain:.56,pitchVar:.04});n=_||y||T||N}else if(e==="legendary"){const _=o(0,"impact_low",{gain:.88,pitchVar:.05}),y=o(25,"whoosh",{gain:.55,pitchVar:.06}),T=o(55,"shimmer",{gain:.72,pitchVar:.05}),N=o(95,"choir_pad",{gain:.58,pitchVar:.03}),D=o(135,"coins_shower",{gain:.68,pitchVar:.05});n=_||y||T||N||D}else{const _=o(0,"boom_sub",{gain:.96,pitchVar:.04}),y=o(15,"impact_low",{gain:.82,pitchVar:.05}),T=o(55,"shimmer",{gain:.8,pitchVar:.05}),N=o(90,"choir_pad",{gain:.72,pitchVar:.03}),D=o(145,"coins_cascade",{gain:.76,pitchVar:.05});n=_||y||T||N||D}if(n)return;const a=this.ensureContext(),i=this.getOutputNode();if(!a||!i)return;const r=a.currentTime,l=e==="legendary"||e==="mythic"||e==="epic",u=a.createOscillator(),c=a.createGain();u.type="sine",u.frequency.setValueAtTime(l?180:140,r),u.frequency.exponentialRampToValueAtTime(38,r+(l?.55:.28)),c.gain.setValueAtTime(l?.28:.16,r),c.gain.exponentialRampToValueAtTime(1e-4,r+(l?.6:.3)),u.connect(c),c.connect(i),u.start(r),u.stop(r+.62);const h=a.createOscillator(),v=a.createGain();h.type="triangle",h.frequency.setValueAtTime(520,r),h.frequency.exponentialRampToValueAtTime(l?2100:1200,r+.35),v.gain.setValueAtTime(.07,r),v.gain.exponentialRampToValueAtTime(1e-4,r+.38),h.connect(v),v.connect(i),h.start(r),h.stop(r+.4)}playWinFanfare(e){const o=this.ensureContext(),n=this.getOutputNode();if(!o||!n)return;const a=o.currentTime,i={common:[440,554.37],uncommon:[440,554.37,659.25],rare:[523.25,659.25,783.99,1046.5],epic:[440,554.37,659.25,880,1108.73],legendary:[392,493.88,587.33,783.99,987.77,1174.66],mythic:[261.63,329.63,392,523.25,659.25,783.99,1046.5,1318.51]},r=i[e]||i.common,l=e==="mythic"?.065:e==="legendary"?.075:.06,u=this.buffers.has("chime_hi")||this.buffers.has("shimmer"),c=o.createBiquadFilter();c.type="lowpass",c.frequency.value=u?2800:6e3,c.connect(n);const h=u?e==="mythic"?.065:.042:e==="mythic"?.14:.1;r.forEach((v,_)=>{const y=o.createOscillator(),T=o.createGain(),N=a+_*l;y.type=e==="mythic"||e==="legendary"?"triangle":"sine",y.frequency.setValueAtTime(v,N),T.gain.setValueAtTime(.001,N),T.gain.linearRampToValueAtTime(h,N+.025),T.gain.exponentialRampToValueAtTime(1e-4,N+(e==="mythic"?.95:.52)),y.connect(T),T.connect(c),y.start(N),y.stop(N+1)}),e==="mythic"?this.vibrate([40,30,60,30,100]):(e==="legendary"||e==="epic")&&this.vibrate([30,20,45])}playCountTick(e){const o=performance.now();if(o-this.lastCountTickMs<45)return;this.lastCountTickMs=o;const n=Math.min(1,Math.max(0,e)),a=.88+n*.48;this.playSample("count_tick",{gain:.38,rate:a,pitchVar:.05})||this.playTick(.4+n*.5)}playCountDone(){this.playSample("count_done",{gain:.55,rate:1,pitchVar:.05})||this.playChargeTick(.95)}playLand(){this.playSample("land",{gain:.62,rate:1,pitchVar:.06})||this.playTick(.25)}playStamp(){this.playSample("stamp",{gain:.72,rate:1,pitchVar:.06})||this.playVaultBurst("common")}playCoin(){this.playSample("coin",{gain:.65,rate:1,pitchVar:.07})||this.playChargeTick(.88)}playError(){this.playSample("error",{gain:.58,rate:1,pitchVar:.05})||this.playNearMiss()}playUiClick(){this.playSample("ui_click",{gain:.42,rate:1,pitchVar:.08})||this.playTick(.75)}startRipLoop(){if(this.ripLoop)return;const e=this.ensureContext(),o=this.getOutputNode();if(!e||!o)return;this.ensureDefaultPreload();const n=e.createBiquadFilter();n.type="bandpass",n.frequency.setValueAtTime(1600,e.currentTime),n.Q.value=.8;const a=e.createGain();a.gain.setValueAtTime(.001,e.currentTime),a.gain.linearRampToValueAtTime(.35,e.currentTime+.04),n.connect(a),a.connect(o);const i=this.buffers.get("rip");if(i){const r=e.createBufferSource();r.buffer=i,r.loop=!0,r.playbackRate.setValueAtTime(.9,e.currentTime),r.connect(n),r.start(e.currentTime),this.ripLoop={source:r,gain:a,filter:n,isSample:!0}}else{const r=e.createOscillator();r.type="sawtooth",r.frequency.setValueAtTime(180,e.currentTime),r.connect(n),r.start(e.currentTime),this.ripLoop={source:r,gain:a,filter:n,isSample:!1}}}updateRipSpeed(e){if(!this.ripLoop||!this.ctx)return;const o=Math.min(1,Math.max(0,e)),n=this.ctx.currentTime,a=.75+o*1.15;this.ripLoop.gain.gain.setTargetAtTime(.08+o*.42,n,.02),this.ripLoop.isSample?this.ripLoop.source.playbackRate.setTargetAtTime(a,n,.02):this.ripLoop.source.frequency.setTargetAtTime(140+o*220,n,.02)}stopRipLoop(){if(!this.ripLoop)return;const e=this.ripLoop;this.ripLoop=null;try{if(this.ctx){const o=this.ctx.currentTime;e.gain.gain.cancelScheduledValues(o),e.gain.gain.setTargetAtTime(1e-4,o,.025),window.setTimeout(()=>{try{e.source.stop(),e.source.disconnect(),e.filter.disconnect(),e.gain.disconnect()}catch{}},100)}else e.source.stop()}catch{}}}const rt=new en;function vo(t,e=!1){if(e||t==="jackpot"||t==="bolts_8000")return"jackpot";switch(t){case"bolts":return"bolts";case"vps_days":return"vps_days";case"vps_voucher":return"vps_voucher";case"lucky_crate":return"lucky_crate";case"two_x_token":return"two_x_token";case"wheel_recharge":return"wheel_recharge";case"site_slot":return"site_slot";case"vps_nano_pass":return"vps_nano_pass";case"badge":case"badge_2027":return"badge";default:return"lucky_crate"}}const yo={bolts:xo,vps_days:Fo,vps_voucher:zo,lucky_crate:Lo,two_x_token:No,wheel_recharge:Io,site_slot:Po,vps_nano_pass:Oo,jackpot:Do,badge:Ho};function vr(t,e="w-5 h-5",o){const n=vo(t,!!o?.isJackpot);if(n==="bolts")return p("span",{className:`inline-flex items-center justify-center rounded-full border border-current shrink-0 ${e}`,style:{backgroundColor:"rgba(255, 255, 255, 0.08)"},"aria-hidden":"true",children:p(xo,{className:"w-[62%] h-[62%] fill-current",strokeWidth:2.2})});const a=yo[n];return n==="jackpot"?p(a,{className:e,fill:"currentColor","aria-hidden":"true"}):p(a,{className:e,"aria-hidden":"true"})}const yr=({prizeType:t,isJackpot:e=!1,x:o,y:n,rotateDeg:a,size:i,color:r="#FFFFFF",boltCircleBg:l="#FFFFFF",boltIconColor:u="#0A1A3F"})=>{const c=vo(t,e),h=c==="bolts",v=i??(c==="jackpot"?24:h?16:20),_=-v/2,y=yo[c];return B("g",{transform:`translate(${o}, ${n}) rotate(${a})`,children:[h&&p("circle",{cx:"0",cy:"0",r:Math.round(v*.85),fill:l}),p(y,{width:v,height:v,x:_,y:_,stroke:h?u:r,fill:c==="jackpot"?r:h?u:"none",strokeWidth:c==="jackpot"?1.6:2.2})]})},tn={common:["#94A3B8","#CBD5E1","#E2E8F0"],uncommon:["#10B981","#34D399","#A7F3D0","#E2E8F0"],rare:["#22D3EE","#38BDF8","#A5F3FC","#8B5CF6"],epic:["#A855F7","#C084FC","#22D3EE","#F0ABFC","#FFFFFF"],legendary:["#F59E0B","#FBBF24","#FDE68A","#FFFFFF","#FB923C"],mythic:["#F43F5E","#FBBF24","#FDE047","#22D3EE","#A855F7","#FFFFFF"]},wr=({active:t,rarity:e,triggerKey:o})=>{const n=b.useRef(null),a=Dt[e],i=e==="legendary"||e==="mythic",r=e==="mythic";return b.useEffect(()=>{if(!t||typeof window<"u"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;const u=n.current;if(!u)return;const c=u.getContext("2d");if(!c)return;let h=0;const v=()=>{u.width=window.innerWidth*Math.min(window.devicePixelRatio||1,2),u.height=window.innerHeight*Math.min(window.devicePixelRatio||1,2),c.setTransform(Math.min(window.devicePixelRatio||1,2),0,0,Math.min(window.devicePixelRatio||1,2),0,0)};v(),window.addEventListener("resize",v);const _=window.innerWidth,y=window.innerHeight,T=tn[e],N=[],D=r?200:i?135:e==="epic"?88:e==="rare"?44:e==="uncommon"?28:18,K=e==="epic"||i,U=(te,ae,le,F=1)=>{for(let L=0;L<le;L++){const j=Math.random()*Math.PI*2,W=(2.6+Math.random()*(i?11.5:8.5))*F,pe=Math.random(),g=K&&pe<=.52;N.push({x:te,y:ae,vx:Math.cos(j)*W,vy:Math.sin(j)*W-(i?4.8:2.2),size:g?6+Math.random()*7:2.6+Math.random()*3.8,color:T[Math.floor(Math.random()*T.length)],alpha:1,decay:(K?.006:.011)+Math.random()*.008,rotation:Math.random()*Math.PI*2,vRot:(Math.random()-.5)*.25,tilt:Math.random()*Math.PI*2,vTilt:.08+Math.random()*.14,shape:g?"ribbon":"spark",gravity:g?.2:.12})}};U(_/2,y*.45,D,r?1.25:1);let E=null;(e==="epic"||i)&&(E=window.setTimeout(()=>{U(_*.12,y*.8,Math.floor(D*.45),1.35),U(_*.88,y*.8,Math.floor(D*.45),1.35)},220));const X=performance.now(),P=te=>{c.clearRect(0,0,_,y);const ae=te-X;if(ae<700){const F=ae/700,L=20+Math.pow(F,.6)*Math.max(_,y)*(i?.52:.32);c.save(),c.beginPath(),c.arc(_/2,y*.45,L,0,Math.PI*2),c.strokeStyle=a.color,c.globalAlpha=(1-F)*(i?.65:.35),c.lineWidth=(1-F)*(r?18:10),c.stroke(),c.restore()}let le=0;for(const F of N)if(!(F.alpha<=.01)){if(le++,F.vx*=.985,F.vy+=F.gravity,F.x+=F.vx,F.y+=F.vy,F.rotation+=F.vRot,F.tilt+=F.vTilt,F.alpha-=F.decay,c.save(),c.globalAlpha=Math.max(0,F.alpha),c.translate(F.x,F.y),c.rotate(F.rotation),c.fillStyle=F.color,F.shape==="ribbon"){const L=Math.cos(F.tilt);c.fillRect(-F.size/2,-F.size*.45*L/2,F.size,Math.max(1.5,Math.abs(F.size*.45*L)))}else c.shadowBlur=i?12:6,c.shadowColor=F.color,c.beginPath(),c.arc(0,0,F.size*.55,0,Math.PI*2),c.fill();c.restore()}(le>0||ae<750)&&(h=requestAnimationFrame(P))};return h=requestAnimationFrame(P),()=>{cancelAnimationFrame(h),E&&window.clearTimeout(E),window.removeEventListener("resize",v)}},[t,e,o,i,r,a.color]),p(bo,{children:t&&B(it.div,{className:"pointer-events-none fixed inset-0 z-[90] overflow-hidden",initial:{opacity:0},animate:{opacity:1},exit:{opacity:0},transition:{duration:.25},children:[(e==="epic"||i)&&p(it.div,{className:"absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 w-[140vmax] h-[140vmax] rounded-full",style:{background:r?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.22) 0deg 9deg, transparent 9deg 22deg, rgba(244,63,94,0.18) 22deg 28deg, transparent 28deg 45deg)":e==="legendary"?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.18) 0deg 10deg, transparent 10deg 30deg)":"repeating-conic-gradient(from 0deg, rgba(168,85,247,0.14) 0deg 10deg, transparent 10deg 36deg)",maskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)",WebkitMaskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)"},initial:{rotate:0,scale:.4,opacity:0},animate:{rotate:r?90:45,scale:1.05,opacity:[0,.9,.55]},transition:{duration:4.5,ease:"easeOut"}}),p(it.div,{className:"absolute inset-0",style:{background:r?"radial-gradient(circle at 50% 45%, rgba(255,255,255,0.85), rgba(251,191,36,0.35) 35%, transparent 72%)":`radial-gradient(circle at 50% 45%, ${a.glow}, transparent 68%)`},initial:{opacity:i?.95:.45},animate:{opacity:0},transition:{duration:i?.65:.35,ease:"easeOut"}}),p("canvas",{ref:n,className:"w-full h-full"})]},`burst-${o}`)})},on="M466.0 847.5C468.2 847.2 470.5 846.7 472.5 845.8C484.4 840.0 495.5 832.8 507.5 827.3C512.6 825.0 518.1 823.6 523.5 822.3C528.1 821.3 532.8 820.6 537.5 820.3C543.5 820.0 549.5 820.2 555.5 820.7C566.2 821.5 576.8 823.3 587.5 824.3C594.5 825.0 601.5 825.6 608.5 825.6C637.2 825.9 665.8 824.9 694.5 825.3C699.9 825.4 705.2 826.3 710.5 827.3C719.2 829.0 727.7 832.0 736.5 833.3C743.4 834.3 750.5 834.3 757.5 834.3C760.5 834.2 763.5 833.6 766.5 833.0C789.2 828.2 811.9 823.2 834.5 818.0C837.1 817.4 839.6 816.5 842.0 815.5C844.9 814.3 847.9 813.1 850.5 811.3C853.8 808.9 857.0 806.2 859.5 803.0C861.2 800.8 862.1 798.0 862.5 795.3C862.9 792.2 862.3 788.9 861.3 785.9C858.6 778.4 853.3 772.1 849.0 765.5C845.0 759.3 840.3 753.4 837.3 746.7C835.3 742.2 834.0 737.4 833.0 732.5C831.9 727.0 831.5 721.4 831.3 715.8C831.0 708.0 831.8 700.2 831.8 692.5C831.8 686.2 831.5 679.9 830.5 673.7C829.5 667.9 827.9 662.2 825.7 656.8C823.8 652.0 821.2 647.5 818.2 643.3C815.0 638.9 811.3 634.9 807.3 631.3C798.6 623.4 788.1 617.6 777.6 612.4C767.7 607.5 757.3 603.5 747.0 599.6C739.0 596.6 730.9 593.8 723.2 590.2C719.8 588.6 716.5 586.9 713.6 584.6C711.5 582.9 709.4 580.9 708.3 578.5C707.4 576.6 707.2 574.3 707.6 572.2C708.0 569.9 709.1 567.7 710.5 565.9C712.3 563.6 714.7 561.8 717.2 560.4C720.6 558.5 724.4 557.4 728.2 556.8C732.6 556.1 737.2 556.2 741.7 556.7C746.6 557.3 751.4 558.6 756.1 560.2C761.8 562.2 767.2 564.8 772.7 567.3C776.6 569.1 780.6 571.1 784.8 572.0C787.3 572.5 790.0 572.6 792.5 572.0C794.9 571.4 797.1 570.0 798.8 568.2C800.7 566.2 802.0 563.6 802.7 560.9C803.5 557.7 803.4 554.3 802.7 551.0C801.9 547.3 800.3 543.8 798.2 540.6C795.3 536.3 791.6 532.6 787.5 529.4C782.4 525.5 776.7 522.4 770.8 520.0C763.9 517.2 756.6 515.4 749.2 514.4C741.0 513.3 732.6 513.3 724.4 514.2C715.8 515.2 707.3 517.3 699.3 520.6C691.4 523.9 683.9 528.4 677.4 534.0C671.4 539.2 666.3 545.6 662.8 552.7C659.8 558.8 658.2 565.6 657.8 572.4C657.5 578.3 658.3 584.3 660.3 589.9C662.3 595.4 665.6 600.4 669.6 604.6C674.5 609.7 680.4 613.8 686.6 617.2C693.2 620.8 700.2 623.6 707.3 626.0C716.9 629.2 726.8 631.6 736.4 634.7C742.6 636.7 748.8 638.8 754.6 641.9C758.0 643.7 761.3 645.8 764.0 648.6C766.0 650.7 767.6 653.3 768.4 656.1C769.2 658.8 769.2 661.8 768.5 664.5C767.7 667.4 766.0 670.0 763.8 672.0C761.0 674.6 757.5 676.2 753.9 677.2C749.5 678.4 744.8 678.6 740.2 678.3C734.3 677.9 728.5 676.6 722.9 674.8C715.8 672.5 709.0 669.3 702.4 665.8C698.0 663.5 693.6 661.0 688.9 659.4C686.4 658.6 683.7 658.0 681.1 658.4C678.6 658.8 676.2 660.0 674.4 661.8C672.3 663.9 670.9 666.6 670.1 669.4C669.1 672.9 669.0 676.6 669.4 680.2C669.9 684.4 671.2 688.5 673.2 692.2C675.8 697.0 679.5 701.1 683.6 704.6C689.5 709.6 696.4 713.3 703.6 716.1C711.6 719.2 720.0 721.1 728.5 722.0C737.9 723.0 747.5 722.7 756.8 721.0C764.3 719.6 771.6 717.3 778.3 713.6C784.5 710.3 790.1 705.8 794.6 700.4C798.4 695.8 801.4 690.5 803.3 684.8C804.9 679.9 805.6 674.7 805.6 669.6C805.6 666.5 805.4 663.4 805.8 660.3C806.0 658.8 806.4 657.2 807.4 656.1C808.1 655.3 809.1 654.8 810.2 654.8C811.3 654.9 812.3 655.6 813.1 656.4C814.8 658.3 815.7 660.8 816.4 663.2C817.5 667.2 817.9 671.4 818.0 675.5C818.1 680.8 817.4 686.1 816.2 691.3C814.7 697.6 812.4 703.7 809.6 709.6C806.6 715.8 803.0 721.8 799.1 727.5C794.5 734.2 789.4 740.6 783.6 746.4C777.3 752.7 770.3 758.3 762.8 763.1C755.1 768.0 746.7 771.9 738.0 774.8C728.5 778.0 718.6 779.9 708.6 780.8C698.4 781.7 688.1 781.5 677.9 780.4C670.0 779.6 662.2 778.1 654.6 776.0C650.3 774.8 646.0 773.4 641.8 771.7C637.7 770.0 633.6 768.0 630.1 765.2C627.7 763.3 625.6 760.9 624.4 758.1C623.5 756.1 623.2 753.9 623.1 751.7C622.9 747.8 623.4 743.9 623.5 740.0C623.6 735.4 623.1 730.7 621.6 726.4C620.6 723.5 619.0 720.7 616.9 718.5C615.1 716.7 612.7 715.4 610.2 714.9C607.6 714.4 604.8 714.8 602.3 715.7C599.3 716.8 596.6 718.6 594.2 720.7C590.8 723.6 588.0 727.2 585.4 730.9C582.4 735.2 579.8 739.8 576.8 744.1C575.2 746.3 573.4 748.5 571.2 750.1C569.6 751.2 567.7 752.0 565.8 752.0C563.8 752.1 561.8 751.3 560.2 750.1C558.1 748.5 556.6 746.2 555.5 743.8C553.8 740.1 553.0 736.0 552.5 732.0C551.8 726.3 551.8 720.5 551.8 714.8C551.7 654.4 551.9 594.0 551.6 533.6C551.6 504.1 551.6 474.6 551.5 445.1C551.5 423.4 551.6 401.7 551.0 380.0C550.8 372.0 550.4 364.0 549.4 356.1C548.7 350.6 547.6 345.0 545.7 339.8C544.4 336.1 542.6 332.5 540.2 329.4C537.9 326.4 535.0 323.8 531.8 321.7C528.0 319.2 523.8 317.4 519.4 316.2C514.0 314.6 508.4 313.9 502.8 313.6C496.0 313.3 489.1 313.8 482.4 315.0C474.9 316.4 467.5 318.6 460.5 321.9C454.3 324.8 448.3 328.5 443.4 333.3C439.2 337.4 435.8 342.3 433.6 347.7C431.4 353.0 430.6 358.8 430.2 364.5C429.7 372.5 430.0 380.6 430.0 388.6C429.8 458.4 430.2 528.1 429.9 597.9C429.8 628.7 429.5 659.5 429.1 690.3C428.9 703.5 428.6 716.7 427.4 729.9C426.8 736.6 425.9 743.4 424.3 750.0C423.1 754.9 421.4 759.8 418.8 764.1C416.6 767.8 413.6 771.0 410.2 773.6C405.4 777.3 399.9 779.8 394.3 782.0C385.7 785.4 376.6 787.9 368.1 791.6C361.3 794.6 354.6 798.3 349.4 803.6C346.7 806.4 344.4 809.6 343.1 813.2C342.0 816.3 341.6 819.6 342.0 822.8C342.4 826.3 343.7 829.6 345.8 832.3C348.5 835.8 352.3 838.3 356.3 840.1C362.6 843.0 369.4 844.4 376.2 845.3C384.1 846.4 392.0 846.8 400.0 847.1C422.0 847.8 444.0 847.9 466.0 847.5Z",nn="337 309 532 544",Lt={M:{ecc:[0,10,16,26,18,24,16,18,22,22],blocks:[0,1,1,1,2,2,4,4,4,5],bits:0},L:{ecc:[0,7,10,15,20,26,18,20,24,30],blocks:[0,1,1,1,1,1,2,2,2,2],bits:1}};function It(t,e){let o=0;for(let n=7;n>=0;n--)o=o<<1^(o>>>7)*285,o^=(e>>>n&1)*t;return o&255}function rn(t){const e=new Array(t).fill(0);e[t-1]=1;let o=1;for(let n=0;n<t;n++){for(let a=0;a<e.length;a++)e[a]=It(e[a],o),a+1<e.length&&(e[a]^=e[a+1]);o=It(o,2)}return e}function an(t,e){const o=new Array(e.length).fill(0);for(const n of t){const a=n^o.shift();o.push(0),e.forEach((i,r)=>o[r]^=It(i,a))}return o}function oo(t){let e=(16*t+128)*t+64;if(t>=2){const o=Math.floor(t/7)+2;e-=(25*o-10)*o-55,t>=7&&(e-=36)}return e}function sn(t){let e=Array.from(new TextEncoder().encode(t)),o=0,n="M";const a=(g,S)=>12+8*e.length<=(Math.floor(oo(g)/8)-Lt[S].ecc[g]*Lt[S].blocks[g])*8;for(const g of["M","L"]){for(let S=1;S<=6&&!o;S++)a(S,g)&&(o=S,n=g);if(o)break}if(!o)for(o=6,n="L";!a(6,"L");)e=e.slice(0,-1);const i=Lt[n],r=o*4+17,l=Math.floor(oo(o)/8),u=l-i.ecc[o]*i.blocks[o],c=[],h=(g,S)=>{for(let k=S-1;k>=0;k--)c.push(g>>>k&1)};h(4,4),h(e.length,8),e.forEach(g=>h(g,8)),h(0,Math.min(4,u*8-c.length)),h(0,(8-c.length%8)%8);for(let g=236;c.length<u*8;g^=253)h(g,8);const v=[];for(let g=0;g<c.length;g+=8)v.push(c.slice(g,g+8).reduce((S,k)=>S<<1|k,0));const _=i.blocks[o],y=i.ecc[o],T=_-l%_,N=Math.floor(l/_),D=rn(y),K=[];for(let g=0,S=0;g<_;g++){const k=v.slice(S,S+N-y+(g<T?0:1));S+=k.length;const oe=an(k,D);g<T&&k.push(0),K.push(k.concat(oe))}const U=[];for(let g=0;g<K[0].length;g++)K.forEach((S,k)=>(g!==N-y||k>=T)&&U.push(S[g]));const E=Array.from({length:r},()=>new Array(r).fill(!1)),X=Array.from({length:r},()=>new Array(r).fill(!1)),P=(g,S,k)=>{E[S][g]=k,X[S][g]=!0};for(let g=0;g<r;g++)P(6,g,g%2===0),P(g,6,g%2===0);const te=(g,S)=>{for(let k=-4;k<=4;k++)for(let oe=-4;oe<=4;oe++){const G=g+oe,R=S+k,we=Math.max(Math.abs(oe),Math.abs(k));G>=0&&G<r&&R>=0&&R<r&&P(G,R,we!==2&&we!==4)}};if(te(3,3),te(r-4,3),te(3,r-4),o>1){const g=[6,r-7];g.forEach((S,k)=>g.forEach((oe,G)=>{if(!(k===0&&G===0||k===0&&G===1||k===1&&G===0))for(let R=-2;R<=2;R++)for(let we=-2;we<=2;we++)P(S+we,oe+R,Math.max(Math.abs(we),Math.abs(R))!==1)}))}const ae=g=>{const S=i.bits<<3|g;let k=S;for(let R=0;R<10;R++)k=k<<1^(k>>>9)*1335;const oe=(S<<10|k)^21522,G=R=>(oe>>>R&1)!==0;for(let R=0;R<=5;R++)P(8,R,G(R));P(8,7,G(6)),P(8,8,G(7)),P(7,8,G(8));for(let R=9;R<15;R++)P(14-R,8,G(R));for(let R=0;R<8;R++)P(r-1-R,8,G(R));for(let R=8;R<15;R++)P(8,r-15+R,G(R));P(8,r-8,!0)};ae(0);let le=0;for(let g=r-1;g>=1;g-=2){g===6&&(g=5);for(let S=0;S<r;S++)for(let k=0;k<2;k++){const oe=g-k,G=g+1&2?S:r-1-S;!X[G][oe]&&le<U.length*8&&(E[G][oe]=(U[le>>>3]>>>7-(le&7)&1)!==0,le++)}}const F=[(g,S)=>(g+S)%2===0,(g,S)=>S%2===0,g=>g%3===0,(g,S)=>(g+S)%3===0,(g,S)=>(Math.floor(g/3)+Math.floor(S/2))%2===0,(g,S)=>g*S%2+g*S%3===0,(g,S)=>(g*S%2+g*S%3)%2===0,(g,S)=>((g+S)%2+g*S%3)%2===0],L=g=>{for(let S=0;S<r;S++)for(let k=0;k<r;k++)!X[S][k]&&F[g](k,S)&&(E[S][k]=!E[S][k])},j=()=>{let g=0,S=0;for(let k=0;k<r;k++){let oe=1,G=1;for(let R=0;R<r;R++)E[k][R]&&S++,R>0&&(oe=E[k][R]===E[k][R-1]?oe+1:1,G=E[R][k]===E[R-1][k]?G+1:1,oe===5?g+=3:oe>5&&g++,G===5?g+=3:G>5&&g++),k>0&&R>0&&E[k][R]===E[k-1][R]&&E[k][R]===E[k][R-1]&&E[k][R]===E[k-1][R-1]&&(g+=3)}return g+Math.floor(Math.abs(S*20-r*r*10)/(r*r))*10};let W=0,pe=1/0;for(let g=0;g<8;g++){L(g),ae(g);const S=j();S<pe&&(pe=S,W=g),L(g)}return L(W),ae(W),E}const Pt=1.4,Ot=60,yt=1/240,Et=2600,cn=[[76,0],[77,2.02],[78,5.89],[79,10.04],[80,13.95],[81,15.91],[82,18.24],[83,18.95],[84,20.62],[85,21.5],[93,21.54],[94,24.04],[95,38.26],[96,62.61],[97,78.44],[98,99.99],[99,103.29]];function no(t,e=30){const o=[{at:18/e,grab:!0},{at:19/e,turn:0},{at:20/e,turn:56.94},{at:21/e,turn:116.48,release:1760},{at:74/e,grab:!0}];return cn.forEach(([n,a])=>o.push({at:n/e,turn:n>=94?21.54+(a-21.54)*t:a})),o.push({at:104/e,turn:21.54+(103.29-21.54)*t,release:85}),o}function wo(t,e){return{th:t,w:e,held:!1,grabTh:t,holdTh:t,grabAt:0,turns:null,target:null,restUntil:0,settle:!1,t:0}}function bt(t,e,o){const n=o?360:180,a=o==="back"?180:0,i=(t-a)/n;return(e>25?Math.ceil(i):e<-25?Math.floor(i):Math.round(i))*n+a}function _o(t,e,o){if(t.held){t.th=t.holdTh,t.w=0;return}if(t.target!==null){const l=2*Math.sqrt(110)*.62;t.w+=(-110*(t.th-t.target)-l*t.w)*o,t.th+=t.w*o,Math.abs(t.th-t.target)<.03&&Math.abs(t.w)<1.5&&(t.th=t.target,t.w=0,e.autoSpin&&(t.target=null,t.restUntil=t.t+1.4));return}const n=e.autoSpin&&t.t>=t.restUntil?e.idle:0;let a=(t.w-n)*Math.exp(-e.k1*o);const i=e.k0*o;a=Math.abs(a)<=i?0:a-Math.sign(a)*i,t.w=n+a,t.th+=t.w*o,!e.autoSpin&&t.settle&&Math.abs(t.w)<160&&(t.target=bt(t.th,t.w,e.side),t.settle=!1)}function ro(t,e){const o=t.turns||[];let n=t.grabAt,a=0;for(const i of o){if(i.at>=e){const r=i.at-n;return r<=1e-9?i.turn:a+(i.turn-a)*(e-n)/r}n=i.at,a=i.turn}return a}function So(t,e,o,n){for(let a=0;a<e.length;a++){const i=e[a];if(!(i.at<=o||i.at>n)){if(i.grab){t.held=!0,t.target=null,t.grabTh=t.th,t.holdTh=t.th,t.grabAt=i.at;const r=[];for(let l=a+1;l<e.length&&!(e[l].grab||(typeof e[l].turn=="number"&&r.push(e[l]),typeof e[l].release=="number"));l++);t.turns=r}typeof i.release=="number"&&t.held&&(t.holdTh=t.grabTh+(typeof i.turn=="number"?i.turn:ro(t,i.at)),t.th=t.holdTh,t.held=!1,t.w=i.release,t.turns=null)}}t.held&&t.turns&&(t.holdTh=t.grabTh+ro(t,n))}let $t=null;function ln(){if($t)return $t;const t={idle:42,k1:Pt,k0:Ot,autoSpin:!0,side:null},e=a=>{const i=no(a),r=wo(0,42),l=Math.round(12/yt);for(let u=1;u<=l;u++){const c=u/240;So(r,i,(u-1)/240,c),r.t=c,_o(r,t,yt)}return r.th};let o=.5,n=4;for(let a=0;a<40;a++){const i=(o+n)/2;e(i)<1800?o=i:n=i}return $t={length:12,steps:no((o+n)/2)},$t}const un=[{label:"DATE",value:"FRI DEC 12"},{label:"TIME",value:"7:30 PM GMT+1:00"},{label:"USERNAME",value:"LOUIS.STUDIOS"}],io=["#ecc94a","#f0a862","#f095ba","#e18ada","#b893f2"],ao=1.328,ce=2,dt=1.2,fn=3*dt/360,wt=.866,_t=.5,ko=(t,e)=>({left:-(dt*t*wt+4),top:-(dt*t*_t+4),width:t*(1+dt*wt)+12,height:e+dt*t*_t+12});function dn(t,e){const o=ko(t,e),n=o.width*wt+o.height*_t,a=o.left+o.width/2,i=o.top+o.height/2;return(a-n/2*wt)*wt+(i-n/2*_t)*_t}function pn(t){const e=t.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);if(!e){const n=t.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);return n?[+n[1],+n[2],+n[3]]:[255,255,255]}let o=e[1];return o.length===3&&(o=o.split("").map(n=>n+n).join("")),[parseInt(o.slice(0,2),16),parseInt(o.slice(2,4),16),parseInt(o.slice(4,6),16)]}const ft=(t,e)=>{const[o,n,a]=pn(t);return`rgba(${o}, ${n}, ${a}, ${e})`};function hn(t,e){const o=.034*t,n=.057*t,a=t/2,i=ce,r=l=>l.toFixed(2);return`M${r(i+o)} ${r(i)}H${r(i+a-n)}A${r(n)} ${r(n)} 0 0 0 ${r(i+a+n)} ${r(i)}H${r(i+t-o)}A${r(o)} ${r(o)} 0 0 1 ${r(i+t)} ${r(i+o)}V${r(i+e-o)}A${r(o)} ${r(o)} 0 0 1 ${r(i+t-o)} ${r(i+e)}H${r(i+a+n)}A${r(n)} ${r(n)} 0 0 0 ${r(i+a-n)} ${r(i+e)}H${r(i+o)}A${r(o)} ${r(o)} 0 0 1 ${r(i)} ${r(i+e-o)}V${r(i+o)}A${r(o)} ${r(o)} 0 0 1 ${r(i+o)} ${r(i)}Z`}function mn(t,e){const[o,n,a,i]=e.split(/[\s,]+/).map(Number),r=60/Math.max(a,i),l=(100-a*r)/2,u=(100-i*r)/2,c=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path transform='translate(${l.toFixed(2)} ${u.toFixed(2)}) scale(${r.toFixed(5)}) translate(${-o} ${-n})' d='${t}' fill='none' stroke='#000' stroke-width='${(4.6/r).toFixed(1)}' stroke-linejoin='round'/></svg>`;return`url("data:image/svg+xml,${encodeURIComponent(c)}")`}const gn=`
.lsp-root{position:relative;overflow:hidden;isolation:isolate;touch-action:pan-y;cursor:grab;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;outline:none}
.lsp-root:active{cursor:grabbing}
.lsp-root:focus-visible .lsp-ring{opacity:1}
.lsp-ring{position:absolute;inset:6px;border-radius:14px;box-shadow:0 0 0 2px var(--lsp-ring);opacity:0;transition:opacity .2s;pointer-events:none}
.lsp-face{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.lsp-face *{box-sizing:border-box}
.lsp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;function xn({fields:t=un,link:e="https://louisstudios.dev",badge:o="LS",footer:n="louisstudios.dev",serial:a="#0042",markPath:i=on,markViewBox:r=nn,autoSpin:l=!0,spinSpeed:u=42,friction:c=1,defaultAngle:h=20,side:v,defaultSide:_="front",onSideChange:y,onFlick:T,demo:N=!1,demoScript:D,background:K="#000000",cardColor:U="#fffcff",groundColor:E="#cbc6cb",inkColor:X="#0b0b0c",badgeTextColor:P="#ffffff",lineColor:te="#cfccd2",colors:ae=io,sheen:le=1,font:F='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',monoFont:L='ui-monospace, "SF Mono", SFMono-Regular, Menlo, "Roboto Mono", Consolas, "Liberation Mono", monospace',ariaLabel:j="Invite pass",className:W,style:pe}){const g=b.useRef(null),S=b.useRef(null),k=[b.useRef(null),b.useRef(null)],oe=[b.useRef(null),b.useRef(null)],G=[b.useRef(null),b.useRef(null)],R=[b.useRef(null),b.useRef(null)],we=b.useRef(null),Me=b.useId().replace(/:/g,""),[me,Ce]=b.useState({w:0,h:0}),[_e,ze]=b.useState(!1),Ve=h+((v??_)==="back"?180:0),ve=b.useRef(wo(Ve,l?u:0)),C=b.useRef({params:{idle:u,k1:Pt*c,k0:Ot*c,autoSpin:l,side:v??null},demo:N,script:D||null,demoN:0,userAt:-1e9,side:Math.cos(Ve*Math.PI/180)>=0?"front":"back",onSideChange:y,onFlick:T,wake:()=>{},reduced:!1,grabX:0,pid:-1,samples:[]}).current;C.params={idle:u,k1:Pt*Math.max(.05,c),k0:Ot*Math.max(.05,c),autoSpin:l&&!_e,side:v??null},C.demo=N&&!_e,C.script=D||null,C.onSideChange=y,C.onFlick=T,C.reduced=_e,b.useLayoutEffect(()=>{const x=g.current;if(!x)return;const m=()=>Ce({w:x.clientWidth,h:x.clientHeight});m();const I=new ResizeObserver(m);return I.observe(x),()=>I.disconnect()},[]),b.useEffect(()=>{const x=window.matchMedia?.("(prefers-reduced-motion: reduce)");if(!x)return;const m=()=>ze(x.matches);return m(),x.addEventListener?.("change",m),()=>x.removeEventListener?.("change",m)},[]);const ue=Math.max(0,Math.min(me.h*.66,me.w*.78*ao)),A=ue/ao,O=Math.max(1.5,A*.006),J=b.useCallback(x=>{const m=S.current;if(!m||!A)return;m.style.transform=`rotateY(${x.toFixed(3)}deg)`;const I=x*Math.PI/180,w=Math.sin(I),q=Math.cos(I)>=0,$=q?0:1,fe=q?-w:w,Ue=.5+.8*fe,f=oe[$].current;f&&(f.style.transform=`translate3d(${((Ue-1.1)*A).toFixed(2)}px,0,0)`);const s=G[$].current;if(s){const Y=dt*A,ee=((((q?.6:.025)-fn*x)*A-dn(A,ue))%Y+Y)%Y;s.style.transform=`translate3d(${(ee*wt).toFixed(2)}px,${(ee*_t).toFixed(2)}px,0)`}const M=R[$].current;M&&(M.style.opacity=(Math.min(1,Math.abs(w)*1.15)*.55).toFixed(3),M.style.transform=`scaleX(${fe<0?1:-1})`);const H=q?"front":"back";H!==C.side&&(C.side=H,C.onSideChange?.(H))},[A]);b.useEffect(()=>{const x=g.current;if(!x||!A)return;let m=0,I=-1,w=0,q=!0;const $=ve.current,fe=M=>{m=0;const H=M/1e3;for(I<0&&(I=H),w+=Math.min(.1,Math.max(0,H-I)),I=H;w>=yt;){w-=yt;const Q=$.t+yt;if(C.demo&&($.turns||!$.held&&Q-C.userAt>6)){const ee=C.script||ln(),se=Math.max(1,Math.round(ee.length*240)),re=C.demoN;C.demoN=re+1,So($,ee.steps,re/240,C.demoN/240),C.demoN>=se&&(C.demoN=0)}$.t=Q,_o($,C.params,yt)}if(!$.held&&Math.abs($.th)>7200){const Q=Math.trunc($.th/360)*360;$.th-=Q,$.grabTh-=Q,$.holdTh-=Q,$.target!==null&&($.target-=Q)}J($.th+($.held?0:$.w*w));const Y=$.held||$.target!==null||Math.abs($.w)>.001||C.params.autoSpin||C.demo;q&&Y&&!document.hidden&&(m=requestAnimationFrame(fe))},Ue=()=>{m||!q||document.hidden||(I=-1,m=requestAnimationFrame(fe))};C.wake=Ue,J($.th),Ue();const f=new IntersectionObserver(([M])=>{q=M.isIntersecting,q?Ue():m&&(cancelAnimationFrame(m),m=0)});f.observe(x);const s=()=>{document.hidden&&m?(cancelAnimationFrame(m),m=0):Ue()};return document.addEventListener("visibilitychange",s),()=>{f.disconnect(),document.removeEventListener("visibilitychange",s),m&&cancelAnimationFrame(m),C.wake=()=>{}}},[A,J]),b.useEffect(()=>{C.wake()},[l,N,_e,u,c,C]),b.useEffect(()=>{if(!v)return;const x=ve.current;v===C.side&&!x.held||(x.held=!1,x.target=bt(x.th,x.w>=0?100:-100,v),C.wake())},[v,C]),b.useEffect(()=>{if(!_e)return;const x=ve.current;x.w=0,C.wake()},[_e,C]);const d=()=>{C.userAt=ve.current.t,C.demoN=0,ve.current.held&&ve.current.turns&&(ve.current.held=!1,ve.current.turns=null)},Ye=x=>{if(x.button!==0||C.pid!==-1)return;const m=ve.current;d(),C.pid=x.pointerId,C.grabX=x.clientX,m.held=!0,m.turns=null,m.target=null,m.grabTh=m.th,m.holdTh=m.th,C.samples=[{t:performance.now(),th:m.th}];try{x.currentTarget.setPointerCapture(x.pointerId)}catch{}C.wake()},He=x=>{if(x.pointerId!==C.pid)return;const m=ve.current,I=200/Math.max(120,A);m.holdTh=m.grabTh+(x.clientX-C.grabX)*I;const w=performance.now();for(C.samples.push({t:w,th:m.holdTh});C.samples.length>2&&w-C.samples[0].t>100;)C.samples.shift();C.userAt=m.t},Ne=x=>{if(x.pointerId!==C.pid)return;C.pid=-1;const m=ve.current,I=performance.now(),w=C.samples.filter($=>I-$.t<=90);let q=0;if(w.length>=2&&I-w[w.length-1].t<60){const $=w[0],fe=w[w.length-1];q=(fe.th-$.th)/Math.max(16,fe.t-$.t)*1e3}q=Math.max(-Et,Math.min(Et,q)),m.th=m.holdTh,m.held=!1,m.settle=!0,C.reduced?(m.w=0,m.target=bt(m.th,q,C.params.side)):m.w=q,Math.abs(q)>200&&C.onFlick?.(q),C.userAt=m.t,C.wake()},z=x=>{we.current&&(we.current.textContent=x)},he=x=>{const m=ve.current,I=x.key;if(["ArrowLeft","ArrowRight","Enter"," ","Home","End"].includes(I)){if(x.preventDefault(),d(),m.held=!1,I==="ArrowLeft"||I==="ArrowRight"){const w=I==="ArrowRight"?1:-1;if(C.reduced)m.target=bt(m.th+w*100,w,null);else{m.target=null;const q=w*(x.shiftKey?1500:720);m.w=(Math.sign(m.w)===w?m.w:0)+q,m.w=Math.max(-Et,Math.min(Et,m.w)),m.settle=!0,C.onFlick?.(m.w)}}else{const w=I==="Home"?"front":I==="End"||C.side==="front"?"back":"front";m.target=bt(m.th+(m.w>=0?1:-1)*.001,m.w>=0?1:-1,w),(I==="Enter"||I===" ")&&(m.target=bt(m.th+(m.w>=0?90:-90),m.w>=0?1:-1,w)),z(w==="front"?"Front of the pass":"Back of the pass")}C.wake()}},ne=b.useMemo(()=>e?sn(e):null,[e]),ye=b.useMemo(()=>{if(!ne)return"";let x="";return ne.forEach((m,I)=>m.forEach((w,q)=>w&&(x+=`M${q} ${I}h1v1h-1z`))),x},[ne]),Z=b.useMemo(()=>mn(i,r),[i,r]),xe=A?`path("${hn(A,ue)}")`:void 0,be=ae.length?ae:io,Be=dt*A,Le=[...be,...be.slice(0,-1).reverse()],ht=`repeating-linear-gradient(120deg, ${Le.map((x,m)=>`${x} ${(m/(Le.length-1)*Be).toFixed(1)}px`).join(", ")})`,Ie=ko(A,ue),Ke=Math.max(11,A*.038),Ze=Math.max(14,A*.0725),mt=Math.max(11,A*.04),st=(x,m)=>x-.145*m,gt=[[.105,.1535],[.2726,.3207],[.442,.4925]],xt=x=>({left:-ce,top:-ce,width:A+ce*2,height:ue+ce*2,clipPath:xe,WebkitClipPath:xe,background:E,transform:`${x?"rotateY(180deg) ":""}translateZ(${(O/2).toFixed(2)}px)`}),Qe=x=>B(Bt,{children:[p("div",{style:{position:"absolute",inset:0,WebkitMaskImage:Z,maskImage:Z,WebkitMaskSize:`${(A*.0455).toFixed(2)}px`,maskSize:`${(A*.0455).toFixed(2)}px`,WebkitMaskPosition:`${ce}px ${ce}px`,maskPosition:`${ce}px ${ce}px`,overflow:"hidden"},children:p("div",{ref:G[x],style:{position:"absolute",left:ce+Ie.left,top:ce+Ie.top,width:Ie.width,height:Ie.height,background:ht}})}),p("div",{ref:oe[x],style:{position:"absolute",left:ce,top:ce+.5*ue-ue,width:A*2.2,height:ue*2,opacity:Math.max(0,Math.min(1,le)),background:`radial-gradient(${(A*.6).toFixed(1)}px ${(ue*.86).toFixed(1)}px at 50% 50%, ${U} 0%, ${U} 58%, ${ft(U,.75)} 72%, ${ft(U,.25)} 88%, ${ft(U,0)} 100%)`}}),p("div",{ref:R[x],style:{position:"absolute",inset:0,opacity:0,background:`linear-gradient(90deg, ${ft(X,0)} 0%, ${ft(X,0)} 30%, ${ft(X,.34)} 100%)`}}),p("div",{style:{position:"absolute",left:ce,width:A,top:ce+.785*ue,height:Math.max(1,A*.0026),background:`repeating-linear-gradient(90deg, ${te} 0 ${(A*.016).toFixed(1)}px, transparent ${(A*.016).toFixed(1)}px ${(A*.027).toFixed(1)}px)`}})]}),Pe=(x,m,I)=>{const[,,w,q]=r.split(/[\s,]+/).map(Number),$=x,fe=x*w/q;return p("svg",{viewBox:r,width:fe,height:$,style:{position:"absolute",left:ce+m-fe/2,top:ce+I-$/2,overflow:"visible"},"aria-hidden":"true",children:p("path",{d:i,fill:X})})},ct={width:"100%",height:"100%",minHeight:360,background:K,perspective:`${(A*2.98).toFixed(1)}px`,perspectiveOrigin:"50% 50%",["--lsp-ring"]:ft(U,.85),...pe},Je=`${Me}-hint`;return B("div",{ref:g,className:`lsp-root${W?" "+W:""}`,style:ct,role:"group","aria-roledescription":"invite pass","aria-label":j,"aria-describedby":Je,tabIndex:0,onPointerDown:Ye,onPointerMove:He,onPointerUp:Ne,onPointerCancel:Ne,onLostPointerCapture:Ne,onKeyDown:he,children:[p("style",{children:gn}),A>0&&B("div",{ref:S,style:{position:"absolute",left:"50%",top:"50%",width:A,height:ue,marginLeft:-A/2,marginTop:-ue/2,transformStyle:"preserve-3d",transform:`rotateY(${ve.current.th}deg)`},children:[[-1,1].map(x=>p("div",{"aria-hidden":"true",style:{position:"absolute",left:(A-O)/2,top:.034*A,width:O,height:ue-.068*A,background:te,transform:`translateX(${(x*A/2).toFixed(2)}px) rotateY(90deg)`}},x)),B("div",{ref:k[0],className:"lsp-face",style:xt(0),children:[Qe(0),t.slice(0,3).map((x,m)=>B(b.Fragment,{children:[p("div",{style:{position:"absolute",left:ce+.078*A,top:ce+st(gt[m][0]*ue,Ke),fontFamily:L,fontSize:Ke,fontWeight:600,letterSpacing:A*.0022,lineHeight:1,whiteSpace:"nowrap",color:X},children:x.label}),p("div",{style:{position:"absolute",left:ce+.0765*A,top:ce+st(gt[m][1]*ue,Ze),fontFamily:L,fontSize:Ze,fontWeight:400,lineHeight:1,whiteSpace:"nowrap",color:X},children:x.value})]},m)),Pe(.13*A,.861*A,.16*ue),ne&&p("svg",{viewBox:`0 0 ${ne.length} ${ne.length}`,width:.141*A,height:.141*A,shapeRendering:"crispEdges",style:{position:"absolute",left:ce+.0815*A,top:ce+.605*ue},role:"img","aria-label":`QR code: ${e}`,children:p("path",{d:ye,fill:X})}),p("div",{style:{position:"absolute",left:ce+.122*A-.0455*A,top:ce+.871*ue-.0455*A,width:.091*A,height:.091*A,borderRadius:"50%",background:X,color:P,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:F,fontWeight:800,fontSize:Math.max(11,A*.05),letterSpacing:-.04*A*.05},children:o}),p("div",{style:{position:"absolute",left:ce+.213*A,top:ce+.871*ue,transform:"translateY(-50%)",maxWidth:Math.max(0,A*(1-.072-.213-.035)-a.length*.62*Ke),overflow:"hidden",textOverflow:"ellipsis",padding:"0.2em 0",fontFamily:F,fontWeight:600,fontSize:mt,lineHeight:1,whiteSpace:"nowrap",color:X},children:n}),p("div",{style:{position:"absolute",right:ce+.072*A,top:ce+.866*ue,transform:"translateY(-50%)",fontFamily:L,fontWeight:500,fontSize:Ke,lineHeight:1,whiteSpace:"nowrap",color:X},children:a})]}),B("div",{ref:k[1],className:"lsp-face",style:xt(1),"aria-hidden":"true",children:[Qe(1),Pe(.32*ue,.5*A,.415*ue)]})]}),p("span",{className:"lsp-ring","aria-hidden":"true"}),p("span",{id:Je,className:"lsp-sr",children:"Drag or use the arrow keys to spin it. Enter turns it over."}),p("span",{ref:we,className:"lsp-sr","aria-live":"polite"})]})}var bn=`#version 300 es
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
}`,so=1920*1080*4,vn=class{constructor(t,e,o,n,a=0,i=0,r=2,l=so,u=[]){V(this,"parentElement");V(this,"canvasElement");V(this,"gl");V(this,"program",null);V(this,"uniformLocations",{});V(this,"fragmentShader");V(this,"rafId",null);V(this,"lastRenderTime",0);V(this,"currentFrame",0);V(this,"speed",0);V(this,"currentSpeed",0);V(this,"providedUniforms");V(this,"mipmaps",[]);V(this,"hasBeenDisposed",!1);V(this,"resolutionChanged",!0);V(this,"textures",new Map);V(this,"minPixelRatio");V(this,"maxPixelCount");V(this,"isSafari",_n());V(this,"uniformCache",{});V(this,"textureUnitMap",new Map);V(this,"initProgram",()=>{const t=yn(this.gl,bn,this.fragmentShader);t&&(this.program=t)});V(this,"setupPositionAttribute",()=>{const t=this.gl.getAttribLocation(this.program,"a_position"),e=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,e);const o=[-1,-1,1,-1,-1,1,-1,1,1,-1,1,1];this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array(o),this.gl.STATIC_DRAW),this.gl.enableVertexAttribArray(t),this.gl.vertexAttribPointer(t,2,this.gl.FLOAT,!1,0,0)});V(this,"setupUniforms",()=>{const t={u_time:this.gl.getUniformLocation(this.program,"u_time"),u_pixelRatio:this.gl.getUniformLocation(this.program,"u_pixelRatio"),u_resolution:this.gl.getUniformLocation(this.program,"u_resolution")};Object.entries(this.providedUniforms).forEach(([e,o])=>{if(t[e]=this.gl.getUniformLocation(this.program,e),o instanceof HTMLImageElement){const n=`${e}AspectRatio`;t[n]=this.gl.getUniformLocation(this.program,n)}}),this.uniformLocations=t});V(this,"renderScale",1);V(this,"parentWidth",0);V(this,"parentHeight",0);V(this,"parentDevicePixelWidth",0);V(this,"parentDevicePixelHeight",0);V(this,"devicePixelsSupported",!1);V(this,"resizeObserver",null);V(this,"setupResizeObserver",()=>{this.resizeObserver=new ResizeObserver(([t])=>{if(t?.borderBoxSize[0]){const e=t.devicePixelContentBoxSize?.[0];e!==void 0&&(this.devicePixelsSupported=!0,this.parentDevicePixelWidth=e.inlineSize,this.parentDevicePixelHeight=e.blockSize),this.parentWidth=t.borderBoxSize[0].inlineSize,this.parentHeight=t.borderBoxSize[0].blockSize}this.handleResize()}),this.resizeObserver.observe(this.parentElement)});V(this,"handleVisualViewportChange",()=>{this.resizeObserver?.disconnect(),this.setupResizeObserver()});V(this,"handleResize",()=>{let t=0,e=0;const o=Math.max(1,window.devicePixelRatio),n=visualViewport?.scale??1;if(this.devicePixelsSupported){const c=Math.max(1,this.minPixelRatio/o);t=this.parentDevicePixelWidth*c*n,e=this.parentDevicePixelHeight*c*n}else{let c=Math.max(o,this.minPixelRatio)*n;if(this.isSafari){const h=Sn();c*=Math.max(1,h)}t=Math.round(this.parentWidth)*c,e=Math.round(this.parentHeight)*c}const a=Math.sqrt(this.maxPixelCount)/Math.sqrt(t*e),i=Math.min(1,a),r=Math.round(t*i),l=Math.round(e*i),u=r/Math.round(this.parentWidth);(this.canvasElement.width!==r||this.canvasElement.height!==l||this.renderScale!==u)&&(this.renderScale=u,this.canvasElement.width=r,this.canvasElement.height=l,this.resolutionChanged=!0,this.gl.viewport(0,0,this.gl.canvas.width,this.gl.canvas.height),this.render(performance.now()))});V(this,"render",t=>{if(this.hasBeenDisposed)return;if(this.program===null){console.warn("Tried to render before program or gl was initialized");return}const e=t-this.lastRenderTime;this.lastRenderTime=t,this.currentSpeed!==0&&(this.currentFrame+=e*this.currentSpeed),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.useProgram(this.program),this.gl.uniform1f(this.uniformLocations.u_time,this.currentFrame*.001),this.resolutionChanged&&(this.gl.uniform2f(this.uniformLocations.u_resolution,this.gl.canvas.width,this.gl.canvas.height),this.gl.uniform1f(this.uniformLocations.u_pixelRatio,this.renderScale),this.resolutionChanged=!1),this.gl.drawArrays(this.gl.TRIANGLES,0,6),this.currentSpeed!==0?this.requestRender():this.rafId=null});V(this,"requestRender",()=>{this.rafId!==null&&cancelAnimationFrame(this.rafId),this.rafId=requestAnimationFrame(this.render)});V(this,"setTextureUniform",(t,e)=>{if(!e.complete||e.naturalWidth===0)throw new Error(`Paper Shaders: image for uniform ${t} must be fully loaded`);const o=this.textures.get(t);o&&this.gl.deleteTexture(o),this.textureUnitMap.has(t)||this.textureUnitMap.set(t,this.textureUnitMap.size);const n=this.textureUnitMap.get(t);this.gl.activeTexture(this.gl.TEXTURE0+n);const a=this.gl.createTexture();this.gl.bindTexture(this.gl.TEXTURE_2D,a),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.gl.RGBA,this.gl.UNSIGNED_BYTE,e),this.mipmaps.includes(t)&&(this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR));const i=this.gl.getError();if(i!==this.gl.NO_ERROR||a===null){console.error("Paper Shaders: WebGL error when uploading texture:",i);return}this.textures.set(t,a);const r=this.uniformLocations[t];if(r){this.gl.uniform1i(r,n);const l=`${t}AspectRatio`,u=this.uniformLocations[l];if(u){const c=e.naturalWidth/e.naturalHeight;this.gl.uniform1f(u,c)}}});V(this,"areUniformValuesEqual",(t,e)=>t===e?!0:Array.isArray(t)&&Array.isArray(e)&&t.length===e.length?t.every((o,n)=>this.areUniformValuesEqual(o,e[n])):!1);V(this,"setUniformValues",t=>{this.gl.useProgram(this.program),Object.entries(t).forEach(([e,o])=>{let n=o;if(o instanceof HTMLImageElement&&(n=`${o.src.slice(0,200)}|${o.naturalWidth}x${o.naturalHeight}`),this.areUniformValuesEqual(this.uniformCache[e],n))return;this.uniformCache[e]=n;const a=this.uniformLocations[e];if(!a){console.warn(`Uniform location for ${e} not found`);return}if(o instanceof HTMLImageElement)this.setTextureUniform(e,o);else if(Array.isArray(o)){let i=null,r=null;if(o[0]!==void 0&&Array.isArray(o[0])){const l=o[0].length;if(o.every(u=>u.length===l))i=o.flat(),r=l;else{console.warn(`All child arrays must be the same length for ${e}`);return}}else i=o,r=i.length;switch(r){case 2:this.gl.uniform2fv(a,i);break;case 3:this.gl.uniform3fv(a,i);break;case 4:this.gl.uniform4fv(a,i);break;case 9:this.gl.uniformMatrix3fv(a,!1,i);break;case 16:this.gl.uniformMatrix4fv(a,!1,i);break;default:console.warn(`Unsupported uniform array length: ${r}`)}}else typeof o=="number"?this.gl.uniform1f(a,o):typeof o=="boolean"?this.gl.uniform1i(a,o?1:0):console.warn(`Unsupported uniform type for ${e}: ${typeof o}`)})});V(this,"getCurrentFrame",()=>this.currentFrame);V(this,"setFrame",t=>{this.currentFrame=t,this.lastRenderTime=performance.now(),this.render(performance.now())});V(this,"setSpeed",(t=1)=>{this.speed=t,this.setCurrentSpeed(document.hidden?0:t)});V(this,"setCurrentSpeed",t=>{this.currentSpeed=t,this.rafId===null&&t!==0&&(this.lastRenderTime=performance.now(),this.rafId=requestAnimationFrame(this.render)),this.rafId!==null&&t===0&&(cancelAnimationFrame(this.rafId),this.rafId=null)});V(this,"setMaxPixelCount",(t=so)=>{this.maxPixelCount=t,this.handleResize()});V(this,"setMinPixelRatio",(t=2)=>{this.minPixelRatio=t,this.handleResize()});V(this,"setUniforms",t=>{this.setUniformValues(t),this.providedUniforms={...this.providedUniforms,...t},this.render(performance.now())});V(this,"handleDocumentVisibilityChange",()=>{this.setCurrentSpeed(document.hidden?0:this.speed)});V(this,"dispose",()=>{this.hasBeenDisposed=!0,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.gl&&this.program&&(this.textures.forEach(t=>{this.gl.deleteTexture(t)}),this.textures.clear(),this.gl.deleteProgram(this.program),this.program=null,this.gl.bindBuffer(this.gl.ARRAY_BUFFER,null),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,null),this.gl.bindRenderbuffer(this.gl.RENDERBUFFER,null),this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null),this.gl.getError()),this.resizeObserver&&(this.resizeObserver.disconnect(),this.resizeObserver=null),visualViewport?.removeEventListener("resize",this.handleVisualViewportChange),document.removeEventListener("visibilitychange",this.handleDocumentVisibilityChange),this.uniformLocations={},this.canvasElement.remove(),delete this.parentElement.paperShaderMount});if(t instanceof HTMLElement)this.parentElement=t;else throw new Error("Paper Shaders: parent element must be an HTMLElement");if(!document.querySelector("style[data-paper-shader]")){const v=document.createElement("style");v.innerHTML=wn,v.setAttribute("data-paper-shader",""),document.head.prepend(v)}const c=document.createElement("canvas");this.canvasElement=c,this.parentElement.prepend(c),this.fragmentShader=e,this.providedUniforms=o,this.mipmaps=u,this.currentFrame=i,this.minPixelRatio=r,this.maxPixelCount=l;const h=c.getContext("webgl2",n);if(!h)throw new Error("Paper Shaders: WebGL is not supported in this browser");this.gl=h,this.initProgram(),this.setupPositionAttribute(),this.setupUniforms(),this.setUniformValues(this.providedUniforms),this.setupResizeObserver(),visualViewport?.addEventListener("resize",this.handleVisualViewportChange),this.setSpeed(a),this.parentElement.setAttribute("data-paper-shader",""),this.parentElement.paperShaderMount=this,document.addEventListener("visibilitychange",this.handleDocumentVisibilityChange)}};function co(t,e,o){const n=t.createShader(e);return n?(t.shaderSource(n,o),t.compileShader(n),t.getShaderParameter(n,t.COMPILE_STATUS)?n:(console.error("An error occurred compiling the shaders: "+t.getShaderInfoLog(n)),t.deleteShader(n),null)):null}function yn(t,e,o){const n=t.getShaderPrecisionFormat(t.FRAGMENT_SHADER,t.MEDIUM_FLOAT),a=n?n.precision:null;a&&a<23&&(e=e.replace(/precision\s+(lowp|mediump)\s+float;/g,"precision highp float;"),o=o.replace(/precision\s+(lowp|mediump)\s+float/g,"precision highp float").replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g,"$1 highp $3"));const i=co(t,t.VERTEX_SHADER,e),r=co(t,t.FRAGMENT_SHADER,o);if(!i||!r)return null;const l=t.createProgram();return l?(t.attachShader(l,i),t.attachShader(l,r),t.linkProgram(l),t.getProgramParameter(l,t.LINK_STATUS)?(t.detachShader(l,i),t.detachShader(l,r),t.deleteShader(i),t.deleteShader(r),l):(console.error("Unable to initialize the shader program: "+t.getProgramInfoLog(l)),t.deleteProgram(l),t.deleteShader(i),t.deleteShader(r),null)):null}var wn=`@layer paper-shaders {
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
}`;function _n(){const t=navigator.userAgent.toLowerCase();return t.includes("safari")&&!t.includes("chrome")&&!t.includes("android")}function Sn(){const t=visualViewport?.scale??1,e=visualViewport?.width??window.innerWidth,o=window.innerWidth-document.documentElement.clientWidth,n=t*e+o,a=outerWidth/n,i=Math.round(100*a);return i%5===0?i/100:i===33?1/3:i===67?2/3:i===133?4/3:a}var kn={fit:"contain",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},Cn={fit:"none",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},Co={none:0,contain:1,cover:2},To=`
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
`,Tn=`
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
${To}
${Tn}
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
`;function Mt(t){if(Array.isArray(t))return t.length===4?t:t.length===3?[...t,1]:Nt;if(typeof t!="string")return Nt;let e,o,n,a=1;if(t.startsWith("#"))[e,o,n,a]=$n(t);else if(t.startsWith("rgb"))[e,o,n,a]=Vn(t);else if(t.startsWith("hsl"))[e,o,n,a]=Un(Bn(t));else return console.error("Unsupported color format",t),Nt;return[Vt(e,0,1),Vt(o,0,1),Vt(n,0,1),Vt(a,0,1)]}function $n(t){t=t.replace(/^#/,""),t.length===3&&(t=t.split("").map(i=>i+i).join("")),t.length===6&&(t=t+"ff");const e=parseInt(t.slice(0,2),16)/255,o=parseInt(t.slice(2,4),16)/255,n=parseInt(t.slice(4,6),16)/255,a=parseInt(t.slice(6,8),16)/255;return[e,o,n,a]}function Vn(t){const e=t.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\s*\)$/i);return e?[parseInt(e[1]??"0")/255,parseInt(e[2]??"0")/255,parseInt(e[3]??"0")/255,e[4]===void 0?1:parseFloat(e[4])]:[0,0,0,1]}function Bn(t){const e=t.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([0-9.]+))?\s*\)$/i);return e?[parseInt(e[1]??"0"),parseInt(e[2]??"0"),parseInt(e[3]??"0"),e[4]===void 0?1:parseFloat(e[4])]:[0,0,0,1]}function Un(t){const[e,o,n,a]=t,i=e/360,r=o/100,l=n/100;let u,c,h;if(o===0)u=c=h=l;else{const v=(T,N,D)=>(D<0&&(D+=1),D>1&&(D-=1),D<.16666666666666666?T+(N-T)*6*D:D<.5?N:D<.6666666666666666?T+(N-T)*(.6666666666666666-D)*6:T),_=l<.5?l*(1+r):l+r-l*r,y=2*l-_;u=v(y,_,i+1/3),c=v(y,_,i),h=v(y,_,i-1/3)}return[u,c,h,a]}var Vt=(t,e,o)=>Math.min(Math.max(t,e),o),Nt=[0,0,0,1];function Fn(){if(typeof window>"u"){console.warn("Paper Shaders: can’t create an image on the server");return}const t=new Image;return t.src=zn,t}var zn="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";function Ln(t){const e=b.useRef(void 0),o=b.useCallback(n=>{const a=t.map(i=>{if(i!=null){if(typeof i=="function"){const r=i,l=r(n);return typeof l=="function"?l:()=>{r(null)}}return i.current=n,()=>{i.current=null}}});return()=>{a.forEach(i=>i?.())}},t);return b.useMemo(()=>t.every(n=>n==null)?null:n=>{e.current&&(e.current(),e.current=void 0),n!=null&&(e.current=o(n))},t)}function lo(t){if(t.naturalWidth<1024&&t.naturalHeight<1024){if(t.naturalWidth<1||t.naturalHeight<1)return;const e=t.naturalWidth/t.naturalHeight;t.width=Math.round(e>1?1024*e:1024),t.height=Math.round(e>1?1024:1024/e)}}async function uo(t){const e={},o=[],n=i=>{try{return i.startsWith("/")||new URL(i),!0}catch{return!1}},a=i=>{try{return i.startsWith("/")?!1:new URL(i,window.location.origin).origin!==window.location.origin}catch{return!1}};return Object.entries(t).forEach(([i,r])=>{if(typeof r=="string"){if(!r){e[i]=Fn();return}if(!n(r)){console.warn(`Uniform "${i}" has invalid URL "${r}". Skipping image loading.`);return}const l=new Promise((u,c)=>{const h=new Image;a(r)&&(h.crossOrigin="anonymous"),h.onload=()=>{lo(h),e[i]=h,u()},h.onerror=()=>{console.error(`Could not set uniforms. Failed to load image at ${r}`),c()},h.src=r});o.push(l)}else r instanceof HTMLImageElement&&lo(r),e[i]=r}),await Promise.all(o),e}var qt=b.forwardRef(function({fragmentShader:e,uniforms:o,webGlContextAttributes:n,speed:a=0,frame:i=0,width:r,height:l,minPixelRatio:u,maxPixelCount:c,mipmaps:h,style:v,fallbackBack:_,fallbackFront:y,...T},N){const[D,K]=b.useState(!1),[U,E]=b.useState(!1),X=b.useRef(null),P=b.useRef(null),te=b.useRef(n);b.useEffect(()=>{let L=!1;return(async()=>{try{const W=await uo(o);if(L||!X.current||P.current)return;P.current=new vn(X.current,e,W,te.current,a,i,u,c,h),K(!0)}catch{L||E(!0)}})(),()=>{L=!0,P.current?.dispose(),P.current=null}},[e]),b.useEffect(()=>{let L=!1;return(async()=>{const W=await uo(o);L||P.current?.setUniforms(W)})(),()=>{L=!0}},[o,D]),b.useEffect(()=>{P.current?.setSpeed(a)},[a,D]),b.useEffect(()=>{P.current?.setMaxPixelCount(c)},[c,D]),b.useEffect(()=>{P.current?.setMinPixelRatio(u)},[u,D]),b.useEffect(()=>{P.current?.setFrame(i)},[i,D]);const ae=Ln([X,N]),le=r!==void 0||l!==void 0?{width:typeof r=="string"&&isNaN(+r)===!1?+r:r,height:typeof l=="string"&&isNaN(+l)===!1?+l:l,...v}:v,F=U?{backgroundColor:_||"#1e3a8a",backgroundImage:`radial-gradient(circle at 28% 22%, ${y||"#93c5fd"}66 0%, transparent 56%), radial-gradient(circle at 78% 76%, ${y||"#93c5fd"}44 0%, transparent 58%), radial-gradient(${y||"#ffffff"}33 1px, transparent 1px)`,backgroundSize:"100% 100%, 100% 100%, 6px 6px",...le}:le;return ge.jsx("div",{ref:ae,"data-webgl-fallback":U?"true":void 0,style:F,...T})});qt.displayName="ShaderMount";function Nn(t,e){for(const o in t){if(o==="colors"){const n=Array.isArray(t.colors),a=Array.isArray(e.colors);if(!n||!a){if(Object.is(t.colors,e.colors)===!1)return!1;continue}if(t.colors?.length!==e.colors?.length||!t.colors?.every((i,r)=>i===e.colors?.[r]))return!1;continue}if(Object.is(t[o],e[o])===!1)return!1}return!0}var Ae={name:"Default",params:{...Cn,speed:1,frame:0,scale:.6,colorBack:"#000000",colorFront:"#00b2ff",shape:"sphere",type:"4x4",size:2}},Ao=b.memo(function({speed:e=Ae.params.speed,frame:o=Ae.params.frame,colorBack:n=Ae.params.colorBack,colorFront:a=Ae.params.colorFront,shape:i=Ae.params.shape,type:r=Ae.params.type,pxSize:l,size:u=l===void 0?Ae.params.size:l,fit:c=Ae.params.fit,scale:h=Ae.params.scale,rotation:v=Ae.params.rotation,originX:_=Ae.params.originX,originY:y=Ae.params.originY,offsetX:T=Ae.params.offsetX,offsetY:N=Ae.params.offsetY,worldWidth:D=Ae.params.worldWidth,worldHeight:K=Ae.params.worldHeight,...U}){const E={u_colorBack:Mt(n),u_colorFront:Mt(a),u_shape:An[i],u_type:Ro[r],u_pxSize:u,u_fit:Co[c],u_scale:h,u_rotation:v,u_offsetX:T,u_offsetY:N,u_originX:_,u_originY:y,u_worldWidth:D,u_worldHeight:K};return ge.jsx(qt,{...U,speed:e,frame:o,fragmentShader:Rn,uniforms:E,fallbackBack:n,fallbackFront:a})}),ke={name:"Default",params:{...kn,fit:"cover",speed:0,frame:0,colorFront:"#94ffaf",colorBack:"#000c38",colorHighlight:"#eaff94",type:"8x8",size:2,colorSteps:2,originalColors:!1,inverted:!1}},In=b.memo(function({speed:e=ke.params.speed,frame:o=ke.params.frame,colorFront:n=ke.params.colorFront,colorBack:a=ke.params.colorBack,colorHighlight:i=ke.params.colorHighlight,image:r="",type:l=ke.params.type,colorSteps:u=ke.params.colorSteps,originalColors:c=ke.params.originalColors,inverted:h=ke.params.inverted,pxSize:v,size:_=v===void 0?ke.params.size:v,fit:y=ke.params.fit,scale:T=ke.params.scale,rotation:N=ke.params.rotation,originX:D=ke.params.originX,originY:K=ke.params.originY,offsetX:U=ke.params.offsetX,offsetY:E=ke.params.offsetY,worldWidth:X=ke.params.worldWidth,worldHeight:P=ke.params.worldHeight,...te}){const ae={u_image:r,u_colorFront:Mt(n),u_colorBack:Mt(a),u_colorHighlight:Mt(i),u_type:Ro[l],u_pxSize:_,u_colorSteps:u,u_originalColors:c,u_inverted:h,u_fit:Co[y],u_rotation:N,u_scale:T,u_offsetX:U,u_offsetY:E,u_originX:D,u_originY:K,u_worldWidth:X,u_worldHeight:P};return ge.jsx(qt,{...te,speed:e,frame:o,fragmentShader:En,uniforms:ae})},Nn),Ee=741,pt={aspect:741/425,cornerRadius:25/Ee,notchRadius:21/Ee,perforation:562/Ee},$e={padding:57/Ee,labelTop:58/Ee,labelSize:19.72/Ee,labelLead:28/Ee,labelTracking:.016,nameTop:185/Ee,nameSize:64.79/Ee,nameLead:65/Ee,nameTracking:-.01,footerTop:348/Ee,footerSize:19.72/Ee,footerTracking:.016,stubSize:67.61/Ee,stubTracking:0,stubOpacity:.88,watermarkSize:144/Ee,watermarkOpacity:.6,watermarkColor:"#ffdcbe",inkColor:"#5a3520"},Ct={engine:"generative",colorBack:"#ef671c",colorFront:"#ffc691",colorHighlight:"#fe9046",shape:"warp",type:"random",size:.5,colorSteps:4,originalColors:!0,scale:1,rotation:0,offsetX:0,offsetY:0,speed:.4},Tt={centreX:.62,centreY:.3,radius:.58,midStop:.45,colorLight:"#ffc691",colorMid:"#fe9046",colorDark:"#ef671c"};function Eo(t,e,o=pt){const n=o.cornerRadius*t,a=o.notchRadius*t,i=o.perforation*t;return[`M ${n} 0`,`L ${i-a} 0`,`A ${a} ${a} 0 0 0 ${i+a} 0`,`L ${t-n} 0`,`A ${n} ${n} 0 0 0 ${t} ${n}`,`L ${t} ${e-n}`,`A ${n} ${n} 0 0 0 ${t-n} ${e}`,`L ${i+a} ${e}`,`A ${a} ${a} 0 0 0 ${i-a} ${e}`,`L ${n} ${e}`,`A ${n} ${n} 0 0 0 0 ${e-n}`,`L 0 ${n}`,`A ${n} ${n} 0 0 0 ${n} 0`,"Z"].join(" ")}function Pn(t,e=3){const o=t.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=[];for(const a of o.split(" "))n.length<e?n.push(a):n[n.length-1]=`${n[n.length-1]} ${a}`;return n}function On(t,e){if(t.length===0)return 1;const{availableWidth:o,availableHeight:n,fontSize:a,lineHeight:i,tracking:r}=e;if(a<=0||o<=0)return 1;const l=Math.max(...t.map(h=>h.length)),u=(.6+r)*a,c=t.length*i;return Math.max(.05,Math.min(1,u>0?o/(l*u):1,c>0&&n>0?n/c:1))}var fo="(prefers-reduced-motion: reduce)";function $o(){return b.useSyncExternalStore(t=>{const e=window.matchMedia(fo);return e.addEventListener("change",t),()=>e.removeEventListener("change",t)},()=>window.matchMedia(fo).matches,()=>!1)}function Dn(t){const[e,o]=b.useState({x:0,y:0}),n=$o(),a=t>0&&!n;return b.useEffect(()=>{if(!a)return;let i=0,r=0;const l=c=>{if(document.hidden){i=0;return}r||(r=c);const h=(c-r)/1e3*t;o({x:.06*Math.sin(.37*h),y:.045*Math.cos(.23*h)}),i=requestAnimationFrame(l)},u=()=>{document.hidden?i&&(cancelAnimationFrame(i),i=0):i||(i=requestAnimationFrame(l))};return document.addEventListener("visibilitychange",u),document.hidden||(i=requestAnimationFrame(l)),()=>{i&&cancelAnimationFrame(i),document.removeEventListener("visibilitychange",u)}},[a,t]),a?e:{x:0,y:0}}function Hn(t,e){if(typeof document>"u")return"";const o=512,n=Math.max(1,Math.round(o/e)),a=document.createElement("canvas");a.width=o,a.height=n;const i=a.getContext("2d");if(!i)return"";i.fillStyle=t.colorDark,i.fillRect(0,0,o,n);const r=i.createRadialGradient(o*t.centreX,n*t.centreY,0,o*t.centreX,n*t.centreY,Math.max(1,o*t.radius));return r.addColorStop(0,t.colorLight),r.addColorStop(Math.min(.99,Math.max(.01,t.midStop)),t.colorMid),r.addColorStop(1,t.colorDark),i.fillStyle=r,i.fillRect(0,0,o,n),a.toDataURL("image/png")}function po({name:t,presenter:e,event:o,venue:n,dates:a,stubText:i,watermark:r,width:l=Ee,geometry:u=pt,layout:c=$e,texture:h=Ct,gradient:v=Tt,className:_}){const y=l/u.aspect,T=u.perforation*l,N=$o(),D=Dn(h.engine==="image"?h.speed:0),K=Pn(t),U=On(K,{availableWidth:T-c.padding*l-.03*l,availableHeight:c.footerTop*l-c.nameTop*l-.02*l,fontSize:c.nameSize*l,lineHeight:c.nameLead*l,tracking:c.nameTracking}),E=b.useMemo(()=>h.engine==="image"?Hn(v,u.aspect):"",[h.engine,v,u.aspect]),X={position:"absolute",inset:0,width:l,height:y};return ge.jsxs("div",{className:`relative select-none ${_??""}`,style:{width:l,height:y,clipPath:`path('${Eo(l,y,u)}')`},children:[ge.jsx("div",{className:"absolute inset-0",style:{background:h.colorBack}}),h.engine==="image"&&E?ge.jsx(In,{image:E,colorBack:h.colorBack,colorFront:h.colorFront,colorHighlight:h.colorHighlight,type:h.type,size:h.size,colorSteps:h.colorSteps,originalColors:h.originalColors,scale:h.scale,rotation:h.rotation,offsetX:h.offsetX+D.x,offsetY:h.offsetY+D.y,fit:"cover",style:X}):ge.jsx(Ao,{colorBack:h.colorBack,colorFront:h.colorFront,shape:h.shape,type:h.type,size:h.size,scale:h.scale,rotation:h.rotation,offsetX:h.offsetX,offsetY:h.offsetY,speed:N?0:h.speed,style:X}),ge.jsx("div",{className:"absolute top-0 bottom-0",style:{left:T,width:Math.max(1,.0022*l),backgroundImage:`repeating-linear-gradient(to bottom, ${c.inkColor}55 0 ${.012*l}px, transparent ${.012*l}px ${.024*l}px)`}}),ge.jsx("div",{className:"pointer-events-none absolute grid place-items-center font-bold tabular-nums",style:{left:T,top:0,width:l-T,height:y,color:c.watermarkColor,opacity:c.watermarkOpacity},children:ge.jsx("span",{style:{writingMode:"vertical-rl",fontSize:c.watermarkSize*l,lineHeight:1,letterSpacing:"-0.04em"},children:r})}),ge.jsxs("div",{className:"absolute inset-0",style:{color:c.inkColor},children:[ge.jsxs("div",{className:"absolute whitespace-pre uppercase",style:{left:c.padding*l,top:c.labelTop*l,fontSize:c.labelSize*l,lineHeight:`${c.labelLead*l}px`,letterSpacing:`${c.labelTracking}em`},children:[e,`
`,o]}),ge.jsx("div",{className:"absolute font-medium",style:{left:c.padding*l,top:c.nameTop*l,fontSize:c.nameSize*l*U,lineHeight:`${c.nameLead*l*U}px`,letterSpacing:`${c.nameTracking}em`},children:K.map((P,te)=>ge.jsx("div",{children:P},te))}),ge.jsxs("div",{className:"absolute whitespace-nowrap uppercase",style:{left:c.padding*l,top:c.footerTop*l,fontSize:c.footerSize*l,letterSpacing:`${c.footerTracking}em`},children:[n," · ",a]}),ge.jsx("div",{className:"absolute grid place-items-center font-medium whitespace-nowrap uppercase",style:{left:T,top:0,width:l-T,height:y,fontSize:c.stubSize*l,letterSpacing:`${c.stubTracking}em`,opacity:c.stubOpacity},children:ge.jsx("span",{style:{writingMode:"vertical-rl"},children:i})})]})]})}function qn({children:t,clipPath:e,maxTilt:o=9,scale:n=1.02,glare:a=.16,className:i}){const r=b.useRef(null),l=b.useRef(null),[u,c]=b.useState(!1),h=b.useCallback(_=>{const y=r.current;if(!y)return;const T=y.getBoundingClientRect(),N=(_.clientX-T.left)/T.width-.5,D=(_.clientY-T.top)/T.height-.5;y.style.transform=`perspective(1200px) rotateX(${-(D*2)*o}deg) rotateY(${N*2*o}deg) scale(${n})`,l.current&&(l.current.style.background=`radial-gradient(38% 55% at ${(N+.5)*100}% ${(D+.5)*100}%, rgba(255,255,255,${a}) 0%, rgba(255,255,255,0) 70%)`)},[o,n,a]),v=b.useCallback(()=>{c(!1),r.current&&(r.current.style.transform="perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)"),l.current&&(l.current.style.background="transparent")},[]);return ge.jsxs("div",{ref:r,onPointerEnter:()=>c(!0),onPointerMove:h,onPointerLeave:v,className:`relative w-fit will-change-transform ${i??""}`,style:{transition:u?"none":"transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",transform:"perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)",transformStyle:"preserve-3d"},children:[t,a>0&&ge.jsx("div",{ref:l,"aria-hidden":!0,className:"pointer-events-none absolute inset-0",style:{clipPath:e,transition:u?"none":"background 420ms ease-out"}})]})}function Wn({tilt:t,...e}){const o=e.width??Ee,n=e.geometry??pt;return t===!1?ge.jsx(po,{...e}):ge.jsx(qn,{clipPath:`path('${Eo(o,o/n.aspect,n)}')`,...t,children:ge.jsx(po,{...e})})}const jn='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Helvetica Neue", Arial, sans-serif',ie=t=>`calc(var(--bc-u, 1px) * ${t})`;function Re(t,e){const o=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((t||"").trim());if(!o)return e;let n=o[1];n.length===3&&(n=n[0]+n[0]+n[1]+n[1]+n[2]+n[2]);const a=parseInt(n,16);return[(a>>16&255)/255,(a>>8&255)/255,(a&255)/255]}const Te=(t,e)=>`rgba(${Math.round(t[0]*255)}, ${Math.round(t[1]*255)}, ${Math.round(t[2]*255)}, ${e})`,vt=(t,e,o)=>Math.min(o,Math.max(e,t)),kt=(t,e,o)=>{const n=vt((o-t)/(e-t),0,1);return n*n*(3-2*n)},Xn="attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }",Gn=`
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
}`;function Yn({children:t,after:e,label:o="Hold to burn",holdMs:n=1600,burnMs:a=4e3,restoreMs:i=2400,burned:r,defaultBurned:l=!1,onBurnedChange:u,onConfirm:c,onCancel:h,onAfterAction:v,colors:_=["#6e0f14","#ee4136","#ff9a2e","#fffaf2"],glow:y="#5a3df2",background:T="#ffffff",afterBackground:N="#050507",font:D=jn,disabled:K=!1,demo:U=!1,className:E,style:X}){const P=b.useRef(null),te=b.useRef(null),ae=b.useRef(null),le=b.useRef(null),F=b.useRef(null),L=b.useRef(null),j=r!==void 0?r:l,[W,pe]=b.useState(j?"after":"before"),[g,S]=b.useState(!1),[k,oe]=b.useState(!1),[G,R]=b.useState(""),we=b.useId(),Me=b.useRef({phase:j?"burned":"idle",c:0,p:j?1:0,hold:!1,demoHold:!1,demoT:0,since:1e9,ox:0,oy:0,w:0,h:0,t0:0,last:0,raf:0,lastTouch:-1e9,seed:3.7}),me=b.useRef({holdMs:n,burnMs:a,restoreMs:i,onBurnedChange:u,onConfirm:c,onCancel:h,colors:_,glow:y,background:T,afterBackground:N,demo:U,disabled:K,controlled:r!==void 0});me.current={holdMs:n,burnMs:a,restoreMs:i,onBurnedChange:u,onConfirm:c,onCancel:h,colors:_,glow:y,background:T,afterBackground:N,demo:U,disabled:K,controlled:r!==void 0};const Ce=b.useRef({kick(){},burn(){},restore(){}});b.useEffect(()=>{if(typeof window>"u"||!window.matchMedia)return;const O=window.matchMedia("(prefers-reduced-motion: reduce)"),J=()=>S(O.matches);return J(),O.addEventListener?.("change",J),()=>O.removeEventListener?.("change",J)},[]),b.useEffect(()=>{const O=P.current,J=le.current;if(!O)return;const d=Me.current;let Ye=!1,He=!0,Ne=!1,z=null,he=null,ne={},ye=1;if(J&&!g){try{if(window.__burnConfirm2d||(z=J.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,powerPreference:"low-power"})),z){const x=(I,w)=>{const q=z.createShader(I);return z.shaderSource(q,w),z.compileShader(q),q},m=z.createProgram();if(z.attachShader(m,x(z.VERTEX_SHADER,Xn)),z.attachShader(m,x(z.FRAGMENT_SHADER,Gn)),z.linkProgram(m),!z.getProgramParameter(m,z.LINK_STATUS))z=null;else{z.useProgram(m);const I=z.createBuffer();z.bindBuffer(z.ARRAY_BUFFER,I),z.bufferData(z.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),z.STATIC_DRAW);const w=z.getAttribLocation(m,"p");z.enableVertexAttribArray(w),z.vertexAttribPointer(w,2,z.FLOAT,!1,0,0);for(const q of["u_res","u_org","u_s","u_t","u_r","u_heat","u_mode","u_fl","u_smoke","u_stars","u_seed","u_c0","u_c1","u_c2","u_c3","u_glow","u_dark","u_paper"])ne[q]=z.getUniformLocation(m,q)}}}catch{z=null}if(!z)try{he=J.getContext("2d")}catch{he=null}oe(!z&&!he)}else oe(!0);const Z=!!(z||he),xe=x=>{x.preventDefault(),Ne=!0},be=()=>{Ne=!1,Ce.current.kick()};J?.addEventListener("webglcontextlost",xe),J?.addEventListener("webglcontextrestored",be);const Be=()=>{const x=O.getBoundingClientRect();d.w=x.width,d.h=x.height;const m=vt(Math.min(x.width,x.height)/600,1,1.6);O.style.setProperty("--bc-u",`${m}px`);const I=F.current;if(I){const w=I.getBoundingClientRect();w.width&&(d.ox=w.left-x.left+w.width/2,d.oy=w.top-x.top+w.height/2)}else d.ox=x.width/2,d.oy=x.height*.56;if(J&&Z){ye=Math.min(window.devicePixelRatio||1,2);const w=Math.sqrt(22e5/Math.max(1,x.width*x.height));ye=Math.max(.75,Math.min(ye,w));const q=Math.max(1,Math.round(x.width*ye)),$=Math.max(1,Math.round(x.height*ye));(J.width!==q||J.height!==$)&&(J.width=q,J.height=$)}};Be();const Le=typeof ResizeObserver<"u"?new ResizeObserver(()=>{Be(),Ce.current.kick()}):null;Le?.observe(O);const ht=x=>{let m=0;for(const[q,$]of[[0,0],[d.w,0],[0,d.h],[d.w,d.h]])m=Math.max(m,Math.hypot((q-d.ox)/x*.86,($-d.oy)/x));const I=m*1.12+.05,w=d.p;return d.phase==="burning"?I*(.11*(1-Math.pow(1-Math.min(1,w/.12),2))+.6*w+.29*Math.pow(w,8)):d.phase==="restoring"?I*(.65*w+.35*Math.pow(w,10)):d.phase==="burned"?I:0},Ie=x=>{const m=me.current,I=Re(m.colors[0],[.43,.06,.08]),w=Re(m.colors[1],[.93,.25,.21]),q=Re(m.colors[2],[1,.6,.18]),$=Re(m.glow,[.35,.24,.95]),fe=L.current,Ue=F.current,f=ae.current,s=te.current,M=d.phase==="idle"?vt(1-d.since/950,0,1):0;if(fe&&Ue){const H=d.phase==="idle"?Math.max(d.c,0):1,Y=M>0?0:(1-H)*100;fe.style.clipPath=`inset(0 ${Y.toFixed(2)}% 0 0)`,fe.style.opacity=M>0?String(Math.min(1,M*1.6)):H>.001?"1":"0";const Q=M>0?1:H;fe.style.background=M>0?`linear-gradient(90deg, ${Te(w,1)}, ${Te(q,1)} 60%, ${Te([1,.84,.35],1)})`:`linear-gradient(90deg, ${Te(I,1)} 0%, ${Te(w,1)} ${(Q*52).toFixed(1)}%, ${Te(q,1)} ${(Q*93).toFixed(1)}%, ${Te([1,.84,.35],1)} ${(Q*99.5).toFixed(1)}%)`;const ee=d.phase==="idle"?Math.max(kt(.3,1,d.c),M*.8):0;Ue.style.boxShadow=ee>.01?`0 0 ${(4+16*ee).toFixed(1)}px ${Te(q,.55*ee)}, 0 0 ${(10+30*ee).toFixed(1)}px ${Te($,.35*ee)}`:"none";const se=d.hold||d.demoHold?1:0,re=g?0:d.c*d.c*.9*se,Se=Math.sin(x*.09)*re,Oe=Math.cos(x*.13)*re;Ue.style.transform=`translate(${Se.toFixed(2)}px, ${Oe.toFixed(2)}px) scale(${(1-.035*se).toFixed(3)})`}if(f&&s){const H=Math.max(1,Math.min(d.w,d.h));if(g||!Z){const Y=d.phase==="burned"||d.phase==="burning"?1:0;f.style.opacity=String(Y),f.style.visibility="visible",f.style.background=m.afterBackground,f.style.webkitMaskImage=f.style.maskImage="none",s.style.visibility="visible"}else if(f.style.opacity="1",f.style.background="transparent",d.phase==="idle")f.style.visibility="hidden",s.style.visibility="visible";else if(d.phase==="burned")f.style.visibility="visible",f.style.webkitMaskImage=f.style.maskImage="none",s.style.visibility="hidden";else{const Y=ht(H)*H,Q=`radial-gradient(ellipse ${(Y/.86*.78).toFixed(1)}px ${(Y*.76).toFixed(1)}px at ${d.ox.toFixed(1)}px ${d.oy.toFixed(1)}px, #000 84%, transparent 100%)`;f.style.visibility="visible",s.style.visibility="visible",f.style.webkitMaskImage=f.style.maskImage=Q}}},Ke=x=>{if(!J||!Z||Ne)return;const m=me.current,I=Math.max(1,Math.min(d.w,d.h)),w=ht(I),q=d.phase==="idle"?Math.max(kt(.6,1,d.c),Math.pow(vt(1-d.since/700,0,1),2)*.55):1,$=d.phase==="restoring"?kt(.05,.6,1-d.p):d.phase==="idle"?Math.pow(vt(1-d.since/2600,0,1),1.5):0,fe=d.phase==="burning"?1-kt(.86,1,d.p):d.phase==="restoring"?kt(0,.08,1-d.p):0,Ue=d.phase==="idle"&&q<=0&&$<=0;if(z){if(z.viewport(0,0,J.width,J.height),Ue){d.t0=x,z.clearColor(0,0,0,0),z.clear(z.COLOR_BUFFER_BIT);return}const f=(s,M)=>z.uniform3f(ne[s],M[0],M[1],M[2]);z.uniform2f(ne.u_res,J.width,J.height),z.uniform2f(ne.u_org,d.ox*ye,d.oy*ye),z.uniform1f(ne.u_s,I*ye),z.uniform1f(ne.u_t,(x-d.t0)%6e5/1e3+4),z.uniform1f(ne.u_r,w),z.uniform1f(ne.u_heat,q),z.uniform1f(ne.u_mode,d.phase==="restoring"?1:0),z.uniform1f(ne.u_fl,fe),z.uniform1f(ne.u_smoke,$),z.uniform1f(ne.u_stars,d.phase==="burned"?.35:1),z.uniform1f(ne.u_seed,d.seed),f("u_c0",Re(m.colors[0],[.43,.06,.08])),f("u_c1",Re(m.colors[1],[.93,.25,.21])),f("u_c2",Re(m.colors[2],[1,.6,.18])),f("u_c3",Re(m.colors[3],[1,.96,.92])),f("u_glow",Re(m.glow,[.35,.24,.95])),f("u_dark",Re(m.afterBackground,[.02,.02,.03])),f("u_paper",Re(m.background,[1,1,1])),z.drawArrays(z.TRIANGLE_STRIP,0,4)}else if(he){const f=he;if(f.setTransform(ye,0,0,ye,0,0),f.clearRect(0,0,d.w,d.h),Ue)return;const s=w*I,M=ee=>1+.1*Math.sin(ee*3+d.seed)+.055*Math.sin(ee*5+1.3+x*5e-4)+.03*Math.sin(ee*9+2.1-x*8e-4),H=ee=>{f.beginPath();for(let se=0;se<=200;se++){const re=se/200*Math.PI*2,Se=s*M(re)*ee,Oe=d.ox+Math.cos(re)*Se/.86,qe=d.oy+Math.sin(re)*Se;se?f.lineTo(Oe,qe):f.moveTo(Oe,qe)}f.closePath()};if(s<2){const ee=10+60*q,se=f.createRadialGradient(d.ox,d.oy,0,d.ox,d.oy,ee);se.addColorStop(0,Te(Re(m.colors[3],[1,.96,.92]),q)),se.addColorStop(.6,Te(Re(m.colors[2],[1,.6,.18]),.35*q)),se.addColorStop(1,Te(Re(m.colors[2],[1,.6,.18]),0)),f.fillStyle=se,f.fillRect(d.ox-ee,d.oy-ee,ee*2,ee*2);return}f.lineJoin="round";const Y=Re(m.colors[3],[1,.98,.95]),Q=Re(m.glow,[.35,.24,.95]);H(1),f.shadowColor=Te(Y,1),f.shadowBlur=34,f.fillStyle=Te(Y,1),f.fill(),f.fill(),f.shadowBlur=0,H(.985),f.fillStyle=m.afterBackground,f.fill(),f.save(),H(.985),f.clip(),H(.985),f.shadowColor=Te(Q,1),f.shadowBlur=30,f.strokeStyle=Te(Q,.9),f.lineWidth=10,f.stroke(),f.shadowColor=Te(Re(m.colors[1],[.93,.25,.21]),1),f.shadowBlur=10,f.strokeStyle=Te(Y,1),f.lineWidth=4,f.stroke(),f.restore(),f.shadowBlur=0}},Ze=x=>{d.phase=x,pe(x==="idle"?"before":x==="burned"?"after":"moving")},mt=()=>{Be(),d.c=1,d.p=0,d.hold=!1,d.demoHold=!1,d.demoT=0,Ze("burning")},st=()=>{Be(),d.phase==="burned"&&(d.p=1),d.demoT=0,Ze("restoring")},gt=x=>{const m=me.current,I=m.demo&&!g&&d.last-d.lastTouch>3e3;I||(d.demoHold=!1);let w=x,q=0;for(d.since+=x;w>0&&q++<8;)if(d.phase==="idle")if(d.hold||d.demoHold){const $=(1-d.c)*m.holdMs;if(w>=$){w-=$;const fe=d.hold;mt(),fe&&(m.onConfirm?.(),m.onBurnedChange?.(!0));continue}d.c+=w/m.holdMs,w=0}else if(I&&d.c<=0){const $=2700-d.demoT;if(w>=$){w-=$,d.demoT=0,Be(),d.demoHold=!0;continue}d.demoT+=w,w=0}else d.c=Math.max(0,d.c-w/420),w=0;else if(d.phase==="burning"){const $=g||!Z?260:m.burnMs,fe=(1-d.p)*$;if(w>=fe){w-=fe,d.p=1,Ze("burned");continue}d.p+=w/$,w=0}else if(d.phase==="burned"){if(I){const $=900-d.demoT;if(w>=$){w-=$,st();continue}d.demoT+=w}w=0}else{const $=g||!Z?260:m.restoreMs,fe=d.p*$;if(w>=fe){w-=fe,d.p=0,d.c=0,d.since=g||!Z?1e9:w,d.demoT=0,Ze("idle");continue}d.p-=w/$,w=0}},xt=()=>{const x=me.current;return d.phase==="burning"||d.phase==="restoring"?!0:d.phase==="burned"?Z||x.demo:d.hold||d.demoHold||d.c>0||d.since<2700||x.demo&&!g},Qe=x=>{if(d.raf=0,Ye)return;const m=d.last?vt(x-d.last,0,100):0;d.last=x,gt(m),Ie(x),Ke(x),He&&!document.hidden&&xt()?d.raf=requestAnimationFrame(Qe):d.last=0},Pe=()=>{!d.raf&&!Ye&&(d.raf=requestAnimationFrame(Qe))};Ce.current={kick:Pe,burn:()=>{if(d.phase==="idle"||d.phase==="restoring"){const x=d.phase==="restoring"?d.p:0;mt(),d.p=x,Pe()}},restore:()=>{(d.phase==="burned"||d.phase==="burning")&&(st(),Pe())}};const ct=typeof IntersectionObserver<"u"?new IntersectionObserver(x=>{He=x[0]?.isIntersecting??!0,He&&Pe()}):null;ct?.observe(O);const Je=()=>{document.hidden||Pe()};return document.addEventListener("visibilitychange",Je),Ie(0),Ke(0),Pe(),()=>{Ye=!0,d.raf&&cancelAnimationFrame(d.raf),d.raf=0,d.last=0,Le?.disconnect(),ct?.disconnect(),document.removeEventListener("visibilitychange",Je),J?.removeEventListener("webglcontextlost",xe),J?.removeEventListener("webglcontextrestored",be)}},[g]),b.useEffect(()=>{r!==void 0&&(r?Ce.current.burn():Ce.current.restore())},[r]),b.useEffect(()=>{Ce.current.kick()},[U,_,y,T,N]),b.useEffect(()=>{const O=te.current,J=ae.current;O&&(W==="before"?O.removeAttribute("inert"):O.setAttribute("inert","")),J&&(W==="after"?J.removeAttribute("inert"):J.setAttribute("inert",""))},[W]);const _e=()=>{Me.current.lastTouch=Me.current.last||performance.now(),Me.current.demoHold=!1},ze=()=>{if(K)return;const O=Me.current;_e(),O.phase==="idle"&&(O.hold=!0,Ce.current.kick())},Ve=()=>{const O=Me.current;O.hold&&(O.hold=!1,O.phase==="idle"&&O.c>.02&&O.c<1&&h?.(),Ce.current.kick())},ve=()=>{_e(),r===void 0&&Ce.current.restore(),u?.(!1)},Ge="#6f6f76",C=B(Bt,{children:[p("div",{style:{fontSize:ie(11),lineHeight:1.3,color:Ge,letterSpacing:"0.01em"},children:"Project, Harbor Notes"}),p("div",{role:"heading","aria-level":2,style:{fontSize:ie(24),lineHeight:1.2,fontWeight:650,color:"#111113",letterSpacing:"-0.02em",marginTop:ie(7)},children:"Burn this project?"}),p("div",{style:{fontSize:ie(12),lineHeight:1.35,color:Ge,marginTop:ie(7)},children:"Every page, draft and share link goes up in smoke."})]}),ue=B("form",{onSubmit:O=>{O.preventDefault(),v?.(G)},style:{display:"flex",flexDirection:"column",alignItems:"center",width:ie(240),maxWidth:"100%",margin:0},children:[p("div",{role:"heading","aria-level":2,style:{fontSize:ie(26),lineHeight:1.2,fontWeight:600,color:"#ffffff",letterSpacing:"-0.02em"},children:"All clear"}),p("div",{style:{fontSize:ie(12),lineHeight:1.35,color:"#8e8e96",marginTop:ie(6)},children:"Nothing left but ash."}),p("input",{className:"ls-bc-field",value:G,onChange:O=>R(O.target.value),placeholder:"Name the next one","aria-label":"Name of the next project",style:{marginTop:ie(22),width:"100%",height:ie(31),boxSizing:"border-box",borderRadius:ie(10),border:"1px solid #232327",background:"#19191c",color:"#f2f2f4",font:"inherit",fontSize:ie(12),textAlign:"center",padding:`0 ${ie(12)}`}}),p("button",{type:"submit",className:"ls-bc-go",style:{marginTop:ie(8),width:"100%",height:ie(33),borderRadius:ie(999),border:0,background:"#ffffff",color:"#111113",font:"inherit",fontSize:ie(11.5),fontWeight:600,cursor:"pointer"},children:"Start fresh"}),p("button",{type:"button",className:"ls-bc-link",onClick:ve,style:{marginTop:ie(14),border:0,background:"transparent",color:"#8e8e96",font:"inherit",fontSize:ie(11),cursor:"pointer",padding:`${ie(4)} ${ie(8)}`,borderRadius:ie(6)},children:"Undo and restore"})]}),A={position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center",padding:ie(20),boxSizing:"border-box"};return B("div",{ref:P,className:E,onPointerDown:_e,onKeyDown:_e,style:{position:"relative",width:"100%",height:"100%",minHeight:360,overflow:"hidden",background:T,fontFamily:D,WebkitFontSmoothing:"antialiased",isolation:"isolate",...X},children:[p("style",{children:`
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
      `}),B("div",{ref:te,style:{...A,zIndex:1,background:T},children:[t??C,B("button",{ref:F,type:"button",className:"ls-bc-hold",disabled:K,"aria-describedby":we,onPointerDown:O=>{if(O.button===0){try{O.currentTarget.setPointerCapture(O.pointerId)}catch{}ze()}},onPointerUp:Ve,onPointerCancel:Ve,onLostPointerCapture:Ve,onContextMenu:O=>O.preventDefault(),onKeyDown:O=>{(O.key===" "||O.key==="Enter")&&!O.repeat?(O.preventDefault(),ze()):(O.key===" "||O.key==="Enter")&&O.preventDefault()},onKeyUp:O=>{(O.key===" "||O.key==="Enter")&&Ve()},onBlur:Ve,style:{position:"relative",marginTop:ie(18),minWidth:ie(126),height:ie(33),padding:`0 ${ie(22)}`,borderRadius:ie(999),border:0,background:"#18181b",color:"#ffffff",font:"inherit",fontSize:ie(11.5),fontWeight:600,letterSpacing:"0.005em",cursor:"pointer",overflow:"hidden",flex:"none"},children:[p("span",{style:{position:"relative"},children:o}),p("span",{ref:L,"aria-hidden":"true",style:{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",color:"#2a0705",clipPath:"inset(0 100% 0 0)",opacity:0,borderRadius:"inherit"},children:o})]}),B("span",{id:we,style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:["Press and hold for ",Math.round(n/100)/10," seconds to confirm. Release early to cancel."]})]}),p("canvas",{ref:le,"aria-hidden":"true",style:{position:"absolute",inset:0,width:"100%",height:"100%",zIndex:2,pointerEvents:"none",display:g||k?"none":"block"}}),k&&!g&&p("div",{"aria-hidden":"true","data-webgl-fallback":"true",style:{position:"absolute",inset:0,zIndex:2,pointerEvents:"none",background:`radial-gradient(circle at 50% 62%, ${y}33 0%, ${_[1]}22 38%, transparent 72%)`,opacity:W==="before"?.55:.85,transition:"opacity 260ms ease"}}),p("div",{ref:ae,className:g||k?"ls-bc-fade":void 0,style:{...A,zIndex:3,color:"#ffffff",pointerEvents:W==="after"?"auto":"none",visibility:j?"visible":"hidden",background:g||k?N:"transparent",opacity:(g||k)&&W==="before"?0:1},children:e??ue}),p("span",{"aria-live":"polite",style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:W==="after"?"Confirmed.":""})]})}const ho={stiffness:220,damping:24,mass:.6},Kn=2400,Zn=8,Qn=.78,Jn=.17,Fe=(t,e,o)=>Math.min(o,Math.max(e,t)),er=t=>t*Math.PI/180,tr=t=>Math.atan2(Math.sin(t),Math.cos(t)),or=t=>{let e=t|0;return()=>{e=e+1831565813|0;let o=Math.imul(e^e>>>15,1|e);return o=o+Math.imul(o^o>>>7,61|o)^o,((o^o>>>14)>>>0)/4294967296}},de=t=>t.toFixed(2),nr=(t,e,o,n,a,i,r,l,u)=>{const c=u?e:t,h=u?t:e,v=c-o,_=i/2,y=Math.max(1,Math.round(a)),T=h-2*r,N=Math.max(2,(T-y*i)/(y+1)),D=or(y*7919+Math.round(h)),K=(L,j)=>u?{x:j,y:L}:{x:L,y:j},U=(L,j)=>u?`${de(j)},${de(L)}`:`${de(L)},${de(j)}`,E=(L,j,W,pe)=>`A${de(L)},${de(L)} 0 0 ${u?1-j:j} ${U(W,pe)}`,X=[];for(let L=0;L<=y;L+=1){const j=r+L*(N+i),W=j+N,pe=Math.max(2,Math.round(N/2.2)),g=[];for(let S=1;S<pe;S+=1)g.push([v+(D()-.5)*2*l,j+N*S/pe]);X.push({y0:j,y1:W,mid:(j+W)/2,pts:g,...K(v,(j+W)/2)})}let P=`M${U(n,0)}L${U(v-r,0)}${E(r,0,v,r)}`;X.forEach((L,j)=>{L.pts.forEach(W=>{P+=`L${U(W[0],W[1])}`}),P+=`L${U(v,L.y1)}`,j<y&&(P+=E(_,0,v,L.y1+i))}),P+=`${E(r,0,v-r,h)}L${U(n,h)}${E(n,1,0,h-n)}L${U(0,n)}${E(n,1,n,0)}Z`;let te=`M${U(v+r,0)}L${U(c-n,0)}${E(n,1,c,n)}L${U(c,h-n)}${E(n,1,c-n,h)}L${U(v+r,h)}${E(r,0,v,h-r)}`;for(let L=y;L>=0;L-=1){const j=X[L];for(let W=j.pts.length-1;W>=0;W-=1)te+=`L${U(j.pts[W][0],j.pts[W][1])}`;te+=`L${U(v,j.y0)}`,L>0&&(te+=E(_,0,v,j.y0-i))}te+=`${E(r,0,v+r,0)}Z`;const ae=[{...K(v,r),v:r},{...K(v,h-r),v:h-r}],le=`M${U(v,h-r)}${E(r,0,v-r,h)}L${U(n,h)}${E(n,1,0,h-n)}L${U(0,n)}${E(n,1,n,0)}L${U(v-r,0)}${E(r,0,v,r)}`,F=`M${U(v,r)}${E(r,0,v+r,0)}L${U(c-n,0)}${E(n,1,c,n)}L${U(c,h-n)}${E(n,1,c-n,h)}L${U(v+r,h)}${E(r,0,v,h-r)}`;return{vertical:u,cross:h,body:P,stub:te,bridges:X,ends:ae,bodyOutline:le,stubOutline:F}};function rr({children:t=null,stub:e=null,image:o="",imageAlt:n="",scrim:a=!0,imageRadius:i=8,orientation:r="horizontal",torn:l,defaultTorn:u=!1,onTear:c,onDragStateChange:h,width:v=460,height:_=250,stubSize:y=150,radius:T=16,holes:N=12,holeSize:D=6,notch:K=3,roughness:U=0,tearAngle:E=30,stretch:X=30,resistance:P=.45,rotate:te=4,tilt:ae=!0,tiltMax:le=9,tiltReach:F=260,parallax:L=6,perspective:j=1e3,background:W="#1c1c1e",color:pe="#f5f5f5",border:g=!0,borderColor:S="",borderWidth:k=1,stubBackground:oe="",fibreColor:G="",bodyBackgroundLayer:R=null,stubBackgroundLayer:we=null,recenter:Me=!0,disabled:me=!1,ariaLabel:Ce="Tear off the stub",className:_e=""}){const ze=!!Ht(),Ve=l!==void 0,[ve,Ge]=b.useState(u),C=Ve?!!l:ve,[ue,A]=b.useState(!1),[O,J]=b.useState(C),[d,Ye]=b.useState(1),He=b.useRef(null),Ne=b.useRef(null),z=b.useRef(null),he=b.useRef(null),ne=b.useRef([]),ye=r==="vertical",Z=b.useMemo(()=>nr(v,_,y,T,N,D,K,U,ye),[v,_,y,T,N,D,K,U,ye]),xe=b.useRef({geo:Z,tearAngle:E,stretch:X,resistance:P,height:_,notch:K,reduce:ze,onTear:c,controlled:Ve});xe.current={geo:Z,tearAngle:E,stretch:X,resistance:P,height:_,notch:K,reduce:ze,onTear:c,controlled:Ve};const be=b.useRef({raf:0,last:0,phase:"idle",id:null,sign:1,hinge:{x:0,y:0},hingeV:0,grab:{x:0,y:0},start:{x:0,y:0},point:{x:0,y:0},a0:0,theta:0,thetaV:0,sx:0,sy:0,vx:0,vy:0,spin:0,pvx:0,pvy:0,pt:0,fade:1,age:0,bx:0,bv:0,snapped:[],snapAt:[],span:[]}),Be=eo(0,ho),Le=eo(0,ho),ht=zt`perspective(${j}px) rotate(${te}deg) rotateX(${Be}deg) rotateY(${Le}deg)`,Ie=le>0?L/le:0,Ke=At(Le,f=>-f*Ie),Ze=At(Be,f=>f*Ie),mt=zt`translate(${Ke}px, ${Ze}px)`,st=At(Le,f=>f*Ie*.22),gt=At(Be,f=>-f*Ie*.22),xt=zt`translate(${st}px, ${gt}px)`;b.useLayoutEffect(()=>{const f=He.current;if(!f)return;const s=()=>Ye(Math.min(1,f.clientWidth/v)||1);s();const M=new ResizeObserver(s);return M.observe(f),()=>M.disconnect()},[v]);const Qe=f=>{const s=be.current,M=xe.current,H=he.current,Y=z.current;H&&(H.style.transform=`translate(${s.sx.toFixed(2)}px, ${s.sy.toFixed(2)}px) rotate(${(s.theta*s.sign*180/Math.PI).toFixed(3)}deg)`,H.style.opacity=s.fade.toFixed(3));const Q=M.geo.vertical;Y&&(Y.style.transform=`translate${Q?"Y":"X"}(${s.bx.toFixed(2)}px)`);const ee=Math.cos(s.theta*s.sign),se=Math.sin(s.theta*s.sign),re=Q?1.6:0,Se=Q?0:1.6;let Oe=!1;return M.geo.bridges.forEach((qe,We)=>{const et=qe.x-s.hinge.x,St=qe.y-s.hinge.y,at=s.hinge.x+et*ee-St*se+s.sx,lt=s.hinge.y+et*se+St*ee+s.sy,tt=qe.x+(Q?0:s.bx),ot=qe.y+(Q?s.bx:0),ut=at-tt,je=lt-ot,De=Math.hypot(ut,je),Xe=ne.current[We*2],nt=ne.current[We*2+1];if(!Xe||!nt)return;const Wt=s.phase!=="idle"&&!M.reduce;if(!s.snapped[We]){if(!Wt||De<.35){Xe.style.opacity="0",nt.style.opacity="0";return}const Vo=Fe(De/M.stretch,0,1),Gt=De*.18,Yt=(1.7-1.15*Vo).toFixed(2),Kt=(Q?Gt:0)+ut/2,Zt=(Q?0:Gt)+je/2;Xe.setAttribute("d",`M${de(tt-re)},${de(ot-Se)}Q${de(tt-re+Kt)},${de(ot-Se+Zt)} ${de(at-re)},${de(lt-Se)}`),nt.setAttribute("d",`M${de(tt+re)},${de(ot+Se)}Q${de(tt+re+ut-Kt)},${de(ot+Se+je-Zt)} ${de(at+re)},${de(lt+Se)}`),Xe.style.strokeWidth=Yt,nt.style.strokeWidth=Yt,Xe.style.opacity="1",nt.style.opacity="1",s.span[We]=De;return}const Ut=(f-s.snapAt[We])/1e3/Jn;if(!Wt||Ut>=1||!s.snapAt[We]){Xe.style.opacity="0",nt.style.opacity="0";return}Oe=!0;const Ft=(1-Ut)*(1-Ut),Rt=(s.span[We]||M.stretch)*.5*Ft,jt=De>.01?ut/De:1,Xt=De>.01?je/De:0;Xe.setAttribute("d",`M${de(tt)},${de(ot)}L${de(tt+jt*Rt)},${de(ot+Xt*Rt)}`),nt.setAttribute("d",`M${de(at)},${de(lt)}L${de(at-jt*Rt)},${de(lt-Xt*Rt)}`),Xe.style.strokeWidth="0.9",nt.style.strokeWidth="0.9",Xe.style.opacity=Ft.toFixed(2),nt.style.opacity=Ft.toFixed(2)}),Oe},Pe=()=>{const f=xe.current;he.current&&(he.current.style.visibility="hidden"),f.controlled||Ge(!0),f.onTear?.()},ct=f=>{const s=be.current,M=xe.current,H=Fe((f-s.last)/1e3,.001,.034);s.last=f;const Y=er(M.tearAngle);if(s.phase==="held"){const se=M.geo.bridges.length;let re=0;for(let je=0;je<se;je+=1)s.snapped[je]||(re+=1);const Se=se?re/se:0,Oe=.92*(1-Fe(M.resistance,0,.95)*Se),qe=Math.atan2(s.point.y-s.hinge.y,s.point.x-s.hinge.x),We=Fe(tr(qe-s.a0)*s.sign*Oe,0,Y+.1);s.theta+=(We-s.theta)*(1-Math.exp(-H/.035));const et=M.geo.vertical,St=Fe(((et?s.point.y-s.start.y:s.point.x-s.start.x)||0)*.05,-2,4),at=Fe(((et?s.point.x-s.start.x:s.point.y-s.start.y)||0)*.05,-3,3),lt=et?at:St,tt=et?St:at;s.sx+=(lt-s.sx)*(1-Math.exp(-H/.05)),s.sy+=(tt-s.sy)*(1-Math.exp(-H/.05));const ot=Math.hypot(s.sx,s.sy);let ut=0;M.geo.bridges.forEach((je,De)=>{if(s.snapped[De])return;2*Math.abs(je.mid-s.hingeV)*Math.sin(s.theta/2)+ot>M.stretch||s.theta>=Y?(s.snapped[De]=!0,s.snapAt[De]=f,s.bv-=560/M.geo.bridges.length):ut+=1}),ut===0&&(s.phase="free",s.bv-=150)}else if(s.phase==="free"){const se=Math.cos(s.theta*s.sign),re=Math.sin(s.theta*s.sign),Se=s.grab.x-s.hinge.x,Oe=s.grab.y-s.hinge.y,qe=s.point.x-s.hinge.x-(Se*se-Oe*re),We=s.point.y-s.hinge.y-(Se*re+Oe*se);s.sx+=(qe-s.sx)*(1-Math.exp(-H/.045)),s.sy+=(We-s.sy)*(1-Math.exp(-H/.045));const et=Y*.55+Fe(s.pvx*9e-4*s.sign,-.3,.3);s.theta+=(et-s.theta)*(1-Math.exp(-H/.12))}else s.phase==="drop"?(s.age+=H,s.vy+=Kn*H,s.sx+=s.vx*H,s.sy+=s.vy*H,s.theta+=s.spin*H,s.age>.16&&(s.fade=Fe(1-(s.age-.16)/.42,0,1)),s.fade<=0&&(s.phase="idle",Pe())):s.phase==="return"&&(s.thetaV+=(-300*s.theta-24*s.thetaV)*H,s.theta+=s.thetaV*H,s.sx+=(0-s.sx)*(1-Math.exp(-H/.07)),s.sy+=(0-s.sy)*(1-Math.exp(-H/.07)),Math.abs(s.theta)<8e-4&&Math.abs(s.thetaV)<.01&&Math.hypot(s.sx,s.sy)<.05&&(s.theta=0,s.thetaV=0,s.sx=0,s.sy=0,s.snapped=[],s.snapAt=[],s.span=[],s.phase="idle"));s.bv+=(-520*s.bx-30*s.bv)*H,s.bx+=s.bv*H;const Q=Qe(f),ee=Math.abs(s.bx)>.02||Math.abs(s.bv)>.5;s.phase!=="idle"||ee||Q?s.raf=requestAnimationFrame(ct):(s.bx=0,s.bv=0,Qe(f),s.raf=0)},Je=()=>{const f=be.current;f.raf||(f.last=performance.now(),f.raf=requestAnimationFrame(ct))},x=()=>{const f=be.current;cancelAnimationFrame(f.raf),Object.assign(f,{raf:0,phase:"idle",id:null,theta:0,thetaV:0,sx:0,sy:0,fade:1,age:0,bx:0,bv:0}),f.snapped=[],f.snapAt=[],f.span=[],he.current&&(he.current.style.visibility=""),Qe(performance.now())};b.useEffect(()=>{if(C){be.current.phase==="idle"&&he.current&&(he.current.style.visibility="hidden");return}J(!1),x()},[C]),b.useEffect(()=>{x()},[Z]),b.useEffect(()=>{const f=be.current;return()=>cancelAnimationFrame(f.raf)},[]);const m=f=>{const s=Ne.current?.getBoundingClientRect();if(!s)return{x:0,y:0};const M=s.width/v||1;return{x:(f.clientX-s.left)/M,y:(f.clientY-s.top)/M}},I=()=>{const f=be.current;cancelAnimationFrame(f.raf),f.raf=0,f.phase="idle",J(!0),Pe()},w=f=>{const s=be.current;if(me||C||f.button!==0||s.id!==null||s.phase==="drop")return;try{f.currentTarget.setPointerCapture(f.pointerId)}catch{}s.phase==="return"&&s.snapped.some(Boolean)&&x();const M=m(f);if(s.id=f.pointerId,s.start=M,s.point=M,s.pt=performance.now(),s.pvx=0,s.pvy=0,s.theta<.01){const se=(Z.vertical?M.x:M.y)<Z.cross/2,re=Z.ends[se?1:0];s.sign=(se?1:-1)*(Z.vertical?-1:1),s.hinge={x:re.x,y:re.y},s.hingeV=re.v,he.current&&(he.current.style.transformOrigin=`${s.hinge.x}px ${s.hinge.y}px`)}const H=Math.cos(-s.theta*s.sign),Y=Math.sin(-s.theta*s.sign),Q=M.x-s.sx-s.hinge.x,ee=M.y-s.sy-s.hinge.y;s.grab={x:s.hinge.x+Q*H-ee*Y,y:s.hinge.y+Q*Y+ee*H},s.a0=Math.atan2(s.grab.y-s.hinge.y,s.grab.x-s.hinge.x)-s.theta*s.sign/.92,s.phase="held",s.thetaV=0,Be.set(0),Le.set(0),A(!0),h?.(!0,.15),xe.current.reduce||Je()},q=f=>{const s=be.current;if(s.id!==f.pointerId)return;const M=m(f),H=performance.now(),Y=Math.max(.004,(H-s.pt)/1e3);s.pvx+=((M.x-s.point.x)/Y-s.pvx)*.35,s.pvy+=((M.y-s.point.y)/Y-s.pvy)*.35,s.pt=H,s.point=M;const Q=Fe(Math.hypot(s.pvx,s.pvy)/900,0,1);h?.(!0,Q)},$=f=>{const s=be.current;if(s.id===f.pointerId){s.id=null;try{f.currentTarget.hasPointerCapture(f.pointerId)&&f.currentTarget.releasePointerCapture(f.pointerId)}catch{}if(A(!1),h?.(!1,0),xe.current.reduce){f.type==="pointerup"&&Math.hypot(s.point.x-s.start.x,s.point.y-s.start.y)>28?I():x();return}if(s.phase==="free"&&f.type!=="pointerup")s.phase="return";else if(s.phase==="free"){const M=performance.now()-s.pt>80;s.vx=M?0:Fe(s.pvx,-1600,1600),s.vy=M?0:Fe(s.pvy,-1600,1200),s.spin=Fe(s.vx*.004,-6,6)+1.2*s.sign,s.age=0,s.phase="drop"}else s.phase==="held"&&(s.phase="return");Je()}},fe=f=>{const s=be.current;if(f.key==="Escape"&&s.id!==null){f.stopPropagation();const M=s.id;s.id=null,f.currentTarget.hasPointerCapture(M)&&f.currentTarget.releasePointerCapture(M),A(!1),xe.current.reduce?x():(s.phase="return",Je());return}me||C||s.id!==null||s.phase==="drop"||f.key!=="Enter"&&f.key!==" "||(f.preventDefault(),f.repeat||I())};b.useEffect(()=>{const f=()=>{Be.set(0),Le.set(0)};if(!ae||ze||me){f();return}const s=M=>{const H=He.current;if(!H||M.pointerType==="touch"||be.current.id!==null)return;const Y=H.getBoundingClientRect(),Q=M.clientX-Y.left-Y.width/2,ee=M.clientY-Y.top-Y.height/2,se=Math.hypot(Math.max(0,Math.abs(Q)-Y.width/2),Math.max(0,Math.abs(ee)-Y.height/2)),re=1-Fe(se/Math.max(1,F),0,1),Se=le*re*re*(3-2*re);Le.set(Fe(Q/(Y.width/2+F*.4),-1,1)*Se),Be.set(-Fe(ee/(Y.height/2+F*.4),-1,1)*Se)};return window.addEventListener("pointermove",s),document.addEventListener("pointerleave",f),window.addEventListener("blur",f),()=>{window.removeEventListener("pointermove",s),document.removeEventListener("pointerleave",f),window.removeEventListener("blur",f)}},[ae,ze,me,le,F,Be,Le]);const Ue={"--tt-w":`${v}px`,"--tt-h":`${_}px`,"--tt-stub":`${y}px`,"--tt-bg":W,"--tt-stub-bg":oe||W,"--tt-fibre":G||W,"--tt-ink":pe,"--tt-edge":S||`color-mix(in srgb, ${pe} 16%, transparent)`,"--tt-edge-w":k,"--tt-parallax":`${L}px`,"--tt-body-w":`${ye?v:v-y}px`,"--tt-body-h":`${ye?_-y:_}px`,"--tt-inset":`${Zn}px`,"--tt-span":Qn,"--tt-art-radius":`${i}px`,"--tt-fit":d,height:`${_*d}px`};return B("div",{ref:He,className:`tear-ticket${_e?` ${_e}`:""}`,"data-used":C?"":void 0,"data-orientation":r,"data-shift":C&&Me?ye?"y":"x":void 0,"data-instant":O?"":void 0,"data-grabbing":ue?"":void 0,"data-disabled":me?"":void 0,style:Ue,children:[p("div",{ref:Ne,className:"tear-ticket__stage",children:B(it.div,{className:"tear-ticket__plane",style:{transform:ht},children:[B("div",{ref:z,className:"tear-ticket__piece",children:[g?p("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${v} ${_}`,"aria-hidden":"true",children:p("path",{d:Z.bodyOutline})}):null,B("div",{className:"tear-ticket__paper",style:{clipPath:`path('${Z.body}')`},children:[R?p("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:R}):null,o?B("div",{className:"tear-ticket__art",children:[p(it.img,{className:"tear-ticket__image",src:o,alt:n,draggable:!1,style:ze?void 0:{transform:mt}}),a?p("div",{className:"tear-ticket__scrim"}):null]}):null,p(it.div,{className:"tear-ticket__content",style:ze?void 0:{transform:xt},children:t})]})]}),p("svg",{className:"tear-ticket__fibres","aria-hidden":"true",children:Z.bridges.map((f,s)=>B("g",{children:[p("path",{ref:M=>{ne.current[s*2]=M}}),p("path",{ref:M=>{ne.current[s*2+1]=M}})]},s))}),B("div",{ref:he,className:"tear-ticket__piece tear-ticket__piece--stub",role:"button",tabIndex:me||C?-1:0,"aria-label":Ce,"aria-hidden":C||void 0,"aria-disabled":me||void 0,onPointerDown:w,onPointerMove:q,onPointerUp:$,onPointerCancel:$,onLostPointerCapture:$,onKeyDown:fe,onDragStart:f=>f.preventDefault(),children:[g?p("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${v} ${_}`,"aria-hidden":"true",children:p("path",{d:Z.stubOutline})}):null,B("div",{className:"tear-ticket__paper tear-ticket__paper--stub",style:{clipPath:`path('${Z.stub}')`},children:[we?p("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:we}):null,p("div",{className:"tear-ticket__stub",children:e})]})]})]})}),p("span",{className:"tear-ticket__sr",role:"status",children:C?"Used":""})]})}function ir(t,e=2){const o=t.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=o.split(" ");if(n.length<=e)return n;const a=[],i=Math.ceil(n.length/e);for(let r=0;r<n.length;r+=i)a.push(n.slice(r,r+i).join(" "));return a}function ar(t,e,o,n,a){if(!t.length||n<=0||e<=0)return 1;const i=Math.max(...t.map(u=>u.length)),r=.61*n,l=t.length*a;return Math.max(.35,Math.min(1,r>0?e/(i*r):1,l>0&&o>0?o/l:1))}const mo=({presenter:t,event:e,title:o,footerLeft:n,footerRight:a,stubLabel:i,stubHint:r="DRAG STUB",watermark:l,width:u=660,theme:c,disabled:h=!1,torn:v,onTear:_,ariaLabel:y="Tear off the right ticket stub to activate reward"})=>{const T=!!Ht(),N=pt.aspect,D=Math.round(u/N),K=Math.round((1-pt.perforation)*u),U=u-K,E=Math.round(pt.cornerRadius*u),X=Math.max(10,Math.round(pt.notchRadius*u*.88)),P=$e.padding*u,te=$e.labelTop*u,ae=Math.max(11,$e.labelSize*u),le=Math.max(15,$e.labelLead*u),F=$e.nameTop*u*.94,L=$e.nameSize*u*.95,j=$e.nameLead*u*.95,W=$e.footerTop*u,pe=b.useMemo(()=>ir(o,2),[o]),g=b.useMemo(()=>ar(pe,U-P*1.45,W-F-u*.025,L,j),[pe,U,P,W,F,u,L,j]),S={position:"absolute",inset:0,width:u,height:D},k=()=>p(Ao,{colorBack:c.colorBack,colorFront:c.colorFront,shape:c.shape,type:c.type,size:c.size,scale:c.scale,rotation:14,speed:T?0:c.speed,style:S}),oe=b.useCallback((G,R)=>{G?(rt.startRipLoop(),rt.updateRipSpeed(R)):rt.stopRipLoop()},[]);return b.useEffect(()=>()=>rt.stopRipLoop(),[]),p("div",{className:"w-full flex justify-center drop-shadow-[0_26px_54px_rgba(0,0,0,0.68)]",children:p(rr,{orientation:"horizontal",width:u,height:D,stubSize:K,radius:E,notch:X,holes:13,holeSize:Math.max(5,Math.round(u*.0095)),roughness:.8,tearAngle:28,stretch:28,resistance:.42,rotate:0,tilt:!0,tiltMax:8,parallax:5,background:c.colorBack,stubBackground:c.colorBack,fibreColor:c.fibreColor,color:c.inkColor,border:!0,borderColor:c.borderColor,borderWidth:1.25,recenter:!0,disabled:h,torn:v,onTear:()=>{rt.stopRipLoop(),rt.playStamp(),_()},onDragStateChange:oe,ariaLabel:y,bodyBackgroundLayer:k(),stubBackgroundLayer:k(),stub:B("div",{className:"relative w-full h-full flex items-center justify-center select-none overflow-hidden",style:{color:c.inkColor},children:[p("div",{"aria-hidden":"true",className:"pointer-events-none absolute left-0 top-5 bottom-5 w-[2px]",style:{backgroundImage:`repeating-linear-gradient(to bottom, ${c.inkColor}45 0 8px, transparent 8px 16px)`}}),p("div",{"aria-hidden":"true",className:"pointer-events-none absolute inset-0 grid place-items-center font-black tabular-nums",style:{color:c.watermarkColor,opacity:.45},children:p("span",{style:{writingMode:"vertical-rl",fontSize:Math.round($e.watermarkSize*u*.88),lineHeight:1,letterSpacing:"-0.04em"},children:l})}),B("div",{className:"relative z-10 flex items-center gap-2",children:[p("span",{className:"font-black uppercase whitespace-nowrap",style:{writingMode:"vertical-rl",fontSize:Math.max(18,Math.round($e.stubSize*u*.52)),letterSpacing:"0.04em"},children:i}),!h&&p("span",{className:"font-mono font-bold uppercase whitespace-nowrap opacity-80",style:{writingMode:"vertical-rl",fontSize:Math.max(9,Math.round(u*.016)),letterSpacing:"0.16em",color:c.secondaryInkColor},children:r})]})]}),children:B("div",{className:"relative w-full h-full select-none",style:{color:c.inkColor},children:[B("div",{className:"absolute uppercase font-bold tracking-[0.04em]",style:{left:P,top:te,fontSize:ae,lineHeight:`${le}px`},children:[p("div",{style:{color:c.secondaryInkColor},children:t}),p("div",{children:e})]}),p("div",{className:"absolute font-black uppercase",style:{left:P,top:F,fontSize:L*g,lineHeight:`${j*g}px`,letterSpacing:"-0.025em"},children:pe.map((G,R)=>p("div",{children:G},R))}),B("div",{className:"absolute uppercase font-bold whitespace-nowrap flex items-center gap-2",style:{left:P,top:W,fontSize:Math.max(10.5,$e.footerSize*u*.92),letterSpacing:"0.03em",color:c.secondaryInkColor},children:[p("span",{children:n}),p("span",{"aria-hidden":"true",children:"·"}),p("span",{className:"font-mono",children:a})]})]})})})};const sr="m9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0",cr="0 0 245.25 214.5";function _r(t){return t==="mythic"?"MYTHIC JACKPOT":`${Dt[t].label.toUpperCase()} DROP`}const lr={common:{cardColor:"#f8fafc",groundColor:"#cbd5e1",inkColor:"#0f172a",badgeTextColor:"#ffffff",lineColor:"#94a3b8",colors:["#94a3b8","#cbd5e1","#e2e8f0","#93c5fd","#cbd5e1"]},uncommon:{cardColor:"#ecfdf5",groundColor:"#a7f3d0",inkColor:"#064e3b",badgeTextColor:"#ecfdf5",lineColor:"#34d399",colors:["#10b981","#34d399","#6ee7b7","#2dd4bf","#a7f3d0"]},rare:{cardColor:"#f0f9ff",groundColor:"#bae6fd",inkColor:"#0c4a6e",badgeTextColor:"#ffffff",lineColor:"#38bdf8",colors:["#06b6d4","#38bdf8","#818cf8","#67e8f9","#3b82f6"]},epic:{cardColor:"#faf5ff",groundColor:"#ddd6fe",inkColor:"#2e1065",badgeTextColor:"#ffffff",lineColor:"#a855f7",colors:["#a855f7","#d946ef","#818cf8","#f472b6","#c084fc"]},legendary:{cardColor:"#fffbeb",groundColor:"#fde68a",inkColor:"#451a03",badgeTextColor:"#fffbeb",lineColor:"#f59e0b",colors:["#f59e0b","#fbbf24","#fef08a","#fb923c","#facc15"]},mythic:{cardColor:"#fff7ed",groundColor:"#fed7aa",inkColor:"#450a19",badgeTextColor:"#fffbeb",lineColor:"#f43f5e",colors:["#f43f5e","#fbbf24","#ec4899","#fde047","#fb923c"]}};function ur(t,e){return t==="mythic"||e>=30?{texture:{...Ct,colorBack:"#f43f5e",colorFront:"#fef08a",colorHighlight:"#fda4af",shape:"warp",type:"random",size:.55,scale:1.4,speed:.45},gradient:{...Tt,colorLight:"#fef9c3",colorMid:"#fb7185",colorDark:"#e11d48"},layout:{...$e,inkColor:"#3b0614",watermarkColor:"#fffbeb",watermarkOpacity:.55}}:t==="legendary"||e>=25?{texture:{...Ct,colorBack:"#ea580c",colorFront:"#fef3c7",colorHighlight:"#fbbf24",shape:"warp",type:"random",size:.55,scale:1.35,speed:.4},gradient:{...Tt,colorLight:"#fffbeb",colorMid:"#fbbf24",colorDark:"#d97706"},layout:{...$e,inkColor:"#361503",watermarkColor:"#fffbeb",watermarkOpacity:.58}}:t==="epic"||e>=20?{texture:{...Ct,colorBack:"#9333ea",colorFront:"#f5d0fe",colorHighlight:"#e9d5ff",shape:"warp",type:"random",size:.55,scale:1.45,speed:.38},gradient:{...Tt,colorLight:"#fdf4ff",colorMid:"#d8b4fe",colorDark:"#9333ea"},layout:{...$e,inkColor:"#240747",watermarkColor:"#fdf4ff",watermarkOpacity:.56}}:{texture:{...Ct,colorBack:"#0284c7",colorFront:"#e0f2fe",colorHighlight:"#7dd3fc",shape:"wave",type:"random",size:.55,scale:1.3,speed:.36},gradient:{...Tt,colorLight:"#f0f9ff",colorMid:"#7dd3fc",colorDark:"#0284c7"},layout:{...$e,inkColor:"#062238",watermarkColor:"#f0f9ff",watermarkOpacity:.56}}}function go(t,e){return t==="nano"||e==="legendary"||e==="mythic"?{colorBack:"#d97706",colorFront:"#fef3c7",inkColor:"#2e1203",secondaryInkColor:"#5c2608",watermarkColor:"#fffbeb",fibreColor:"#fef3c7",borderColor:"rgba(253, 230, 138, 0.65)",shape:"warp",type:"random",size:.6,scale:1.4,speed:.42}:e==="epic"?{colorBack:"#9333ea",colorFront:"#f3e8ff",inkColor:"#210740",secondaryInkColor:"#4a1278",watermarkColor:"#faf5ff",fibreColor:"#f3e8ff",borderColor:"rgba(233, 213, 255, 0.6)",shape:"warp",type:"random",size:.6,scale:1.45,speed:.38}:{colorBack:"#0284c7",colorFront:"#e0f2fe",inkColor:"#062338",secondaryInkColor:"#0b3e63",watermarkColor:"#f0f9ff",fibreColor:"#e0f2fe",borderColor:"rgba(186, 230, 253, 0.6)",shape:"wave",type:"random",size:.58,scale:1.35,speed:.36}}function fr(t,e){if(e?.discount_percent)return e.discount_percent;const o=t.match(/(\d+)\s*%/);return o?parseInt(o[1],10):15}function dr(t,e){if(e?.days)return e.days;const o=t.match(/\+?(\d+)\s*(?:Free\s*)?(?:VPS\s*)?Day/i);return o?parseInt(o[1],10):3}function pr(t){const e=t.replace(/[^A-Z0-9#]/gi,"").toUpperCase();return e.length<=6?e:`#${e.slice(-4)}`}const hr=({servers:t,selectedId:e,onChange:o,isPreview:n})=>{const[a,i]=b.useState(!1),r=b.useRef(null),l=t.find(u=>u.id===e)||t[0];return b.useEffect(()=>{if(!a)return;const u=h=>{r.current&&!r.current.contains(h.target)&&i(!1)},c=h=>{h.key==="Escape"&&i(!1)};return document.addEventListener("mousedown",u),document.addEventListener("keydown",c),()=>{document.removeEventListener("mousedown",u),document.removeEventListener("keydown",c)}},[a]),t.length===0?B("div",{className:"inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-slate-300",children:[p(Jt,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),p("span",{children:n?"Preview Target: vps-demo-01":"No active VPS — saved in Loot Bag"})]}):B("div",{ref:r,className:"relative",children:[B("button",{type:"button",onClick:()=>i(u=>!u),"aria-haspopup":"listbox","aria-expanded":a,className:"inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0c111e]/90 hover:bg-[#131a2d] px-4 py-2.5 text-xs font-bold text-white shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition cursor-pointer",children:[p("span",{className:"w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]"}),p(Jt,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),p("span",{className:"max-w-[180px] truncate",children:l?.name}),p(Ko,{className:`w-4 h-4 text-slate-400 transition-transform duration-150 ${a?"rotate-180 text-white":""}`})]}),p(bo,{children:a&&B(it.div,{role:"listbox",initial:{opacity:0,y:6,scale:.96},animate:{opacity:1,y:0,scale:1},exit:{opacity:0,y:4,scale:.96},transition:{duration:.16,ease:[.23,1,.32,1]},className:"absolute left-0 bottom-full mb-2 z-50 min-w-[230px] max-h-[210px] overflow-y-auto rounded-2xl border border-white/15 bg-[#0b0f1b]/98 backdrop-blur-xl p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.9)]",children:[p("div",{className:"px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400",children:"Select Target Server"}),t.map(u=>{const c=u.id===l?.id;return B("button",{type:"button",role:"option","aria-selected":c,onClick:()=>{o(u.id),i(!1)},className:`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition cursor-pointer ${c?"bg-white/12 text-white":"text-slate-300 hover:bg-white/[0.06] hover:text-white"}`,children:[B("span",{className:"flex items-center gap-2 min-w-0",children:[p("span",{className:`w-1.5 h-1.5 rounded-full shrink-0 ${c?"bg-cyan-400":"bg-slate-600"}`}),p("span",{className:"truncate",children:u.name})]}),c&&p(Zo,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"})]},u.id)})]})})]})},Sr=({rarity:t,prizeLabel:e,prizeType:o,finalBolts:n,bonusBolts:a=0,multiplierApplied:i=1,sourceTag:r="VERTEX DROP",serial:l="#2027",notice:u,badgeAwarded:c,delivery:h,isPreview:v=!1,servers:_=[],fromGiftBox:y=!1,onClose:T,onBurnRecharge:N,onActivateFreeVps:D,onRedeemVpsDays:K})=>{const U=!!Ht(),E=Dt[t],X=t==="epic"||t==="legendary"||t==="mythic",P=t==="mythic",[te,ae]=b.useState(0),[le,F]=b.useState(!1),[L,j]=b.useState(!1),[W,pe]=b.useState(!1),[g,S]=b.useState(!1),[k,oe]=b.useState(_[0]?.id??0),G=b.useRef(null),[R,we]=b.useState(680);b.useEffect(()=>{_.length>0&&!k&&oe(_[0].id)},[_,k]),b.useEffect(()=>{const Z=setTimeout(()=>ae(Math.round(n)),140);return()=>clearTimeout(Z)},[n]),b.useEffect(()=>{const Z=G.current;if(!Z)return;const xe=()=>{we(Math.max(310,Math.min(720,Z.clientWidth)))};xe();const be=new ResizeObserver(xe);return be.observe(Z),()=>be.disconnect()},[o]);const Me=lr[t],me=fr(e,h),Ce=dr(e,h),_e=h?.voucher_code||"VTX-LOOTBAG",ze=h?.expires_days||(me>=25?21:14),Ve=pr(l),ve=_.find(Z=>Z.id===k)?.name||(v?"vps-demo-01":"your server"),Ge=b.useMemo(()=>ur(t,me),[t,me]),C=b.useMemo(()=>go("nano",t),[t]),ue=b.useMemo(()=>go("days",t),[t]),A=o!=="vps_voucher"&&o!=="wheel_recharge"&&o!=="vps_nano_pass"&&o!=="vps_days",O=b.useMemo(()=>{if(o==="two_x_token")return[{label:"BOOST",value:"2× NEXT SPIN"},{label:"LIMIT",value:"UP TO 1,000 BOLTs"},{label:"STATUS",value:"LOOT BAG READY"}];if(o==="site_slot")return[{label:"UPGRADE",value:"+1 SITE SLOT"},{label:"DURATION",value:"PERMANENT"},{label:"STATUS",value:"ACTIVE NOW"}];const Z=r.replace(/\s*·\s*2027/i,"").trim(),xe=P?"MYTHIC":E.label.toUpperCase();return[{label:"REWARD",value:n>0?`+${Math.round(n).toLocaleString()} BOLTs`:e.toUpperCase()},{label:"TIER",value:`${xe} · ${Z}`},{label:"STATUS",value:i>1?`${i}× BOOSTED`:"WALLET CREDITED"}]},[o,n,e,E.label,P,r,i]),J=()=>{typeof navigator<"u"&&navigator.clipboard&&navigator.clipboard.writeText(_e).catch(()=>{}),F(!0),setTimeout(()=>F(!1),1800)},d=async()=>{if(!W){pe(!0);try{rt.playVaultBurst("epic"),await N?.(h?.inventory_id??null,v),j(!0)}finally{pe(!1)}}},Ye=()=>{rt.playVaultBurst("legendary"),setTimeout(()=>{D?.(h?.inventory_id??null,v)},440)},He=async()=>{rt.playVaultBurst(t),!(!k&&!v)&&(await K?.(h?.inventory_id??null,k,v),S(!0))},Ne=Math.max(310,Math.min(700,R)),z=Math.max(310,Math.min(670,R)),he=u?u.includes("cap-protected")||u.includes("maximum economy cap")?"Jackpot payout is capped at 8,000 BOLTs.":u:null,ne=he||c||v?B("div",{className:"mt-6 w-full max-w-[420px] rounded-[12px] border divide-y divide-white/10 text-left backdrop-blur-[12px]",style:{backgroundColor:"var(--glass)",borderColor:"var(--line)"},children:[he&&B("div",{className:"px-4 py-3 flex items-center gap-2.5 text-[13px]",style:{color:"var(--ink-2)"},children:[p(qo,{className:"w-3.5 h-3.5 shrink-0",strokeWidth:1.5,style:{color:"var(--ink-3)"}}),p("span",{children:he})]}),c&&p("div",{className:"px-4 py-3 flex items-center justify-between gap-2.5 text-[13px]",children:B("span",{className:"inline-flex items-center gap-2.5",style:{color:"var(--ink-2)"},children:[p(Wo,{className:"w-3.5 h-3.5 shrink-0",strokeWidth:1.5,style:{color:"var(--ink-3)"}}),B("span",{children:["Badge unlocked: ",c.label]})]})}),v&&B("div",{className:"px-4 py-3 flex items-center justify-between gap-2.5 text-[13px]",style:{color:"var(--ink-3)"},children:[p("span",{children:"Preview mode"}),p("span",{className:"tabular-nums",children:"No credits modified"})]})]}):null,ye=Z=>{const xe=Z.trim().toLowerCase();return xe.charAt(0).toUpperCase()+xe.slice(1)};return B(it.div,{ref:G,initial:U?{opacity:0}:{opacity:0,y:y?64:26,scale:y?.82:.92,rotateY:X&&A?-72:0},animate:{opacity:1,y:0,scale:1,rotateY:0},exit:{opacity:0,y:16,scale:.95},transition:{type:"spring",stiffness:240,damping:23,mass:.9},style:{perspective:"1200px"},className:`rewards-reveal-root r-${t} font-sans relative w-full max-w-[720px] mx-auto px-4 sm:px-0 flex flex-col items-center`,children:[p("div",{"aria-hidden":"true",className:"pointer-events-none absolute -inset-12 rounded-full blur-3xl opacity-45",style:{background:`radial-gradient(circle, ${E.glow} 0%, transparent 66%)`}}),B("div",{className:"relative z-10 mb-6 sm:mb-8 flex items-center justify-center gap-2 flex-wrap",children:[B("div",{className:"h-7 px-3 rounded-full border backdrop-blur-[12px] inline-flex items-center gap-2",style:{backgroundColor:"var(--glass)",borderColor:"var(--line)"},children:[p("span",{className:"w-1.5 h-1.5 rounded-full shrink-0",style:{backgroundColor:"var(--accent)"},"aria-hidden":"true"}),p("span",{className:"text-[11px] leading-none font-semibold uppercase tracking-[0.14em]",style:{color:"var(--ink-1)"},children:E.label}),p("span",{className:"w-px h-2.5 bg-white/10 shrink-0","aria-hidden":"true"}),p("span",{className:"text-[11px] font-medium",style:{color:"var(--ink-2)"},children:ye(r)})]}),v&&p("span",{className:"h-7 px-3 rounded-full border backdrop-blur-[12px] inline-flex items-center text-[11px] font-medium",style:{backgroundColor:"var(--glass)",borderColor:"var(--line)",color:"var(--ink-3)"},children:"Preview"})]}),B("div",{className:"relative z-10 w-full flex flex-col items-center",children:[o==="vps_voucher"&&B("div",{className:"w-full flex flex-col items-center",children:[p("div",{className:"drop-shadow-[0_28px_56px_rgba(0,0,0,0.75)]",children:p(Wn,{name:`-${me}% OFF VPS`,presenter:"VERTEX CLOUD PRESENTS",event:"VPS DISCOUNT VOUCHER",venue:`CODE: ${_e}`,dates:`VALID ${ze} DAYS`,stubText:"VOUCHER",watermark:`-${me}%`,width:Ne,texture:Ge.texture,gradient:Ge.gradient,layout:Ge.layout,tilt:{maxTilt:10,scale:1.025,glare:.18}})}),B("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[p("button",{type:"button",onClick:J,className:"inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:le?B(Bt,{children:[p(jo,{className:"w-4 h-4 text-emerald-300 shrink-0"}),B("span",{children:["Copied ",_e]})]}):B(Bt,{children:[p(Xo,{className:"w-4 h-4 text-cyan-300 shrink-0"}),p("span",{children:"Copy"}),p("span",{className:"font-mono text-cyan-200",children:_e})]})}),p("button",{type:"button",onClick:()=>T(!1),className:"rounded-full px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_30px_rgba(0,0,0,0.55)] transition cursor-pointer hover:brightness-105 active:scale-[0.98]",style:{background:`linear-gradient(135deg, #FFFFFF, ${E.color})`},children:"Save & Continue"})]}),ne]}),o==="wheel_recharge"&&B("div",{className:"w-full max-w-[470px] flex flex-col items-center",children:[p("div",{className:"w-full rounded-3xl overflow-hidden border bg-[#0b0f1b]",style:{borderColor:"rgba(244, 63, 94, 0.36)",boxShadow:"0 26px 64px -12px rgba(0,0,0,0.88), 0 0 42px rgba(244,63,94,0.2)"},children:p(Yn,{label:"Hold to Burn Cooldown",holdMs:1200,burnMs:2050,background:"#0c101c",afterBackground:"#070a13",glow:"#f43f5e",colors:["#3b0764","#be123c","#f59e0b","#fef3c7"],onConfirm:d,style:{width:"100%",minHeight:315},after:B("div",{className:"flex flex-col items-center justify-center text-center px-7 py-7",children:[p("div",{className:"w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mb-3",children:p(Qt,{className:"w-6 h-6 text-emerald-300"})}),p("div",{className:"text-xl font-black text-white",children:"Cooldown Incinerated"}),p("p",{className:"text-xs text-slate-200 mt-1.5 max-w-xs leading-relaxed",children:v?"Preview complete — in live mode this immediately wipes your Daily Wheel timer.":"Your Daily Wheel timer has been wiped clean. Spin again right now."}),p("button",{type:"button",onClick:()=>T(!0),className:"mt-5 rounded-full bg-gradient-to-r from-emerald-300 to-cyan-300 px-8 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_28px_rgba(0,0,0,0.6)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer",children:"Spin Again Now"})]}),children:B("div",{className:"flex flex-col items-center text-center px-5 pt-2",children:[p("div",{className:"w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-rose-300 mb-3",children:p(Qt,{className:"w-6 h-6"})}),p("h3",{className:"text-2xl font-black text-white tracking-tight",children:"Wheel Recharge Token"}),p("p",{className:"text-xs text-slate-300 mt-1.5 max-w-[300px] leading-relaxed",children:"Press and hold below to burn away your active wheel cooldown immediately, or store it in your Loot Bag."})]})})}),!L&&p("button",{type:"button",onClick:()=>T(!1),className:"rr-btn-tertiary mt-4 cursor-pointer",children:"Save to Loot Bag for later"}),ne]}),o==="vps_nano_pass"&&B("div",{className:"w-full flex flex-col items-center",children:[p(mo,{presenter:"VERTEX CLOUD PRESENTS",event:"FREE 1-MONTH SERVER PASS",title:"FREE VPS NANO",footerLeft:"13GB RAM · 3 vCPU · 100GB NVMe",footerRight:"0 BOLTs",stubLabel:"TEAR TO DEPLOY",stubHint:"DRAG STUB",watermark:"NANO",width:z,theme:C,onTear:Ye,ariaLabel:"Tear off the right ticket stub to launch your Free VPS Nano"}),B("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-4",children:[B("span",{className:"text-xs font-medium text-amber-100/90",children:["Drag the right stub to launch ",p("strong",{className:"text-white",children:"VPS Nano (0 BOLTs)"})]}),p("button",{type:"button",onClick:()=>T(!1),className:"rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2 text-xs font-bold text-white transition cursor-pointer",children:"Keep in Loot Bag"})]}),ne]}),o==="vps_days"&&B("div",{className:"w-full flex flex-col items-center",children:[p(mo,{presenter:"VERTEX CLOUD PRESENTS",event:g?"EXTENSION VALIDATED":"SERVER EXPIRY EXTENSION",title:`+${Ce} VPS DAYS`,footerLeft:g?`APPLIED TO ${ve.toUpperCase()}`:"EXTENDS EXPIRY & ACTIVITY",footerRight:g?"REDEEMED":Ve,stubLabel:!v&&_.length===0?"LOOT BAG":"TEAR TO APPLY",stubHint:"DRAG STUB",watermark:`+${Ce}D`,width:z,theme:ue,torn:g,disabled:!v&&_.length===0,onTear:He,ariaLabel:`Tear off the right ticket stub to apply +${Ce} free VPS days`}),g?B(it.div,{initial:{opacity:0,y:8},animate:{opacity:1,y:0},transition:{duration:.24,ease:[.23,1,.32,1]},className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[B("span",{className:"inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200",children:[p(Go,{className:"w-4 h-4 text-emerald-300 shrink-0"}),B("span",{children:["+",Ce," Days Applied to ",p("strong",{className:"text-white",children:ve}),v?" (Preview)":""]})]}),p("button",{type:"button",onClick:()=>T(!1),className:"rounded-full bg-emerald-400 hover:bg-emerald-300 px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition cursor-pointer active:scale-[0.98]",children:"Done"})]}):B("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[p(hr,{servers:_,selectedId:k,onChange:oe,isPreview:v}),p("button",{type:"button",onClick:()=>T(!1),className:"rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:"Save to Loot Bag"})]}),ne]}),A&&B("div",{className:"w-full flex flex-col items-center",children:[p("div",{className:"w-full max-w-[460px] h-[495px] -my-4",children:p(xn,{fields:O,link:"https://vertexnodes.top",badge:"VT",footer:"vertexnodes.top",serial:Ve,markPath:sr,markViewBox:cr,autoSpin:!0,spinSpeed:28,defaultAngle:16,background:"transparent",cardColor:Me.cardColor,groundColor:Me.groundColor,inkColor:Me.inkColor,badgeTextColor:Me.badgeTextColor,lineColor:Me.lineColor,colors:Me.colors,style:{width:"100%",height:"100%"},ariaLabel:`Vertex ${e} Pass`})}),B("div",{className:"mt-6 sm:mt-8 flex flex-col items-center text-center gap-1 max-w-[420px]",children:[p("span",{className:"text-[12px] font-medium",style:{color:"var(--ink-3)"},children:"You received"}),n>0?B("div",{className:"inline-flex items-baseline justify-center gap-1.5",children:[p(Qo,{className:"w-[22px] h-[22px] self-center shrink-0",style:{color:"var(--accent)"},"aria-hidden":"true"}),p("span",{className:"text-[36px] sm:text-[44px] leading-none font-semibold tracking-[-0.03em] tabular-nums",style:{color:"var(--ink-1)"},children:p(Yo,{value:te})}),p("span",{className:"text-[14px] font-medium",style:{color:"var(--ink-2)"},children:"BOLTs"})]}):p("div",{className:"text-[28px] leading-tight font-semibold tracking-[-0.02em]",style:{color:"var(--ink-1)"},children:e}),p("span",{className:"text-[13px]",style:{color:"var(--ink-2)"},children:a>0?`Includes +${Math.round(a).toLocaleString()} booster bonus (${i}×)`:n>0?"Added to your wallet":o==="two_x_token"?"Saved in your Loot Bag for your next eligible spin":"Activated on your account"})]}),p("div",{className:"mt-6 flex flex-col min-[481px]:flex-row items-stretch min-[481px]:items-center justify-center gap-3 w-full max-w-[420px]",children:p("button",{type:"button",onClick:()=>T(!1),className:"rr-btn-primary cursor-pointer",children:v?"Close preview":"Claim reward"})}),ne]})]})]})};export{yr as P,Sr as R,wr as a,_r as f,vr as g,rt as s};
