var Fo=Object.defineProperty;var Bo=(e,t,o)=>t in e?Fo(e,t,{enumerable:!0,configurable:!0,writable:!0,value:o}):e[t]=o;var L=(e,t,o)=>(Bo(e,typeof t!="symbol"?t+"":t,o),o);import{r as x,D as f,E as T,O as st,j as ve,bX as Uo,de as zo,am as Vo,bP as No,bQ as Io,df as to,bV as Lo,d7 as Po,ao as oo,dg as Do,ct as Oo}from"./vendor-react-644c0666.js";import{R as Xt,d as Ho}from"./main-fee83218.js";import{u as Vt,m as We,A as jt,a as no,b as Pt,c as Ft}from"./vendor-ui-heavy-a6561b70.js";const ro="vertex_rewards_sfx_muted";class Wo{constructor(){L(this,"ctx",null);L(this,"muted",!1);try{this.muted=typeof window<"u"&&window.localStorage.getItem(ro)==="true"}catch{this.muted=!1}}isMuted(){return this.muted}setMuted(t){this.muted=t;try{typeof window<"u"&&window.localStorage.setItem(ro,String(t))}catch{}}toggleMute(){const t=!this.muted;return this.setMuted(t),t}ensureContext(){if(this.muted||typeof window>"u")return null;const t=window.AudioContext||window.webkitAudioContext;return t?(this.ctx||(this.ctx=new t),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}vibrate(t=20){try{typeof navigator<"u"&&typeof navigator.vibrate=="function"&&navigator.vibrate(t)}catch{}}playTick(t=.5){const o=this.ensureContext();if(!o)return;const n=o.currentTime,s=o.createOscillator(),i=o.createGain(),a=620+Math.min(1,Math.max(0,t))*520;s.type="triangle",s.frequency.setValueAtTime(a,n),s.frequency.exponentialRampToValueAtTime(220,n+.032),i.gain.setValueAtTime(.08,n),i.gain.exponentialRampToValueAtTime(1e-4,n+.04),s.connect(i),i.connect(o.destination),s.start(n),s.stop(n+.045)}playSpinWhoosh(){const t=this.ensureContext();if(!t)return;const o=t.currentTime,n=t.createOscillator(),s=t.createGain(),i=t.createBiquadFilter();n.type="sawtooth",n.frequency.setValueAtTime(140,o),n.frequency.exponentialRampToValueAtTime(520,o+.32),n.frequency.exponentialRampToValueAtTime(180,o+.65),i.type="lowpass",i.frequency.setValueAtTime(300,o),i.frequency.exponentialRampToValueAtTime(1800,o+.3),i.frequency.exponentialRampToValueAtTime(400,o+.65),s.gain.setValueAtTime(.001,o),s.gain.linearRampToValueAtTime(.06,o+.14),s.gain.exponentialRampToValueAtTime(1e-4,o+.68),n.connect(i),i.connect(s),s.connect(t.destination),n.start(o),n.stop(o+.7)}playNearMiss(){const t=this.ensureContext();if(!t)return;const o=t.currentTime,n=t.createOscillator(),s=t.createGain();n.type="sine",n.frequency.setValueAtTime(310,o),n.frequency.exponentialRampToValueAtTime(195,o+.18),s.gain.setValueAtTime(.06,o),s.gain.exponentialRampToValueAtTime(1e-4,o+.2),n.connect(s),s.connect(t.destination),n.start(o),n.stop(o+.22)}playChargeTick(t){const o=this.ensureContext();if(!o)return;const n=o.currentTime,s=Math.min(1,Math.max(0,t)),i=o.createOscillator(),a=o.createGain();i.type="sine";const u=220+s*s*540;i.frequency.setValueAtTime(u,n),i.frequency.exponentialRampToValueAtTime(u*1.12,n+.08),a.gain.setValueAtTime(.015+s*.045,n),a.gain.exponentialRampToValueAtTime(1e-4,n+.095),i.connect(a),a.connect(o.destination),i.start(n),i.stop(n+.1)}playVaultRattle(t){const o=this.ensureContext();if(!o)return;const n=o.currentTime,s=o.createOscillator(),i=o.createGain();s.type="square";const a=95+t*240;s.frequency.setValueAtTime(a,n),s.frequency.exponentialRampToValueAtTime(a*1.45,n+.05),i.gain.setValueAtTime(.02+t*.035,n),i.gain.exponentialRampToValueAtTime(1e-4,n+.07),s.connect(i),i.connect(o.destination),s.start(n),s.stop(n+.08)}playVaultBurst(t){const o=this.ensureContext();if(!o)return;const n=o.currentTime,s=t==="legendary"||t==="mythic"||t==="epic",i=o.createOscillator(),a=o.createGain();i.type="sine",i.frequency.setValueAtTime(s?180:140,n),i.frequency.exponentialRampToValueAtTime(38,n+(s?.55:.28)),a.gain.setValueAtTime(s?.22:.12,n),a.gain.exponentialRampToValueAtTime(1e-4,n+(s?.6:.3)),i.connect(a),a.connect(o.destination),i.start(n),i.stop(n+.62);const u=o.createOscillator(),m=o.createGain();u.type="triangle",u.frequency.setValueAtTime(520,n),u.frequency.exponentialRampToValueAtTime(s?2100:1200,n+.35),m.gain.setValueAtTime(.05,n),m.gain.exponentialRampToValueAtTime(1e-4,n+.38),u.connect(m),m.connect(o.destination),u.start(n),u.stop(n+.4)}playWinFanfare(t){const o=this.ensureContext();if(!o)return;const n=o.currentTime,s={common:[440,554.37],uncommon:[440,554.37,659.25],rare:[523.25,659.25,783.99,1046.5],epic:[440,554.37,659.25,880,1108.73],legendary:[392,493.88,587.33,783.99,987.77,1174.66],mythic:[261.63,329.63,392,523.25,659.25,783.99,1046.5,1318.51]},i=s[t]||s.common,a=t==="mythic"?.065:t==="legendary"?.075:.06;i.forEach((u,m)=>{const c=o.createOscillator(),p=o.createGain(),_=n+m*a;c.type=t==="mythic"||t==="legendary"?"triangle":"sine",c.frequency.setValueAtTime(u,_),p.gain.setValueAtTime(.001,_),p.gain.linearRampToValueAtTime(t==="mythic"?.11:.08,_+.025),p.gain.exponentialRampToValueAtTime(1e-4,_+(t==="mythic"?.95:.52)),c.connect(p),p.connect(o.destination),c.start(_),c.stop(_+1)}),t==="mythic"?this.vibrate([40,30,60,30,100]):(t==="legendary"||t==="epic")&&this.vibrate([30,20,45])}}const Et=new Wo,qo={common:{colors:["#CBD5E1","#E2E8F0","#94A3B8","#F8FAFC"],highlight:"#FFFFFF",flare:"rgba(203, 213, 225, 0.55)"},uncommon:{colors:["#34D399","#6EE7B7","#A7F3D0","#10B981","#F0FDF4"],highlight:"#ECFDF5",flare:"rgba(52, 211, 153, 0.62)"},rare:{colors:["#38BDF8","#7DD3FC","#BAE6FD","#22D3EE","#E0F2FE"],highlight:"#F0F9FF",flare:"rgba(56, 189, 248, 0.72)"},epic:{colors:["#A855F7","#C084FC","#E9D5FF","#38BDF8","#F5D0FE"],highlight:"#FAF5FF",flare:"rgba(192, 132, 252, 0.78)"},legendary:{colors:["#F59E0B","#FBBF24","#FDE68A","#FEF9C3","#FB923C"],highlight:"#FFFBEB",flare:"rgba(251, 191, 36, 0.88)"},mythic:{colors:["#FB7185","#FBBF24","#FEF08A","#38BDF8","#C084FC","#FFFFFF"],highlight:"#FFFBEB",flare:"rgba(251, 191, 36, 0.92)"}},ur=({active:e,rarity:t,triggerKey:o,zIndex:n=105})=>{const s=x.useRef(null),i=Vt(),a=Xt[t],u=qo[t],m=t==="epic"||t==="legendary"||t==="mythic",c=t==="legendary"||t==="mythic",p=t==="mythic";return x.useEffect(()=>{if(!e||i)return;const _=s.current;if(!_)return;const b=_.getContext("2d");if(!b)return;let U=0,C=window.innerWidth,P=window.innerHeight;const q=()=>{const z=Math.min(window.devicePixelRatio||1,2);C=window.innerWidth,P=window.innerHeight,_.width=Math.round(C*z),_.height=Math.round(P*z),b.setTransform(z,0,0,z,0,0)};q(),window.addEventListener("resize",q);const Y=u.colors,N=[],M=[],K=p?145:t==="legendary"?105:t==="epic"?72:t==="rare"?38:t==="uncommon"?26:18,W=(z,O,G,he,l=0,w=Math.PI*2,y=0)=>{for(let Z=0;Z<G;Z++){const X=l+Math.random()*(w-l),xe=(c?3.8+Math.random()*12.5:2.2+Math.random()*7.8)*he,fe=Math.random();let ee="diamond";m&&fe<.36?ee="foil":fe<.74&&(ee="streak"),N.push({x:z+(Math.random()-.5)*18,y:O+(Math.random()-.5)*14,vx:Math.cos(X)*xe,vy:Math.sin(X)*xe-y,size:ee==="foil"?5.5+Math.random()*6.5:ee==="streak"?2.2+Math.random()*3.2:2.8+Math.random()*3.8,color:Y[Math.floor(Math.random()*Y.length)],highlight:u.highlight,alpha:.96,decay:ee==="foil"?.0055+Math.random()*.0045:ee==="streak"?.012+Math.random()*.009:.009+Math.random()*.007,rotation:Math.random()*Math.PI*2,vRot:(Math.random()-.5)*.18,tilt:Math.random()*Math.PI*2,vTilt:.07+Math.random()*.12,shape:ee,gravity:ee==="foil"?.11:ee==="streak"?.05:-.025,drag:ee==="foil"?.976:.964})}},Q=C/2,ce=P*.46;W(Q,ce,K,p?1.18:1,0,Math.PI*2,c?4.4:2.4),t==="epic"?M.push(window.setTimeout(()=>{W(Q,ce-10,32,.9,-Math.PI*.92,-Math.PI*.08,3.2)},170)):c&&M.push(window.setTimeout(()=>{const z=p?46:32;W(C*.16,P*.78,z,1.15,-Math.PI*.44,-Math.PI*.18,5.2),W(C*.84,P*.78,z,1.15,-Math.PI*.82,-Math.PI*.56,5.2)},200)),p&&M.push(window.setTimeout(()=>{W(Q,ce+20,36,.65,-Math.PI*.95,-Math.PI*.05,1.8)},420));let ue=null;const be=z=>{ue===null&&(ue=z),b.clearRect(0,0,C,P);const O=Math.max(0,z-ue),G=c?760:540;if(O<G){const l=Math.min(1,Math.max(0,O/G)),w=1-Math.pow(1-l,3),y=Math.max(0,16+w*Math.max(C,P)*(p?.54:c?.44:.28));y>0&&(b.save(),b.beginPath(),b.arc(Q,ce,y,0,Math.PI*2),b.strokeStyle=a.color,b.globalAlpha=(1-l)*(c?.65:.38),b.lineWidth=Math.max(1,(1-l)*(p?8:c?5.5:3)),b.shadowBlur=c?18:8,b.shadowColor=a.color,b.stroke(),b.restore())}if(m&&O>90&&O<920){const l=Math.min(1,Math.max(0,(O-90)/830)),w=1-Math.pow(1-l,3),y=Math.max(0,24+w*Math.max(C,P)*(p?.42:.34));y>0&&(b.save(),b.beginPath(),b.arc(Q,ce,y,0,Math.PI*2),b.strokeStyle=u.highlight,b.globalAlpha=(1-l)*.34,b.lineWidth=Math.max(.75,(1-l)*2.4),b.stroke(),b.restore())}let he=0;for(const l of N){if(l.alpha<=.01)continue;he++,l.vx*=l.drag,l.vy*=l.drag,l.vy+=l.gravity,l.x+=l.vx,l.y+=l.vy,l.rotation+=l.vRot,l.tilt+=l.vTilt,l.alpha-=l.decay;const w=Math.max(0,Math.min(1,l.alpha));if(b.save(),b.globalAlpha=w,l.shape==="streak"){const y=Math.hypot(l.vx,l.vy),Z=Math.atan2(l.vy,l.vx),X=Math.max(4,Math.min(26,y*2.4+l.size));b.translate(l.x,l.y),b.rotate(Z);const R=b.createLinearGradient(-X,0,l.size,0);R.addColorStop(0,"rgba(255,255,255,0)"),R.addColorStop(.65,l.color),R.addColorStop(1,l.highlight),b.strokeStyle=R,b.lineWidth=Math.max(1.2,l.size*.52),b.lineCap="round",b.beginPath(),b.moveTo(-X,0),b.lineTo(0,0),b.stroke()}else if(l.shape==="foil"){const y=Math.cos(l.tilt),Z=Math.abs(y)>.88;b.translate(l.x,l.y),b.rotate(l.rotation),b.fillStyle=Z?l.highlight:l.color,Z&&(b.shadowBlur=10,b.shadowColor=l.highlight);const X=Math.max(1.3,Math.abs(l.size*.42*y));b.fillRect(-l.size/2,-X/2,l.size,X)}else{const y=l.size*(.75+.25*Math.sin(l.tilt*2));b.translate(l.x,l.y),b.rotate(l.rotation*.4),b.fillStyle=l.color,b.shadowBlur=c?10:5,b.shadowColor=l.color,b.beginPath(),b.moveTo(0,-y),b.quadraticCurveTo(0,0,y*.85,0),b.quadraticCurveTo(0,0,0,y),b.quadraticCurveTo(0,0,-y*.85,0),b.quadraticCurveTo(0,0,0,-y),b.closePath(),b.fill()}b.restore()}(he>0||O<960)&&(U=requestAnimationFrame(be))};return U=requestAnimationFrame(be),()=>{cancelAnimationFrame(U),M.forEach(z=>window.clearTimeout(z)),window.removeEventListener("resize",q)}},[e,t,o,i,m,c,p,a.color,u]),f(jt,{children:e&&T(We.div,{className:"pointer-events-none fixed inset-0 overflow-hidden",style:{zIndex:n},initial:{opacity:0},animate:{opacity:1},exit:{opacity:0},transition:{duration:.28,ease:[.23,1,.32,1]},children:[m&&!i&&T(st,{children:[f(We.div,{"aria-hidden":"true",className:"absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[145vmax] h-[145vmax] rounded-full",style:{mixBlendMode:"screen",background:p?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.22) 0deg 8deg, transparent 8deg 22deg, rgba(251,113,133,0.16) 22deg 27deg, transparent 27deg 45deg)":t==="legendary"?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.18) 0deg 9deg, transparent 9deg 30deg)":"repeating-conic-gradient(from 0deg, rgba(168,85,247,0.14) 0deg 9deg, transparent 9deg 36deg)",maskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.42) 30%, transparent 62%)",WebkitMaskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.42) 30%, transparent 62%)"},initial:{rotate:-8,scale:.55,opacity:0},animate:{rotate:p?54:32,scale:1.04,opacity:[0,.85,.35,0]},transition:{duration:3.6,ease:[.16,1,.3,1]}}),c&&f(We.div,{"aria-hidden":"true",className:"absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[115vmax] h-[115vmax] rounded-full",style:{mixBlendMode:"screen",background:p?"repeating-conic-gradient(from 15deg, rgba(56,189,248,0.14) 0deg 5deg, transparent 5deg 30deg)":"repeating-conic-gradient(from 18deg, rgba(254,243,199,0.14) 0deg 6deg, transparent 6deg 36deg)",maskImage:"radial-gradient(circle, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.28) 28%, transparent 56%)",WebkitMaskImage:"radial-gradient(circle, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.28) 28%, transparent 56%)"},initial:{rotate:12,scale:.65,opacity:0},animate:{rotate:-26,scale:1.08,opacity:[0,.72,.25,0]},transition:{duration:3.4,ease:[.16,1,.3,1]}})]}),(t==="rare"||m)&&!i&&f(We.div,{"aria-hidden":"true",className:"absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 h-[3px] w-[72vw] max-w-[920px] rounded-full",style:{mixBlendMode:"screen",background:`linear-gradient(90deg, transparent 0%, ${u.flare} 32%, #ffffff 50%, ${u.flare} 68%, transparent 100%)`,filter:c?"blur(1.5px)":"blur(1px)",boxShadow:`0 0 28px 4px ${u.flare}`},initial:{scaleX:.2,opacity:.95},animate:{scaleX:1.15,opacity:0},transition:{duration:c?.78:.48,ease:[.16,1,.3,1]}}),f(We.div,{"aria-hidden":"true",className:"absolute inset-0",style:{mixBlendMode:"screen",background:p?"radial-gradient(ellipse 68% 62% at 50% 46%, rgba(255,255,255,0.72) 0%, rgba(251,191,36,0.34) 22%, rgba(244,63,94,0.16) 44%, rgba(244,63,94,0.04) 68%, transparent 100%)":c?"radial-gradient(ellipse 68% 62% at 50% 46%, rgba(255,255,255,0.66) 0%, rgba(250,204,21,0.30) 24%, rgba(245,158,11,0.12) 48%, rgba(245,158,11,0.03) 72%, transparent 100%)":`radial-gradient(ellipse 64% 58% at 50% 46%, ${a.glow} 0%, ${u.flare} 26%, transparent 74%)`},initial:{opacity:c?.82:t==="epic"?.56:.3},animate:{opacity:0},transition:{duration:c?.62:.36,ease:[.23,1,.32,1]}}),f("canvas",{ref:s,className:"w-full h-full"})]},`burst-${o}`)})},Xo="M466.0 847.5C468.2 847.2 470.5 846.7 472.5 845.8C484.4 840.0 495.5 832.8 507.5 827.3C512.6 825.0 518.1 823.6 523.5 822.3C528.1 821.3 532.8 820.6 537.5 820.3C543.5 820.0 549.5 820.2 555.5 820.7C566.2 821.5 576.8 823.3 587.5 824.3C594.5 825.0 601.5 825.6 608.5 825.6C637.2 825.9 665.8 824.9 694.5 825.3C699.9 825.4 705.2 826.3 710.5 827.3C719.2 829.0 727.7 832.0 736.5 833.3C743.4 834.3 750.5 834.3 757.5 834.3C760.5 834.2 763.5 833.6 766.5 833.0C789.2 828.2 811.9 823.2 834.5 818.0C837.1 817.4 839.6 816.5 842.0 815.5C844.9 814.3 847.9 813.1 850.5 811.3C853.8 808.9 857.0 806.2 859.5 803.0C861.2 800.8 862.1 798.0 862.5 795.3C862.9 792.2 862.3 788.9 861.3 785.9C858.6 778.4 853.3 772.1 849.0 765.5C845.0 759.3 840.3 753.4 837.3 746.7C835.3 742.2 834.0 737.4 833.0 732.5C831.9 727.0 831.5 721.4 831.3 715.8C831.0 708.0 831.8 700.2 831.8 692.5C831.8 686.2 831.5 679.9 830.5 673.7C829.5 667.9 827.9 662.2 825.7 656.8C823.8 652.0 821.2 647.5 818.2 643.3C815.0 638.9 811.3 634.9 807.3 631.3C798.6 623.4 788.1 617.6 777.6 612.4C767.7 607.5 757.3 603.5 747.0 599.6C739.0 596.6 730.9 593.8 723.2 590.2C719.8 588.6 716.5 586.9 713.6 584.6C711.5 582.9 709.4 580.9 708.3 578.5C707.4 576.6 707.2 574.3 707.6 572.2C708.0 569.9 709.1 567.7 710.5 565.9C712.3 563.6 714.7 561.8 717.2 560.4C720.6 558.5 724.4 557.4 728.2 556.8C732.6 556.1 737.2 556.2 741.7 556.7C746.6 557.3 751.4 558.6 756.1 560.2C761.8 562.2 767.2 564.8 772.7 567.3C776.6 569.1 780.6 571.1 784.8 572.0C787.3 572.5 790.0 572.6 792.5 572.0C794.9 571.4 797.1 570.0 798.8 568.2C800.7 566.2 802.0 563.6 802.7 560.9C803.5 557.7 803.4 554.3 802.7 551.0C801.9 547.3 800.3 543.8 798.2 540.6C795.3 536.3 791.6 532.6 787.5 529.4C782.4 525.5 776.7 522.4 770.8 520.0C763.9 517.2 756.6 515.4 749.2 514.4C741.0 513.3 732.6 513.3 724.4 514.2C715.8 515.2 707.3 517.3 699.3 520.6C691.4 523.9 683.9 528.4 677.4 534.0C671.4 539.2 666.3 545.6 662.8 552.7C659.8 558.8 658.2 565.6 657.8 572.4C657.5 578.3 658.3 584.3 660.3 589.9C662.3 595.4 665.6 600.4 669.6 604.6C674.5 609.7 680.4 613.8 686.6 617.2C693.2 620.8 700.2 623.6 707.3 626.0C716.9 629.2 726.8 631.6 736.4 634.7C742.6 636.7 748.8 638.8 754.6 641.9C758.0 643.7 761.3 645.8 764.0 648.6C766.0 650.7 767.6 653.3 768.4 656.1C769.2 658.8 769.2 661.8 768.5 664.5C767.7 667.4 766.0 670.0 763.8 672.0C761.0 674.6 757.5 676.2 753.9 677.2C749.5 678.4 744.8 678.6 740.2 678.3C734.3 677.9 728.5 676.6 722.9 674.8C715.8 672.5 709.0 669.3 702.4 665.8C698.0 663.5 693.6 661.0 688.9 659.4C686.4 658.6 683.7 658.0 681.1 658.4C678.6 658.8 676.2 660.0 674.4 661.8C672.3 663.9 670.9 666.6 670.1 669.4C669.1 672.9 669.0 676.6 669.4 680.2C669.9 684.4 671.2 688.5 673.2 692.2C675.8 697.0 679.5 701.1 683.6 704.6C689.5 709.6 696.4 713.3 703.6 716.1C711.6 719.2 720.0 721.1 728.5 722.0C737.9 723.0 747.5 722.7 756.8 721.0C764.3 719.6 771.6 717.3 778.3 713.6C784.5 710.3 790.1 705.8 794.6 700.4C798.4 695.8 801.4 690.5 803.3 684.8C804.9 679.9 805.6 674.7 805.6 669.6C805.6 666.5 805.4 663.4 805.8 660.3C806.0 658.8 806.4 657.2 807.4 656.1C808.1 655.3 809.1 654.8 810.2 654.8C811.3 654.9 812.3 655.6 813.1 656.4C814.8 658.3 815.7 660.8 816.4 663.2C817.5 667.2 817.9 671.4 818.0 675.5C818.1 680.8 817.4 686.1 816.2 691.3C814.7 697.6 812.4 703.7 809.6 709.6C806.6 715.8 803.0 721.8 799.1 727.5C794.5 734.2 789.4 740.6 783.6 746.4C777.3 752.7 770.3 758.3 762.8 763.1C755.1 768.0 746.7 771.9 738.0 774.8C728.5 778.0 718.6 779.9 708.6 780.8C698.4 781.7 688.1 781.5 677.9 780.4C670.0 779.6 662.2 778.1 654.6 776.0C650.3 774.8 646.0 773.4 641.8 771.7C637.7 770.0 633.6 768.0 630.1 765.2C627.7 763.3 625.6 760.9 624.4 758.1C623.5 756.1 623.2 753.9 623.1 751.7C622.9 747.8 623.4 743.9 623.5 740.0C623.6 735.4 623.1 730.7 621.6 726.4C620.6 723.5 619.0 720.7 616.9 718.5C615.1 716.7 612.7 715.4 610.2 714.9C607.6 714.4 604.8 714.8 602.3 715.7C599.3 716.8 596.6 718.6 594.2 720.7C590.8 723.6 588.0 727.2 585.4 730.9C582.4 735.2 579.8 739.8 576.8 744.1C575.2 746.3 573.4 748.5 571.2 750.1C569.6 751.2 567.7 752.0 565.8 752.0C563.8 752.1 561.8 751.3 560.2 750.1C558.1 748.5 556.6 746.2 555.5 743.8C553.8 740.1 553.0 736.0 552.5 732.0C551.8 726.3 551.8 720.5 551.8 714.8C551.7 654.4 551.9 594.0 551.6 533.6C551.6 504.1 551.6 474.6 551.5 445.1C551.5 423.4 551.6 401.7 551.0 380.0C550.8 372.0 550.4 364.0 549.4 356.1C548.7 350.6 547.6 345.0 545.7 339.8C544.4 336.1 542.6 332.5 540.2 329.4C537.9 326.4 535.0 323.8 531.8 321.7C528.0 319.2 523.8 317.4 519.4 316.2C514.0 314.6 508.4 313.9 502.8 313.6C496.0 313.3 489.1 313.8 482.4 315.0C474.9 316.4 467.5 318.6 460.5 321.9C454.3 324.8 448.3 328.5 443.4 333.3C439.2 337.4 435.8 342.3 433.6 347.7C431.4 353.0 430.6 358.8 430.2 364.5C429.7 372.5 430.0 380.6 430.0 388.6C429.8 458.4 430.2 528.1 429.9 597.9C429.8 628.7 429.5 659.5 429.1 690.3C428.9 703.5 428.6 716.7 427.4 729.9C426.8 736.6 425.9 743.4 424.3 750.0C423.1 754.9 421.4 759.8 418.8 764.1C416.6 767.8 413.6 771.0 410.2 773.6C405.4 777.3 399.9 779.8 394.3 782.0C385.7 785.4 376.6 787.9 368.1 791.6C361.3 794.6 354.6 798.3 349.4 803.6C346.7 806.4 344.4 809.6 343.1 813.2C342.0 816.3 341.6 819.6 342.0 822.8C342.4 826.3 343.7 829.6 345.8 832.3C348.5 835.8 352.3 838.3 356.3 840.1C362.6 843.0 369.4 844.4 376.2 845.3C384.1 846.4 392.0 846.8 400.0 847.1C422.0 847.8 444.0 847.9 466.0 847.5Z",jo="337 309 532 544",Dt={M:{ecc:[0,10,16,26,18,24,16,18,22,22],blocks:[0,1,1,1,2,2,4,4,4,5],bits:0},L:{ecc:[0,7,10,15,20,26,18,20,24,30],blocks:[0,1,1,1,1,1,2,2,2,2],bits:1}};function Ht(e,t){let o=0;for(let n=7;n>=0;n--)o=o<<1^(o>>>7)*285,o^=(t>>>n&1)*e;return o&255}function Yo(e){const t=new Array(e).fill(0);t[e-1]=1;let o=1;for(let n=0;n<e;n++){for(let s=0;s<t.length;s++)t[s]=Ht(t[s],o),s+1<t.length&&(t[s]^=t[s+1]);o=Ht(o,2)}return t}function Go(e,t){const o=new Array(t.length).fill(0);for(const n of e){const s=n^o.shift();o.push(0),t.forEach((i,a)=>o[a]^=Ht(i,s))}return o}function ao(e){let t=(16*e+128)*e+64;if(e>=2){const o=Math.floor(e/7)+2;t-=(25*o-10)*o-55,e>=7&&(t-=36)}return t}function Ko(e){let t=Array.from(new TextEncoder().encode(e)),o=0,n="M";const s=(l,w)=>12+8*t.length<=(Math.floor(ao(l)/8)-Dt[w].ecc[l]*Dt[w].blocks[l])*8;for(const l of["M","L"]){for(let w=1;w<=6&&!o;w++)s(w,l)&&(o=w,n=l);if(o)break}if(!o)for(o=6,n="L";!s(6,"L");)t=t.slice(0,-1);const i=Dt[n],a=o*4+17,u=Math.floor(ao(o)/8),m=u-i.ecc[o]*i.blocks[o],c=[],p=(l,w)=>{for(let y=w-1;y>=0;y--)c.push(l>>>y&1)};p(4,4),p(t.length,8),t.forEach(l=>p(l,8)),p(0,Math.min(4,m*8-c.length)),p(0,(8-c.length%8)%8);for(let l=236;c.length<m*8;l^=253)p(l,8);const _=[];for(let l=0;l<c.length;l+=8)_.push(c.slice(l,l+8).reduce((w,y)=>w<<1|y,0));const b=i.blocks[o],U=i.ecc[o],C=b-u%b,P=Math.floor(u/b),q=Yo(U),Y=[];for(let l=0,w=0;l<b;l++){const y=_.slice(w,w+P-U+(l<C?0:1));w+=y.length;const Z=Go(y,q);l<C&&y.push(0),Y.push(y.concat(Z))}const N=[];for(let l=0;l<Y[0].length;l++)Y.forEach((w,y)=>(l!==P-U||y>=C)&&N.push(w[l]));const M=Array.from({length:a},()=>new Array(a).fill(!1)),K=Array.from({length:a},()=>new Array(a).fill(!1)),W=(l,w,y)=>{M[w][l]=y,K[w][l]=!0};for(let l=0;l<a;l++)W(6,l,l%2===0),W(l,6,l%2===0);const Q=(l,w)=>{for(let y=-4;y<=4;y++)for(let Z=-4;Z<=4;Z++){const X=l+Z,R=w+y,xe=Math.max(Math.abs(Z),Math.abs(y));X>=0&&X<a&&R>=0&&R<a&&W(X,R,xe!==2&&xe!==4)}};if(Q(3,3),Q(a-4,3),Q(3,a-4),o>1){const l=[6,a-7];l.forEach((w,y)=>l.forEach((Z,X)=>{if(!(y===0&&X===0||y===0&&X===1||y===1&&X===0))for(let R=-2;R<=2;R++)for(let xe=-2;xe<=2;xe++)W(w+xe,Z+R,Math.max(Math.abs(xe),Math.abs(R))!==1)}))}const ce=l=>{const w=i.bits<<3|l;let y=w;for(let R=0;R<10;R++)y=y<<1^(y>>>9)*1335;const Z=(w<<10|y)^21522,X=R=>(Z>>>R&1)!==0;for(let R=0;R<=5;R++)W(8,R,X(R));W(8,7,X(6)),W(8,8,X(7)),W(7,8,X(8));for(let R=9;R<15;R++)W(14-R,8,X(R));for(let R=0;R<8;R++)W(a-1-R,8,X(R));for(let R=8;R<15;R++)W(8,a-15+R,X(R));W(8,a-8,!0)};ce(0);let ue=0;for(let l=a-1;l>=1;l-=2){l===6&&(l=5);for(let w=0;w<a;w++)for(let y=0;y<2;y++){const Z=l-y,X=l+1&2?w:a-1-w;!K[X][Z]&&ue<N.length*8&&(M[X][Z]=(N[ue>>>3]>>>7-(ue&7)&1)!==0,ue++)}}const be=[(l,w)=>(l+w)%2===0,(l,w)=>w%2===0,l=>l%3===0,(l,w)=>(l+w)%3===0,(l,w)=>(Math.floor(l/3)+Math.floor(w/2))%2===0,(l,w)=>l*w%2+l*w%3===0,(l,w)=>(l*w%2+l*w%3)%2===0,(l,w)=>((l+w)%2+l*w%3)%2===0],z=l=>{for(let w=0;w<a;w++)for(let y=0;y<a;y++)!K[w][y]&&be[l](y,w)&&(M[w][y]=!M[w][y])},O=()=>{let l=0,w=0;for(let y=0;y<a;y++){let Z=1,X=1;for(let R=0;R<a;R++)M[y][R]&&w++,R>0&&(Z=M[y][R]===M[y][R-1]?Z+1:1,X=M[R][y]===M[R-1][y]?X+1:1,Z===5?l+=3:Z>5&&l++,X===5?l+=3:X>5&&l++),y>0&&R>0&&M[y][R]===M[y-1][R]&&M[y][R]===M[y][R-1]&&M[y][R]===M[y-1][R-1]&&(l+=3)}return l+Math.floor(Math.abs(w*20-a*a*10)/(a*a))*10};let G=0,he=1/0;for(let l=0;l<8;l++){z(l),ce(l);const w=O();w<he&&(he=w,G=l),z(l)}return z(G),ce(G),M}const Wt=1.4,qt=60,wt=1/240,Bt=2600,Zo=[[76,0],[77,2.02],[78,5.89],[79,10.04],[80,13.95],[81,15.91],[82,18.24],[83,18.95],[84,20.62],[85,21.5],[93,21.54],[94,24.04],[95,38.26],[96,62.61],[97,78.44],[98,99.99],[99,103.29]];function io(e,t=30){const o=[{at:18/t,grab:!0},{at:19/t,turn:0},{at:20/t,turn:56.94},{at:21/t,turn:116.48,release:1760},{at:74/t,grab:!0}];return Zo.forEach(([n,s])=>o.push({at:n/t,turn:n>=94?21.54+(s-21.54)*e:s})),o.push({at:104/t,turn:21.54+(103.29-21.54)*e,release:85}),o}function yo(e,t){return{th:e,w:t,held:!1,grabTh:e,holdTh:e,grabAt:0,turns:null,target:null,restUntil:0,settle:!1,t:0}}function yt(e,t,o){const n=o?360:180,s=o==="back"?180:0,i=(e-s)/n;return(t>25?Math.ceil(i):t<-25?Math.floor(i):Math.round(i))*n+s}function _o(e,t,o){if(e.held){e.th=e.holdTh,e.w=0;return}if(e.target!==null){const u=2*Math.sqrt(110)*.62;e.w+=(-110*(e.th-e.target)-u*e.w)*o,e.th+=e.w*o,Math.abs(e.th-e.target)<.03&&Math.abs(e.w)<1.5&&(e.th=e.target,e.w=0,t.autoSpin&&(e.target=null,e.restUntil=e.t+1.4));return}const n=t.autoSpin&&e.t>=e.restUntil?t.idle:0;let s=(e.w-n)*Math.exp(-t.k1*o);const i=t.k0*o;s=Math.abs(s)<=i?0:s-Math.sign(s)*i,e.w=n+s,e.th+=e.w*o,!t.autoSpin&&e.settle&&Math.abs(e.w)<160&&(e.target=yt(e.th,e.w,t.side),e.settle=!1)}function so(e,t){const o=e.turns||[];let n=e.grabAt,s=0;for(const i of o){if(i.at>=t){const a=i.at-n;return a<=1e-9?i.turn:s+(i.turn-s)*(t-n)/a}n=i.at,s=i.turn}return s}function wo(e,t,o,n){for(let s=0;s<t.length;s++){const i=t[s];if(!(i.at<=o||i.at>n)){if(i.grab){e.held=!0,e.target=null,e.grabTh=e.th,e.holdTh=e.th,e.grabAt=i.at;const a=[];for(let u=s+1;u<t.length&&!(t[u].grab||(typeof t[u].turn=="number"&&a.push(t[u]),typeof t[u].release=="number"));u++);e.turns=a}typeof i.release=="number"&&e.held&&(e.holdTh=e.grabTh+(typeof i.turn=="number"?i.turn:so(e,i.at)),e.th=e.holdTh,e.held=!1,e.w=i.release,e.turns=null)}}e.held&&e.turns&&(e.holdTh=e.grabTh+so(e,n))}let Ut=null;function Qo(){if(Ut)return Ut;const e={idle:42,k1:Wt,k0:qt,autoSpin:!0,side:null},t=s=>{const i=io(s),a=yo(0,42),u=Math.round(12/wt);for(let m=1;m<=u;m++){const c=m/240;wo(a,i,(m-1)/240,c),a.t=c,_o(a,e,wt)}return a.th};let o=.5,n=4;for(let s=0;s<40;s++){const i=(o+n)/2;t(i)<1800?o=i:n=i}return Ut={length:12,steps:io((o+n)/2)},Ut}const Jo=[{label:"DATE",value:"FRI DEC 12"},{label:"TIME",value:"7:30 PM GMT+1:00"},{label:"USERNAME",value:"LOUIS.STUDIOS"}],lo=["#ecc94a","#f0a862","#f095ba","#e18ada","#b893f2"],co=1.328,ae=2,mt=1.2,en=3*mt/360,St=.866,Ct=.5,So=(e,t)=>({left:-(mt*e*St+4),top:-(mt*e*Ct+4),width:e*(1+mt*St)+12,height:t+mt*e*Ct+12});function tn(e,t){const o=So(e,t),n=o.width*St+o.height*Ct,s=o.left+o.width/2,i=o.top+o.height/2;return(s-n/2*St)*St+(i-n/2*Ct)*Ct}function on(e){const t=e.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);if(!t){const n=e.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);return n?[+n[1],+n[2],+n[3]]:[255,255,255]}let o=t[1];return o.length===3&&(o=o.split("").map(n=>n+n).join("")),[parseInt(o.slice(0,2),16),parseInt(o.slice(2,4),16),parseInt(o.slice(4,6),16)]}const pt=(e,t)=>{const[o,n,s]=on(e);return`rgba(${o}, ${n}, ${s}, ${t})`};function nn(e,t){const o=.034*e,n=.057*e,s=e/2,i=ae,a=u=>u.toFixed(2);return`M${a(i+o)} ${a(i)}H${a(i+s-n)}A${a(n)} ${a(n)} 0 0 0 ${a(i+s+n)} ${a(i)}H${a(i+e-o)}A${a(o)} ${a(o)} 0 0 1 ${a(i+e)} ${a(i+o)}V${a(i+t-o)}A${a(o)} ${a(o)} 0 0 1 ${a(i+e-o)} ${a(i+t)}H${a(i+s+n)}A${a(n)} ${a(n)} 0 0 0 ${a(i+s-n)} ${a(i+t)}H${a(i+o)}A${a(o)} ${a(o)} 0 0 1 ${a(i)} ${a(i+t-o)}V${a(i+o)}A${a(o)} ${a(o)} 0 0 1 ${a(i+o)} ${a(i)}Z`}function rn(e,t){const[o,n,s,i]=t.split(/[\s,]+/).map(Number),a=60/Math.max(s,i),u=(100-s*a)/2,m=(100-i*a)/2,c=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path transform='translate(${u.toFixed(2)} ${m.toFixed(2)}) scale(${a.toFixed(5)}) translate(${-o} ${-n})' d='${e}' fill='none' stroke='#000' stroke-width='${(4.6/a).toFixed(1)}' stroke-linejoin='round'/></svg>`;return`url("data:image/svg+xml,${encodeURIComponent(c)}")`}const an=`
.lsp-root{position:relative;overflow:hidden;isolation:isolate;touch-action:pan-y;cursor:grab;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;outline:none}
.lsp-root:active{cursor:grabbing}
.lsp-root:focus-visible .lsp-ring{opacity:1}
.lsp-ring{position:absolute;inset:6px;border-radius:14px;box-shadow:0 0 0 2px var(--lsp-ring);opacity:0;transition:opacity .2s;pointer-events:none}
.lsp-face{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.lsp-face *{box-sizing:border-box}
.lsp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;function sn({fields:e=Jo,link:t="https://louisstudios.dev",badge:o="LS",footer:n="louisstudios.dev",serial:s="#0042",markPath:i=Xo,markViewBox:a=jo,autoSpin:u=!0,spinSpeed:m=42,friction:c=1,defaultAngle:p=20,side:_,defaultSide:b="front",onSideChange:U,onFlick:C,demo:P=!1,demoScript:q,background:Y="#000000",cardColor:N="#fffcff",groundColor:M="#cbc6cb",inkColor:K="#0b0b0c",badgeTextColor:W="#ffffff",lineColor:Q="#cfccd2",colors:ce=lo,sheen:ue=1,font:be='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',monoFont:z='ui-monospace, "SF Mono", SFMono-Regular, Menlo, "Roboto Mono", Consolas, "Liberation Mono", monospace',ariaLabel:O="Invite pass",className:G,style:he}){const l=x.useRef(null),w=x.useRef(null),y=[x.useRef(null),x.useRef(null)],Z=[x.useRef(null),x.useRef(null)],X=[x.useRef(null),x.useRef(null)],R=[x.useRef(null),x.useRef(null)],xe=x.useRef(null),fe=x.useId().replace(/:/g,""),[ee,pe]=x.useState({w:0,h:0}),[re,qe]=x.useState(!1),Fe=p+((_??b)==="back"?180:0),me=x.useRef(yo(Fe,u?m:0)),A=x.useRef({params:{idle:m,k1:Wt*c,k0:qt*c,autoSpin:u,side:_??null},demo:P,script:q||null,demoN:0,userAt:-1e9,side:Math.cos(Fe*Math.PI/180)>=0?"front":"back",onSideChange:U,onFlick:C,wake:()=>{},reduced:!1,grabX:0,pid:-1,samples:[]}).current;A.params={idle:m,k1:Wt*Math.max(.05,c),k0:qt*Math.max(.05,c),autoSpin:u&&!re,side:_??null},A.demo=P&&!re,A.script=q||null,A.onSideChange=U,A.onFlick=C,A.reduced=re,x.useLayoutEffect(()=>{const g=l.current;if(!g)return;const h=()=>pe({w:g.clientWidth,h:g.clientHeight});h();const V=new ResizeObserver(h);return V.observe(g),()=>V.disconnect()},[]),x.useEffect(()=>{const g=window.matchMedia?.("(prefers-reduced-motion: reduce)");if(!g)return;const h=()=>qe(g.matches);return h(),g.addEventListener?.("change",h),()=>g.removeEventListener?.("change",h)},[]);const ie=Math.max(0,Math.min(ee.h*.66,ee.w*.78*co)),k=ie/co,I=Math.max(1.5,k*.006),J=x.useCallback(g=>{const h=w.current;if(!h||!k)return;h.style.transform=`rotateY(${g.toFixed(3)}deg)`;const V=g*Math.PI/180,S=Math.sin(V),D=Math.cos(V)>=0,F=D?0:1,le=D?-S:S,Ee=.5+.8*le,E=Z[F].current;E&&(E.style.transform=`translate3d(${((Ee-1.1)*k).toFixed(2)}px,0,0)`);const ke=X[F].current;if(ke){const $=mt*k,j=((((D?.6:.025)-en*g)*k-tn(k,ie))%$+$)%$;ke.style.transform=`translate3d(${(j*St).toFixed(2)}px,${(j*Ct).toFixed(2)}px,0)`}const v=R[F].current;v&&(v.style.opacity=(Math.min(1,Math.abs(S)*1.15)*.55).toFixed(3),v.style.transform=`scaleX(${le<0?1:-1})`);const r=D?"front":"back";r!==A.side&&(A.side=r,A.onSideChange?.(r))},[k]);x.useEffect(()=>{const g=l.current;if(!g||!k)return;let h=0,V=-1,S=0,D=!0;const F=me.current,le=v=>{h=0;const r=v/1e3;for(V<0&&(V=r),S+=Math.min(.1,Math.max(0,r-V)),V=r;S>=wt;){S-=wt;const H=F.t+wt;if(A.demo&&(F.turns||!F.held&&H-A.userAt>6)){const j=A.script||Qo(),oe=Math.max(1,Math.round(j.length*240)),ye=A.demoN;A.demoN=ye+1,wo(F,j.steps,ye/240,A.demoN/240),A.demoN>=oe&&(A.demoN=0)}F.t=H,_o(F,A.params,wt)}if(!F.held&&Math.abs(F.th)>7200){const H=Math.trunc(F.th/360)*360;F.th-=H,F.grabTh-=H,F.holdTh-=H,F.target!==null&&(F.target-=H)}J(F.th+(F.held?0:F.w*S));const $=F.held||F.target!==null||Math.abs(F.w)>.001||A.params.autoSpin||A.demo;D&&$&&!document.hidden&&(h=requestAnimationFrame(le))},Ee=()=>{h||!D||document.hidden||(V=-1,h=requestAnimationFrame(le))};A.wake=Ee,J(F.th),Ee();const E=new IntersectionObserver(([v])=>{D=v.isIntersecting,D?Ee():h&&(cancelAnimationFrame(h),h=0)});E.observe(g);const ke=()=>{document.hidden&&h?(cancelAnimationFrame(h),h=0):Ee()};return document.addEventListener("visibilitychange",ke),()=>{E.disconnect(),document.removeEventListener("visibilitychange",ke),h&&cancelAnimationFrame(h),A.wake=()=>{}}},[k,J]),x.useEffect(()=>{A.wake()},[u,P,re,m,c,A]),x.useEffect(()=>{if(!_)return;const g=me.current;_===A.side&&!g.held||(g.held=!1,g.target=yt(g.th,g.w>=0?100:-100,_),A.wake())},[_,A]),x.useEffect(()=>{if(!re)return;const g=me.current;g.w=0,A.wake()},[re,A]);const d=()=>{A.userAt=me.current.t,A.demoN=0,me.current.held&&me.current.turns&&(me.current.held=!1,me.current.turns=null)},Ze=g=>{if(g.button!==0||A.pid!==-1)return;const h=me.current;d(),A.pid=g.pointerId,A.grabX=g.clientX,h.held=!0,h.turns=null,h.target=null,h.grabTh=h.th,h.holdTh=h.th,A.samples=[{t:performance.now(),th:h.th}];try{g.currentTarget.setPointerCapture(g.pointerId)}catch{}A.wake()},Qe=g=>{if(g.pointerId!==A.pid)return;const h=me.current,V=200/Math.max(120,k);h.holdTh=h.grabTh+(g.clientX-A.grabX)*V;const S=performance.now();for(A.samples.push({t:S,th:h.holdTh});A.samples.length>2&&S-A.samples[0].t>100;)A.samples.shift();A.userAt=h.t},je=g=>{if(g.pointerId!==A.pid)return;A.pid=-1;const h=me.current,V=performance.now(),S=A.samples.filter(F=>V-F.t<=90);let D=0;if(S.length>=2&&V-S[S.length-1].t<60){const F=S[0],le=S[S.length-1];D=(le.th-F.th)/Math.max(16,le.t-F.t)*1e3}D=Math.max(-Bt,Math.min(Bt,D)),h.th=h.holdTh,h.held=!1,h.settle=!0,A.reduced?(h.w=0,h.target=yt(h.th,D,A.params.side)):h.w=D,Math.abs(D)>200&&A.onFlick?.(D),A.userAt=h.t,A.wake()},B=g=>{xe.current&&(xe.current.textContent=g)},Re=g=>{const h=me.current,V=g.key;if(["ArrowLeft","ArrowRight","Enter"," ","Home","End"].includes(V)){if(g.preventDefault(),d(),h.held=!1,V==="ArrowLeft"||V==="ArrowRight"){const S=V==="ArrowRight"?1:-1;if(A.reduced)h.target=yt(h.th+S*100,S,null);else{h.target=null;const D=S*(g.shiftKey?1500:720);h.w=(Math.sign(h.w)===S?h.w:0)+D,h.w=Math.max(-Bt,Math.min(Bt,h.w)),h.settle=!0,A.onFlick?.(h.w)}}else{const S=V==="Home"?"front":V==="End"||A.side==="front"?"back":"front";h.target=yt(h.th+(h.w>=0?1:-1)*.001,h.w>=0?1:-1,S),(V==="Enter"||V===" ")&&(h.target=yt(h.th+(h.w>=0?90:-90),h.w>=0?1:-1,S)),B(S==="front"?"Front of the pass":"Back of the pass")}A.wake()}},te=x.useMemo(()=>t?Ko(t):null,[t]),se=x.useMemo(()=>{if(!te)return"";let g="";return te.forEach((h,V)=>h.forEach((S,D)=>S&&(g+=`M${D} ${V}h1v1h-1z`))),g},[te]),Se=x.useMemo(()=>rn(i,a),[i,a]),Ye=k?`path("${nn(k,ie)}")`:void 0,Ce=ce.length?ce:lo,Be=mt*k,Me=[...Ce,...Ce.slice(0,-1).reverse()],De=`repeating-linear-gradient(120deg, ${Me.map((g,h)=>`${g} ${(h/(Me.length-1)*Be).toFixed(1)}px`).join(", ")})`,Ve=So(k,ie),Je=Math.max(11,k*.038),Oe=Math.max(14,k*.0725),xt=Math.max(11,k*.04),lt=(g,h)=>g-.145*h,bt=[[.105,.1535],[.2726,.3207],[.442,.4925]],vt=g=>({left:-ae,top:-ae,width:k+ae*2,height:ie+ae*2,clipPath:Ye,WebkitClipPath:Ye,background:M,transform:`${g?"rotateY(180deg) ":""}translateZ(${(I/2).toFixed(2)}px)`}),ct=g=>T(st,{children:[f("div",{style:{position:"absolute",inset:0,WebkitMaskImage:Se,maskImage:Se,WebkitMaskSize:`${(k*.0455).toFixed(2)}px`,maskSize:`${(k*.0455).toFixed(2)}px`,WebkitMaskPosition:`${ae}px ${ae}px`,maskPosition:`${ae}px ${ae}px`,overflow:"hidden"},children:f("div",{ref:X[g],style:{position:"absolute",left:ae+Ve.left,top:ae+Ve.top,width:Ve.width,height:Ve.height,background:De}})}),f("div",{ref:Z[g],style:{position:"absolute",left:ae,top:ae+.5*ie-ie,width:k*2.2,height:ie*2,opacity:Math.max(0,Math.min(1,ue)),background:`radial-gradient(${(k*.6).toFixed(1)}px ${(ie*.86).toFixed(1)}px at 50% 50%, ${N} 0%, ${N} 58%, ${pt(N,.75)} 72%, ${pt(N,.25)} 88%, ${pt(N,0)} 100%)`}}),f("div",{ref:R[g],style:{position:"absolute",inset:0,opacity:0,background:`linear-gradient(90deg, ${pt(K,0)} 0%, ${pt(K,0)} 30%, ${pt(K,.34)} 100%)`}}),f("div",{style:{position:"absolute",left:ae,width:k,top:ae+.785*ie,height:Math.max(1,k*.0026),background:`repeating-linear-gradient(90deg, ${Q} 0 ${(k*.016).toFixed(1)}px, transparent ${(k*.016).toFixed(1)}px ${(k*.027).toFixed(1)}px)`}})]}),Ge=(g,h,V)=>{const[,,S,D]=a.split(/[\s,]+/).map(Number),F=g,le=g*S/D;return f("svg",{viewBox:a,width:le,height:F,style:{position:"absolute",left:ae+h-le/2,top:ae+V-F/2,overflow:"visible"},"aria-hidden":"true",children:f("path",{d:i,fill:K})})},nt={width:"100%",height:"100%",minHeight:360,background:Y,perspective:`${(k*2.98).toFixed(1)}px`,perspectiveOrigin:"50% 50%",["--lsp-ring"]:pt(N,.85),...he},rt=`${fe}-hint`;return T("div",{ref:l,className:`lsp-root${G?" "+G:""}`,style:nt,role:"group","aria-roledescription":"invite pass","aria-label":O,"aria-describedby":rt,tabIndex:0,onPointerDown:Ze,onPointerMove:Qe,onPointerUp:je,onPointerCancel:je,onLostPointerCapture:je,onKeyDown:Re,children:[f("style",{children:an}),k>0&&T("div",{ref:w,style:{position:"absolute",left:"50%",top:"50%",width:k,height:ie,marginLeft:-k/2,marginTop:-ie/2,transformStyle:"preserve-3d",transform:`rotateY(${me.current.th}deg)`},children:[[-1,1].map(g=>f("div",{"aria-hidden":"true",style:{position:"absolute",left:(k-I)/2,top:.034*k,width:I,height:ie-.068*k,background:Q,transform:`translateX(${(g*k/2).toFixed(2)}px) rotateY(90deg)`}},g)),T("div",{ref:y[0],className:"lsp-face",style:vt(0),children:[ct(0),e.slice(0,3).map((g,h)=>T(x.Fragment,{children:[f("div",{style:{position:"absolute",left:ae+.078*k,top:ae+lt(bt[h][0]*ie,Je),fontFamily:z,fontSize:Je,fontWeight:600,letterSpacing:k*.0022,lineHeight:1,whiteSpace:"nowrap",color:K},children:g.label}),f("div",{style:{position:"absolute",left:ae+.0765*k,top:ae+lt(bt[h][1]*ie,Oe),fontFamily:z,fontSize:Oe,fontWeight:400,lineHeight:1,whiteSpace:"nowrap",color:K},children:g.value})]},h)),Ge(.13*k,.861*k,.16*ie),te&&f("svg",{viewBox:`0 0 ${te.length} ${te.length}`,width:.141*k,height:.141*k,shapeRendering:"crispEdges",style:{position:"absolute",left:ae+.0815*k,top:ae+.605*ie},role:"img","aria-label":`QR code: ${t}`,children:f("path",{d:se,fill:K})}),f("div",{style:{position:"absolute",left:ae+.122*k-.0455*k,top:ae+.871*ie-.0455*k,width:.091*k,height:.091*k,borderRadius:"50%",background:K,color:W,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:be,fontWeight:800,fontSize:Math.max(11,k*.05),letterSpacing:-.04*k*.05},children:o}),f("div",{style:{position:"absolute",left:ae+.213*k,top:ae+.871*ie,transform:"translateY(-50%)",maxWidth:Math.max(0,k*(1-.072-.213-.035)-s.length*.62*Je),overflow:"hidden",textOverflow:"ellipsis",padding:"0.2em 0",fontFamily:be,fontWeight:600,fontSize:xt,lineHeight:1,whiteSpace:"nowrap",color:K},children:n}),f("div",{style:{position:"absolute",right:ae+.072*k,top:ae+.866*ie,transform:"translateY(-50%)",fontFamily:z,fontWeight:500,fontSize:Je,lineHeight:1,whiteSpace:"nowrap",color:K},children:s})]}),T("div",{ref:y[1],className:"lsp-face",style:vt(1),"aria-hidden":"true",children:[ct(1),Ge(.32*ie,.5*k,.415*ie)]})]}),f("span",{className:"lsp-ring","aria-hidden":"true"}),f("span",{id:rt,className:"lsp-sr",children:"Drag or use the arrow keys to spin it. Enter turns it over."}),f("span",{ref:xe,className:"lsp-sr","aria-live":"polite"})]})}var ln=`#version 300 es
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
}`,uo=1920*1080*4,cn=class{constructor(e,t,o,n,s=0,i=0,a=2,u=uo,m=[]){L(this,"parentElement");L(this,"canvasElement");L(this,"gl");L(this,"program",null);L(this,"uniformLocations",{});L(this,"fragmentShader");L(this,"rafId",null);L(this,"lastRenderTime",0);L(this,"currentFrame",0);L(this,"speed",0);L(this,"currentSpeed",0);L(this,"providedUniforms");L(this,"mipmaps",[]);L(this,"hasBeenDisposed",!1);L(this,"resolutionChanged",!0);L(this,"textures",new Map);L(this,"minPixelRatio");L(this,"maxPixelCount");L(this,"isSafari",dn());L(this,"uniformCache",{});L(this,"textureUnitMap",new Map);L(this,"initProgram",()=>{const e=un(this.gl,ln,this.fragmentShader);e&&(this.program=e)});L(this,"setupPositionAttribute",()=>{const e=this.gl.getAttribLocation(this.program,"a_position"),t=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,t);const o=[-1,-1,1,-1,-1,1,-1,1,1,-1,1,1];this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array(o),this.gl.STATIC_DRAW),this.gl.enableVertexAttribArray(e),this.gl.vertexAttribPointer(e,2,this.gl.FLOAT,!1,0,0)});L(this,"setupUniforms",()=>{const e={u_time:this.gl.getUniformLocation(this.program,"u_time"),u_pixelRatio:this.gl.getUniformLocation(this.program,"u_pixelRatio"),u_resolution:this.gl.getUniformLocation(this.program,"u_resolution")};Object.entries(this.providedUniforms).forEach(([t,o])=>{if(e[t]=this.gl.getUniformLocation(this.program,t),o instanceof HTMLImageElement){const n=`${t}AspectRatio`;e[n]=this.gl.getUniformLocation(this.program,n)}}),this.uniformLocations=e});L(this,"renderScale",1);L(this,"parentWidth",0);L(this,"parentHeight",0);L(this,"parentDevicePixelWidth",0);L(this,"parentDevicePixelHeight",0);L(this,"devicePixelsSupported",!1);L(this,"resizeObserver",null);L(this,"setupResizeObserver",()=>{this.resizeObserver=new ResizeObserver(([e])=>{if(e?.borderBoxSize[0]){const t=e.devicePixelContentBoxSize?.[0];t!==void 0&&(this.devicePixelsSupported=!0,this.parentDevicePixelWidth=t.inlineSize,this.parentDevicePixelHeight=t.blockSize),this.parentWidth=e.borderBoxSize[0].inlineSize,this.parentHeight=e.borderBoxSize[0].blockSize}this.handleResize()}),this.resizeObserver.observe(this.parentElement)});L(this,"handleVisualViewportChange",()=>{this.resizeObserver?.disconnect(),this.setupResizeObserver()});L(this,"handleResize",()=>{let e=0,t=0;const o=Math.max(1,window.devicePixelRatio),n=visualViewport?.scale??1;if(this.devicePixelsSupported){const c=Math.max(1,this.minPixelRatio/o);e=this.parentDevicePixelWidth*c*n,t=this.parentDevicePixelHeight*c*n}else{let c=Math.max(o,this.minPixelRatio)*n;if(this.isSafari){const p=hn();c*=Math.max(1,p)}e=Math.round(this.parentWidth)*c,t=Math.round(this.parentHeight)*c}const s=Math.sqrt(this.maxPixelCount)/Math.sqrt(e*t),i=Math.min(1,s),a=Math.round(e*i),u=Math.round(t*i),m=a/Math.round(this.parentWidth);(this.canvasElement.width!==a||this.canvasElement.height!==u||this.renderScale!==m)&&(this.renderScale=m,this.canvasElement.width=a,this.canvasElement.height=u,this.resolutionChanged=!0,this.gl.viewport(0,0,this.gl.canvas.width,this.gl.canvas.height),this.render(performance.now()))});L(this,"render",e=>{if(this.hasBeenDisposed)return;if(this.program===null){console.warn("Tried to render before program or gl was initialized");return}const t=e-this.lastRenderTime;this.lastRenderTime=e,this.currentSpeed!==0&&(this.currentFrame+=t*this.currentSpeed),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.useProgram(this.program),this.gl.uniform1f(this.uniformLocations.u_time,this.currentFrame*.001),this.resolutionChanged&&(this.gl.uniform2f(this.uniformLocations.u_resolution,this.gl.canvas.width,this.gl.canvas.height),this.gl.uniform1f(this.uniformLocations.u_pixelRatio,this.renderScale),this.resolutionChanged=!1),this.gl.drawArrays(this.gl.TRIANGLES,0,6),this.currentSpeed!==0?this.requestRender():this.rafId=null});L(this,"requestRender",()=>{this.rafId!==null&&cancelAnimationFrame(this.rafId),this.rafId=requestAnimationFrame(this.render)});L(this,"setTextureUniform",(e,t)=>{if(!t.complete||t.naturalWidth===0)throw new Error(`Paper Shaders: image for uniform ${e} must be fully loaded`);const o=this.textures.get(e);o&&this.gl.deleteTexture(o),this.textureUnitMap.has(e)||this.textureUnitMap.set(e,this.textureUnitMap.size);const n=this.textureUnitMap.get(e);this.gl.activeTexture(this.gl.TEXTURE0+n);const s=this.gl.createTexture();this.gl.bindTexture(this.gl.TEXTURE_2D,s),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.gl.RGBA,this.gl.UNSIGNED_BYTE,t),this.mipmaps.includes(e)&&(this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR));const i=this.gl.getError();if(i!==this.gl.NO_ERROR||s===null){console.error("Paper Shaders: WebGL error when uploading texture:",i);return}this.textures.set(e,s);const a=this.uniformLocations[e];if(a){this.gl.uniform1i(a,n);const u=`${e}AspectRatio`,m=this.uniformLocations[u];if(m){const c=t.naturalWidth/t.naturalHeight;this.gl.uniform1f(m,c)}}});L(this,"areUniformValuesEqual",(e,t)=>e===t?!0:Array.isArray(e)&&Array.isArray(t)&&e.length===t.length?e.every((o,n)=>this.areUniformValuesEqual(o,t[n])):!1);L(this,"setUniformValues",e=>{this.gl.useProgram(this.program),Object.entries(e).forEach(([t,o])=>{let n=o;if(o instanceof HTMLImageElement&&(n=`${o.src.slice(0,200)}|${o.naturalWidth}x${o.naturalHeight}`),this.areUniformValuesEqual(this.uniformCache[t],n))return;this.uniformCache[t]=n;const s=this.uniformLocations[t];if(!s){console.warn(`Uniform location for ${t} not found`);return}if(o instanceof HTMLImageElement)this.setTextureUniform(t,o);else if(Array.isArray(o)){let i=null,a=null;if(o[0]!==void 0&&Array.isArray(o[0])){const u=o[0].length;if(o.every(m=>m.length===u))i=o.flat(),a=u;else{console.warn(`All child arrays must be the same length for ${t}`);return}}else i=o,a=i.length;switch(a){case 2:this.gl.uniform2fv(s,i);break;case 3:this.gl.uniform3fv(s,i);break;case 4:this.gl.uniform4fv(s,i);break;case 9:this.gl.uniformMatrix3fv(s,!1,i);break;case 16:this.gl.uniformMatrix4fv(s,!1,i);break;default:console.warn(`Unsupported uniform array length: ${a}`)}}else typeof o=="number"?this.gl.uniform1f(s,o):typeof o=="boolean"?this.gl.uniform1i(s,o?1:0):console.warn(`Unsupported uniform type for ${t}: ${typeof o}`)})});L(this,"getCurrentFrame",()=>this.currentFrame);L(this,"setFrame",e=>{this.currentFrame=e,this.lastRenderTime=performance.now(),this.render(performance.now())});L(this,"setSpeed",(e=1)=>{this.speed=e,this.setCurrentSpeed(document.hidden?0:e)});L(this,"setCurrentSpeed",e=>{this.currentSpeed=e,this.rafId===null&&e!==0&&(this.lastRenderTime=performance.now(),this.rafId=requestAnimationFrame(this.render)),this.rafId!==null&&e===0&&(cancelAnimationFrame(this.rafId),this.rafId=null)});L(this,"setMaxPixelCount",(e=uo)=>{this.maxPixelCount=e,this.handleResize()});L(this,"setMinPixelRatio",(e=2)=>{this.minPixelRatio=e,this.handleResize()});L(this,"setUniforms",e=>{this.setUniformValues(e),this.providedUniforms={...this.providedUniforms,...e},this.render(performance.now())});L(this,"handleDocumentVisibilityChange",()=>{this.setCurrentSpeed(document.hidden?0:this.speed)});L(this,"dispose",()=>{this.hasBeenDisposed=!0,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.gl&&this.program&&(this.textures.forEach(e=>{this.gl.deleteTexture(e)}),this.textures.clear(),this.gl.deleteProgram(this.program),this.program=null,this.gl.bindBuffer(this.gl.ARRAY_BUFFER,null),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,null),this.gl.bindRenderbuffer(this.gl.RENDERBUFFER,null),this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null),this.gl.getError()),this.resizeObserver&&(this.resizeObserver.disconnect(),this.resizeObserver=null),visualViewport?.removeEventListener("resize",this.handleVisualViewportChange),document.removeEventListener("visibilitychange",this.handleDocumentVisibilityChange),this.uniformLocations={},this.canvasElement.remove(),delete this.parentElement.paperShaderMount});if(e instanceof HTMLElement)this.parentElement=e;else throw new Error("Paper Shaders: parent element must be an HTMLElement");if(!document.querySelector("style[data-paper-shader]")){const _=document.createElement("style");_.innerHTML=fn,_.setAttribute("data-paper-shader",""),document.head.prepend(_)}const c=document.createElement("canvas");this.canvasElement=c,this.parentElement.prepend(c),this.fragmentShader=t,this.providedUniforms=o,this.mipmaps=m,this.currentFrame=i,this.minPixelRatio=a,this.maxPixelCount=u;const p=c.getContext("webgl2",n);if(!p)throw new Error("Paper Shaders: WebGL is not supported in this browser");this.gl=p,this.initProgram(),this.setupPositionAttribute(),this.setupUniforms(),this.setUniformValues(this.providedUniforms),this.setupResizeObserver(),visualViewport?.addEventListener("resize",this.handleVisualViewportChange),this.setSpeed(s),this.parentElement.setAttribute("data-paper-shader",""),this.parentElement.paperShaderMount=this,document.addEventListener("visibilitychange",this.handleDocumentVisibilityChange)}};function fo(e,t,o){const n=e.createShader(t);return n?(e.shaderSource(n,o),e.compileShader(n),e.getShaderParameter(n,e.COMPILE_STATUS)?n:(console.error("An error occurred compiling the shaders: "+e.getShaderInfoLog(n)),e.deleteShader(n),null)):null}function un(e,t,o){const n=e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT),s=n?n.precision:null;s&&s<23&&(t=t.replace(/precision\s+(lowp|mediump)\s+float;/g,"precision highp float;"),o=o.replace(/precision\s+(lowp|mediump)\s+float/g,"precision highp float").replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g,"$1 highp $3"));const i=fo(e,e.VERTEX_SHADER,t),a=fo(e,e.FRAGMENT_SHADER,o);if(!i||!a)return null;const u=e.createProgram();return u?(e.attachShader(u,i),e.attachShader(u,a),e.linkProgram(u),e.getProgramParameter(u,e.LINK_STATUS)?(e.detachShader(u,i),e.detachShader(u,a),e.deleteShader(i),e.deleteShader(a),u):(console.error("Unable to initialize the shader program: "+e.getProgramInfoLog(u)),e.deleteProgram(u),e.deleteShader(i),e.deleteShader(a),null)):null}var fn=`@layer paper-shaders {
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
}`;function dn(){const e=navigator.userAgent.toLowerCase();return e.includes("safari")&&!e.includes("chrome")&&!e.includes("android")}function hn(){const e=visualViewport?.scale??1,t=visualViewport?.width??window.innerWidth,o=window.innerWidth-document.documentElement.clientWidth,n=e*t+o,s=outerWidth/n,i=Math.round(100*s);return i%5===0?i/100:i===33?1/3:i===67?2/3:i===133?4/3:s}var pn={fit:"contain",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},mn={fit:"none",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},Co={none:0,contain:1,cover:2},Mo=`
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
`,gn=`
  float hash11(float p) {
    p = fract(p * 0.3183099) + 0.1;
    p *= p + 19.19;
    return fract(p * p);
  }
`,ko=`
  float hash21(vec2 p) {
    p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
  }
`,xn=`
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
`,bn=`#version 300 es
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

${xn}
${Mo}
${gn}
${ko}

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
`,vn={simplex:1,warp:2,dots:3,wave:4,ripple:5,swirl:6,sphere:7},To={random:1,"2x2":2,"4x4":3,"8x8":4},yn=`#version 300 es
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


${ko}
${Mo}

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
`;function $t(e){if(Array.isArray(e))return e.length===4?e:e.length===3?[...e,1]:Ot;if(typeof e!="string")return Ot;let t,o,n,s=1;if(e.startsWith("#"))[t,o,n,s]=_n(e);else if(e.startsWith("rgb"))[t,o,n,s]=wn(e);else if(e.startsWith("hsl"))[t,o,n,s]=Cn(Sn(e));else return console.error("Unsupported color format",e),Ot;return[zt(t,0,1),zt(o,0,1),zt(n,0,1),zt(s,0,1)]}function _n(e){e=e.replace(/^#/,""),e.length===3&&(e=e.split("").map(i=>i+i).join("")),e.length===6&&(e=e+"ff");const t=parseInt(e.slice(0,2),16)/255,o=parseInt(e.slice(2,4),16)/255,n=parseInt(e.slice(4,6),16)/255,s=parseInt(e.slice(6,8),16)/255;return[t,o,n,s]}function wn(e){const t=e.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??"0")/255,parseInt(t[2]??"0")/255,parseInt(t[3]??"0")/255,t[4]===void 0?1:parseFloat(t[4])]:[0,0,0,1]}function Sn(e){const t=e.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??"0"),parseInt(t[2]??"0"),parseInt(t[3]??"0"),t[4]===void 0?1:parseFloat(t[4])]:[0,0,0,1]}function Cn(e){const[t,o,n,s]=e,i=t/360,a=o/100,u=n/100;let m,c,p;if(o===0)m=c=p=u;else{const _=(C,P,q)=>(q<0&&(q+=1),q>1&&(q-=1),q<.16666666666666666?C+(P-C)*6*q:q<.5?P:q<.6666666666666666?C+(P-C)*(.6666666666666666-q)*6:C),b=u<.5?u*(1+a):u+a-u*a,U=2*u-b;m=_(U,b,i+1/3),c=_(U,b,i),p=_(U,b,i-1/3)}return[m,c,p,s]}var zt=(e,t,o)=>Math.min(Math.max(e,t),o),Ot=[0,0,0,1];function Mn(){if(typeof window>"u"){console.warn("Paper Shaders: can’t create an image on the server");return}const e=new Image;return e.src=kn,e}var kn="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";function Tn(e){const t=x.useRef(void 0),o=x.useCallback(n=>{const s=e.map(i=>{if(i!=null){if(typeof i=="function"){const a=i,u=a(n);return typeof u=="function"?u:()=>{a(null)}}return i.current=n,()=>{i.current=null}}});return()=>{s.forEach(i=>i?.())}},e);return x.useMemo(()=>e.every(n=>n==null)?null:n=>{t.current&&(t.current(),t.current=void 0),n!=null&&(t.current=o(n))},e)}function ho(e){if(e.naturalWidth<1024&&e.naturalHeight<1024){if(e.naturalWidth<1||e.naturalHeight<1)return;const t=e.naturalWidth/e.naturalHeight;e.width=Math.round(t>1?1024*t:1024),e.height=Math.round(t>1?1024:1024/t)}}async function po(e){const t={},o=[],n=i=>{try{return i.startsWith("/")||new URL(i),!0}catch{return!1}},s=i=>{try{return i.startsWith("/")?!1:new URL(i,window.location.origin).origin!==window.location.origin}catch{return!1}};return Object.entries(e).forEach(([i,a])=>{if(typeof a=="string"){if(!a){t[i]=Mn();return}if(!n(a)){console.warn(`Uniform "${i}" has invalid URL "${a}". Skipping image loading.`);return}const u=new Promise((m,c)=>{const p=new Image;s(a)&&(p.crossOrigin="anonymous"),p.onload=()=>{ho(p),t[i]=p,m()},p.onerror=()=>{console.error(`Could not set uniforms. Failed to load image at ${a}`),c()},p.src=a});o.push(u)}else a instanceof HTMLImageElement&&ho(a),t[i]=a}),await Promise.all(o),t}var Yt=x.forwardRef(function({fragmentShader:t,uniforms:o,webGlContextAttributes:n,speed:s=0,frame:i=0,width:a,height:u,minPixelRatio:m,maxPixelCount:c,mipmaps:p,style:_,...b},U){const[C,P]=x.useState(!1),q=x.useRef(null),Y=x.useRef(null),N=x.useRef(n);x.useEffect(()=>((async()=>{const W=await po(o);q.current&&!Y.current&&(Y.current=new cn(q.current,t,W,N.current,s,i,m,c,p),P(!0))})(),()=>{Y.current?.dispose(),Y.current=null}),[t]),x.useEffect(()=>{let K=!1;return(async()=>{const Q=await po(o);K||Y.current?.setUniforms(Q)})(),()=>{K=!0}},[o,C]),x.useEffect(()=>{Y.current?.setSpeed(s)},[s,C]),x.useEffect(()=>{Y.current?.setMaxPixelCount(c)},[c,C]),x.useEffect(()=>{Y.current?.setMinPixelRatio(m)},[m,C]),x.useEffect(()=>{Y.current?.setFrame(i)},[i,C]);const M=Tn([q,U]);return ve.jsx("div",{ref:M,style:a!==void 0||u!==void 0?{width:typeof a=="string"&&isNaN(+a)===!1?+a:a,height:typeof u=="string"&&isNaN(+u)===!1?+u:u,..._}:_,...b})});Yt.displayName="ShaderMount";function Rn(e,t){for(const o in e){if(o==="colors"){const n=Array.isArray(e.colors),s=Array.isArray(t.colors);if(!n||!s){if(Object.is(e.colors,t.colors)===!1)return!1;continue}if(e.colors?.length!==t.colors?.length||!e.colors?.every((i,a)=>i===t.colors?.[a]))return!1;continue}if(Object.is(e[o],t[o])===!1)return!1}return!0}var Ue={name:"Default",params:{...mn,speed:1,frame:0,scale:.6,colorBack:"#000000",colorFront:"#00b2ff",shape:"sphere",type:"4x4",size:2}},Ro=x.memo(function({speed:t=Ue.params.speed,frame:o=Ue.params.frame,colorBack:n=Ue.params.colorBack,colorFront:s=Ue.params.colorFront,shape:i=Ue.params.shape,type:a=Ue.params.type,pxSize:u,size:m=u===void 0?Ue.params.size:u,fit:c=Ue.params.fit,scale:p=Ue.params.scale,rotation:_=Ue.params.rotation,originX:b=Ue.params.originX,originY:U=Ue.params.originY,offsetX:C=Ue.params.offsetX,offsetY:P=Ue.params.offsetY,worldWidth:q=Ue.params.worldWidth,worldHeight:Y=Ue.params.worldHeight,...N}){const M={u_colorBack:$t(n),u_colorFront:$t(s),u_shape:vn[i],u_type:To[a],u_pxSize:m,u_fit:Co[c],u_scale:p,u_rotation:_,u_offsetX:C,u_offsetY:P,u_originX:b,u_originY:U,u_worldWidth:q,u_worldHeight:Y};return ve.jsx(Yt,{...N,speed:t,frame:o,fragmentShader:bn,uniforms:M})}),we={name:"Default",params:{...pn,fit:"cover",speed:0,frame:0,colorFront:"#94ffaf",colorBack:"#000c38",colorHighlight:"#eaff94",type:"8x8",size:2,colorSteps:2,originalColors:!1,inverted:!1}},En=x.memo(function({speed:t=we.params.speed,frame:o=we.params.frame,colorFront:n=we.params.colorFront,colorBack:s=we.params.colorBack,colorHighlight:i=we.params.colorHighlight,image:a="",type:u=we.params.type,colorSteps:m=we.params.colorSteps,originalColors:c=we.params.originalColors,inverted:p=we.params.inverted,pxSize:_,size:b=_===void 0?we.params.size:_,fit:U=we.params.fit,scale:C=we.params.scale,rotation:P=we.params.rotation,originX:q=we.params.originX,originY:Y=we.params.originY,offsetX:N=we.params.offsetX,offsetY:M=we.params.offsetY,worldWidth:K=we.params.worldWidth,worldHeight:W=we.params.worldHeight,...Q}){const ce={u_image:a,u_colorFront:$t(n),u_colorBack:$t(s),u_colorHighlight:$t(i),u_type:To[u],u_pxSize:b,u_colorSteps:m,u_originalColors:c,u_inverted:p,u_fit:Co[U],u_rotation:P,u_scale:C,u_offsetX:N,u_offsetY:M,u_originX:q,u_originY:Y,u_worldWidth:K,u_worldHeight:W};return ve.jsx(Yt,{...Q,speed:t,frame:o,fragmentShader:yn,uniforms:ce})},Rn),ze=741,gt={aspect:741/425,cornerRadius:25/ze,notchRadius:21/ze,perforation:562/ze},Ie={padding:57/ze,labelTop:58/ze,labelSize:19.72/ze,labelLead:28/ze,labelTracking:.016,nameTop:185/ze,nameSize:64.79/ze,nameLead:65/ze,nameTracking:-.01,footerTop:348/ze,footerSize:19.72/ze,footerTracking:.016,stubSize:67.61/ze,stubTracking:0,stubOpacity:.88,watermarkSize:144/ze,watermarkOpacity:.6,watermarkColor:"#ffdcbe",inkColor:"#5a3520"},Tt={engine:"generative",colorBack:"#ef671c",colorFront:"#ffc691",colorHighlight:"#fe9046",shape:"warp",type:"random",size:.5,colorSteps:4,originalColors:!0,scale:1,rotation:0,offsetX:0,offsetY:0,speed:.4},Rt={centreX:.62,centreY:.3,radius:.58,midStop:.45,colorLight:"#ffc691",colorMid:"#fe9046",colorDark:"#ef671c"};function Eo(e,t,o=gt){const n=o.cornerRadius*e,s=o.notchRadius*e,i=o.perforation*e;return[`M ${n} 0`,`L ${i-s} 0`,`A ${s} ${s} 0 0 0 ${i+s} 0`,`L ${e-n} 0`,`A ${n} ${n} 0 0 0 ${e} ${n}`,`L ${e} ${t-n}`,`A ${n} ${n} 0 0 0 ${e-n} ${t}`,`L ${i+s} ${t}`,`A ${s} ${s} 0 0 0 ${i-s} ${t}`,`L ${n} ${t}`,`A ${n} ${n} 0 0 0 0 ${t-n}`,`L 0 ${n}`,`A ${n} ${n} 0 0 0 ${n} 0`,"Z"].join(" ")}function $n(e,t=3){const o=e.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=[];for(const s of o.split(" "))n.length<t?n.push(s):n[n.length-1]=`${n[n.length-1]} ${s}`;return n}function An(e,t){if(e.length===0)return 1;const{availableWidth:o,availableHeight:n,fontSize:s,lineHeight:i,tracking:a}=t;if(s<=0||o<=0)return 1;const u=Math.max(...e.map(p=>p.length)),m=(.6+a)*s,c=e.length*i;return Math.max(.05,Math.min(1,m>0?o/(u*m):1,c>0&&n>0?n/c:1))}var mo="(prefers-reduced-motion: reduce)";function $o(){return x.useSyncExternalStore(e=>{const t=window.matchMedia(mo);return t.addEventListener("change",e),()=>t.removeEventListener("change",e)},()=>window.matchMedia(mo).matches,()=>!1)}function Fn(e){const[t,o]=x.useState({x:0,y:0}),n=$o(),s=e>0&&!n;return x.useEffect(()=>{if(!s)return;let i=0,a=0;const u=m=>{a||(a=m);const c=(m-a)/1e3*e;o({x:.06*Math.sin(.37*c),y:.045*Math.cos(.23*c)}),i=requestAnimationFrame(u)};return i=requestAnimationFrame(u),()=>cancelAnimationFrame(i)},[s,e]),s?t:{x:0,y:0}}function Bn(e,t){if(typeof document>"u")return"";const o=512,n=Math.max(1,Math.round(o/t)),s=document.createElement("canvas");s.width=o,s.height=n;const i=s.getContext("2d");if(!i)return"";i.fillStyle=e.colorDark,i.fillRect(0,0,o,n);const a=i.createRadialGradient(o*e.centreX,n*e.centreY,0,o*e.centreX,n*e.centreY,Math.max(1,o*e.radius));return a.addColorStop(0,e.colorLight),a.addColorStop(Math.min(.99,Math.max(.01,e.midStop)),e.colorMid),a.addColorStop(1,e.colorDark),i.fillStyle=a,i.fillRect(0,0,o,n),s.toDataURL("image/png")}function go({name:e,presenter:t,event:o,venue:n,dates:s,stubText:i,watermark:a,width:u=ze,geometry:m=gt,layout:c=Ie,texture:p=Tt,gradient:_=Rt,className:b}){const U=u/m.aspect,C=m.perforation*u,P=$o(),q=Fn(p.engine==="image"?p.speed:0),Y=$n(e),N=An(Y,{availableWidth:C-c.padding*u-.03*u,availableHeight:c.footerTop*u-c.nameTop*u-.02*u,fontSize:c.nameSize*u,lineHeight:c.nameLead*u,tracking:c.nameTracking}),M=x.useMemo(()=>p.engine==="image"?Bn(_,m.aspect):"",[p.engine,_,m.aspect]),K={position:"absolute",inset:0,width:u,height:U};return ve.jsxs("div",{className:`relative select-none ${b??""}`,style:{width:u,height:U,clipPath:`path('${Eo(u,U,m)}')`},children:[ve.jsx("div",{className:"absolute inset-0",style:{background:p.colorBack}}),p.engine==="image"&&M?ve.jsx(En,{image:M,colorBack:p.colorBack,colorFront:p.colorFront,colorHighlight:p.colorHighlight,type:p.type,size:p.size,colorSteps:p.colorSteps,originalColors:p.originalColors,scale:p.scale,rotation:p.rotation,offsetX:p.offsetX+q.x,offsetY:p.offsetY+q.y,fit:"cover",style:K}):ve.jsx(Ro,{colorBack:p.colorBack,colorFront:p.colorFront,shape:p.shape,type:p.type,size:p.size,scale:p.scale,rotation:p.rotation,offsetX:p.offsetX,offsetY:p.offsetY,speed:P?0:p.speed,style:K}),ve.jsx("div",{className:"absolute top-0 bottom-0",style:{left:C,width:Math.max(1,.0022*u),backgroundImage:`repeating-linear-gradient(to bottom, ${c.inkColor}55 0 ${.012*u}px, transparent ${.012*u}px ${.024*u}px)`}}),ve.jsx("div",{className:"pointer-events-none absolute grid place-items-center font-bold tabular-nums",style:{left:C,top:0,width:u-C,height:U,color:c.watermarkColor,opacity:c.watermarkOpacity},children:ve.jsx("span",{style:{writingMode:"vertical-rl",fontSize:c.watermarkSize*u,lineHeight:1,letterSpacing:"-0.04em"},children:a})}),ve.jsxs("div",{className:"absolute inset-0",style:{color:c.inkColor},children:[ve.jsxs("div",{className:"absolute whitespace-pre uppercase",style:{left:c.padding*u,top:c.labelTop*u,fontSize:c.labelSize*u,lineHeight:`${c.labelLead*u}px`,letterSpacing:`${c.labelTracking}em`},children:[t,`
`,o]}),ve.jsx("div",{className:"absolute font-medium",style:{left:c.padding*u,top:c.nameTop*u,fontSize:c.nameSize*u*N,lineHeight:`${c.nameLead*u*N}px`,letterSpacing:`${c.nameTracking}em`},children:Y.map((W,Q)=>ve.jsx("div",{children:W},Q))}),ve.jsxs("div",{className:"absolute whitespace-nowrap uppercase",style:{left:c.padding*u,top:c.footerTop*u,fontSize:c.footerSize*u,letterSpacing:`${c.footerTracking}em`},children:[n," · ",s]}),ve.jsx("div",{className:"absolute grid place-items-center font-medium whitespace-nowrap uppercase",style:{left:C,top:0,width:u-C,height:U,fontSize:c.stubSize*u,letterSpacing:`${c.stubTracking}em`,opacity:c.stubOpacity},children:ve.jsx("span",{style:{writingMode:"vertical-rl"},children:i})})]})]})}function Un({children:e,clipPath:t,maxTilt:o=9,scale:n=1.02,glare:s=.16,className:i}){const a=x.useRef(null),u=x.useRef(null),[m,c]=x.useState(!1),p=x.useCallback(b=>{const U=a.current;if(!U)return;const C=U.getBoundingClientRect(),P=(b.clientX-C.left)/C.width-.5,q=(b.clientY-C.top)/C.height-.5;U.style.transform=`perspective(1200px) rotateX(${-(q*2)*o}deg) rotateY(${P*2*o}deg) scale(${n})`,u.current&&(u.current.style.background=`radial-gradient(38% 55% at ${(P+.5)*100}% ${(q+.5)*100}%, rgba(255,255,255,${s}) 0%, rgba(255,255,255,0) 70%)`)},[o,n,s]),_=x.useCallback(()=>{c(!1),a.current&&(a.current.style.transform="perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)"),u.current&&(u.current.style.background="transparent")},[]);return ve.jsxs("div",{ref:a,onPointerEnter:()=>c(!0),onPointerMove:p,onPointerLeave:_,className:`relative w-fit will-change-transform ${i??""}`,style:{transition:m?"none":"transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",transform:"perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)",transformStyle:"preserve-3d"},children:[e,s>0&&ve.jsx("div",{ref:u,"aria-hidden":!0,className:"pointer-events-none absolute inset-0",style:{clipPath:t,transition:m?"none":"background 420ms ease-out"}})]})}function zn({tilt:e,...t}){const o=t.width??ze,n=t.geometry??gt;return e===!1?ve.jsx(go,{...t}):ve.jsx(Un,{clipPath:`path('${Eo(o,o/n.aspect,n)}')`,...e,children:ve.jsx(go,{...t})})}const Vn='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Helvetica Neue", Arial, sans-serif',ne=e=>`calc(var(--bc-u, 1px) * ${e})`;function Ae(e,t){const o=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((e||"").trim());if(!o)return t;let n=o[1];n.length===3&&(n=n[0]+n[0]+n[1]+n[1]+n[2]+n[2]);const s=parseInt(n,16);return[(s>>16&255)/255,(s>>8&255)/255,(s&255)/255]}const Te=(e,t)=>`rgba(${Math.round(e[0]*255)}, ${Math.round(e[1]*255)}, ${Math.round(e[2]*255)}, ${t})`,_t=(e,t,o)=>Math.min(o,Math.max(t,e)),kt=(e,t,o)=>{const n=_t((o-e)/(t-e),0,1);return n*n*(3-2*n)},Nn="attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }",In=`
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
}`;function Ln({children:e,after:t,label:o="Hold to burn",holdMs:n=1600,burnMs:s=4e3,restoreMs:i=2400,burned:a,defaultBurned:u=!1,onBurnedChange:m,onConfirm:c,onCancel:p,onAfterAction:_,colors:b=["#6e0f14","#ee4136","#ff9a2e","#fffaf2"],glow:U="#5a3df2",background:C="#ffffff",afterBackground:P="#050507",font:q=Vn,disabled:Y=!1,demo:N=!1,className:M,style:K}){const W=x.useRef(null),Q=x.useRef(null),ce=x.useRef(null),ue=x.useRef(null),be=x.useRef(null),z=x.useRef(null),O=a!==void 0?a:u,[G,he]=x.useState(O?"after":"before"),[l,w]=x.useState(!1),[y,Z]=x.useState(!1),[X,R]=x.useState(""),xe=x.useId(),fe=x.useRef({phase:O?"burned":"idle",c:0,p:O?1:0,hold:!1,demoHold:!1,demoT:0,since:1e9,ox:0,oy:0,w:0,h:0,t0:0,last:0,raf:0,lastTouch:-1e9,seed:3.7}),ee=x.useRef({holdMs:n,burnMs:s,restoreMs:i,onBurnedChange:m,onConfirm:c,onCancel:p,colors:b,glow:U,background:C,afterBackground:P,demo:N,disabled:Y,controlled:a!==void 0});ee.current={holdMs:n,burnMs:s,restoreMs:i,onBurnedChange:m,onConfirm:c,onCancel:p,colors:b,glow:U,background:C,afterBackground:P,demo:N,disabled:Y,controlled:a!==void 0};const pe=x.useRef({kick(){},burn(){},restore(){}});x.useEffect(()=>{if(typeof window>"u"||!window.matchMedia)return;const I=window.matchMedia("(prefers-reduced-motion: reduce)"),J=()=>w(I.matches);return J(),I.addEventListener?.("change",J),()=>I.removeEventListener?.("change",J)},[]),x.useEffect(()=>{const I=W.current,J=ue.current;if(!I)return;const d=fe.current;let Ze=!1,Qe=!0,je=!1,B=null,Re=null,te={},se=1;if(J&&!l){try{if(window.__burnConfirm2d||(B=J.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,powerPreference:"low-power"})),B){const g=(V,S)=>{const D=B.createShader(V);return B.shaderSource(D,S),B.compileShader(D),D},h=B.createProgram();if(B.attachShader(h,g(B.VERTEX_SHADER,Nn)),B.attachShader(h,g(B.FRAGMENT_SHADER,In)),B.linkProgram(h),!B.getProgramParameter(h,B.LINK_STATUS))B=null;else{B.useProgram(h);const V=B.createBuffer();B.bindBuffer(B.ARRAY_BUFFER,V),B.bufferData(B.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),B.STATIC_DRAW);const S=B.getAttribLocation(h,"p");B.enableVertexAttribArray(S),B.vertexAttribPointer(S,2,B.FLOAT,!1,0,0);for(const D of["u_res","u_org","u_s","u_t","u_r","u_heat","u_mode","u_fl","u_smoke","u_stars","u_seed","u_c0","u_c1","u_c2","u_c3","u_glow","u_dark","u_paper"])te[D]=B.getUniformLocation(h,D)}}}catch{B=null}if(!B)try{Re=J.getContext("2d")}catch{Re=null}Z(!B&&!Re)}else Z(!0);const Se=!!(B||Re),Ye=g=>{g.preventDefault(),je=!0},Ce=()=>{je=!1,pe.current.kick()};J?.addEventListener("webglcontextlost",Ye),J?.addEventListener("webglcontextrestored",Ce);const Be=()=>{const g=I.getBoundingClientRect();d.w=g.width,d.h=g.height;const h=_t(Math.min(g.width,g.height)/600,1,1.6);I.style.setProperty("--bc-u",`${h}px`);const V=be.current;if(V){const S=V.getBoundingClientRect();S.width&&(d.ox=S.left-g.left+S.width/2,d.oy=S.top-g.top+S.height/2)}else d.ox=g.width/2,d.oy=g.height*.56;if(J&&Se){se=Math.min(window.devicePixelRatio||1,2);const S=Math.sqrt(22e5/Math.max(1,g.width*g.height));se=Math.max(.75,Math.min(se,S));const D=Math.max(1,Math.round(g.width*se)),F=Math.max(1,Math.round(g.height*se));(J.width!==D||J.height!==F)&&(J.width=D,J.height=F)}};Be();const Me=typeof ResizeObserver<"u"?new ResizeObserver(()=>{Be(),pe.current.kick()}):null;Me?.observe(I);const De=g=>{let h=0;for(const[D,F]of[[0,0],[d.w,0],[0,d.h],[d.w,d.h]])h=Math.max(h,Math.hypot((D-d.ox)/g*.86,(F-d.oy)/g));const V=h*1.12+.05,S=d.p;return d.phase==="burning"?V*(.11*(1-Math.pow(1-Math.min(1,S/.12),2))+.6*S+.29*Math.pow(S,8)):d.phase==="restoring"?V*(.65*S+.35*Math.pow(S,10)):d.phase==="burned"?V:0},Ve=g=>{const h=ee.current,V=Ae(h.colors[0],[.43,.06,.08]),S=Ae(h.colors[1],[.93,.25,.21]),D=Ae(h.colors[2],[1,.6,.18]),F=Ae(h.glow,[.35,.24,.95]),le=z.current,Ee=be.current,E=ce.current,ke=Q.current,v=d.phase==="idle"?_t(1-d.since/950,0,1):0;if(le&&Ee){const r=d.phase==="idle"?Math.max(d.c,0):1,$=v>0?0:(1-r)*100;le.style.clipPath=`inset(0 ${$.toFixed(2)}% 0 0)`,le.style.opacity=v>0?String(Math.min(1,v*1.6)):r>.001?"1":"0";const H=v>0?1:r;le.style.background=v>0?`linear-gradient(90deg, ${Te(S,1)}, ${Te(D,1)} 60%, ${Te([1,.84,.35],1)})`:`linear-gradient(90deg, ${Te(V,1)} 0%, ${Te(S,1)} ${(H*52).toFixed(1)}%, ${Te(D,1)} ${(H*93).toFixed(1)}%, ${Te([1,.84,.35],1)} ${(H*99.5).toFixed(1)}%)`;const j=d.phase==="idle"?Math.max(kt(.3,1,d.c),v*.8):0;Ee.style.boxShadow=j>.01?`0 0 ${(4+16*j).toFixed(1)}px ${Te(D,.55*j)}, 0 0 ${(10+30*j).toFixed(1)}px ${Te(F,.35*j)}`:"none";const oe=d.hold||d.demoHold?1:0,ye=l?0:d.c*d.c*.9*oe,_e=Math.sin(g*.09)*ye,ge=Math.cos(g*.13)*ye;Ee.style.transform=`translate(${_e.toFixed(2)}px, ${ge.toFixed(2)}px) scale(${(1-.035*oe).toFixed(3)})`}if(E&&ke){const r=Math.max(1,Math.min(d.w,d.h));if(l||!Se){const $=d.phase==="burned"||d.phase==="burning"?1:0;E.style.opacity=String($),E.style.visibility="visible",E.style.background=h.afterBackground,E.style.webkitMaskImage=E.style.maskImage="none",ke.style.visibility="visible"}else if(E.style.opacity="1",E.style.background="transparent",d.phase==="idle")E.style.visibility="hidden",ke.style.visibility="visible";else if(d.phase==="burned")E.style.visibility="visible",E.style.webkitMaskImage=E.style.maskImage="none",ke.style.visibility="hidden";else{const $=De(r)*r,H=`radial-gradient(ellipse ${($/.86*.78).toFixed(1)}px ${($*.76).toFixed(1)}px at ${d.ox.toFixed(1)}px ${d.oy.toFixed(1)}px, #000 84%, transparent 100%)`;E.style.visibility="visible",ke.style.visibility="visible",E.style.webkitMaskImage=E.style.maskImage=H}}},Je=g=>{if(!J||!Se||je)return;const h=ee.current,V=Math.max(1,Math.min(d.w,d.h)),S=De(V),D=d.phase==="idle"?Math.max(kt(.6,1,d.c),Math.pow(_t(1-d.since/700,0,1),2)*.55):1,F=d.phase==="restoring"?kt(.05,.6,1-d.p):d.phase==="idle"?Math.pow(_t(1-d.since/2600,0,1),1.5):0,le=d.phase==="burning"?1-kt(.86,1,d.p):d.phase==="restoring"?kt(0,.08,1-d.p):0,Ee=d.phase==="idle"&&D<=0&&F<=0;if(B){if(B.viewport(0,0,J.width,J.height),Ee){d.t0=g,B.clearColor(0,0,0,0),B.clear(B.COLOR_BUFFER_BIT);return}const E=(ke,v)=>B.uniform3f(te[ke],v[0],v[1],v[2]);B.uniform2f(te.u_res,J.width,J.height),B.uniform2f(te.u_org,d.ox*se,d.oy*se),B.uniform1f(te.u_s,V*se),B.uniform1f(te.u_t,(g-d.t0)%6e5/1e3+4),B.uniform1f(te.u_r,S),B.uniform1f(te.u_heat,D),B.uniform1f(te.u_mode,d.phase==="restoring"?1:0),B.uniform1f(te.u_fl,le),B.uniform1f(te.u_smoke,F),B.uniform1f(te.u_stars,d.phase==="burned"?.35:1),B.uniform1f(te.u_seed,d.seed),E("u_c0",Ae(h.colors[0],[.43,.06,.08])),E("u_c1",Ae(h.colors[1],[.93,.25,.21])),E("u_c2",Ae(h.colors[2],[1,.6,.18])),E("u_c3",Ae(h.colors[3],[1,.96,.92])),E("u_glow",Ae(h.glow,[.35,.24,.95])),E("u_dark",Ae(h.afterBackground,[.02,.02,.03])),E("u_paper",Ae(h.background,[1,1,1])),B.drawArrays(B.TRIANGLE_STRIP,0,4)}else if(Re){const E=Re;if(E.setTransform(se,0,0,se,0,0),E.clearRect(0,0,d.w,d.h),Ee)return;const ke=S*V,v=j=>1+.1*Math.sin(j*3+d.seed)+.055*Math.sin(j*5+1.3+g*5e-4)+.03*Math.sin(j*9+2.1-g*8e-4),r=j=>{E.beginPath();for(let oe=0;oe<=200;oe++){const ye=oe/200*Math.PI*2,_e=ke*v(ye)*j,ge=d.ox+Math.cos(ye)*_e/.86,$e=d.oy+Math.sin(ye)*_e;oe?E.lineTo(ge,$e):E.moveTo(ge,$e)}E.closePath()};if(ke<2){const j=10+60*D,oe=E.createRadialGradient(d.ox,d.oy,0,d.ox,d.oy,j);oe.addColorStop(0,Te(Ae(h.colors[3],[1,.96,.92]),D)),oe.addColorStop(.6,Te(Ae(h.colors[2],[1,.6,.18]),.35*D)),oe.addColorStop(1,Te(Ae(h.colors[2],[1,.6,.18]),0)),E.fillStyle=oe,E.fillRect(d.ox-j,d.oy-j,j*2,j*2);return}E.lineJoin="round";const $=Ae(h.colors[3],[1,.98,.95]),H=Ae(h.glow,[.35,.24,.95]);r(1),E.shadowColor=Te($,1),E.shadowBlur=34,E.fillStyle=Te($,1),E.fill(),E.fill(),E.shadowBlur=0,r(.985),E.fillStyle=h.afterBackground,E.fill(),E.save(),r(.985),E.clip(),r(.985),E.shadowColor=Te(H,1),E.shadowBlur=30,E.strokeStyle=Te(H,.9),E.lineWidth=10,E.stroke(),E.shadowColor=Te(Ae(h.colors[1],[.93,.25,.21]),1),E.shadowBlur=10,E.strokeStyle=Te($,1),E.lineWidth=4,E.stroke(),E.restore(),E.shadowBlur=0}},Oe=g=>{d.phase=g,he(g==="idle"?"before":g==="burned"?"after":"moving")},xt=()=>{Be(),d.c=1,d.p=0,d.hold=!1,d.demoHold=!1,d.demoT=0,Oe("burning")},lt=()=>{Be(),d.phase==="burned"&&(d.p=1),d.demoT=0,Oe("restoring")},bt=g=>{const h=ee.current,V=h.demo&&!l&&d.last-d.lastTouch>3e3;V||(d.demoHold=!1);let S=g,D=0;for(d.since+=g;S>0&&D++<8;)if(d.phase==="idle")if(d.hold||d.demoHold){const F=(1-d.c)*h.holdMs;if(S>=F){S-=F;const le=d.hold;xt(),le&&(h.onConfirm?.(),h.onBurnedChange?.(!0));continue}d.c+=S/h.holdMs,S=0}else if(V&&d.c<=0){const F=2700-d.demoT;if(S>=F){S-=F,d.demoT=0,Be(),d.demoHold=!0;continue}d.demoT+=S,S=0}else d.c=Math.max(0,d.c-S/420),S=0;else if(d.phase==="burning"){const F=l||!Se?260:h.burnMs,le=(1-d.p)*F;if(S>=le){S-=le,d.p=1,Oe("burned");continue}d.p+=S/F,S=0}else if(d.phase==="burned"){if(V){const F=900-d.demoT;if(S>=F){S-=F,lt();continue}d.demoT+=S}S=0}else{const F=l||!Se?260:h.restoreMs,le=d.p*F;if(S>=le){S-=le,d.p=0,d.c=0,d.since=l||!Se?1e9:S,d.demoT=0,Oe("idle");continue}d.p-=S/F,S=0}},vt=()=>{const g=ee.current;return d.phase==="burning"||d.phase==="restoring"?!0:d.phase==="burned"?Se||g.demo:d.hold||d.demoHold||d.c>0||d.since<2700||g.demo&&!l},ct=g=>{if(d.raf=0,Ze)return;const h=d.last?_t(g-d.last,0,100):0;d.last=g,bt(h),Ve(g),Je(g),Qe&&!document.hidden&&vt()?d.raf=requestAnimationFrame(ct):d.last=0},Ge=()=>{!d.raf&&!Ze&&(d.raf=requestAnimationFrame(ct))};pe.current={kick:Ge,burn:()=>{if(d.phase==="idle"||d.phase==="restoring"){const g=d.phase==="restoring"?d.p:0;xt(),d.p=g,Ge()}},restore:()=>{(d.phase==="burned"||d.phase==="burning")&&(lt(),Ge())}};const nt=typeof IntersectionObserver<"u"?new IntersectionObserver(g=>{Qe=g[0]?.isIntersecting??!0,Qe&&Ge()}):null;nt?.observe(I);const rt=()=>{document.hidden||Ge()};return document.addEventListener("visibilitychange",rt),Ve(0),Je(0),Ge(),()=>{Ze=!0,d.raf&&cancelAnimationFrame(d.raf),d.raf=0,d.last=0,Me?.disconnect(),nt?.disconnect(),document.removeEventListener("visibilitychange",rt),J?.removeEventListener("webglcontextlost",Ye),J?.removeEventListener("webglcontextrestored",Ce)}},[l]),x.useEffect(()=>{a!==void 0&&(a?pe.current.burn():pe.current.restore())},[a]),x.useEffect(()=>{pe.current.kick()},[N,b,U,C,P]),x.useEffect(()=>{const I=Q.current,J=ce.current;I&&(G==="before"?I.removeAttribute("inert"):I.setAttribute("inert","")),J&&(G==="after"?J.removeAttribute("inert"):J.setAttribute("inert",""))},[G]);const re=()=>{fe.current.lastTouch=fe.current.last||performance.now(),fe.current.demoHold=!1},qe=()=>{if(Y)return;const I=fe.current;re(),I.phase==="idle"&&(I.hold=!0,pe.current.kick())},Fe=()=>{const I=fe.current;I.hold&&(I.hold=!1,I.phase==="idle"&&I.c>.02&&I.c<1&&p?.(),pe.current.kick())},me=()=>{re(),a===void 0&&pe.current.restore(),m?.(!1)},Xe="#6f6f76",A=T(st,{children:[f("div",{style:{fontSize:ne(11),lineHeight:1.3,color:Xe,letterSpacing:"0.01em"},children:"Project, Harbor Notes"}),f("div",{role:"heading","aria-level":2,style:{fontSize:ne(24),lineHeight:1.2,fontWeight:650,color:"#111113",letterSpacing:"-0.02em",marginTop:ne(7)},children:"Burn this project?"}),f("div",{style:{fontSize:ne(12),lineHeight:1.35,color:Xe,marginTop:ne(7)},children:"Every page, draft and share link goes up in smoke."})]}),ie=T("form",{onSubmit:I=>{I.preventDefault(),_?.(X)},style:{display:"flex",flexDirection:"column",alignItems:"center",width:ne(240),maxWidth:"100%",margin:0},children:[f("div",{role:"heading","aria-level":2,style:{fontSize:ne(26),lineHeight:1.2,fontWeight:600,color:"#ffffff",letterSpacing:"-0.02em"},children:"All clear"}),f("div",{style:{fontSize:ne(12),lineHeight:1.35,color:"#8e8e96",marginTop:ne(6)},children:"Nothing left but ash."}),f("input",{className:"ls-bc-field",value:X,onChange:I=>R(I.target.value),placeholder:"Name the next one","aria-label":"Name of the next project",style:{marginTop:ne(22),width:"100%",height:ne(31),boxSizing:"border-box",borderRadius:ne(10),border:"1px solid #232327",background:"#19191c",color:"#f2f2f4",font:"inherit",fontSize:ne(12),textAlign:"center",padding:`0 ${ne(12)}`}}),f("button",{type:"submit",className:"ls-bc-go",style:{marginTop:ne(8),width:"100%",height:ne(33),borderRadius:ne(999),border:0,background:"#ffffff",color:"#111113",font:"inherit",fontSize:ne(11.5),fontWeight:600,cursor:"pointer"},children:"Start fresh"}),f("button",{type:"button",className:"ls-bc-link",onClick:me,style:{marginTop:ne(14),border:0,background:"transparent",color:"#8e8e96",font:"inherit",fontSize:ne(11),cursor:"pointer",padding:`${ne(4)} ${ne(8)}`,borderRadius:ne(6)},children:"Undo and restore"})]}),k={position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center",padding:ne(20),boxSizing:"border-box"};return T("div",{ref:W,className:M,onPointerDown:re,onKeyDown:re,style:{position:"relative",width:"100%",height:"100%",minHeight:360,overflow:"hidden",background:C,fontFamily:q,WebkitFontSmoothing:"antialiased",isolation:"isolate",...K},children:[f("style",{children:`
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
      `}),T("div",{ref:Q,style:{...k,zIndex:1,background:C},children:[e??A,T("button",{ref:be,type:"button",className:"ls-bc-hold",disabled:Y,"aria-describedby":xe,onPointerDown:I=>{if(I.button===0){try{I.currentTarget.setPointerCapture(I.pointerId)}catch{}qe()}},onPointerUp:Fe,onPointerCancel:Fe,onLostPointerCapture:Fe,onContextMenu:I=>I.preventDefault(),onKeyDown:I=>{(I.key===" "||I.key==="Enter")&&!I.repeat?(I.preventDefault(),qe()):(I.key===" "||I.key==="Enter")&&I.preventDefault()},onKeyUp:I=>{(I.key===" "||I.key==="Enter")&&Fe()},onBlur:Fe,style:{position:"relative",marginTop:ne(18),minWidth:ne(126),height:ne(33),padding:`0 ${ne(22)}`,borderRadius:ne(999),border:0,background:"#18181b",color:"#ffffff",font:"inherit",fontSize:ne(11.5),fontWeight:600,letterSpacing:"0.005em",cursor:"pointer",overflow:"hidden",flex:"none"},children:[f("span",{style:{position:"relative"},children:o}),f("span",{ref:z,"aria-hidden":"true",style:{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",color:"#2a0705",clipPath:"inset(0 100% 0 0)",opacity:0,borderRadius:"inherit"},children:o})]}),T("span",{id:xe,style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:["Press and hold for ",Math.round(n/100)/10," seconds to confirm. Release early to cancel."]})]}),f("canvas",{ref:ue,"aria-hidden":"true",style:{position:"absolute",inset:0,width:"100%",height:"100%",zIndex:2,pointerEvents:"none",display:l||y?"none":"block"}}),f("div",{ref:ce,className:l||y?"ls-bc-fade":void 0,style:{...k,zIndex:3,color:"#ffffff",pointerEvents:G==="after"?"auto":"none",visibility:O?"visible":"hidden",background:l||y?P:"transparent",opacity:(l||y)&&G==="before"?0:1},children:t??ie}),f("span",{"aria-live":"polite",style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:G==="after"?"Confirmed.":""})]})}const xo={stiffness:220,damping:24,mass:.6},Pn=2400,Dn=8,On=.78,Hn=.17,Le=(e,t,o)=>Math.min(o,Math.max(t,e)),Wn=e=>e*Math.PI/180,qn=e=>Math.atan2(Math.sin(e),Math.cos(e)),Xn=e=>{let t=e|0;return()=>{t=t+1831565813|0;let o=Math.imul(t^t>>>15,1|t);return o=o+Math.imul(o^o>>>7,61|o)^o,((o^o>>>14)>>>0)/4294967296}},de=e=>e.toFixed(2),jn=(e,t,o,n,s,i,a,u,m)=>{const c=m?t:e,p=m?e:t,_=c-o,b=i/2,U=Math.max(1,Math.round(s)),C=p-2*a,P=Math.max(2,(C-U*i)/(U+1)),q=Xn(U*7919+Math.round(p)),Y=(z,O)=>m?{x:O,y:z}:{x:z,y:O},N=(z,O)=>m?`${de(O)},${de(z)}`:`${de(z)},${de(O)}`,M=(z,O,G,he)=>`A${de(z)},${de(z)} 0 0 ${m?1-O:O} ${N(G,he)}`,K=[];for(let z=0;z<=U;z+=1){const O=a+z*(P+i),G=O+P,he=Math.max(2,Math.round(P/2.2)),l=[];for(let w=1;w<he;w+=1)l.push([_+(q()-.5)*2*u,O+P*w/he]);K.push({y0:O,y1:G,mid:(O+G)/2,pts:l,...Y(_,(O+G)/2)})}let W=`M${N(n,0)}L${N(_-a,0)}${M(a,0,_,a)}`;K.forEach((z,O)=>{z.pts.forEach(G=>{W+=`L${N(G[0],G[1])}`}),W+=`L${N(_,z.y1)}`,O<U&&(W+=M(b,0,_,z.y1+i))}),W+=`${M(a,0,_-a,p)}L${N(n,p)}${M(n,1,0,p-n)}L${N(0,n)}${M(n,1,n,0)}Z`;let Q=`M${N(_+a,0)}L${N(c-n,0)}${M(n,1,c,n)}L${N(c,p-n)}${M(n,1,c-n,p)}L${N(_+a,p)}${M(a,0,_,p-a)}`;for(let z=U;z>=0;z-=1){const O=K[z];for(let G=O.pts.length-1;G>=0;G-=1)Q+=`L${N(O.pts[G][0],O.pts[G][1])}`;Q+=`L${N(_,O.y0)}`,z>0&&(Q+=M(b,0,_,O.y0-i))}Q+=`${M(a,0,_+a,0)}Z`;const ce=[{...Y(_,a),v:a},{...Y(_,p-a),v:p-a}],ue=`M${N(_,p-a)}${M(a,0,_-a,p)}L${N(n,p)}${M(n,1,0,p-n)}L${N(0,n)}${M(n,1,n,0)}L${N(_-a,0)}${M(a,0,_,a)}`,be=`M${N(_,a)}${M(a,0,_+a,0)}L${N(c-n,0)}${M(n,1,c,n)}L${N(c,p-n)}${M(n,1,c-n,p)}L${N(_+a,p)}${M(a,0,_,p-a)}`;return{vertical:m,cross:p,body:W,stub:Q,bridges:K,ends:ce,bodyOutline:ue,stubOutline:be}};function Yn({children:e=null,stub:t=null,image:o="",imageAlt:n="",scrim:s=!0,imageRadius:i=8,orientation:a="horizontal",torn:u,defaultTorn:m=!1,onTear:c,onBridgeSnap:p,onDetach:_,keepBodyVivid:b=!1,width:U=460,height:C=250,stubSize:P=150,radius:q=16,holes:Y=12,holeSize:N=6,notch:M=3,roughness:K=0,tearAngle:W=30,stretch:Q=30,resistance:ce=.45,rotate:ue=4,tilt:be=!0,tiltMax:z=9,tiltReach:O=260,parallax:G=6,perspective:he=1e3,background:l="#1c1c1e",color:w="#f5f5f5",border:y=!0,borderColor:Z="",borderWidth:X=1,stubBackground:R="",fibreColor:xe="",bodyBackgroundLayer:fe=null,stubBackgroundLayer:ee=null,recenter:pe=!0,disabled:re=!1,ariaLabel:qe="Tear off the stub",className:Fe=""}){const me=!!Vt(),Xe=u!==void 0,[A,ie]=x.useState(m),k=Xe?!!u:A,[I,J]=x.useState(!1),[d,Ze]=x.useState(k),[Qe,je]=x.useState(1),B=x.useRef(null),Re=x.useRef(null),te=x.useRef(null),se=x.useRef(null),Se=x.useRef([]),Ye=a==="vertical",Ce=x.useMemo(()=>jn(U,C,P,q,Y,N,M,K,Ye),[U,C,P,q,Y,N,M,K,Ye]),Be=x.useRef({geo:Ce,tearAngle:W,stretch:Q,resistance:ce,height:C,notch:M,reduce:me,onTear:c,onBridgeSnap:p,onDetach:_,controlled:Xe});Be.current={geo:Ce,tearAngle:W,stretch:Q,resistance:ce,height:C,notch:M,reduce:me,onTear:c,onBridgeSnap:p,onDetach:_,controlled:Xe};const Me=x.useRef({raf:0,last:0,phase:"idle",id:null,sign:1,hinge:{x:0,y:0},hingeV:0,grab:{x:0,y:0},start:{x:0,y:0},point:{x:0,y:0},a0:0,theta:0,thetaV:0,sx:0,sy:0,vx:0,vy:0,spin:0,pvx:0,pvy:0,pt:0,fade:1,age:0,bx:0,bv:0,snapped:[],snapAt:[],span:[],detachedFired:!1}),De=no(0,xo),Ve=no(0,xo),Je=Pt`perspective(${he}px) rotate(${ue}deg) rotateX(${De}deg) rotateY(${Ve}deg)`,Oe=z>0?G/z:0,xt=Ft(Ve,v=>-v*Oe),lt=Ft(De,v=>v*Oe),bt=Pt`translate(${xt}px, ${lt}px)`,vt=Ft(Ve,v=>v*Oe*.22),ct=Ft(De,v=>-v*Oe*.22),Ge=Pt`translate(${vt}px, ${ct}px)`;x.useLayoutEffect(()=>{const v=B.current;if(!v)return;const r=()=>je(Math.min(1,v.clientWidth/U)||1);r();const $=new ResizeObserver(r);return $.observe(v),()=>$.disconnect()},[U]);const nt=v=>{const r=Me.current,$=Be.current,H=se.current,j=te.current;H&&(H.style.transform=`translate(${r.sx.toFixed(2)}px, ${r.sy.toFixed(2)}px) rotate(${(r.theta*r.sign*180/Math.PI).toFixed(3)}deg)`,H.style.opacity=r.fade.toFixed(3));const oe=$.geo.vertical;j&&(j.style.transform=`translate${oe?"Y":"X"}(${r.bx.toFixed(2)}px)`);const ye=Math.cos(r.theta*r.sign),_e=Math.sin(r.theta*r.sign),ge=oe?1.6:0,$e=oe?0:1.6;let ut=!1;return $.geo.bridges.forEach((at,Ke)=>{const et=at.x-r.hinge.x,Mt=at.y-r.hinge.y,it=r.hinge.x+et*ye-Mt*_e+r.sx,ft=r.hinge.y+et*_e+Mt*ye+r.sy,tt=at.x+(oe?0:r.bx),ot=at.y+(oe?r.bx:0),dt=it-tt,ht=ft-ot,He=Math.hypot(dt,ht),Ne=Se.current[Ke*2],Pe=Se.current[Ke*2+1];if(!Ne||!Pe)return;const Nt=r.phase!=="idle"&&!$.reduce;if(!r.snapped[Ke]){if(!Nt||He<.35){Ne.style.opacity="0",Pe.style.opacity="0";return}const Ao=Le(He/$.stretch,0,1),Zt=He*.16,Qt=(1.85-1.2*Ao).toFixed(2),Jt=(oe?Zt:0)+dt/2,eo=(oe?0:Zt)+ht/2;Ne.setAttribute("d",`M${de(tt-ge)},${de(ot-$e)}Q${de(tt-ge+Jt)},${de(ot-$e+eo)} ${de(it-ge)},${de(ft-$e)}`),Pe.setAttribute("d",`M${de(tt+ge)},${de(ot+$e)}Q${de(tt+ge+dt-Jt)},${de(ot+$e+ht-eo)} ${de(it+ge)},${de(ft+$e)}`),Ne.style.strokeWidth=Qt,Pe.style.strokeWidth=Qt,Ne.style.opacity="1",Pe.style.opacity="1",r.span[Ke]=He;return}const It=(v-r.snapAt[Ke])/1e3/Hn;if(!Nt||It>=1||!r.snapAt[Ke]){Ne.style.opacity="0",Pe.style.opacity="0";return}ut=!0;const Lt=(1-It)*(1-It),At=(r.span[Ke]||$.stretch)*.5*Lt,Gt=He>.01?dt/He:1,Kt=He>.01?ht/He:0;Ne.setAttribute("d",`M${de(tt)},${de(ot)}L${de(tt+Gt*At)},${de(ot+Kt*At)}`),Pe.setAttribute("d",`M${de(it)},${de(ft)}L${de(it-Gt*At)},${de(ft-Kt*At)}`),Ne.style.strokeWidth="0.9",Pe.style.strokeWidth="0.9",Ne.style.opacity=Lt.toFixed(2),Pe.style.opacity=Lt.toFixed(2)}),ut},rt=()=>{const v=Be.current;se.current&&(se.current.style.visibility="hidden"),v.controlled||ie(!0),v.onTear?.()},g=v=>{const r=Me.current,$=Be.current,H=Le((v-r.last)/1e3,.001,.034);r.last=v;const j=Wn($.tearAngle);if(r.phase==="held"){const _e=$.geo.bridges.length;let ge=0;for(let Ne=0;Ne<_e;Ne+=1)r.snapped[Ne]||(ge+=1);const $e=_e?ge/_e:0,ut=.92*(1-Le($.resistance,0,.95)*$e),at=Math.atan2(r.point.y-r.hinge.y,r.point.x-r.hinge.x),Ke=Le(qn(at-r.a0)*r.sign*ut,0,j+.1);r.theta+=(Ke-r.theta)*(1-Math.exp(-H/.035));const et=$.geo.vertical,Mt=Le(((et?r.point.y-r.start.y:r.point.x-r.start.x)||0)*.05,-2,4),it=Le(((et?r.point.x-r.start.x:r.point.y-r.start.y)||0)*.05,-3,3),ft=et?it:Mt,tt=et?Mt:it;r.sx+=(ft-r.sx)*(1-Math.exp(-H/.05)),r.sy+=(tt-r.sy)*(1-Math.exp(-H/.05));const ot=Math.hypot(r.sx,r.sy);let dt=0,ht=0,He=0;$.geo.bridges.forEach((Ne,Pe)=>{if(r.snapped[Pe]){He+=1;return}2*Math.abs(Ne.mid-r.hingeV)*Math.sin(r.theta/2)+ot>$.stretch||r.theta>=j?(r.snapped[Pe]=!0,r.snapAt[Pe]=v,r.bv-=560/$.geo.bridges.length,ht+=1,He+=1):dt+=1}),ht>0&&$.onBridgeSnap?.(He,$.geo.bridges.length),dt===0&&(r.phase="free",r.bv-=150,r.detachedFired||(r.detachedFired=!0,$.onDetach?.()))}else if(r.phase==="free"){const _e=Math.cos(r.theta*r.sign),ge=Math.sin(r.theta*r.sign),$e=r.grab.x-r.hinge.x,ut=r.grab.y-r.hinge.y,at=r.point.x-r.hinge.x-($e*_e-ut*ge),Ke=r.point.y-r.hinge.y-($e*ge+ut*_e);r.sx+=(at-r.sx)*(1-Math.exp(-H/.045)),r.sy+=(Ke-r.sy)*(1-Math.exp(-H/.045));const et=j*.55+Le(r.pvx*9e-4*r.sign,-.3,.3);r.theta+=(et-r.theta)*(1-Math.exp(-H/.12))}else r.phase==="drop"?(r.age+=H,r.vy+=Pn*H,r.sx+=r.vx*H,r.sy+=r.vy*H,r.theta+=r.spin*H,r.age>.16&&(r.fade=Le(1-(r.age-.16)/.42,0,1)),r.fade<=0&&(r.phase="idle",rt())):r.phase==="return"&&(r.thetaV+=(-300*r.theta-24*r.thetaV)*H,r.theta+=r.thetaV*H,r.sx+=(0-r.sx)*(1-Math.exp(-H/.07)),r.sy+=(0-r.sy)*(1-Math.exp(-H/.07)),Math.abs(r.theta)<8e-4&&Math.abs(r.thetaV)<.01&&Math.hypot(r.sx,r.sy)<.05&&(r.theta=0,r.thetaV=0,r.sx=0,r.sy=0,r.snapped=[],r.snapAt=[],r.span=[],r.phase="idle"));r.bv+=(-520*r.bx-30*r.bv)*H,r.bx+=r.bv*H;const oe=nt(v),ye=Math.abs(r.bx)>.02||Math.abs(r.bv)>.5;r.phase!=="idle"||ye||oe?r.raf=requestAnimationFrame(g):(r.bx=0,r.bv=0,nt(v),r.raf=0)},h=()=>{const v=Me.current;v.raf||(v.last=performance.now(),v.raf=requestAnimationFrame(g))},V=()=>{const v=Me.current;cancelAnimationFrame(v.raf),Object.assign(v,{raf:0,phase:"idle",id:null,theta:0,thetaV:0,sx:0,sy:0,fade:1,age:0,bx:0,bv:0}),v.snapped=[],v.snapAt=[],v.span=[],v.detachedFired=!1,se.current&&(se.current.style.visibility=""),nt(performance.now())};x.useEffect(()=>{if(k){Me.current.phase==="idle"&&se.current&&(se.current.style.visibility="hidden");return}Ze(!1),V()},[k]),x.useEffect(()=>{V()},[Ce]),x.useEffect(()=>{const v=Me.current;return()=>cancelAnimationFrame(v.raf)},[]);const S=v=>{const r=Re.current?.getBoundingClientRect();if(!r)return{x:0,y:0};const $=r.width/U||1;return{x:(v.clientX-r.left)/$,y:(v.clientY-r.top)/$}},D=()=>{const v=Me.current;cancelAnimationFrame(v.raf),v.raf=0,v.phase="idle",v.detachedFired||(v.detachedFired=!0,Be.current.onDetach?.()),Ze(!0),rt()},F=v=>{const r=Me.current;if(re||k||v.button!==0||r.id!==null||r.phase==="drop")return;try{v.currentTarget.setPointerCapture(v.pointerId)}catch{}r.phase==="return"&&r.snapped.some(Boolean)&&V();const $=S(v);if(r.id=v.pointerId,r.start=$,r.point=$,r.pt=performance.now(),r.pvx=0,r.pvy=0,r.theta<.01){const _e=(Ce.vertical?$.x:$.y)<Ce.cross/2,ge=Ce.ends[_e?1:0];r.sign=(_e?1:-1)*(Ce.vertical?-1:1),r.hinge={x:ge.x,y:ge.y},r.hingeV=ge.v,se.current&&(se.current.style.transformOrigin=`${r.hinge.x}px ${r.hinge.y}px`)}const H=Math.cos(-r.theta*r.sign),j=Math.sin(-r.theta*r.sign),oe=$.x-r.sx-r.hinge.x,ye=$.y-r.sy-r.hinge.y;r.grab={x:r.hinge.x+oe*H-ye*j,y:r.hinge.y+oe*j+ye*H},r.a0=Math.atan2(r.grab.y-r.hinge.y,r.grab.x-r.hinge.x)-r.theta*r.sign/.92,r.phase="held",r.thetaV=0,De.set(0),Ve.set(0),J(!0),Be.current.reduce||h()},le=v=>{const r=Me.current;if(r.id!==v.pointerId)return;const $=S(v),H=performance.now(),j=Math.max(.004,(H-r.pt)/1e3);r.pvx+=(($.x-r.point.x)/j-r.pvx)*.35,r.pvy+=(($.y-r.point.y)/j-r.pvy)*.35,r.pt=H,r.point=$},Ee=v=>{const r=Me.current;if(r.id===v.pointerId){r.id=null;try{v.currentTarget.hasPointerCapture(v.pointerId)&&v.currentTarget.releasePointerCapture(v.pointerId)}catch{}if(J(!1),Be.current.reduce){v.type==="pointerup"&&Math.hypot(r.point.x-r.start.x,r.point.y-r.start.y)>28?D():V();return}if(r.phase==="free"&&v.type!=="pointerup")r.phase="return";else if(r.phase==="free"){const $=performance.now()-r.pt>80;r.vx=$?0:Le(r.pvx,-1600,1600),r.vy=$?0:Le(r.pvy,-1600,1200),r.spin=Le(r.vx*.004,-6,6)+1.2*r.sign,r.age=0,r.phase="drop"}else r.phase==="held"&&(r.phase="return");h()}},E=v=>{const r=Me.current;if(v.key==="Escape"&&r.id!==null){v.stopPropagation();const $=r.id;r.id=null,v.currentTarget.hasPointerCapture($)&&v.currentTarget.releasePointerCapture($),J(!1),Be.current.reduce?V():(r.phase="return",h());return}re||k||r.id!==null||r.phase==="drop"||v.key!=="Enter"&&v.key!==" "||(v.preventDefault(),v.repeat||D())};x.useEffect(()=>{const v=()=>{De.set(0),Ve.set(0)};if(!be||me||re){v();return}const r=$=>{const H=B.current;if(!H||$.pointerType==="touch"||Me.current.id!==null)return;const j=H.getBoundingClientRect(),oe=$.clientX-j.left-j.width/2,ye=$.clientY-j.top-j.height/2,_e=Math.hypot(Math.max(0,Math.abs(oe)-j.width/2),Math.max(0,Math.abs(ye)-j.height/2)),ge=1-Le(_e/Math.max(1,O),0,1),$e=z*ge*ge*(3-2*ge);Ve.set(Le(oe/(j.width/2+O*.4),-1,1)*$e),De.set(-Le(ye/(j.height/2+O*.4),-1,1)*$e)};return window.addEventListener("pointermove",r),document.addEventListener("pointerleave",v),window.addEventListener("blur",v),()=>{window.removeEventListener("pointermove",r),document.removeEventListener("pointerleave",v),window.removeEventListener("blur",v)}},[be,me,re,z,O,De,Ve]);const ke={"--tt-w":`${U}px`,"--tt-h":`${C}px`,"--tt-stub":`${P}px`,"--tt-bg":l,"--tt-stub-bg":R||l,"--tt-fibre":xe||l,"--tt-ink":w,"--tt-edge":Z||`color-mix(in srgb, ${w} 16%, transparent)`,"--tt-edge-w":X,"--tt-parallax":`${G}px`,"--tt-body-w":`${Ye?U:U-P}px`,"--tt-body-h":`${Ye?C-P:C}px`,"--tt-inset":`${Dn}px`,"--tt-span":On,"--tt-art-radius":`${i}px`,"--tt-fit":Qe,height:`${C*Qe}px`};return T("div",{ref:B,className:`tear-ticket${Fe?` ${Fe}`:""}`,"data-used":k?"":void 0,"data-orientation":a,"data-shift":k&&pe?Ye?"y":"x":void 0,"data-instant":d?"":void 0,"data-grabbing":I?"":void 0,"data-disabled":re?"":void 0,"data-vivid":b?"":void 0,style:ke,children:[f("div",{ref:Re,className:"tear-ticket__stage",children:T(We.div,{className:"tear-ticket__plane",style:{transform:Je},children:[T("div",{ref:te,className:"tear-ticket__piece",children:[y?f("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${U} ${C}`,"aria-hidden":"true",children:f("path",{d:Ce.bodyOutline})}):null,T("div",{className:"tear-ticket__paper",style:{clipPath:`path('${Ce.body}')`},children:[fe?f("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:fe}):null,o?T("div",{className:"tear-ticket__art",children:[f(We.img,{className:"tear-ticket__image",src:o,alt:n,draggable:!1,style:me?void 0:{transform:bt}}),s?f("div",{className:"tear-ticket__scrim"}):null]}):null,f(We.div,{className:"tear-ticket__content",style:me?void 0:{transform:Ge},children:e})]})]}),f("svg",{className:"tear-ticket__fibres","aria-hidden":"true",children:Ce.bridges.map((v,r)=>T("g",{children:[f("path",{ref:$=>{Se.current[r*2]=$}}),f("path",{ref:$=>{Se.current[r*2+1]=$}})]},r))}),T("div",{ref:se,className:"tear-ticket__piece tear-ticket__piece--stub",role:"button",tabIndex:re||k?-1:0,"aria-label":qe,"aria-hidden":k||void 0,"aria-disabled":re||void 0,onPointerDown:F,onPointerMove:le,onPointerUp:Ee,onPointerCancel:Ee,onLostPointerCapture:Ee,onKeyDown:E,onDragStart:v=>v.preventDefault(),children:[y?f("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${U} ${C}`,"aria-hidden":"true",children:f("path",{d:Ce.stubOutline})}):null,T("div",{className:"tear-ticket__paper tear-ticket__paper--stub",style:{clipPath:`path('${Ce.stub}')`},children:[ee?f("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:ee}):null,f("div",{className:"tear-ticket__stub",children:t})]})]})]})}),f("span",{className:"tear-ticket__sr",role:"status",children:k?"Used":""})]})}function Gn(e,t=2){const o=e.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=o.split(" ");if(n.length<=t)return n;const s=[],i=Math.ceil(n.length/t);for(let a=0;a<n.length;a+=i)s.push(n.slice(a,a+i).join(" "));return s}function Kn(e,t,o,n,s){if(!e.length||n<=0||t<=0)return 1;const i=Math.max(...e.map(m=>m.length)),a=.61*n,u=e.length*s;return Math.max(.35,Math.min(1,a>0?t/(i*a):1,u>0&&o>0?o/u:1))}const bo=({presenter:e,event:t,title:o,footerLeft:n,footerRight:s,stubLabel:i,stubHint:a="DRAG STUB",watermark:u,width:m=660,theme:c,disabled:p=!1,torn:_,validatedStamp:b=null,onDetach:U,onTear:C,ariaLabel:P="Tear off the right ticket stub to activate reward"})=>{const q=!!Vt(),Y=x.useRef(0),N=gt.aspect,M=Math.round(m/N),K=Math.round((1-gt.perforation)*m),W=m-K,Q=Math.round(gt.cornerRadius*m),ce=Math.max(10,Math.round(gt.notchRadius*m*.88)),ue=Ie.padding*m,be=Ie.labelTop*m,z=Math.max(11,Ie.labelSize*m),O=Math.max(15,Ie.labelLead*m),G=Ie.nameTop*m*.94,he=Ie.nameSize*m*.95,l=Ie.nameLead*m*.95,w=Ie.footerTop*m,y=x.useMemo(()=>Gn(o,2),[o]),Z=x.useMemo(()=>Kn(y,W-ue*1.45,w-G-m*.025,he,l),[y,W,ue,w,G,m,he,l]),X=x.useCallback((pe,re)=>{const qe=performance.now();if(qe-Y.current<26)return;Y.current=qe;const Fe=re>0?pe/re:.5;Et.playTick(.32+Fe*.68),Et.vibrate(5)},[]),R={position:"absolute",inset:0,width:m,height:M},xe=pe=>T(st,{children:[f(Ro,{colorBack:c.colorBack,colorFront:c.colorFront,shape:c.shape,type:c.type,size:c.size,scale:c.scale,rotation:14,speed:q?0:c.speed,style:R}),f("div",{"aria-hidden":"true",className:"pointer-events-none absolute inset-0",style:{background:pe?`linear-gradient(155deg, ${c.colorFront}a8 0%, ${c.colorFront}55 50%, ${c.colorFront}96 100%)`:`linear-gradient(122deg, ${c.colorFront}9e 0%, ${c.colorFront}48 54%, ${c.colorFront}66 100%)`,boxShadow:"inset 0 1px 0 rgba(255,255,255,0.62), inset 0 -1px 0 rgba(0,0,0,0.16)"}}),!pe&&T(st,{children:[f("div",{"aria-hidden":"true",className:"pointer-events-none absolute inset-x-0 top-0 h-[30%]",style:{background:`linear-gradient(to bottom, ${c.colorFront}e6 0%, ${c.colorFront}8c 58%, transparent 100%)`}}),f("div",{"aria-hidden":"true",className:"pointer-events-none absolute inset-x-0 bottom-0 h-[27%]",style:{background:`linear-gradient(to top, ${c.colorFront}eb 0%, ${c.colorFront}99 58%, transparent 100%)`}})]})]}),fe=b?.accentColor||"#047857",ee=m<440;return f("div",{className:"w-full flex justify-center drop-shadow-[0_30px_60px_rgba(0,0,0,0.72)]",children:f(Yn,{orientation:"horizontal",width:m,height:M,stubSize:K,radius:Q,notch:ce,holes:14,holeSize:Math.max(5,Math.round(m*.0095)),roughness:.85,tearAngle:24,stretch:25,resistance:.36,rotate:0,tilt:!0,tiltMax:8,parallax:5,background:c.colorBack,stubBackground:c.colorBack,fibreColor:c.fibreColor,color:c.inkColor,border:!0,borderColor:c.borderColor,borderWidth:1.35,recenter:!0,keepBodyVivid:!0,disabled:p,torn:_,onBridgeSnap:X,onDetach:U,onTear:C,ariaLabel:P,bodyBackgroundLayer:xe(!1),stubBackgroundLayer:xe(!0),stub:T("div",{className:"relative w-full h-full flex items-center justify-center select-none overflow-hidden",style:{color:c.inkColor},children:[f("div",{"aria-hidden":"true",className:"pointer-events-none absolute left-0 top-0 bottom-0 w-4",style:{background:"linear-gradient(to right, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.34) 28%, transparent 100%)"}}),f("div",{"aria-hidden":"true",className:"pointer-events-none absolute left-[3px] top-4 bottom-4 w-px",style:{background:"linear-gradient(to bottom, transparent, rgba(255,255,255,0.78) 15%, rgba(255,255,255,0.78) 85%, transparent)"}}),f("div",{"aria-hidden":"true",className:"pointer-events-none absolute left-[1px] top-5 bottom-5 w-[2px]",style:{backgroundImage:`repeating-linear-gradient(to bottom, ${c.inkColor}72 0 7px, transparent 7px 14px)`}}),!p&&!_&&f("div",{"aria-hidden":"true",className:"tt-stub-shimmer-band pointer-events-none absolute -inset-x-8 top-0 h-[44%]",style:{background:"linear-gradient(to bottom, transparent 0%, rgba(255,255,255,0.58) 50%, transparent 100%)"}}),T("div",{className:"relative z-10 flex items-center gap-2 pl-1.5",children:[f("span",{className:"font-black uppercase whitespace-nowrap",style:{writingMode:"vertical-rl",fontSize:Math.max(16,Math.round(Ie.stubSize*m*.46)),letterSpacing:"0.06em",textShadow:"0 1px 0 rgba(255,255,255,0.55)"},children:i}),!p&&T("div",{className:"flex flex-col items-center gap-1.5",children:[f("span",{className:"font-mono font-extrabold uppercase whitespace-nowrap",style:{writingMode:"vertical-rl",fontSize:Math.max(9,Math.round(m*.015)),letterSpacing:"0.16em",color:c.secondaryInkColor},children:a}),f("svg",{"aria-hidden":"true",width:Math.max(12,Math.round(m*.022)),height:Math.max(12,Math.round(m*.022)),viewBox:"0 0 16 16",fill:"none",className:"block tt-stub-nudge shrink-0",style:{color:c.inkColor},children:f("path",{d:"M3.5 3.5L8 8L3.5 12.5M8.5 3.5L13 8L8.5 12.5",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round"})})]})]})]}),children:T("div",{className:"relative w-full h-full select-none",style:{color:c.inkColor},children:[f("div",{"aria-hidden":"true",className:"pointer-events-none absolute right-0 top-0 bottom-0 w-3",style:{background:"linear-gradient(to left, rgba(0,0,0,0.10), transparent)"}}),u&&f("div",{"aria-hidden":"true",className:"pointer-events-none absolute font-mono font-black uppercase tracking-[0.14em] tabular-nums",style:{right:Math.max(14,Math.round(ue*.85)),top:be,fontSize:Math.max(10,Math.round(m*.016)),color:c.secondaryInkColor,opacity:.72},children:u}),T("div",{className:"absolute uppercase font-extrabold tracking-[0.05em]",style:{left:ue,top:be,fontSize:z,lineHeight:`${O}px`},children:[f("div",{style:{color:c.secondaryInkColor},children:e}),f("div",{style:{textShadow:"0 1px 0 rgba(255,255,255,0.45)"},children:t})]}),f("div",{className:"absolute font-black uppercase",style:{left:ue,top:G,fontSize:he*Z,lineHeight:`${l*Z}px`,letterSpacing:"-0.028em",textShadow:"0 1px 0 rgba(255,255,255,0.48)"},children:y.map((pe,re)=>f("div",{children:pe},re))}),T("div",{className:"absolute uppercase font-extrabold whitespace-nowrap flex items-center gap-2",style:{left:ue,top:w,fontSize:Math.max(10.5,Ie.footerSize*m*.92),letterSpacing:"0.035em",color:c.inkColor},children:[f("span",{children:n}),f("span",{"aria-hidden":"true",style:{opacity:.55},children:"·"}),f("span",{className:"font-mono",children:s})]}),f(jt,{children:_&&b&&f(We.div,{initial:q?{opacity:0}:{opacity:0,scale:1.38,rotate:-13},animate:{opacity:1,scale:1,rotate:-7},exit:{opacity:0,scale:.96},transition:q?{duration:.16}:{type:"spring",stiffness:420,damping:24,mass:.72},style:{right:Math.max(18,Math.round(ue*.9)),top:Math.round(M*.37)},className:"pointer-events-none absolute z-20",children:T("div",{className:"rounded-xl border-2 px-3.5 py-2 backdrop-blur-md whitespace-nowrap",style:{borderColor:fe,backgroundColor:"rgba(255, 255, 255, 0.96)",boxShadow:`0 12px 28px -6px rgba(0,0,0,0.36), inset 0 0 0 2px rgba(255,255,255,0.95), inset 0 0 0 3px ${fe}55`},children:[T("div",{className:"flex items-center gap-1.5",children:[T("svg",{"aria-hidden":"true",width:ee?13:15,height:ee?13:15,viewBox:"0 0 16 16",fill:"none",style:{color:fe},className:"block shrink-0",children:[f("circle",{cx:"8",cy:"8",r:"6.5",stroke:"currentColor",strokeWidth:"1.75"}),f("path",{d:"M5.1 8.15L7.1 10.15L11.1 5.95",stroke:"currentColor",strokeWidth:"1.85",strokeLinecap:"round",strokeLinejoin:"round"})]}),f("span",{className:"font-black uppercase tracking-[0.15em]",style:{color:fe,fontSize:ee?10:12,lineHeight:1.1},children:b.title})]}),(b.subtitle||b.badge)&&T("div",{className:"mt-0.5 font-mono font-bold uppercase tracking-[0.09em]",style:{color:"#0f172a",fontSize:ee?8.5:9.5,lineHeight:1.25},children:[b.subtitle,b.subtitle&&b.badge?" · ":"",b.badge]})]})})})]})})})},Zn="m9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0",Qn="0 0 245.25 214.5";function Jn(e){return e==="mythic"?"MYTHIC JACKPOT":`${Xt[e].label.toUpperCase()} DROP`}const er={common:{cardColor:"#f8fafc",groundColor:"#cbd5e1",inkColor:"#0f172a",badgeTextColor:"#ffffff",lineColor:"#94a3b8",colors:["#94a3b8","#cbd5e1","#e2e8f0","#93c5fd","#cbd5e1"]},uncommon:{cardColor:"#ecfdf5",groundColor:"#a7f3d0",inkColor:"#064e3b",badgeTextColor:"#ecfdf5",lineColor:"#34d399",colors:["#10b981","#34d399","#6ee7b7","#2dd4bf","#a7f3d0"]},rare:{cardColor:"#f0f9ff",groundColor:"#bae6fd",inkColor:"#0c4a6e",badgeTextColor:"#ffffff",lineColor:"#38bdf8",colors:["#06b6d4","#38bdf8","#818cf8","#67e8f9","#3b82f6"]},epic:{cardColor:"#faf5ff",groundColor:"#ddd6fe",inkColor:"#2e1065",badgeTextColor:"#ffffff",lineColor:"#a855f7",colors:["#a855f7","#d946ef","#818cf8","#f472b6","#c084fc"]},legendary:{cardColor:"#fffbeb",groundColor:"#fde68a",inkColor:"#451a03",badgeTextColor:"#fffbeb",lineColor:"#f59e0b",colors:["#f59e0b","#fbbf24","#fef08a","#fb923c","#facc15"]},mythic:{cardColor:"#fff7ed",groundColor:"#fed7aa",inkColor:"#450a19",badgeTextColor:"#fffbeb",lineColor:"#f43f5e",colors:["#f43f5e","#fbbf24","#ec4899","#fde047","#fb923c"]}};function tr(e,t){return e==="mythic"||t>=30?{texture:{...Tt,colorBack:"#f43f5e",colorFront:"#fef08a",colorHighlight:"#fda4af",shape:"warp",type:"random",size:.55,scale:1.4,speed:.45},gradient:{...Rt,colorLight:"#fef9c3",colorMid:"#fb7185",colorDark:"#e11d48"},layout:{...Ie,inkColor:"#3b0614",watermarkColor:"#fffbeb",watermarkOpacity:.55}}:e==="legendary"||t>=25?{texture:{...Tt,colorBack:"#ea580c",colorFront:"#fef3c7",colorHighlight:"#fbbf24",shape:"warp",type:"random",size:.55,scale:1.35,speed:.4},gradient:{...Rt,colorLight:"#fffbeb",colorMid:"#fbbf24",colorDark:"#d97706"},layout:{...Ie,inkColor:"#361503",watermarkColor:"#fffbeb",watermarkOpacity:.58}}:e==="epic"||t>=20?{texture:{...Tt,colorBack:"#9333ea",colorFront:"#f5d0fe",colorHighlight:"#e9d5ff",shape:"warp",type:"random",size:.55,scale:1.45,speed:.38},gradient:{...Rt,colorLight:"#fdf4ff",colorMid:"#d8b4fe",colorDark:"#9333ea"},layout:{...Ie,inkColor:"#240747",watermarkColor:"#fdf4ff",watermarkOpacity:.56}}:{texture:{...Tt,colorBack:"#0284c7",colorFront:"#e0f2fe",colorHighlight:"#7dd3fc",shape:"wave",type:"random",size:.55,scale:1.3,speed:.36},gradient:{...Rt,colorLight:"#f0f9ff",colorMid:"#7dd3fc",colorDark:"#0284c7"},layout:{...Ie,inkColor:"#062238",watermarkColor:"#f0f9ff",watermarkOpacity:.56}}}function vo(e,t){return e==="nano"||t==="legendary"||t==="mythic"?{colorBack:"#d97706",colorFront:"#fef3c7",inkColor:"#2e1203",secondaryInkColor:"#5c2608",watermarkColor:"#fffbeb",fibreColor:"#fef3c7",borderColor:"rgba(253, 230, 138, 0.65)",shape:"warp",type:"random",size:.6,scale:1.4,speed:.42}:t==="epic"?{colorBack:"#9333ea",colorFront:"#f3e8ff",inkColor:"#210740",secondaryInkColor:"#4a1278",watermarkColor:"#faf5ff",fibreColor:"#f3e8ff",borderColor:"rgba(233, 213, 255, 0.6)",shape:"warp",type:"random",size:.6,scale:1.45,speed:.38}:{colorBack:"#0284c7",colorFront:"#e0f2fe",inkColor:"#062338",secondaryInkColor:"#0b3e63",watermarkColor:"#f0f9ff",fibreColor:"#e0f2fe",borderColor:"rgba(186, 230, 253, 0.6)",shape:"wave",type:"random",size:.58,scale:1.35,speed:.36}}function or(e,t){if(t?.discount_percent)return t.discount_percent;const o=e.match(/(\d+)\s*%/);return o?parseInt(o[1],10):15}function nr(e,t){if(t?.days)return t.days;const o=e.match(/\+?(\d+)\s*(?:Free\s*)?(?:VPS\s*)?Day/i);return o?parseInt(o[1],10):3}function rr(e){const t=e.replace(/[^A-Z0-9#]/gi,"").toUpperCase();return t.length<=6?t:`#${t.slice(-4)}`}const ar=({servers:e,selectedId:t,onChange:o,isPreview:n})=>{const[s,i]=x.useState(!1),a=x.useRef(null),u=e.find(m=>m.id===t)||e[0];return x.useEffect(()=>{if(!s)return;const m=p=>{a.current&&!a.current.contains(p.target)&&i(!1)},c=p=>{p.key==="Escape"&&i(!1)};return document.addEventListener("mousedown",m),document.addEventListener("keydown",c),()=>{document.removeEventListener("mousedown",m),document.removeEventListener("keydown",c)}},[s]),e.length===0?T("div",{className:"inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-slate-300",children:[f(oo,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),f("span",{children:n?"Preview Target: vps-demo-01":"No active VPS — saved in Loot Bag"})]}):T("div",{ref:a,className:"relative",children:[T("button",{type:"button",onClick:()=>i(m=>!m),"aria-haspopup":"listbox","aria-expanded":s,className:"inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0c111e]/90 hover:bg-[#131a2d] px-4 py-2.5 text-xs font-bold text-white shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition cursor-pointer",children:[f("span",{className:"w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]"}),f(oo,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),f("span",{className:"max-w-[180px] truncate",children:u?.name}),f(Do,{className:`w-4 h-4 text-slate-400 transition-transform duration-150 ${s?"rotate-180 text-white":""}`})]}),f(jt,{children:s&&T(We.div,{role:"listbox",initial:{opacity:0,y:6,scale:.96},animate:{opacity:1,y:0,scale:1},exit:{opacity:0,y:4,scale:.96},transition:{duration:.16,ease:[.23,1,.32,1]},className:"absolute left-0 bottom-full mb-2 z-50 min-w-[230px] max-h-[210px] overflow-y-auto rounded-2xl border border-white/15 bg-[#0b0f1b]/98 backdrop-blur-xl p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.9)]",children:[f("div",{className:"px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400",children:"Select Target Server"}),e.map(m=>{const c=m.id===u?.id;return T("button",{type:"button",role:"option","aria-selected":c,onClick:()=>{o(m.id),i(!1)},className:`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition cursor-pointer ${c?"bg-white/12 text-white":"text-slate-300 hover:bg-white/[0.06] hover:text-white"}`,children:[T("span",{className:"flex items-center gap-2 min-w-0",children:[f("span",{className:`w-1.5 h-1.5 rounded-full shrink-0 ${c?"bg-cyan-400":"bg-slate-600"}`}),f("span",{className:"truncate",children:m.name})]}),c&&f(Oo,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"})]},m.id)})]})})]})},fr=({rarity:e,prizeLabel:t,prizeType:o,finalBolts:n,bonusBolts:s=0,multiplierApplied:i=1,sourceTag:a="VERTEX DROP",serial:u="#2027",notice:m,badgeAwarded:c,delivery:p,isPreview:_=!1,servers:b=[],fromGiftBox:U=!1,onClose:C,onBurnRecharge:P,onActivateFreeVps:q,onRedeemVpsDays:Y})=>{const N=!!Vt(),M=Xt[e],K=e==="epic"||e==="legendary"||e==="mythic",W=e==="mythic",[Q,ce]=x.useState(0),[ue,be]=x.useState(!1),[z,O]=x.useState(!1),[G,he]=x.useState(!1),[l,w]=x.useState(!1),[y,Z]=x.useState(b[0]?.id??0),X=x.useRef(null),[R,xe]=x.useState(680);x.useEffect(()=>{b.length>0&&!y&&Z(b[0].id)},[b,y]),x.useEffect(()=>{const te=setTimeout(()=>ce(Math.round(n)),140);return()=>clearTimeout(te)},[n]),x.useEffect(()=>{const te=X.current;if(!te)return;const se=()=>{xe(Math.max(310,Math.min(720,te.clientWidth)))};se();const Se=new ResizeObserver(se);return Se.observe(te),()=>Se.disconnect()},[o]);const fe=er[e],ee=or(t,p),pe=nr(t,p),re=p?.voucher_code||"VTX-LOOTBAG",qe=p?.expires_days||(ee>=25?21:14),Fe=rr(u),me=b.find(te=>te.id===y)?.name||(_?"vps-demo-01":"your server"),Xe=x.useMemo(()=>tr(e,ee),[e,ee]),A=x.useMemo(()=>vo("nano",e),[e]),ie=x.useMemo(()=>vo("days",e),[e]),k=o!=="vps_voucher"&&o!=="wheel_recharge"&&o!=="vps_nano_pass"&&o!=="vps_days",I=x.useMemo(()=>{if(o==="two_x_token")return[{label:"BOOST",value:"2× NEXT SPIN"},{label:"LIMIT",value:"UP TO 1,000 BOLTs"},{label:"STATUS",value:"LOOT BAG READY"}];if(o==="site_slot")return[{label:"UPGRADE",value:"+1 SITE SLOT"},{label:"DURATION",value:"PERMANENT"},{label:"STATUS",value:"ACTIVE NOW"}];const te=a.replace(/\s*·\s*2027/i,"").trim(),se=W?"MYTHIC":M.label.toUpperCase();return[{label:"REWARD",value:n>0?`+${Math.round(n).toLocaleString()} BOLTs`:t.toUpperCase()},{label:"TIER",value:`${se} · ${te}`},{label:"STATUS",value:i>1?`${i}× BOOSTED`:"WALLET CREDITED"}]},[o,n,t,M.label,W,a,i]),J=()=>{typeof navigator<"u"&&navigator.clipboard&&navigator.clipboard.writeText(re).catch(()=>{}),be(!0),setTimeout(()=>be(!1),1800)},d=async()=>{if(!G){he(!0);try{Et.playVaultBurst("epic"),await P?.(p?.inventory_id??null,_),O(!0)}finally{he(!1)}}},Ze=()=>{Et.playVaultBurst("legendary"),setTimeout(()=>{q?.(p?.inventory_id??null,_)},440)},Qe=async()=>{Et.playVaultBurst(e),!(!y&&!_)&&(await Y?.(p?.inventory_id??null,y,_),w(!0))},je=Math.max(310,Math.min(700,R)),B=Math.max(310,Math.min(670,R)),Re=m||c?T("div",{className:"mt-3.5 flex flex-col items-center gap-1.5 text-center max-w-md",children:[m&&T("p",{className:"inline-flex items-center gap-1.5 text-[11px] font-medium text-cyan-200/90 leading-snug",children:[f(Uo,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),f("span",{children:m})]}),c&&T("span",{className:"inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-200/95",children:[f(zo,{className:"w-3.5 h-3.5 text-amber-300 shrink-0"}),T("span",{children:["Commemorative Badge Unlocked · ",c.label]})]})]}):null;return T(We.div,{ref:X,initial:N?{opacity:0}:{opacity:0,y:U?64:26,scale:U?.82:.92,rotateY:K&&k?-72:0},animate:{opacity:1,y:0,scale:1,rotateY:0},exit:{opacity:0,y:16,scale:.95},transition:{type:"spring",stiffness:240,damping:23,mass:.9},style:{perspective:"1200px"},className:"relative w-full max-w-[720px] mx-auto flex flex-col items-center",children:[f("div",{"aria-hidden":"true",className:"pointer-events-none absolute -inset-12 rounded-full blur-3xl opacity-45",style:{background:`radial-gradient(circle, ${M.glow} 0%, transparent 66%)`}}),f("div",{className:"relative z-10 mb-3 flex items-center justify-center",children:T("div",{className:"inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.18em] border bg-[#080c16]/85 backdrop-blur-md",style:{color:M.text,borderColor:M.border,boxShadow:`0 8px 24px -6px rgba(0,0,0,0.7), 0 0 18px ${M.glow}`},children:[f(Vo,{className:"w-3.5 h-3.5 shrink-0"}),f("span",{children:Jn(e)}),f("span",{className:"opacity-40",children:"·"}),f("span",{className:"text-[10px] font-mono tracking-wider text-slate-200",children:a}),_&&T(st,{children:[f("span",{className:"opacity-40",children:"·"}),f("span",{className:"text-[10px] font-bold text-amber-300",children:"PREVIEW"})]})]})}),T("div",{className:"relative z-10 w-full flex flex-col items-center",children:[o==="vps_voucher"&&T("div",{className:"w-full flex flex-col items-center",children:[f("div",{className:"drop-shadow-[0_28px_56px_rgba(0,0,0,0.75)]",children:f(zn,{name:`-${ee}% OFF VPS`,presenter:"VERTEX CLOUD PRESENTS",event:"VPS DISCOUNT VOUCHER",venue:`CODE: ${re}`,dates:`VALID ${qe} DAYS`,stubText:"VOUCHER",watermark:`-${ee}%`,width:je,texture:Xe.texture,gradient:Xe.gradient,layout:Xe.layout,tilt:{maxTilt:10,scale:1.025,glare:.18}})}),T("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[f("button",{type:"button",onClick:J,className:"inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:ue?T(st,{children:[f(No,{className:"w-4 h-4 text-emerald-300 shrink-0"}),T("span",{children:["Copied ",re]})]}):T(st,{children:[f(Io,{className:"w-4 h-4 text-cyan-300 shrink-0"}),f("span",{children:"Copy"}),f("span",{className:"font-mono text-cyan-200",children:re})]})}),f("button",{type:"button",onClick:()=>C(!1),className:"rounded-full px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_30px_rgba(0,0,0,0.55)] transition cursor-pointer hover:brightness-105 active:scale-[0.98]",style:{background:`linear-gradient(135deg, #FFFFFF, ${M.color})`},children:"Save & Continue"})]}),Re]}),o==="wheel_recharge"&&T("div",{className:"w-full max-w-[470px] flex flex-col items-center",children:[f("div",{className:"w-full rounded-3xl overflow-hidden border bg-[#0b0f1b]",style:{borderColor:"rgba(244, 63, 94, 0.36)",boxShadow:"0 26px 64px -12px rgba(0,0,0,0.88), 0 0 42px rgba(244,63,94,0.2)"},children:f(Ln,{label:"Hold to Burn Cooldown",holdMs:1200,burnMs:2050,background:"#0c101c",afterBackground:"#070a13",glow:"#f43f5e",colors:["#3b0764","#be123c","#f59e0b","#fef3c7"],onConfirm:d,style:{width:"100%",minHeight:315},after:T("div",{className:"flex flex-col items-center justify-center text-center px-7 py-7",children:[f("div",{className:"w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mb-3",children:f(to,{className:"w-6 h-6 text-emerald-300"})}),f("div",{className:"text-xl font-black text-white",children:"Cooldown Incinerated"}),f("p",{className:"text-xs text-slate-200 mt-1.5 max-w-xs leading-relaxed",children:_?"Preview complete — in live mode this immediately wipes your Daily Wheel timer.":"Your Daily Wheel timer has been wiped clean. Spin again right now."}),f("button",{type:"button",onClick:()=>C(!0),className:"mt-5 rounded-full bg-gradient-to-r from-emerald-300 to-cyan-300 px-8 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_28px_rgba(0,0,0,0.6)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer",children:"Spin Again Now"})]}),children:T("div",{className:"flex flex-col items-center text-center px-5 pt-2",children:[f("div",{className:"w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-rose-300 mb-3",children:f(to,{className:"w-6 h-6"})}),f("h3",{className:"text-2xl font-black text-white tracking-tight",children:"Wheel Recharge Token"}),f("p",{className:"text-xs text-slate-300 mt-1.5 max-w-[300px] leading-relaxed",children:"Press and hold below to burn away your active wheel cooldown immediately, or store it in your Loot Bag."})]})})}),!z&&f("button",{type:"button",onClick:()=>C(!1),className:"mt-4 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer px-4 py-1.5 rounded-full hover:bg-white/[0.06]",children:"Save to Loot Bag for later"}),Re]}),o==="vps_nano_pass"&&T("div",{className:"w-full flex flex-col items-center",children:[f(bo,{presenter:"VERTEX CLOUD PRESENTS",event:"FREE 1-MONTH SERVER PASS",title:"FREE VPS NANO",footerLeft:"13GB RAM · 3 vCPU · 100GB NVMe",footerRight:"0 BOLTs",stubLabel:"TEAR TO DEPLOY",stubHint:"DRAG STUB",watermark:"NANO",width:B,theme:A,onTear:Ze,ariaLabel:"Tear off the right ticket stub to launch your Free VPS Nano"}),T("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-4",children:[T("span",{className:"text-xs font-medium text-amber-100/90",children:["Drag the right stub to launch ",f("strong",{className:"text-white",children:"VPS Nano (0 BOLTs)"})]}),f("button",{type:"button",onClick:()=>C(!1),className:"rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2 text-xs font-bold text-white transition cursor-pointer",children:"Keep in Loot Bag"})]}),Re]}),o==="vps_days"&&T("div",{className:"w-full flex flex-col items-center",children:[f(bo,{presenter:"VERTEX CLOUD PRESENTS",event:l?"EXTENSION VALIDATED":"SERVER EXPIRY EXTENSION",title:`+${pe} VPS DAYS`,footerLeft:l?`APPLIED TO ${me.toUpperCase()}`:"EXTENDS EXPIRY & ACTIVITY",footerRight:l?"REDEEMED":Fe,stubLabel:!_&&b.length===0?"LOOT BAG":"TEAR TO APPLY",stubHint:"DRAG STUB",watermark:`+${pe}D`,width:B,theme:ie,torn:l,disabled:!_&&b.length===0,onTear:Qe,ariaLabel:`Tear off the right ticket stub to apply +${pe} free VPS days`}),l?T(We.div,{initial:{opacity:0,y:8},animate:{opacity:1,y:0},transition:{duration:.24,ease:[.23,1,.32,1]},className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[T("span",{className:"inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200",children:[f(Lo,{className:"w-4 h-4 text-emerald-300 shrink-0"}),T("span",{children:["+",pe," Days Applied to ",f("strong",{className:"text-white",children:me}),_?" (Preview)":""]})]}),f("button",{type:"button",onClick:()=>C(!1),className:"rounded-full bg-emerald-400 hover:bg-emerald-300 px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition cursor-pointer active:scale-[0.98]",children:"Done"})]}):T("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[f(ar,{servers:b,selectedId:y,onChange:Z,isPreview:_}),f("button",{type:"button",onClick:()=>C(!1),className:"rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:"Save to Loot Bag"})]}),Re]}),k&&T("div",{className:"w-full flex flex-col items-center",children:[f("div",{className:"w-full max-w-[460px] h-[495px] -my-4",children:f(sn,{fields:I,link:"https://vertexnodes.top",badge:"VT",footer:"vertexnodes.top",serial:Fe,markPath:Zn,markViewBox:Qn,autoSpin:!0,spinSpeed:28,defaultAngle:16,background:"transparent",cardColor:fe.cardColor,groundColor:fe.groundColor,inkColor:fe.inkColor,badgeTextColor:fe.badgeTextColor,lineColor:fe.lineColor,colors:fe.colors,style:{width:"100%",height:"100%"},ariaLabel:`Vertex ${t} Pass`})}),T("div",{className:"mt-2 flex flex-wrap items-center justify-center gap-4",children:[n>0?T("div",{className:"inline-flex items-center gap-2",children:[f(Ho,{className:"w-6 h-6 text-amber-400 shrink-0"}),T("span",{className:"text-3xl font-black tabular-nums tracking-tight",style:{color:W?"#FEF08A":M.text},children:["+",f(Po,{value:Q})]}),f("span",{className:"text-xs font-extrabold uppercase tracking-wider text-amber-300",children:"BOLTs"})]}):f("span",{className:"text-lg font-black text-white",children:t}),f("button",{type:"button",onClick:()=>C(!1),className:"rounded-full px-8 py-3 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_14px_34px_rgba(0,0,0,0.65)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer",style:{background:W?"linear-gradient(135deg, #FEF08A, #F59E0B, #FB7185)":`linear-gradient(135deg, #FFFFFF, ${M.color})`},children:_?"Close Preview":"Collect & Continue"})]}),s>0&&T("p",{className:"mt-1.5 text-[11px] font-semibold text-cyan-200",children:["Includes +",Math.round(s).toLocaleString()," Booster Bonus (",i,"×)"]}),Re]})]})]})};export{fr as R,ur as a,Jn as f,Et as s};
