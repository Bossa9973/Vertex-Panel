var Eo=Object.defineProperty;var Ao=(e,t,o)=>t in e?Eo(e,t,{enumerable:!0,configurable:!0,writable:!0,value:o}):e[t]=o;var P=(e,t,o)=>(Ao(e,typeof t!="symbol"?t+"":t,o),o);import{r as x,D as d,E as T,O as kt,j as xe,bX as $o,di as Bo,am as Uo,bP as Fo,bQ as Vo,dj as Zt,bV as zo,dc as No,ao as Qt,dk as Io,ct as Lo}from"./vendor-react-5b4bee1d.js";import{R as Ot,d as Po}from"./main-ad6714a9.js";import{m as ot,A as go,u as Dt,a as Jt,b as Ft,c as Tt}from"./vendor-ui-heavy-e722f4fe.js";const eo="vertex_rewards_sfx_muted";class Oo{constructor(){P(this,"ctx",null);P(this,"muted",!1);try{this.muted=typeof window<"u"&&window.localStorage.getItem(eo)==="true"}catch{this.muted=!1}}isMuted(){return this.muted}setMuted(t){this.muted=t;try{typeof window<"u"&&window.localStorage.setItem(eo,String(t))}catch{}}toggleMute(){const t=!this.muted;return this.setMuted(t),t}ensureContext(){if(this.muted||typeof window>"u")return null;const t=window.AudioContext||window.webkitAudioContext;return t?(this.ctx||(this.ctx=new t),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}vibrate(t=20){try{typeof navigator<"u"&&typeof navigator.vibrate=="function"&&navigator.vibrate(t)}catch{}}playTick(t=.5){const o=this.ensureContext();if(!o)return;const r=o.currentTime,s=o.createOscillator(),a=o.createGain(),i=620+Math.min(1,Math.max(0,t))*520;s.type="triangle",s.frequency.setValueAtTime(i,r),s.frequency.exponentialRampToValueAtTime(220,r+.032),a.gain.setValueAtTime(.08,r),a.gain.exponentialRampToValueAtTime(1e-4,r+.04),s.connect(a),a.connect(o.destination),s.start(r),s.stop(r+.045)}playSpinWhoosh(){const t=this.ensureContext();if(!t)return;const o=t.currentTime,r=t.createOscillator(),s=t.createGain(),a=t.createBiquadFilter();r.type="sawtooth",r.frequency.setValueAtTime(140,o),r.frequency.exponentialRampToValueAtTime(520,o+.32),r.frequency.exponentialRampToValueAtTime(180,o+.65),a.type="lowpass",a.frequency.setValueAtTime(300,o),a.frequency.exponentialRampToValueAtTime(1800,o+.3),a.frequency.exponentialRampToValueAtTime(400,o+.65),s.gain.setValueAtTime(.001,o),s.gain.linearRampToValueAtTime(.06,o+.14),s.gain.exponentialRampToValueAtTime(1e-4,o+.68),r.connect(a),a.connect(s),s.connect(t.destination),r.start(o),r.stop(o+.7)}playNearMiss(){const t=this.ensureContext();if(!t)return;const o=t.currentTime,r=t.createOscillator(),s=t.createGain();r.type="sine",r.frequency.setValueAtTime(310,o),r.frequency.exponentialRampToValueAtTime(195,o+.18),s.gain.setValueAtTime(.06,o),s.gain.exponentialRampToValueAtTime(1e-4,o+.2),r.connect(s),s.connect(t.destination),r.start(o),r.stop(o+.22)}playChargeTick(t){const o=this.ensureContext();if(!o)return;const r=o.currentTime,s=Math.min(1,Math.max(0,t)),a=o.createOscillator(),i=o.createGain();a.type="sine";const c=220+s*s*540;a.frequency.setValueAtTime(c,r),a.frequency.exponentialRampToValueAtTime(c*1.12,r+.08),i.gain.setValueAtTime(.015+s*.045,r),i.gain.exponentialRampToValueAtTime(1e-4,r+.095),a.connect(i),i.connect(o.destination),a.start(r),a.stop(r+.1)}playVaultRattle(t){const o=this.ensureContext();if(!o)return;const r=o.currentTime,s=o.createOscillator(),a=o.createGain();s.type="square";const i=95+t*240;s.frequency.setValueAtTime(i,r),s.frequency.exponentialRampToValueAtTime(i*1.45,r+.05),a.gain.setValueAtTime(.02+t*.035,r),a.gain.exponentialRampToValueAtTime(1e-4,r+.07),s.connect(a),a.connect(o.destination),s.start(r),s.stop(r+.08)}playVaultBurst(t){const o=this.ensureContext();if(!o)return;const r=o.currentTime,s=t==="legendary"||t==="mythic"||t==="epic",a=o.createOscillator(),i=o.createGain();a.type="sine",a.frequency.setValueAtTime(s?180:140,r),a.frequency.exponentialRampToValueAtTime(38,r+(s?.55:.28)),i.gain.setValueAtTime(s?.22:.12,r),i.gain.exponentialRampToValueAtTime(1e-4,r+(s?.6:.3)),a.connect(i),i.connect(o.destination),a.start(r),a.stop(r+.62);const c=o.createOscillator(),m=o.createGain();c.type="triangle",c.frequency.setValueAtTime(520,r),c.frequency.exponentialRampToValueAtTime(s?2100:1200,r+.35),m.gain.setValueAtTime(.05,r),m.gain.exponentialRampToValueAtTime(1e-4,r+.38),c.connect(m),m.connect(o.destination),c.start(r),c.stop(r+.4)}playWinFanfare(t){const o=this.ensureContext();if(!o)return;const r=o.currentTime,s={common:[440,554.37],uncommon:[440,554.37,659.25],rare:[523.25,659.25,783.99,1046.5],epic:[440,554.37,659.25,880,1108.73],legendary:[392,493.88,587.33,783.99,987.77,1174.66],mythic:[261.63,329.63,392,523.25,659.25,783.99,1046.5,1318.51]},a=s[t]||s.common,i=t==="mythic"?.065:t==="legendary"?.075:.06;a.forEach((c,m)=>{const l=o.createOscillator(),h=o.createGain(),b=r+m*i;l.type=t==="mythic"||t==="legendary"?"triangle":"sine",l.frequency.setValueAtTime(c,b),h.gain.setValueAtTime(.001,b),h.gain.linearRampToValueAtTime(t==="mythic"?.11:.08,b+.025),h.gain.exponentialRampToValueAtTime(1e-4,b+(t==="mythic"?.95:.52)),l.connect(h),h.connect(o.destination),l.start(b),l.stop(b+1)}),t==="mythic"?this.vibrate([40,30,60,30,100]):(t==="legendary"||t==="epic")&&this.vibrate([30,20,45])}}const Vt=new Oo,Do={common:["#94A3B8","#CBD5E1","#E2E8F0"],uncommon:["#10B981","#34D399","#A7F3D0","#E2E8F0"],rare:["#22D3EE","#38BDF8","#A5F3FC","#8B5CF6"],epic:["#A855F7","#C084FC","#22D3EE","#F0ABFC","#FFFFFF"],legendary:["#F59E0B","#FBBF24","#FDE68A","#FFFFFF","#FB923C"],mythic:["#F43F5E","#FBBF24","#FDE047","#22D3EE","#A855F7","#FFFFFF"]},sr=({active:e,rarity:t,triggerKey:o})=>{const r=x.useRef(null),s=Ot[t],a=t==="legendary"||t==="mythic",i=t==="mythic";return x.useEffect(()=>{if(!e||typeof window<"u"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;const m=r.current;if(!m)return;const l=m.getContext("2d");if(!l)return;let h=0;const b=()=>{m.width=window.innerWidth*Math.min(window.devicePixelRatio||1,2),m.height=window.innerHeight*Math.min(window.devicePixelRatio||1,2),l.setTransform(Math.min(window.devicePixelRatio||1,2),0,0,Math.min(window.devicePixelRatio||1,2),0,0)};b(),window.addEventListener("resize",b);const F=window.innerWidth,V=window.innerHeight,$=Do[t],X=[],D=i?200:a?135:t==="epic"?88:t==="rare"?44:t==="uncommon"?28:18,q=t==="epic"||a,B=(te,se,de,U=1)=>{for(let O=0;O<de;O++){const W=Math.random()*Math.PI*2,G=(2.6+Math.random()*(a?11.5:8.5))*U,pe=Math.random(),p=q&&pe<=.52;X.push({x:te,y:se,vx:Math.cos(W)*G,vy:Math.sin(W)*G-(a?4.8:2.2),size:p?6+Math.random()*7:2.6+Math.random()*3.8,color:$[Math.floor(Math.random()*$.length)],alpha:1,decay:(q?.006:.011)+Math.random()*.008,rotation:Math.random()*Math.PI*2,vRot:(Math.random()-.5)*.25,tilt:Math.random()*Math.PI*2,vTilt:.08+Math.random()*.14,shape:p?"ribbon":"spark",gravity:p?.2:.12})}};B(F/2,V*.45,D,i?1.25:1);let S=null;(t==="epic"||a)&&(S=window.setTimeout(()=>{B(F*.12,V*.8,Math.floor(D*.45),1.35),B(F*.88,V*.8,Math.floor(D*.45),1.35)},220));const Y=performance.now(),H=te=>{l.clearRect(0,0,F,V);const se=te-Y;if(se<700){const U=se/700,O=20+Math.pow(U,.6)*Math.max(F,V)*(a?.52:.32);l.save(),l.beginPath(),l.arc(F/2,V*.45,O,0,Math.PI*2),l.strokeStyle=s.color,l.globalAlpha=(1-U)*(a?.65:.35),l.lineWidth=(1-U)*(i?18:10),l.stroke(),l.restore()}let de=0;for(const U of X)if(!(U.alpha<=.01)){if(de++,U.vx*=.985,U.vy+=U.gravity,U.x+=U.vx,U.y+=U.vy,U.rotation+=U.vRot,U.tilt+=U.vTilt,U.alpha-=U.decay,l.save(),l.globalAlpha=Math.max(0,U.alpha),l.translate(U.x,U.y),l.rotate(U.rotation),l.fillStyle=U.color,U.shape==="ribbon"){const O=Math.cos(U.tilt);l.fillRect(-U.size/2,-U.size*.45*O/2,U.size,Math.max(1.5,Math.abs(U.size*.45*O)))}else l.shadowBlur=a?12:6,l.shadowColor=U.color,l.beginPath(),l.arc(0,0,U.size*.55,0,Math.PI*2),l.fill();l.restore()}(de>0||se<750)&&(h=requestAnimationFrame(H))};return h=requestAnimationFrame(H),()=>{cancelAnimationFrame(h),S&&window.clearTimeout(S),window.removeEventListener("resize",b)}},[e,t,o,a,i,s.color]),d(go,{children:e&&T(ot.div,{className:"pointer-events-none fixed inset-0 z-[90] overflow-hidden",initial:{opacity:0},animate:{opacity:1},exit:{opacity:0},transition:{duration:.25},children:[(t==="epic"||a)&&d(ot.div,{className:"absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 w-[140vmax] h-[140vmax] rounded-full",style:{background:i?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.22) 0deg 9deg, transparent 9deg 22deg, rgba(244,63,94,0.18) 22deg 28deg, transparent 28deg 45deg)":t==="legendary"?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.18) 0deg 10deg, transparent 10deg 30deg)":"repeating-conic-gradient(from 0deg, rgba(168,85,247,0.14) 0deg 10deg, transparent 10deg 36deg)",maskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)",WebkitMaskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)"},initial:{rotate:0,scale:.4,opacity:0},animate:{rotate:i?90:45,scale:1.05,opacity:[0,.9,.55]},transition:{duration:4.5,ease:"easeOut"}}),d(ot.div,{className:"absolute inset-0",style:{background:i?"radial-gradient(circle at 50% 45%, rgba(255,255,255,0.85), rgba(251,191,36,0.35) 35%, transparent 72%)":`radial-gradient(circle at 50% 45%, ${s.glow}, transparent 68%)`},initial:{opacity:a?.95:.45},animate:{opacity:0},transition:{duration:a?.65:.35,ease:"easeOut"}}),d("canvas",{ref:r,className:"w-full h-full"})]},`burst-${o}`)})},Ho="M466.0 847.5C468.2 847.2 470.5 846.7 472.5 845.8C484.4 840.0 495.5 832.8 507.5 827.3C512.6 825.0 518.1 823.6 523.5 822.3C528.1 821.3 532.8 820.6 537.5 820.3C543.5 820.0 549.5 820.2 555.5 820.7C566.2 821.5 576.8 823.3 587.5 824.3C594.5 825.0 601.5 825.6 608.5 825.6C637.2 825.9 665.8 824.9 694.5 825.3C699.9 825.4 705.2 826.3 710.5 827.3C719.2 829.0 727.7 832.0 736.5 833.3C743.4 834.3 750.5 834.3 757.5 834.3C760.5 834.2 763.5 833.6 766.5 833.0C789.2 828.2 811.9 823.2 834.5 818.0C837.1 817.4 839.6 816.5 842.0 815.5C844.9 814.3 847.9 813.1 850.5 811.3C853.8 808.9 857.0 806.2 859.5 803.0C861.2 800.8 862.1 798.0 862.5 795.3C862.9 792.2 862.3 788.9 861.3 785.9C858.6 778.4 853.3 772.1 849.0 765.5C845.0 759.3 840.3 753.4 837.3 746.7C835.3 742.2 834.0 737.4 833.0 732.5C831.9 727.0 831.5 721.4 831.3 715.8C831.0 708.0 831.8 700.2 831.8 692.5C831.8 686.2 831.5 679.9 830.5 673.7C829.5 667.9 827.9 662.2 825.7 656.8C823.8 652.0 821.2 647.5 818.2 643.3C815.0 638.9 811.3 634.9 807.3 631.3C798.6 623.4 788.1 617.6 777.6 612.4C767.7 607.5 757.3 603.5 747.0 599.6C739.0 596.6 730.9 593.8 723.2 590.2C719.8 588.6 716.5 586.9 713.6 584.6C711.5 582.9 709.4 580.9 708.3 578.5C707.4 576.6 707.2 574.3 707.6 572.2C708.0 569.9 709.1 567.7 710.5 565.9C712.3 563.6 714.7 561.8 717.2 560.4C720.6 558.5 724.4 557.4 728.2 556.8C732.6 556.1 737.2 556.2 741.7 556.7C746.6 557.3 751.4 558.6 756.1 560.2C761.8 562.2 767.2 564.8 772.7 567.3C776.6 569.1 780.6 571.1 784.8 572.0C787.3 572.5 790.0 572.6 792.5 572.0C794.9 571.4 797.1 570.0 798.8 568.2C800.7 566.2 802.0 563.6 802.7 560.9C803.5 557.7 803.4 554.3 802.7 551.0C801.9 547.3 800.3 543.8 798.2 540.6C795.3 536.3 791.6 532.6 787.5 529.4C782.4 525.5 776.7 522.4 770.8 520.0C763.9 517.2 756.6 515.4 749.2 514.4C741.0 513.3 732.6 513.3 724.4 514.2C715.8 515.2 707.3 517.3 699.3 520.6C691.4 523.9 683.9 528.4 677.4 534.0C671.4 539.2 666.3 545.6 662.8 552.7C659.8 558.8 658.2 565.6 657.8 572.4C657.5 578.3 658.3 584.3 660.3 589.9C662.3 595.4 665.6 600.4 669.6 604.6C674.5 609.7 680.4 613.8 686.6 617.2C693.2 620.8 700.2 623.6 707.3 626.0C716.9 629.2 726.8 631.6 736.4 634.7C742.6 636.7 748.8 638.8 754.6 641.9C758.0 643.7 761.3 645.8 764.0 648.6C766.0 650.7 767.6 653.3 768.4 656.1C769.2 658.8 769.2 661.8 768.5 664.5C767.7 667.4 766.0 670.0 763.8 672.0C761.0 674.6 757.5 676.2 753.9 677.2C749.5 678.4 744.8 678.6 740.2 678.3C734.3 677.9 728.5 676.6 722.9 674.8C715.8 672.5 709.0 669.3 702.4 665.8C698.0 663.5 693.6 661.0 688.9 659.4C686.4 658.6 683.7 658.0 681.1 658.4C678.6 658.8 676.2 660.0 674.4 661.8C672.3 663.9 670.9 666.6 670.1 669.4C669.1 672.9 669.0 676.6 669.4 680.2C669.9 684.4 671.2 688.5 673.2 692.2C675.8 697.0 679.5 701.1 683.6 704.6C689.5 709.6 696.4 713.3 703.6 716.1C711.6 719.2 720.0 721.1 728.5 722.0C737.9 723.0 747.5 722.7 756.8 721.0C764.3 719.6 771.6 717.3 778.3 713.6C784.5 710.3 790.1 705.8 794.6 700.4C798.4 695.8 801.4 690.5 803.3 684.8C804.9 679.9 805.6 674.7 805.6 669.6C805.6 666.5 805.4 663.4 805.8 660.3C806.0 658.8 806.4 657.2 807.4 656.1C808.1 655.3 809.1 654.8 810.2 654.8C811.3 654.9 812.3 655.6 813.1 656.4C814.8 658.3 815.7 660.8 816.4 663.2C817.5 667.2 817.9 671.4 818.0 675.5C818.1 680.8 817.4 686.1 816.2 691.3C814.7 697.6 812.4 703.7 809.6 709.6C806.6 715.8 803.0 721.8 799.1 727.5C794.5 734.2 789.4 740.6 783.6 746.4C777.3 752.7 770.3 758.3 762.8 763.1C755.1 768.0 746.7 771.9 738.0 774.8C728.5 778.0 718.6 779.9 708.6 780.8C698.4 781.7 688.1 781.5 677.9 780.4C670.0 779.6 662.2 778.1 654.6 776.0C650.3 774.8 646.0 773.4 641.8 771.7C637.7 770.0 633.6 768.0 630.1 765.2C627.7 763.3 625.6 760.9 624.4 758.1C623.5 756.1 623.2 753.9 623.1 751.7C622.9 747.8 623.4 743.9 623.5 740.0C623.6 735.4 623.1 730.7 621.6 726.4C620.6 723.5 619.0 720.7 616.9 718.5C615.1 716.7 612.7 715.4 610.2 714.9C607.6 714.4 604.8 714.8 602.3 715.7C599.3 716.8 596.6 718.6 594.2 720.7C590.8 723.6 588.0 727.2 585.4 730.9C582.4 735.2 579.8 739.8 576.8 744.1C575.2 746.3 573.4 748.5 571.2 750.1C569.6 751.2 567.7 752.0 565.8 752.0C563.8 752.1 561.8 751.3 560.2 750.1C558.1 748.5 556.6 746.2 555.5 743.8C553.8 740.1 553.0 736.0 552.5 732.0C551.8 726.3 551.8 720.5 551.8 714.8C551.7 654.4 551.9 594.0 551.6 533.6C551.6 504.1 551.6 474.6 551.5 445.1C551.5 423.4 551.6 401.7 551.0 380.0C550.8 372.0 550.4 364.0 549.4 356.1C548.7 350.6 547.6 345.0 545.7 339.8C544.4 336.1 542.6 332.5 540.2 329.4C537.9 326.4 535.0 323.8 531.8 321.7C528.0 319.2 523.8 317.4 519.4 316.2C514.0 314.6 508.4 313.9 502.8 313.6C496.0 313.3 489.1 313.8 482.4 315.0C474.9 316.4 467.5 318.6 460.5 321.9C454.3 324.8 448.3 328.5 443.4 333.3C439.2 337.4 435.8 342.3 433.6 347.7C431.4 353.0 430.6 358.8 430.2 364.5C429.7 372.5 430.0 380.6 430.0 388.6C429.8 458.4 430.2 528.1 429.9 597.9C429.8 628.7 429.5 659.5 429.1 690.3C428.9 703.5 428.6 716.7 427.4 729.9C426.8 736.6 425.9 743.4 424.3 750.0C423.1 754.9 421.4 759.8 418.8 764.1C416.6 767.8 413.6 771.0 410.2 773.6C405.4 777.3 399.9 779.8 394.3 782.0C385.7 785.4 376.6 787.9 368.1 791.6C361.3 794.6 354.6 798.3 349.4 803.6C346.7 806.4 344.4 809.6 343.1 813.2C342.0 816.3 341.6 819.6 342.0 822.8C342.4 826.3 343.7 829.6 345.8 832.3C348.5 835.8 352.3 838.3 356.3 840.1C362.6 843.0 369.4 844.4 376.2 845.3C384.1 846.4 392.0 846.8 400.0 847.1C422.0 847.8 444.0 847.9 466.0 847.5Z",Wo="337 309 532 544",zt={M:{ecc:[0,10,16,26,18,24,16,18,22,22],blocks:[0,1,1,1,2,2,4,4,4,5],bits:0},L:{ecc:[0,7,10,15,20,26,18,20,24,30],blocks:[0,1,1,1,1,1,2,2,2,2],bits:1}};function It(e,t){let o=0;for(let r=7;r>=0;r--)o=o<<1^(o>>>7)*285,o^=(t>>>r&1)*e;return o&255}function qo(e){const t=new Array(e).fill(0);t[e-1]=1;let o=1;for(let r=0;r<e;r++){for(let s=0;s<t.length;s++)t[s]=It(t[s],o),s+1<t.length&&(t[s]^=t[s+1]);o=It(o,2)}return t}function Xo(e,t){const o=new Array(t.length).fill(0);for(const r of e){const s=r^o.shift();o.push(0),t.forEach((a,i)=>o[i]^=It(a,s))}return o}function to(e){let t=(16*e+128)*e+64;if(e>=2){const o=Math.floor(e/7)+2;t-=(25*o-10)*o-55,e>=7&&(t-=36)}return t}function jo(e){let t=Array.from(new TextEncoder().encode(e)),o=0,r="M";const s=(p,_)=>12+8*t.length<=(Math.floor(to(p)/8)-zt[_].ecc[p]*zt[_].blocks[p])*8;for(const p of["M","L"]){for(let _=1;_<=6&&!o;_++)s(_,p)&&(o=_,r=p);if(o)break}if(!o)for(o=6,r="L";!s(6,"L");)t=t.slice(0,-1);const a=zt[r],i=o*4+17,c=Math.floor(to(o)/8),m=c-a.ecc[o]*a.blocks[o],l=[],h=(p,_)=>{for(let w=_-1;w>=0;w--)l.push(p>>>w&1)};h(4,4),h(t.length,8),t.forEach(p=>h(p,8)),h(0,Math.min(4,m*8-l.length)),h(0,(8-l.length%8)%8);for(let p=236;l.length<m*8;p^=253)h(p,8);const b=[];for(let p=0;p<l.length;p+=8)b.push(l.slice(p,p+8).reduce((_,w)=>_<<1|w,0));const F=a.blocks[o],V=a.ecc[o],$=F-c%F,X=Math.floor(c/F),D=qo(V),q=[];for(let p=0,_=0;p<F;p++){const w=b.slice(_,_+X-V+(p<$?0:1));_+=w.length;const ne=Xo(w,D);p<$&&w.push(0),q.push(w.concat(ne))}const B=[];for(let p=0;p<q[0].length;p++)q.forEach((_,w)=>(p!==X-V||w>=$)&&B.push(_[p]));const S=Array.from({length:i},()=>new Array(i).fill(!1)),Y=Array.from({length:i},()=>new Array(i).fill(!1)),H=(p,_,w)=>{S[_][p]=w,Y[_][p]=!0};for(let p=0;p<i;p++)H(6,p,p%2===0),H(p,6,p%2===0);const te=(p,_)=>{for(let w=-4;w<=4;w++)for(let ne=-4;ne<=4;ne++){const Z=p+ne,E=_+w,Se=Math.max(Math.abs(ne),Math.abs(w));Z>=0&&Z<i&&E>=0&&E<i&&H(Z,E,Se!==2&&Se!==4)}};if(te(3,3),te(i-4,3),te(3,i-4),o>1){const p=[6,i-7];p.forEach((_,w)=>p.forEach((ne,Z)=>{if(!(w===0&&Z===0||w===0&&Z===1||w===1&&Z===0))for(let E=-2;E<=2;E++)for(let Se=-2;Se<=2;Se++)H(_+Se,ne+E,Math.max(Math.abs(Se),Math.abs(E))!==1)}))}const se=p=>{const _=a.bits<<3|p;let w=_;for(let E=0;E<10;E++)w=w<<1^(w>>>9)*1335;const ne=(_<<10|w)^21522,Z=E=>(ne>>>E&1)!==0;for(let E=0;E<=5;E++)H(8,E,Z(E));H(8,7,Z(6)),H(8,8,Z(7)),H(7,8,Z(8));for(let E=9;E<15;E++)H(14-E,8,Z(E));for(let E=0;E<8;E++)H(i-1-E,8,Z(E));for(let E=8;E<15;E++)H(8,i-15+E,Z(E));H(8,i-8,!0)};se(0);let de=0;for(let p=i-1;p>=1;p-=2){p===6&&(p=5);for(let _=0;_<i;_++)for(let w=0;w<2;w++){const ne=p-w,Z=p+1&2?_:i-1-_;!Y[Z][ne]&&de<B.length*8&&(S[Z][ne]=(B[de>>>3]>>>7-(de&7)&1)!==0,de++)}}const U=[(p,_)=>(p+_)%2===0,(p,_)=>_%2===0,p=>p%3===0,(p,_)=>(p+_)%3===0,(p,_)=>(Math.floor(p/3)+Math.floor(_/2))%2===0,(p,_)=>p*_%2+p*_%3===0,(p,_)=>(p*_%2+p*_%3)%2===0,(p,_)=>((p+_)%2+p*_%3)%2===0],O=p=>{for(let _=0;_<i;_++)for(let w=0;w<i;w++)!Y[_][w]&&U[p](w,_)&&(S[_][w]=!S[_][w])},W=()=>{let p=0,_=0;for(let w=0;w<i;w++){let ne=1,Z=1;for(let E=0;E<i;E++)S[w][E]&&_++,E>0&&(ne=S[w][E]===S[w][E-1]?ne+1:1,Z=S[E][w]===S[E-1][w]?Z+1:1,ne===5?p+=3:ne>5&&p++,Z===5?p+=3:Z>5&&p++),w>0&&E>0&&S[w][E]===S[w-1][E]&&S[w][E]===S[w][E-1]&&S[w][E]===S[w-1][E-1]&&(p+=3)}return p+Math.floor(Math.abs(_*20-i*i*10)/(i*i))*10};let G=0,pe=1/0;for(let p=0;p<8;p++){O(p),se(p);const _=W();_<pe&&(pe=_,G=p),O(p)}return O(G),se(G),S}const Lt=1.4,Pt=60,bt=1/240,Et=2600,Yo=[[76,0],[77,2.02],[78,5.89],[79,10.04],[80,13.95],[81,15.91],[82,18.24],[83,18.95],[84,20.62],[85,21.5],[93,21.54],[94,24.04],[95,38.26],[96,62.61],[97,78.44],[98,99.99],[99,103.29]];function oo(e,t=30){const o=[{at:18/t,grab:!0},{at:19/t,turn:0},{at:20/t,turn:56.94},{at:21/t,turn:116.48,release:1760},{at:74/t,grab:!0}];return Yo.forEach(([r,s])=>o.push({at:r/t,turn:r>=94?21.54+(s-21.54)*e:s})),o.push({at:104/t,turn:21.54+(103.29-21.54)*e,release:85}),o}function xo(e,t){return{th:e,w:t,held:!1,grabTh:e,holdTh:e,grabAt:0,turns:null,target:null,restUntil:0,settle:!1,t:0}}function gt(e,t,o){const r=o?360:180,s=o==="back"?180:0,a=(e-s)/r;return(t>25?Math.ceil(a):t<-25?Math.floor(a):Math.round(a))*r+s}function bo(e,t,o){if(e.held){e.th=e.holdTh,e.w=0;return}if(e.target!==null){const c=2*Math.sqrt(110)*.62;e.w+=(-110*(e.th-e.target)-c*e.w)*o,e.th+=e.w*o,Math.abs(e.th-e.target)<.03&&Math.abs(e.w)<1.5&&(e.th=e.target,e.w=0,t.autoSpin&&(e.target=null,e.restUntil=e.t+1.4));return}const r=t.autoSpin&&e.t>=e.restUntil?t.idle:0;let s=(e.w-r)*Math.exp(-t.k1*o);const a=t.k0*o;s=Math.abs(s)<=a?0:s-Math.sign(s)*a,e.w=r+s,e.th+=e.w*o,!t.autoSpin&&e.settle&&Math.abs(e.w)<160&&(e.target=gt(e.th,e.w,t.side),e.settle=!1)}function no(e,t){const o=e.turns||[];let r=e.grabAt,s=0;for(const a of o){if(a.at>=t){const i=a.at-r;return i<=1e-9?a.turn:s+(a.turn-s)*(t-r)/i}r=a.at,s=a.turn}return s}function vo(e,t,o,r){for(let s=0;s<t.length;s++){const a=t[s];if(!(a.at<=o||a.at>r)){if(a.grab){e.held=!0,e.target=null,e.grabTh=e.th,e.holdTh=e.th,e.grabAt=a.at;const i=[];for(let c=s+1;c<t.length&&!(t[c].grab||(typeof t[c].turn=="number"&&i.push(t[c]),typeof t[c].release=="number"));c++);e.turns=i}typeof a.release=="number"&&e.held&&(e.holdTh=e.grabTh+(typeof a.turn=="number"?a.turn:no(e,a.at)),e.th=e.holdTh,e.held=!1,e.w=a.release,e.turns=null)}}e.held&&e.turns&&(e.holdTh=e.grabTh+no(e,r))}let At=null;function Go(){if(At)return At;const e={idle:42,k1:Lt,k0:Pt,autoSpin:!0,side:null},t=s=>{const a=oo(s),i=xo(0,42),c=Math.round(12/bt);for(let m=1;m<=c;m++){const l=m/240;vo(i,a,(m-1)/240,l),i.t=l,bo(i,e,bt)}return i.th};let o=.5,r=4;for(let s=0;s<40;s++){const a=(o+r)/2;t(a)<1800?o=a:r=a}return At={length:12,steps:oo((o+r)/2)},At}const Ko=[{label:"DATE",value:"FRI DEC 12"},{label:"TIME",value:"7:30 PM GMT+1:00"},{label:"USERNAME",value:"LOUIS.STUDIOS"}],ro=["#ecc94a","#f0a862","#f095ba","#e18ada","#b893f2"],io=1.328,le=2,dt=1.2,Zo=3*dt/360,vt=.866,yt=.5,yo=(e,t)=>({left:-(dt*e*vt+4),top:-(dt*e*yt+4),width:e*(1+dt*vt)+12,height:t+dt*e*yt+12});function Qo(e,t){const o=yo(e,t),r=o.width*vt+o.height*yt,s=o.left+o.width/2,a=o.top+o.height/2;return(s-r/2*vt)*vt+(a-r/2*yt)*yt}function Jo(e){const t=e.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);if(!t){const r=e.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);return r?[+r[1],+r[2],+r[3]]:[255,255,255]}let o=t[1];return o.length===3&&(o=o.split("").map(r=>r+r).join("")),[parseInt(o.slice(0,2),16),parseInt(o.slice(2,4),16),parseInt(o.slice(4,6),16)]}const ft=(e,t)=>{const[o,r,s]=Jo(e);return`rgba(${o}, ${r}, ${s}, ${t})`};function en(e,t){const o=.034*e,r=.057*e,s=e/2,a=le,i=c=>c.toFixed(2);return`M${i(a+o)} ${i(a)}H${i(a+s-r)}A${i(r)} ${i(r)} 0 0 0 ${i(a+s+r)} ${i(a)}H${i(a+e-o)}A${i(o)} ${i(o)} 0 0 1 ${i(a+e)} ${i(a+o)}V${i(a+t-o)}A${i(o)} ${i(o)} 0 0 1 ${i(a+e-o)} ${i(a+t)}H${i(a+s+r)}A${i(r)} ${i(r)} 0 0 0 ${i(a+s-r)} ${i(a+t)}H${i(a+o)}A${i(o)} ${i(o)} 0 0 1 ${i(a)} ${i(a+t-o)}V${i(a+o)}A${i(o)} ${i(o)} 0 0 1 ${i(a+o)} ${i(a)}Z`}function tn(e,t){const[o,r,s,a]=t.split(/[\s,]+/).map(Number),i=60/Math.max(s,a),c=(100-s*i)/2,m=(100-a*i)/2,l=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path transform='translate(${c.toFixed(2)} ${m.toFixed(2)}) scale(${i.toFixed(5)}) translate(${-o} ${-r})' d='${e}' fill='none' stroke='#000' stroke-width='${(4.6/i).toFixed(1)}' stroke-linejoin='round'/></svg>`;return`url("data:image/svg+xml,${encodeURIComponent(l)}")`}const on=`
.lsp-root{position:relative;overflow:hidden;isolation:isolate;touch-action:pan-y;cursor:grab;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;outline:none}
.lsp-root:active{cursor:grabbing}
.lsp-root:focus-visible .lsp-ring{opacity:1}
.lsp-ring{position:absolute;inset:6px;border-radius:14px;box-shadow:0 0 0 2px var(--lsp-ring);opacity:0;transition:opacity .2s;pointer-events:none}
.lsp-face{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.lsp-face *{box-sizing:border-box}
.lsp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;function nn({fields:e=Ko,link:t="https://louisstudios.dev",badge:o="LS",footer:r="louisstudios.dev",serial:s="#0042",markPath:a=Ho,markViewBox:i=Wo,autoSpin:c=!0,spinSpeed:m=42,friction:l=1,defaultAngle:h=20,side:b,defaultSide:F="front",onSideChange:V,onFlick:$,demo:X=!1,demoScript:D,background:q="#000000",cardColor:B="#fffcff",groundColor:S="#cbc6cb",inkColor:Y="#0b0b0c",badgeTextColor:H="#ffffff",lineColor:te="#cfccd2",colors:se=ro,sheen:de=1,font:U='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',monoFont:O='ui-monospace, "SF Mono", SFMono-Regular, Menlo, "Roboto Mono", Consolas, "Liberation Mono", monospace',ariaLabel:W="Invite pass",className:G,style:pe}){const p=x.useRef(null),_=x.useRef(null),w=[x.useRef(null),x.useRef(null)],ne=[x.useRef(null),x.useRef(null)],Z=[x.useRef(null),x.useRef(null)],E=[x.useRef(null),x.useRef(null)],Se=x.useRef(null),me=x.useId().replace(/:/g,""),[Te,ye]=x.useState({w:0,h:0}),[ge,We]=x.useState(!1),Ve=h+((b??F)==="back"?180:0),ve=x.useRef(xo(Ve,c?m:0)),M=x.useRef({params:{idle:m,k1:Lt*l,k0:Pt*l,autoSpin:c,side:b??null},demo:X,script:D||null,demoN:0,userAt:-1e9,side:Math.cos(Ve*Math.PI/180)>=0?"front":"back",onSideChange:V,onFlick:$,wake:()=>{},reduced:!1,grabX:0,pid:-1,samples:[]}).current;M.params={idle:m,k1:Lt*Math.max(.05,l),k0:Pt*Math.max(.05,l),autoSpin:c&&!ge,side:b??null},M.demo=X&&!ge,M.script=D||null,M.onSideChange=V,M.onFlick=$,M.reduced=ge,x.useLayoutEffect(()=>{const g=p.current;if(!g)return;const f=()=>ye({w:g.clientWidth,h:g.clientHeight});f();const N=new ResizeObserver(f);return N.observe(g),()=>N.disconnect()},[]),x.useEffect(()=>{const g=window.matchMedia?.("(prefers-reduced-motion: reduce)");if(!g)return;const f=()=>We(g.matches);return f(),g.addEventListener?.("change",f),()=>g.removeEventListener?.("change",f)},[]);const re=Math.max(0,Math.min(Te.h*.66,Te.w*.78*io)),k=re/io,z=Math.max(1.5,k*.006),ee=x.useCallback(g=>{const f=_.current;if(!f||!k)return;f.style.transform=`rotateY(${g.toFixed(3)}deg)`;const N=g*Math.PI/180,y=Math.sin(N),I=Math.cos(N)>=0,A=I?0:1,ce=I?-y:y,v=.5+.8*ce,n=ne[A].current;n&&(n.style.transform=`translate3d(${((v-1.1)*k).toFixed(2)}px,0,0)`);const R=Z[A].current;if(R){const oe=dt*k,K=((((I?.6:.025)-Zo*g)*k-Qo(k,re))%oe+oe)%oe;R.style.transform=`translate3d(${(K*vt).toFixed(2)}px,${(K*yt).toFixed(2)}px,0)`}const L=E[A].current;L&&(L.style.opacity=(Math.min(1,Math.abs(y)*1.15)*.55).toFixed(3),L.style.transform=`scaleX(${ce<0?1:-1})`);const j=I?"front":"back";j!==M.side&&(M.side=j,M.onSideChange?.(j))},[k]);x.useEffect(()=>{const g=p.current;if(!g||!k)return;let f=0,N=-1,y=0,I=!0;const A=ve.current,ce=L=>{f=0;const j=L/1e3;for(N<0&&(N=j),y+=Math.min(.1,Math.max(0,j-N)),N=j;y>=bt;){y-=bt;const ue=A.t+bt;if(M.demo&&(A.turns||!A.held&&ue-M.userAt>6)){const K=M.script||Go(),J=Math.max(1,Math.round(K.length*240)),he=M.demoN;M.demoN=he+1,vo(A,K.steps,he/240,M.demoN/240),M.demoN>=J&&(M.demoN=0)}A.t=ue,bo(A,M.params,bt)}if(!A.held&&Math.abs(A.th)>7200){const ue=Math.trunc(A.th/360)*360;A.th-=ue,A.grabTh-=ue,A.holdTh-=ue,A.target!==null&&(A.target-=ue)}ee(A.th+(A.held?0:A.w*y));const oe=A.held||A.target!==null||Math.abs(A.w)>.001||M.params.autoSpin||M.demo;I&&oe&&!document.hidden&&(f=requestAnimationFrame(ce))},v=()=>{f||!I||document.hidden||(N=-1,f=requestAnimationFrame(ce))};M.wake=v,ee(A.th),v();const n=new IntersectionObserver(([L])=>{I=L.isIntersecting,I?v():f&&(cancelAnimationFrame(f),f=0)});n.observe(g);const R=()=>{document.hidden&&f?(cancelAnimationFrame(f),f=0):v()};return document.addEventListener("visibilitychange",R),()=>{n.disconnect(),document.removeEventListener("visibilitychange",R),f&&cancelAnimationFrame(f),M.wake=()=>{}}},[k,ee]),x.useEffect(()=>{M.wake()},[c,X,ge,m,l,M]),x.useEffect(()=>{if(!b)return;const g=ve.current;b===M.side&&!g.held||(g.held=!1,g.target=gt(g.th,g.w>=0?100:-100,b),M.wake())},[b,M]),x.useEffect(()=>{if(!ge)return;const g=ve.current;g.w=0,M.wake()},[ge,M]);const u=()=>{M.userAt=ve.current.t,M.demoN=0,ve.current.held&&ve.current.turns&&(ve.current.held=!1,ve.current.turns=null)},De=g=>{if(g.button!==0||M.pid!==-1)return;const f=ve.current;u(),M.pid=g.pointerId,M.grabX=g.clientX,f.held=!0,f.turns=null,f.target=null,f.grabTh=f.th,f.holdTh=f.th,M.samples=[{t:performance.now(),th:f.th}];try{g.currentTarget.setPointerCapture(g.pointerId)}catch{}M.wake()},qe=g=>{if(g.pointerId!==M.pid)return;const f=ve.current,N=200/Math.max(120,k);f.holdTh=f.grabTh+(g.clientX-M.grabX)*N;const y=performance.now();for(M.samples.push({t:y,th:f.holdTh});M.samples.length>2&&y-M.samples[0].t>100;)M.samples.shift();M.userAt=f.t},Ie=g=>{if(g.pointerId!==M.pid)return;M.pid=-1;const f=ve.current,N=performance.now(),y=M.samples.filter(A=>N-A.t<=90);let I=0;if(y.length>=2&&N-y[y.length-1].t<60){const A=y[0],ce=y[y.length-1];I=(ce.th-A.th)/Math.max(16,ce.t-A.t)*1e3}I=Math.max(-Et,Math.min(Et,I)),f.th=f.holdTh,f.held=!1,f.settle=!0,M.reduced?(f.w=0,f.target=gt(f.th,I,M.params.side)):f.w=I,Math.abs(I)>200&&M.onFlick?.(I),M.userAt=f.t,M.wake()},C=g=>{Se.current&&(Se.current.textContent=g)},_e=g=>{const f=ve.current,N=g.key;if(["ArrowLeft","ArrowRight","Enter"," ","Home","End"].includes(N)){if(g.preventDefault(),u(),f.held=!1,N==="ArrowLeft"||N==="ArrowRight"){const y=N==="ArrowRight"?1:-1;if(M.reduced)f.target=gt(f.th+y*100,y,null);else{f.target=null;const I=y*(g.shiftKey?1500:720);f.w=(Math.sign(f.w)===y?f.w:0)+I,f.w=Math.max(-Et,Math.min(Et,f.w)),f.settle=!0,M.onFlick?.(f.w)}}else{const y=N==="Home"?"front":N==="End"||M.side==="front"?"back":"front";f.target=gt(f.th+(f.w>=0?1:-1)*.001,f.w>=0?1:-1,y),(N==="Enter"||N===" ")&&(f.target=gt(f.th+(f.w>=0?90:-90),f.w>=0?1:-1,y)),C(y==="front"?"Front of the pass":"Back of the pass")}M.wake()}},Q=x.useMemo(()=>t?jo(t):null,[t]),ie=x.useMemo(()=>{if(!Q)return"";let g="";return Q.forEach((f,N)=>f.forEach((y,I)=>y&&(g+=`M${I} ${N}h1v1h-1z`))),g},[Q]),be=x.useMemo(()=>tn(a,i),[a,i]),ke=k?`path("${en(k,re)}")`:void 0,ze=se.length?se:ro,Be=dt*k,st=[...ze,...ze.slice(0,-1).reverse()],Ye=`repeating-linear-gradient(120deg, ${st.map((g,f)=>`${g} ${(f/(st.length-1)*Be).toFixed(1)}px`).join(", ")})`,Ge=yo(k,re),Ke=Math.max(11,k*.038),Ze=Math.max(14,k*.0725),pt=Math.max(11,k*.04),lt=(g,f)=>g-.145*f,mt=[[.105,.1535],[.2726,.3207],[.442,.4925]],nt=g=>({left:-le,top:-le,width:k+le*2,height:re+le*2,clipPath:ke,WebkitClipPath:ke,background:S,transform:`${g?"rotateY(180deg) ":""}translateZ(${(z/2).toFixed(2)}px)`}),rt=g=>T(kt,{children:[d("div",{style:{position:"absolute",inset:0,WebkitMaskImage:be,maskImage:be,WebkitMaskSize:`${(k*.0455).toFixed(2)}px`,maskSize:`${(k*.0455).toFixed(2)}px`,WebkitMaskPosition:`${le}px ${le}px`,maskPosition:`${le}px ${le}px`,overflow:"hidden"},children:d("div",{ref:Z[g],style:{position:"absolute",left:le+Ge.left,top:le+Ge.top,width:Ge.width,height:Ge.height,background:Ye}})}),d("div",{ref:ne[g],style:{position:"absolute",left:le,top:le+.5*re-re,width:k*2.2,height:re*2,opacity:Math.max(0,Math.min(1,de)),background:`radial-gradient(${(k*.6).toFixed(1)}px ${(re*.86).toFixed(1)}px at 50% 50%, ${B} 0%, ${B} 58%, ${ft(B,.75)} 72%, ${ft(B,.25)} 88%, ${ft(B,0)} 100%)`}}),d("div",{ref:E[g],style:{position:"absolute",inset:0,opacity:0,background:`linear-gradient(90deg, ${ft(Y,0)} 0%, ${ft(Y,0)} 30%, ${ft(Y,.34)} 100%)`}}),d("div",{style:{position:"absolute",left:le,width:k,top:le+.785*re,height:Math.max(1,k*.0026),background:`repeating-linear-gradient(90deg, ${te} 0 ${(k*.016).toFixed(1)}px, transparent ${(k*.016).toFixed(1)}px ${(k*.027).toFixed(1)}px)`}})]}),Le=(g,f,N)=>{const[,,y,I]=i.split(/[\s,]+/).map(Number),A=g,ce=g*y/I;return d("svg",{viewBox:i,width:ce,height:A,style:{position:"absolute",left:le+f-ce/2,top:le+N-A/2,overflow:"visible"},"aria-hidden":"true",children:d("path",{d:a,fill:Y})})},it={width:"100%",height:"100%",minHeight:360,background:q,perspective:`${(k*2.98).toFixed(1)}px`,perspectiveOrigin:"50% 50%",["--lsp-ring"]:ft(B,.85),...pe},He=`${me}-hint`;return T("div",{ref:p,className:`lsp-root${G?" "+G:""}`,style:it,role:"group","aria-roledescription":"invite pass","aria-label":W,"aria-describedby":He,tabIndex:0,onPointerDown:De,onPointerMove:qe,onPointerUp:Ie,onPointerCancel:Ie,onLostPointerCapture:Ie,onKeyDown:_e,children:[d("style",{children:on}),k>0&&T("div",{ref:_,style:{position:"absolute",left:"50%",top:"50%",width:k,height:re,marginLeft:-k/2,marginTop:-re/2,transformStyle:"preserve-3d",transform:`rotateY(${ve.current.th}deg)`},children:[[-1,1].map(g=>d("div",{"aria-hidden":"true",style:{position:"absolute",left:(k-z)/2,top:.034*k,width:z,height:re-.068*k,background:te,transform:`translateX(${(g*k/2).toFixed(2)}px) rotateY(90deg)`}},g)),T("div",{ref:w[0],className:"lsp-face",style:nt(0),children:[rt(0),e.slice(0,3).map((g,f)=>T(x.Fragment,{children:[d("div",{style:{position:"absolute",left:le+.078*k,top:le+lt(mt[f][0]*re,Ke),fontFamily:O,fontSize:Ke,fontWeight:600,letterSpacing:k*.0022,lineHeight:1,whiteSpace:"nowrap",color:Y},children:g.label}),d("div",{style:{position:"absolute",left:le+.0765*k,top:le+lt(mt[f][1]*re,Ze),fontFamily:O,fontSize:Ze,fontWeight:400,lineHeight:1,whiteSpace:"nowrap",color:Y},children:g.value})]},f)),Le(.13*k,.861*k,.16*re),Q&&d("svg",{viewBox:`0 0 ${Q.length} ${Q.length}`,width:.141*k,height:.141*k,shapeRendering:"crispEdges",style:{position:"absolute",left:le+.0815*k,top:le+.605*re},role:"img","aria-label":`QR code: ${t}`,children:d("path",{d:ie,fill:Y})}),d("div",{style:{position:"absolute",left:le+.122*k-.0455*k,top:le+.871*re-.0455*k,width:.091*k,height:.091*k,borderRadius:"50%",background:Y,color:H,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:U,fontWeight:800,fontSize:Math.max(11,k*.05),letterSpacing:-.04*k*.05},children:o}),d("div",{style:{position:"absolute",left:le+.213*k,top:le+.871*re,transform:"translateY(-50%)",maxWidth:Math.max(0,k*(1-.072-.213-.035)-s.length*.62*Ke),overflow:"hidden",textOverflow:"ellipsis",padding:"0.2em 0",fontFamily:U,fontWeight:600,fontSize:pt,lineHeight:1,whiteSpace:"nowrap",color:Y},children:r}),d("div",{style:{position:"absolute",right:le+.072*k,top:le+.866*re,transform:"translateY(-50%)",fontFamily:O,fontWeight:500,fontSize:Ke,lineHeight:1,whiteSpace:"nowrap",color:Y},children:s})]}),T("div",{ref:w[1],className:"lsp-face",style:nt(1),"aria-hidden":"true",children:[rt(1),Le(.32*re,.5*k,.415*re)]})]}),d("span",{className:"lsp-ring","aria-hidden":"true"}),d("span",{id:He,className:"lsp-sr",children:"Drag or use the arrow keys to spin it. Enter turns it over."}),d("span",{ref:Se,className:"lsp-sr","aria-live":"polite"})]})}var rn=`#version 300 es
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
}`,ao=1920*1080*4,an=class{constructor(e,t,o,r,s=0,a=0,i=2,c=ao,m=[]){P(this,"parentElement");P(this,"canvasElement");P(this,"gl");P(this,"program",null);P(this,"uniformLocations",{});P(this,"fragmentShader");P(this,"rafId",null);P(this,"lastRenderTime",0);P(this,"currentFrame",0);P(this,"speed",0);P(this,"currentSpeed",0);P(this,"providedUniforms");P(this,"mipmaps",[]);P(this,"hasBeenDisposed",!1);P(this,"resolutionChanged",!0);P(this,"textures",new Map);P(this,"minPixelRatio");P(this,"maxPixelCount");P(this,"isSafari",cn());P(this,"uniformCache",{});P(this,"textureUnitMap",new Map);P(this,"initProgram",()=>{const e=sn(this.gl,rn,this.fragmentShader);e&&(this.program=e)});P(this,"setupPositionAttribute",()=>{const e=this.gl.getAttribLocation(this.program,"a_position"),t=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,t);const o=[-1,-1,1,-1,-1,1,-1,1,1,-1,1,1];this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array(o),this.gl.STATIC_DRAW),this.gl.enableVertexAttribArray(e),this.gl.vertexAttribPointer(e,2,this.gl.FLOAT,!1,0,0)});P(this,"setupUniforms",()=>{const e={u_time:this.gl.getUniformLocation(this.program,"u_time"),u_pixelRatio:this.gl.getUniformLocation(this.program,"u_pixelRatio"),u_resolution:this.gl.getUniformLocation(this.program,"u_resolution")};Object.entries(this.providedUniforms).forEach(([t,o])=>{if(e[t]=this.gl.getUniformLocation(this.program,t),o instanceof HTMLImageElement){const r=`${t}AspectRatio`;e[r]=this.gl.getUniformLocation(this.program,r)}}),this.uniformLocations=e});P(this,"renderScale",1);P(this,"parentWidth",0);P(this,"parentHeight",0);P(this,"parentDevicePixelWidth",0);P(this,"parentDevicePixelHeight",0);P(this,"devicePixelsSupported",!1);P(this,"resizeObserver",null);P(this,"setupResizeObserver",()=>{this.resizeObserver=new ResizeObserver(([e])=>{if(e?.borderBoxSize[0]){const t=e.devicePixelContentBoxSize?.[0];t!==void 0&&(this.devicePixelsSupported=!0,this.parentDevicePixelWidth=t.inlineSize,this.parentDevicePixelHeight=t.blockSize),this.parentWidth=e.borderBoxSize[0].inlineSize,this.parentHeight=e.borderBoxSize[0].blockSize}this.handleResize()}),this.resizeObserver.observe(this.parentElement)});P(this,"handleVisualViewportChange",()=>{this.resizeObserver?.disconnect(),this.setupResizeObserver()});P(this,"handleResize",()=>{let e=0,t=0;const o=Math.max(1,window.devicePixelRatio),r=visualViewport?.scale??1;if(this.devicePixelsSupported){const l=Math.max(1,this.minPixelRatio/o);e=this.parentDevicePixelWidth*l*r,t=this.parentDevicePixelHeight*l*r}else{let l=Math.max(o,this.minPixelRatio)*r;if(this.isSafari){const h=un();l*=Math.max(1,h)}e=Math.round(this.parentWidth)*l,t=Math.round(this.parentHeight)*l}const s=Math.sqrt(this.maxPixelCount)/Math.sqrt(e*t),a=Math.min(1,s),i=Math.round(e*a),c=Math.round(t*a),m=i/Math.round(this.parentWidth);(this.canvasElement.width!==i||this.canvasElement.height!==c||this.renderScale!==m)&&(this.renderScale=m,this.canvasElement.width=i,this.canvasElement.height=c,this.resolutionChanged=!0,this.gl.viewport(0,0,this.gl.canvas.width,this.gl.canvas.height),this.render(performance.now()))});P(this,"render",e=>{if(this.hasBeenDisposed)return;if(this.program===null){console.warn("Tried to render before program or gl was initialized");return}const t=e-this.lastRenderTime;this.lastRenderTime=e,this.currentSpeed!==0&&(this.currentFrame+=t*this.currentSpeed),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.useProgram(this.program),this.gl.uniform1f(this.uniformLocations.u_time,this.currentFrame*.001),this.resolutionChanged&&(this.gl.uniform2f(this.uniformLocations.u_resolution,this.gl.canvas.width,this.gl.canvas.height),this.gl.uniform1f(this.uniformLocations.u_pixelRatio,this.renderScale),this.resolutionChanged=!1),this.gl.drawArrays(this.gl.TRIANGLES,0,6),this.currentSpeed!==0?this.requestRender():this.rafId=null});P(this,"requestRender",()=>{this.rafId!==null&&cancelAnimationFrame(this.rafId),this.rafId=requestAnimationFrame(this.render)});P(this,"setTextureUniform",(e,t)=>{if(!t.complete||t.naturalWidth===0)throw new Error(`Paper Shaders: image for uniform ${e} must be fully loaded`);const o=this.textures.get(e);o&&this.gl.deleteTexture(o),this.textureUnitMap.has(e)||this.textureUnitMap.set(e,this.textureUnitMap.size);const r=this.textureUnitMap.get(e);this.gl.activeTexture(this.gl.TEXTURE0+r);const s=this.gl.createTexture();this.gl.bindTexture(this.gl.TEXTURE_2D,s),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.gl.RGBA,this.gl.UNSIGNED_BYTE,t),this.mipmaps.includes(e)&&(this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR));const a=this.gl.getError();if(a!==this.gl.NO_ERROR||s===null){console.error("Paper Shaders: WebGL error when uploading texture:",a);return}this.textures.set(e,s);const i=this.uniformLocations[e];if(i){this.gl.uniform1i(i,r);const c=`${e}AspectRatio`,m=this.uniformLocations[c];if(m){const l=t.naturalWidth/t.naturalHeight;this.gl.uniform1f(m,l)}}});P(this,"areUniformValuesEqual",(e,t)=>e===t?!0:Array.isArray(e)&&Array.isArray(t)&&e.length===t.length?e.every((o,r)=>this.areUniformValuesEqual(o,t[r])):!1);P(this,"setUniformValues",e=>{this.gl.useProgram(this.program),Object.entries(e).forEach(([t,o])=>{let r=o;if(o instanceof HTMLImageElement&&(r=`${o.src.slice(0,200)}|${o.naturalWidth}x${o.naturalHeight}`),this.areUniformValuesEqual(this.uniformCache[t],r))return;this.uniformCache[t]=r;const s=this.uniformLocations[t];if(!s){console.warn(`Uniform location for ${t} not found`);return}if(o instanceof HTMLImageElement)this.setTextureUniform(t,o);else if(Array.isArray(o)){let a=null,i=null;if(o[0]!==void 0&&Array.isArray(o[0])){const c=o[0].length;if(o.every(m=>m.length===c))a=o.flat(),i=c;else{console.warn(`All child arrays must be the same length for ${t}`);return}}else a=o,i=a.length;switch(i){case 2:this.gl.uniform2fv(s,a);break;case 3:this.gl.uniform3fv(s,a);break;case 4:this.gl.uniform4fv(s,a);break;case 9:this.gl.uniformMatrix3fv(s,!1,a);break;case 16:this.gl.uniformMatrix4fv(s,!1,a);break;default:console.warn(`Unsupported uniform array length: ${i}`)}}else typeof o=="number"?this.gl.uniform1f(s,o):typeof o=="boolean"?this.gl.uniform1i(s,o?1:0):console.warn(`Unsupported uniform type for ${t}: ${typeof o}`)})});P(this,"getCurrentFrame",()=>this.currentFrame);P(this,"setFrame",e=>{this.currentFrame=e,this.lastRenderTime=performance.now(),this.render(performance.now())});P(this,"setSpeed",(e=1)=>{this.speed=e,this.setCurrentSpeed(document.hidden?0:e)});P(this,"setCurrentSpeed",e=>{this.currentSpeed=e,this.rafId===null&&e!==0&&(this.lastRenderTime=performance.now(),this.rafId=requestAnimationFrame(this.render)),this.rafId!==null&&e===0&&(cancelAnimationFrame(this.rafId),this.rafId=null)});P(this,"setMaxPixelCount",(e=ao)=>{this.maxPixelCount=e,this.handleResize()});P(this,"setMinPixelRatio",(e=2)=>{this.minPixelRatio=e,this.handleResize()});P(this,"setUniforms",e=>{this.setUniformValues(e),this.providedUniforms={...this.providedUniforms,...e},this.render(performance.now())});P(this,"handleDocumentVisibilityChange",()=>{this.setCurrentSpeed(document.hidden?0:this.speed)});P(this,"dispose",()=>{this.hasBeenDisposed=!0,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.gl&&this.program&&(this.textures.forEach(e=>{this.gl.deleteTexture(e)}),this.textures.clear(),this.gl.deleteProgram(this.program),this.program=null,this.gl.bindBuffer(this.gl.ARRAY_BUFFER,null),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,null),this.gl.bindRenderbuffer(this.gl.RENDERBUFFER,null),this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null),this.gl.getError()),this.resizeObserver&&(this.resizeObserver.disconnect(),this.resizeObserver=null),visualViewport?.removeEventListener("resize",this.handleVisualViewportChange),document.removeEventListener("visibilitychange",this.handleDocumentVisibilityChange),this.uniformLocations={},this.canvasElement.remove(),delete this.parentElement.paperShaderMount});if(e instanceof HTMLElement)this.parentElement=e;else throw new Error("Paper Shaders: parent element must be an HTMLElement");if(!document.querySelector("style[data-paper-shader]")){const b=document.createElement("style");b.innerHTML=ln,b.setAttribute("data-paper-shader",""),document.head.prepend(b)}const l=document.createElement("canvas");this.canvasElement=l,this.parentElement.prepend(l),this.fragmentShader=t,this.providedUniforms=o,this.mipmaps=m,this.currentFrame=a,this.minPixelRatio=i,this.maxPixelCount=c;const h=l.getContext("webgl2",r);if(!h)throw new Error("Paper Shaders: WebGL is not supported in this browser");this.gl=h,this.initProgram(),this.setupPositionAttribute(),this.setupUniforms(),this.setUniformValues(this.providedUniforms),this.setupResizeObserver(),visualViewport?.addEventListener("resize",this.handleVisualViewportChange),this.setSpeed(s),this.parentElement.setAttribute("data-paper-shader",""),this.parentElement.paperShaderMount=this,document.addEventListener("visibilitychange",this.handleDocumentVisibilityChange)}};function so(e,t,o){const r=e.createShader(t);return r?(e.shaderSource(r,o),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(console.error("An error occurred compiling the shaders: "+e.getShaderInfoLog(r)),e.deleteShader(r),null)):null}function sn(e,t,o){const r=e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT),s=r?r.precision:null;s&&s<23&&(t=t.replace(/precision\s+(lowp|mediump)\s+float;/g,"precision highp float;"),o=o.replace(/precision\s+(lowp|mediump)\s+float/g,"precision highp float").replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g,"$1 highp $3"));const a=so(e,e.VERTEX_SHADER,t),i=so(e,e.FRAGMENT_SHADER,o);if(!a||!i)return null;const c=e.createProgram();return c?(e.attachShader(c,a),e.attachShader(c,i),e.linkProgram(c),e.getProgramParameter(c,e.LINK_STATUS)?(e.detachShader(c,a),e.detachShader(c,i),e.deleteShader(a),e.deleteShader(i),c):(console.error("Unable to initialize the shader program: "+e.getProgramInfoLog(c)),e.deleteProgram(c),e.deleteShader(a),e.deleteShader(i),null)):null}var ln=`@layer paper-shaders {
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
}`;function cn(){const e=navigator.userAgent.toLowerCase();return e.includes("safari")&&!e.includes("chrome")&&!e.includes("android")}function un(){const e=visualViewport?.scale??1,t=visualViewport?.width??window.innerWidth,o=window.innerWidth-document.documentElement.clientWidth,r=e*t+o,s=outerWidth/r,a=Math.round(100*s);return a%5===0?a/100:a===33?1/3:a===67?2/3:a===133?4/3:s}var fn={fit:"contain",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},dn={fit:"none",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},_o={none:0,contain:1,cover:2},wo=`
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
`,hn=`
  float hash11(float p) {
    p = fract(p * 0.3183099) + 0.1;
    p *= p + 19.19;
    return fract(p * p);
  }
`,So=`
  float hash21(vec2 p) {
    p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
  }
`,pn=`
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
`,mn=`#version 300 es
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

${pn}
${wo}
${hn}
${So}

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
`,gn={simplex:1,warp:2,dots:3,wave:4,ripple:5,swirl:6,sphere:7},Co={random:1,"2x2":2,"4x4":3,"8x8":4},xn=`#version 300 es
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


${So}
${wo}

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
`;function Mt(e){if(Array.isArray(e))return e.length===4?e:e.length===3?[...e,1]:Nt;if(typeof e!="string")return Nt;let t,o,r,s=1;if(e.startsWith("#"))[t,o,r,s]=bn(e);else if(e.startsWith("rgb"))[t,o,r,s]=vn(e);else if(e.startsWith("hsl"))[t,o,r,s]=_n(yn(e));else return console.error("Unsupported color format",e),Nt;return[$t(t,0,1),$t(o,0,1),$t(r,0,1),$t(s,0,1)]}function bn(e){e=e.replace(/^#/,""),e.length===3&&(e=e.split("").map(a=>a+a).join("")),e.length===6&&(e=e+"ff");const t=parseInt(e.slice(0,2),16)/255,o=parseInt(e.slice(2,4),16)/255,r=parseInt(e.slice(4,6),16)/255,s=parseInt(e.slice(6,8),16)/255;return[t,o,r,s]}function vn(e){const t=e.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??"0")/255,parseInt(t[2]??"0")/255,parseInt(t[3]??"0")/255,t[4]===void 0?1:parseFloat(t[4])]:[0,0,0,1]}function yn(e){const t=e.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??"0"),parseInt(t[2]??"0"),parseInt(t[3]??"0"),t[4]===void 0?1:parseFloat(t[4])]:[0,0,0,1]}function _n(e){const[t,o,r,s]=e,a=t/360,i=o/100,c=r/100;let m,l,h;if(o===0)m=l=h=c;else{const b=($,X,D)=>(D<0&&(D+=1),D>1&&(D-=1),D<.16666666666666666?$+(X-$)*6*D:D<.5?X:D<.6666666666666666?$+(X-$)*(.6666666666666666-D)*6:$),F=c<.5?c*(1+i):c+i-c*i,V=2*c-F;m=b(V,F,a+1/3),l=b(V,F,a),h=b(V,F,a-1/3)}return[m,l,h,s]}var $t=(e,t,o)=>Math.min(Math.max(e,t),o),Nt=[0,0,0,1];function wn(){if(typeof window>"u"){console.warn("Paper Shaders: can’t create an image on the server");return}const e=new Image;return e.src=Sn,e}var Sn="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";function Cn(e){const t=x.useRef(void 0),o=x.useCallback(r=>{const s=e.map(a=>{if(a!=null){if(typeof a=="function"){const i=a,c=i(r);return typeof c=="function"?c:()=>{i(null)}}return a.current=r,()=>{a.current=null}}});return()=>{s.forEach(a=>a?.())}},e);return x.useMemo(()=>e.every(r=>r==null)?null:r=>{t.current&&(t.current(),t.current=void 0),r!=null&&(t.current=o(r))},e)}function lo(e){if(e.naturalWidth<1024&&e.naturalHeight<1024){if(e.naturalWidth<1||e.naturalHeight<1)return;const t=e.naturalWidth/e.naturalHeight;e.width=Math.round(t>1?1024*t:1024),e.height=Math.round(t>1?1024:1024/t)}}async function co(e){const t={},o=[],r=a=>{try{return a.startsWith("/")||new URL(a),!0}catch{return!1}},s=a=>{try{return a.startsWith("/")?!1:new URL(a,window.location.origin).origin!==window.location.origin}catch{return!1}};return Object.entries(e).forEach(([a,i])=>{if(typeof i=="string"){if(!i){t[a]=wn();return}if(!r(i)){console.warn(`Uniform "${a}" has invalid URL "${i}". Skipping image loading.`);return}const c=new Promise((m,l)=>{const h=new Image;s(i)&&(h.crossOrigin="anonymous"),h.onload=()=>{lo(h),t[a]=h,m()},h.onerror=()=>{console.error(`Could not set uniforms. Failed to load image at ${i}`),l()},h.src=i});o.push(c)}else i instanceof HTMLImageElement&&lo(i),t[a]=i}),await Promise.all(o),t}var Ht=x.forwardRef(function({fragmentShader:t,uniforms:o,webGlContextAttributes:r,speed:s=0,frame:a=0,width:i,height:c,minPixelRatio:m,maxPixelCount:l,mipmaps:h,style:b,...F},V){const[$,X]=x.useState(!1),D=x.useRef(null),q=x.useRef(null),B=x.useRef(r);x.useEffect(()=>((async()=>{const H=await co(o);D.current&&!q.current&&(q.current=new an(D.current,t,H,B.current,s,a,m,l,h),X(!0))})(),()=>{q.current?.dispose(),q.current=null}),[t]),x.useEffect(()=>{let Y=!1;return(async()=>{const te=await co(o);Y||q.current?.setUniforms(te)})(),()=>{Y=!0}},[o,$]),x.useEffect(()=>{q.current?.setSpeed(s)},[s,$]),x.useEffect(()=>{q.current?.setMaxPixelCount(l)},[l,$]),x.useEffect(()=>{q.current?.setMinPixelRatio(m)},[m,$]),x.useEffect(()=>{q.current?.setFrame(a)},[a,$]);const S=Cn([D,V]);return xe.jsx("div",{ref:S,style:i!==void 0||c!==void 0?{width:typeof i=="string"&&isNaN(+i)===!1?+i:i,height:typeof c=="string"&&isNaN(+c)===!1?+c:c,...b}:b,...F})});Ht.displayName="ShaderMount";function kn(e,t){for(const o in e){if(o==="colors"){const r=Array.isArray(e.colors),s=Array.isArray(t.colors);if(!r||!s){if(Object.is(e.colors,t.colors)===!1)return!1;continue}if(e.colors?.length!==t.colors?.length||!e.colors?.every((a,i)=>a===t.colors?.[i]))return!1;continue}if(Object.is(e[o],t[o])===!1)return!1}return!0}var Ee={name:"Default",params:{...dn,speed:1,frame:0,scale:.6,colorBack:"#000000",colorFront:"#00b2ff",shape:"sphere",type:"4x4",size:2}},ko=x.memo(function({speed:t=Ee.params.speed,frame:o=Ee.params.frame,colorBack:r=Ee.params.colorBack,colorFront:s=Ee.params.colorFront,shape:a=Ee.params.shape,type:i=Ee.params.type,pxSize:c,size:m=c===void 0?Ee.params.size:c,fit:l=Ee.params.fit,scale:h=Ee.params.scale,rotation:b=Ee.params.rotation,originX:F=Ee.params.originX,originY:V=Ee.params.originY,offsetX:$=Ee.params.offsetX,offsetY:X=Ee.params.offsetY,worldWidth:D=Ee.params.worldWidth,worldHeight:q=Ee.params.worldHeight,...B}){const S={u_colorBack:Mt(r),u_colorFront:Mt(s),u_shape:gn[a],u_type:Co[i],u_pxSize:m,u_fit:_o[l],u_scale:h,u_rotation:b,u_offsetX:$,u_offsetY:X,u_originX:F,u_originY:V,u_worldWidth:D,u_worldHeight:q};return xe.jsx(Ht,{...B,speed:t,frame:o,fragmentShader:mn,uniforms:S})}),we={name:"Default",params:{...fn,fit:"cover",speed:0,frame:0,colorFront:"#94ffaf",colorBack:"#000c38",colorHighlight:"#eaff94",type:"8x8",size:2,colorSteps:2,originalColors:!1,inverted:!1}},Mn=x.memo(function({speed:t=we.params.speed,frame:o=we.params.frame,colorFront:r=we.params.colorFront,colorBack:s=we.params.colorBack,colorHighlight:a=we.params.colorHighlight,image:i="",type:c=we.params.type,colorSteps:m=we.params.colorSteps,originalColors:l=we.params.originalColors,inverted:h=we.params.inverted,pxSize:b,size:F=b===void 0?we.params.size:b,fit:V=we.params.fit,scale:$=we.params.scale,rotation:X=we.params.rotation,originX:D=we.params.originX,originY:q=we.params.originY,offsetX:B=we.params.offsetX,offsetY:S=we.params.offsetY,worldWidth:Y=we.params.worldWidth,worldHeight:H=we.params.worldHeight,...te}){const se={u_image:i,u_colorFront:Mt(r),u_colorBack:Mt(s),u_colorHighlight:Mt(a),u_type:Co[c],u_pxSize:F,u_colorSteps:m,u_originalColors:l,u_inverted:h,u_fit:_o[V],u_rotation:X,u_scale:$,u_offsetX:B,u_offsetY:S,u_originX:D,u_originY:q,u_worldWidth:Y,u_worldHeight:H};return xe.jsx(Ht,{...te,speed:t,frame:o,fragmentShader:xn,uniforms:se})},kn),Ae=741,ht={aspect:741/425,cornerRadius:25/Ae,notchRadius:21/Ae,perforation:562/Ae},$e={padding:57/Ae,labelTop:58/Ae,labelSize:19.72/Ae,labelLead:28/Ae,labelTracking:.016,nameTop:185/Ae,nameSize:64.79/Ae,nameLead:65/Ae,nameTracking:-.01,footerTop:348/Ae,footerSize:19.72/Ae,footerTracking:.016,stubSize:67.61/Ae,stubTracking:0,stubOpacity:.88,watermarkSize:144/Ae,watermarkOpacity:.6,watermarkColor:"#ffdcbe",inkColor:"#5a3520"},St={engine:"generative",colorBack:"#ef671c",colorFront:"#ffc691",colorHighlight:"#fe9046",shape:"warp",type:"random",size:.5,colorSteps:4,originalColors:!0,scale:1,rotation:0,offsetX:0,offsetY:0,speed:.4},Ct={centreX:.62,centreY:.3,radius:.58,midStop:.45,colorLight:"#ffc691",colorMid:"#fe9046",colorDark:"#ef671c"};function Mo(e,t,o=ht){const r=o.cornerRadius*e,s=o.notchRadius*e,a=o.perforation*e;return[`M ${r} 0`,`L ${a-s} 0`,`A ${s} ${s} 0 0 0 ${a+s} 0`,`L ${e-r} 0`,`A ${r} ${r} 0 0 0 ${e} ${r}`,`L ${e} ${t-r}`,`A ${r} ${r} 0 0 0 ${e-r} ${t}`,`L ${a+s} ${t}`,`A ${s} ${s} 0 0 0 ${a-s} ${t}`,`L ${r} ${t}`,`A ${r} ${r} 0 0 0 0 ${t-r}`,`L 0 ${r}`,`A ${r} ${r} 0 0 0 ${r} 0`,"Z"].join(" ")}function Rn(e,t=3){const o=e.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const r=[];for(const s of o.split(" "))r.length<t?r.push(s):r[r.length-1]=`${r[r.length-1]} ${s}`;return r}function Tn(e,t){if(e.length===0)return 1;const{availableWidth:o,availableHeight:r,fontSize:s,lineHeight:a,tracking:i}=t;if(s<=0||o<=0)return 1;const c=Math.max(...e.map(h=>h.length)),m=(.6+i)*s,l=e.length*a;return Math.max(.05,Math.min(1,m>0?o/(c*m):1,l>0&&r>0?r/l:1))}var uo="(prefers-reduced-motion: reduce)";function Ro(){return x.useSyncExternalStore(e=>{const t=window.matchMedia(uo);return t.addEventListener("change",e),()=>t.removeEventListener("change",e)},()=>window.matchMedia(uo).matches,()=>!1)}function En(e){const[t,o]=x.useState({x:0,y:0}),r=Ro(),s=e>0&&!r;return x.useEffect(()=>{if(!s)return;let a=0,i=0;const c=m=>{i||(i=m);const l=(m-i)/1e3*e;o({x:.06*Math.sin(.37*l),y:.045*Math.cos(.23*l)}),a=requestAnimationFrame(c)};return a=requestAnimationFrame(c),()=>cancelAnimationFrame(a)},[s,e]),s?t:{x:0,y:0}}function An(e,t){if(typeof document>"u")return"";const o=512,r=Math.max(1,Math.round(o/t)),s=document.createElement("canvas");s.width=o,s.height=r;const a=s.getContext("2d");if(!a)return"";a.fillStyle=e.colorDark,a.fillRect(0,0,o,r);const i=a.createRadialGradient(o*e.centreX,r*e.centreY,0,o*e.centreX,r*e.centreY,Math.max(1,o*e.radius));return i.addColorStop(0,e.colorLight),i.addColorStop(Math.min(.99,Math.max(.01,e.midStop)),e.colorMid),i.addColorStop(1,e.colorDark),a.fillStyle=i,a.fillRect(0,0,o,r),s.toDataURL("image/png")}function fo({name:e,presenter:t,event:o,venue:r,dates:s,stubText:a,watermark:i,width:c=Ae,geometry:m=ht,layout:l=$e,texture:h=St,gradient:b=Ct,className:F}){const V=c/m.aspect,$=m.perforation*c,X=Ro(),D=En(h.engine==="image"?h.speed:0),q=Rn(e),B=Tn(q,{availableWidth:$-l.padding*c-.03*c,availableHeight:l.footerTop*c-l.nameTop*c-.02*c,fontSize:l.nameSize*c,lineHeight:l.nameLead*c,tracking:l.nameTracking}),S=x.useMemo(()=>h.engine==="image"?An(b,m.aspect):"",[h.engine,b,m.aspect]),Y={position:"absolute",inset:0,width:c,height:V};return xe.jsxs("div",{className:`relative select-none ${F??""}`,style:{width:c,height:V,clipPath:`path('${Mo(c,V,m)}')`},children:[xe.jsx("div",{className:"absolute inset-0",style:{background:h.colorBack}}),h.engine==="image"&&S?xe.jsx(Mn,{image:S,colorBack:h.colorBack,colorFront:h.colorFront,colorHighlight:h.colorHighlight,type:h.type,size:h.size,colorSteps:h.colorSteps,originalColors:h.originalColors,scale:h.scale,rotation:h.rotation,offsetX:h.offsetX+D.x,offsetY:h.offsetY+D.y,fit:"cover",style:Y}):xe.jsx(ko,{colorBack:h.colorBack,colorFront:h.colorFront,shape:h.shape,type:h.type,size:h.size,scale:h.scale,rotation:h.rotation,offsetX:h.offsetX,offsetY:h.offsetY,speed:X?0:h.speed,style:Y}),xe.jsx("div",{className:"absolute top-0 bottom-0",style:{left:$,width:Math.max(1,.0022*c),backgroundImage:`repeating-linear-gradient(to bottom, ${l.inkColor}55 0 ${.012*c}px, transparent ${.012*c}px ${.024*c}px)`}}),xe.jsx("div",{className:"pointer-events-none absolute grid place-items-center font-bold tabular-nums",style:{left:$,top:0,width:c-$,height:V,color:l.watermarkColor,opacity:l.watermarkOpacity},children:xe.jsx("span",{style:{writingMode:"vertical-rl",fontSize:l.watermarkSize*c,lineHeight:1,letterSpacing:"-0.04em"},children:i})}),xe.jsxs("div",{className:"absolute inset-0",style:{color:l.inkColor},children:[xe.jsxs("div",{className:"absolute whitespace-pre uppercase",style:{left:l.padding*c,top:l.labelTop*c,fontSize:l.labelSize*c,lineHeight:`${l.labelLead*c}px`,letterSpacing:`${l.labelTracking}em`},children:[t,`
`,o]}),xe.jsx("div",{className:"absolute font-medium",style:{left:l.padding*c,top:l.nameTop*c,fontSize:l.nameSize*c*B,lineHeight:`${l.nameLead*c*B}px`,letterSpacing:`${l.nameTracking}em`},children:q.map((H,te)=>xe.jsx("div",{children:H},te))}),xe.jsxs("div",{className:"absolute whitespace-nowrap uppercase",style:{left:l.padding*c,top:l.footerTop*c,fontSize:l.footerSize*c,letterSpacing:`${l.footerTracking}em`},children:[r," · ",s]}),xe.jsx("div",{className:"absolute grid place-items-center font-medium whitespace-nowrap uppercase",style:{left:$,top:0,width:c-$,height:V,fontSize:l.stubSize*c,letterSpacing:`${l.stubTracking}em`,opacity:l.stubOpacity},children:xe.jsx("span",{style:{writingMode:"vertical-rl"},children:a})})]})]})}function $n({children:e,clipPath:t,maxTilt:o=9,scale:r=1.02,glare:s=.16,className:a}){const i=x.useRef(null),c=x.useRef(null),[m,l]=x.useState(!1),h=x.useCallback(F=>{const V=i.current;if(!V)return;const $=V.getBoundingClientRect(),X=(F.clientX-$.left)/$.width-.5,D=(F.clientY-$.top)/$.height-.5;V.style.transform=`perspective(1200px) rotateX(${-(D*2)*o}deg) rotateY(${X*2*o}deg) scale(${r})`,c.current&&(c.current.style.background=`radial-gradient(38% 55% at ${(X+.5)*100}% ${(D+.5)*100}%, rgba(255,255,255,${s}) 0%, rgba(255,255,255,0) 70%)`)},[o,r,s]),b=x.useCallback(()=>{l(!1),i.current&&(i.current.style.transform="perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)"),c.current&&(c.current.style.background="transparent")},[]);return xe.jsxs("div",{ref:i,onPointerEnter:()=>l(!0),onPointerMove:h,onPointerLeave:b,className:`relative w-fit will-change-transform ${a??""}`,style:{transition:m?"none":"transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",transform:"perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)",transformStyle:"preserve-3d"},children:[e,s>0&&xe.jsx("div",{ref:c,"aria-hidden":!0,className:"pointer-events-none absolute inset-0",style:{clipPath:t,transition:m?"none":"background 420ms ease-out"}})]})}function Bn({tilt:e,...t}){const o=t.width??Ae,r=t.geometry??ht;return e===!1?xe.jsx(fo,{...t}):xe.jsx($n,{clipPath:`path('${Mo(o,o/r.aspect,r)}')`,...e,children:xe.jsx(fo,{...t})})}const Un='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Helvetica Neue", Arial, sans-serif',ae=e=>`calc(var(--bc-u, 1px) * ${e})`;function Re(e,t){const o=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((e||"").trim());if(!o)return t;let r=o[1];r.length===3&&(r=r[0]+r[0]+r[1]+r[1]+r[2]+r[2]);const s=parseInt(r,16);return[(s>>16&255)/255,(s>>8&255)/255,(s&255)/255]}const Me=(e,t)=>`rgba(${Math.round(e[0]*255)}, ${Math.round(e[1]*255)}, ${Math.round(e[2]*255)}, ${t})`,xt=(e,t,o)=>Math.min(o,Math.max(t,e)),wt=(e,t,o)=>{const r=xt((o-e)/(t-e),0,1);return r*r*(3-2*r)},Fn="attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }",Vn=`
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
}`;function zn({children:e,after:t,label:o="Hold to burn",holdMs:r=1600,burnMs:s=4e3,restoreMs:a=2400,burned:i,defaultBurned:c=!1,onBurnedChange:m,onConfirm:l,onCancel:h,onAfterAction:b,colors:F=["#6e0f14","#ee4136","#ff9a2e","#fffaf2"],glow:V="#5a3df2",background:$="#ffffff",afterBackground:X="#050507",font:D=Un,disabled:q=!1,demo:B=!1,className:S,style:Y}){const H=x.useRef(null),te=x.useRef(null),se=x.useRef(null),de=x.useRef(null),U=x.useRef(null),O=x.useRef(null),W=i!==void 0?i:c,[G,pe]=x.useState(W?"after":"before"),[p,_]=x.useState(!1),[w,ne]=x.useState(!1),[Z,E]=x.useState(""),Se=x.useId(),me=x.useRef({phase:W?"burned":"idle",c:0,p:W?1:0,hold:!1,demoHold:!1,demoT:0,since:1e9,ox:0,oy:0,w:0,h:0,t0:0,last:0,raf:0,lastTouch:-1e9,seed:3.7}),Te=x.useRef({holdMs:r,burnMs:s,restoreMs:a,onBurnedChange:m,onConfirm:l,onCancel:h,colors:F,glow:V,background:$,afterBackground:X,demo:B,disabled:q,controlled:i!==void 0});Te.current={holdMs:r,burnMs:s,restoreMs:a,onBurnedChange:m,onConfirm:l,onCancel:h,colors:F,glow:V,background:$,afterBackground:X,demo:B,disabled:q,controlled:i!==void 0};const ye=x.useRef({kick(){},burn(){},restore(){}});x.useEffect(()=>{if(typeof window>"u"||!window.matchMedia)return;const z=window.matchMedia("(prefers-reduced-motion: reduce)"),ee=()=>_(z.matches);return ee(),z.addEventListener?.("change",ee),()=>z.removeEventListener?.("change",ee)},[]),x.useEffect(()=>{const z=H.current,ee=de.current;if(!z)return;const u=me.current;let De=!1,qe=!0,Ie=!1,C=null,_e=null,Q={},ie=1;if(ee&&!p){try{if(window.__burnConfirm2d||(C=ee.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,powerPreference:"low-power"})),C){const g=(N,y)=>{const I=C.createShader(N);return C.shaderSource(I,y),C.compileShader(I),I},f=C.createProgram();if(C.attachShader(f,g(C.VERTEX_SHADER,Fn)),C.attachShader(f,g(C.FRAGMENT_SHADER,Vn)),C.linkProgram(f),!C.getProgramParameter(f,C.LINK_STATUS))C=null;else{C.useProgram(f);const N=C.createBuffer();C.bindBuffer(C.ARRAY_BUFFER,N),C.bufferData(C.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),C.STATIC_DRAW);const y=C.getAttribLocation(f,"p");C.enableVertexAttribArray(y),C.vertexAttribPointer(y,2,C.FLOAT,!1,0,0);for(const I of["u_res","u_org","u_s","u_t","u_r","u_heat","u_mode","u_fl","u_smoke","u_stars","u_seed","u_c0","u_c1","u_c2","u_c3","u_glow","u_dark","u_paper"])Q[I]=C.getUniformLocation(f,I)}}}catch{C=null}if(!C)try{_e=ee.getContext("2d")}catch{_e=null}ne(!C&&!_e)}else ne(!0);const be=!!(C||_e),ke=g=>{g.preventDefault(),Ie=!0},ze=()=>{Ie=!1,ye.current.kick()};ee?.addEventListener("webglcontextlost",ke),ee?.addEventListener("webglcontextrestored",ze);const Be=()=>{const g=z.getBoundingClientRect();u.w=g.width,u.h=g.height;const f=xt(Math.min(g.width,g.height)/600,1,1.6);z.style.setProperty("--bc-u",`${f}px`);const N=U.current;if(N){const y=N.getBoundingClientRect();y.width&&(u.ox=y.left-g.left+y.width/2,u.oy=y.top-g.top+y.height/2)}else u.ox=g.width/2,u.oy=g.height*.56;if(ee&&be){ie=Math.min(window.devicePixelRatio||1,2);const y=Math.sqrt(22e5/Math.max(1,g.width*g.height));ie=Math.max(.75,Math.min(ie,y));const I=Math.max(1,Math.round(g.width*ie)),A=Math.max(1,Math.round(g.height*ie));(ee.width!==I||ee.height!==A)&&(ee.width=I,ee.height=A)}};Be();const st=typeof ResizeObserver<"u"?new ResizeObserver(()=>{Be(),ye.current.kick()}):null;st?.observe(z);const Ye=g=>{let f=0;for(const[I,A]of[[0,0],[u.w,0],[0,u.h],[u.w,u.h]])f=Math.max(f,Math.hypot((I-u.ox)/g*.86,(A-u.oy)/g));const N=f*1.12+.05,y=u.p;return u.phase==="burning"?N*(.11*(1-Math.pow(1-Math.min(1,y/.12),2))+.6*y+.29*Math.pow(y,8)):u.phase==="restoring"?N*(.65*y+.35*Math.pow(y,10)):u.phase==="burned"?N:0},Ge=g=>{const f=Te.current,N=Re(f.colors[0],[.43,.06,.08]),y=Re(f.colors[1],[.93,.25,.21]),I=Re(f.colors[2],[1,.6,.18]),A=Re(f.glow,[.35,.24,.95]),ce=O.current,v=U.current,n=se.current,R=te.current,L=u.phase==="idle"?xt(1-u.since/950,0,1):0;if(ce&&v){const j=u.phase==="idle"?Math.max(u.c,0):1,oe=L>0?0:(1-j)*100;ce.style.clipPath=`inset(0 ${oe.toFixed(2)}% 0 0)`,ce.style.opacity=L>0?String(Math.min(1,L*1.6)):j>.001?"1":"0";const ue=L>0?1:j;ce.style.background=L>0?`linear-gradient(90deg, ${Me(y,1)}, ${Me(I,1)} 60%, ${Me([1,.84,.35],1)})`:`linear-gradient(90deg, ${Me(N,1)} 0%, ${Me(y,1)} ${(ue*52).toFixed(1)}%, ${Me(I,1)} ${(ue*93).toFixed(1)}%, ${Me([1,.84,.35],1)} ${(ue*99.5).toFixed(1)}%)`;const K=u.phase==="idle"?Math.max(wt(.3,1,u.c),L*.8):0;v.style.boxShadow=K>.01?`0 0 ${(4+16*K).toFixed(1)}px ${Me(I,.55*K)}, 0 0 ${(10+30*K).toFixed(1)}px ${Me(A,.35*K)}`:"none";const J=u.hold||u.demoHold?1:0,he=p?0:u.c*u.c*.9*J,Pe=Math.sin(g*.09)*he,Ne=Math.cos(g*.13)*he;v.style.transform=`translate(${Pe.toFixed(2)}px, ${Ne.toFixed(2)}px) scale(${(1-.035*J).toFixed(3)})`}if(n&&R){const j=Math.max(1,Math.min(u.w,u.h));if(p||!be){const oe=u.phase==="burned"||u.phase==="burning"?1:0;n.style.opacity=String(oe),n.style.visibility="visible",n.style.background=f.afterBackground,n.style.webkitMaskImage=n.style.maskImage="none",R.style.visibility="visible"}else if(n.style.opacity="1",n.style.background="transparent",u.phase==="idle")n.style.visibility="hidden",R.style.visibility="visible";else if(u.phase==="burned")n.style.visibility="visible",n.style.webkitMaskImage=n.style.maskImage="none",R.style.visibility="hidden";else{const oe=Ye(j)*j,ue=`radial-gradient(ellipse ${(oe/.86*.78).toFixed(1)}px ${(oe*.76).toFixed(1)}px at ${u.ox.toFixed(1)}px ${u.oy.toFixed(1)}px, #000 84%, transparent 100%)`;n.style.visibility="visible",R.style.visibility="visible",n.style.webkitMaskImage=n.style.maskImage=ue}}},Ke=g=>{if(!ee||!be||Ie)return;const f=Te.current,N=Math.max(1,Math.min(u.w,u.h)),y=Ye(N),I=u.phase==="idle"?Math.max(wt(.6,1,u.c),Math.pow(xt(1-u.since/700,0,1),2)*.55):1,A=u.phase==="restoring"?wt(.05,.6,1-u.p):u.phase==="idle"?Math.pow(xt(1-u.since/2600,0,1),1.5):0,ce=u.phase==="burning"?1-wt(.86,1,u.p):u.phase==="restoring"?wt(0,.08,1-u.p):0,v=u.phase==="idle"&&I<=0&&A<=0;if(C){if(C.viewport(0,0,ee.width,ee.height),v){u.t0=g,C.clearColor(0,0,0,0),C.clear(C.COLOR_BUFFER_BIT);return}const n=(R,L)=>C.uniform3f(Q[R],L[0],L[1],L[2]);C.uniform2f(Q.u_res,ee.width,ee.height),C.uniform2f(Q.u_org,u.ox*ie,u.oy*ie),C.uniform1f(Q.u_s,N*ie),C.uniform1f(Q.u_t,(g-u.t0)%6e5/1e3+4),C.uniform1f(Q.u_r,y),C.uniform1f(Q.u_heat,I),C.uniform1f(Q.u_mode,u.phase==="restoring"?1:0),C.uniform1f(Q.u_fl,ce),C.uniform1f(Q.u_smoke,A),C.uniform1f(Q.u_stars,u.phase==="burned"?.35:1),C.uniform1f(Q.u_seed,u.seed),n("u_c0",Re(f.colors[0],[.43,.06,.08])),n("u_c1",Re(f.colors[1],[.93,.25,.21])),n("u_c2",Re(f.colors[2],[1,.6,.18])),n("u_c3",Re(f.colors[3],[1,.96,.92])),n("u_glow",Re(f.glow,[.35,.24,.95])),n("u_dark",Re(f.afterBackground,[.02,.02,.03])),n("u_paper",Re(f.background,[1,1,1])),C.drawArrays(C.TRIANGLE_STRIP,0,4)}else if(_e){const n=_e;if(n.setTransform(ie,0,0,ie,0,0),n.clearRect(0,0,u.w,u.h),v)return;const R=y*N,L=K=>1+.1*Math.sin(K*3+u.seed)+.055*Math.sin(K*5+1.3+g*5e-4)+.03*Math.sin(K*9+2.1-g*8e-4),j=K=>{n.beginPath();for(let J=0;J<=200;J++){const he=J/200*Math.PI*2,Pe=R*L(he)*K,Ne=u.ox+Math.cos(he)*Pe/.86,Ue=u.oy+Math.sin(he)*Pe;J?n.lineTo(Ne,Ue):n.moveTo(Ne,Ue)}n.closePath()};if(R<2){const K=10+60*I,J=n.createRadialGradient(u.ox,u.oy,0,u.ox,u.oy,K);J.addColorStop(0,Me(Re(f.colors[3],[1,.96,.92]),I)),J.addColorStop(.6,Me(Re(f.colors[2],[1,.6,.18]),.35*I)),J.addColorStop(1,Me(Re(f.colors[2],[1,.6,.18]),0)),n.fillStyle=J,n.fillRect(u.ox-K,u.oy-K,K*2,K*2);return}n.lineJoin="round";const oe=Re(f.colors[3],[1,.98,.95]),ue=Re(f.glow,[.35,.24,.95]);j(1),n.shadowColor=Me(oe,1),n.shadowBlur=34,n.fillStyle=Me(oe,1),n.fill(),n.fill(),n.shadowBlur=0,j(.985),n.fillStyle=f.afterBackground,n.fill(),n.save(),j(.985),n.clip(),j(.985),n.shadowColor=Me(ue,1),n.shadowBlur=30,n.strokeStyle=Me(ue,.9),n.lineWidth=10,n.stroke(),n.shadowColor=Me(Re(f.colors[1],[.93,.25,.21]),1),n.shadowBlur=10,n.strokeStyle=Me(oe,1),n.lineWidth=4,n.stroke(),n.restore(),n.shadowBlur=0}},Ze=g=>{u.phase=g,pe(g==="idle"?"before":g==="burned"?"after":"moving")},pt=()=>{Be(),u.c=1,u.p=0,u.hold=!1,u.demoHold=!1,u.demoT=0,Ze("burning")},lt=()=>{Be(),u.phase==="burned"&&(u.p=1),u.demoT=0,Ze("restoring")},mt=g=>{const f=Te.current,N=f.demo&&!p&&u.last-u.lastTouch>3e3;N||(u.demoHold=!1);let y=g,I=0;for(u.since+=g;y>0&&I++<8;)if(u.phase==="idle")if(u.hold||u.demoHold){const A=(1-u.c)*f.holdMs;if(y>=A){y-=A;const ce=u.hold;pt(),ce&&(f.onConfirm?.(),f.onBurnedChange?.(!0));continue}u.c+=y/f.holdMs,y=0}else if(N&&u.c<=0){const A=2700-u.demoT;if(y>=A){y-=A,u.demoT=0,Be(),u.demoHold=!0;continue}u.demoT+=y,y=0}else u.c=Math.max(0,u.c-y/420),y=0;else if(u.phase==="burning"){const A=p||!be?260:f.burnMs,ce=(1-u.p)*A;if(y>=ce){y-=ce,u.p=1,Ze("burned");continue}u.p+=y/A,y=0}else if(u.phase==="burned"){if(N){const A=900-u.demoT;if(y>=A){y-=A,lt();continue}u.demoT+=y}y=0}else{const A=p||!be?260:f.restoreMs,ce=u.p*A;if(y>=ce){y-=ce,u.p=0,u.c=0,u.since=p||!be?1e9:y,u.demoT=0,Ze("idle");continue}u.p-=y/A,y=0}},nt=()=>{const g=Te.current;return u.phase==="burning"||u.phase==="restoring"?!0:u.phase==="burned"?be||g.demo:u.hold||u.demoHold||u.c>0||u.since<2700||g.demo&&!p},rt=g=>{if(u.raf=0,De)return;const f=u.last?xt(g-u.last,0,100):0;u.last=g,mt(f),Ge(g),Ke(g),qe&&!document.hidden&&nt()?u.raf=requestAnimationFrame(rt):u.last=0},Le=()=>{!u.raf&&!De&&(u.raf=requestAnimationFrame(rt))};ye.current={kick:Le,burn:()=>{if(u.phase==="idle"||u.phase==="restoring"){const g=u.phase==="restoring"?u.p:0;pt(),u.p=g,Le()}},restore:()=>{(u.phase==="burned"||u.phase==="burning")&&(lt(),Le())}};const it=typeof IntersectionObserver<"u"?new IntersectionObserver(g=>{qe=g[0]?.isIntersecting??!0,qe&&Le()}):null;it?.observe(z);const He=()=>{document.hidden||Le()};return document.addEventListener("visibilitychange",He),Ge(0),Ke(0),Le(),()=>{De=!0,u.raf&&cancelAnimationFrame(u.raf),u.raf=0,u.last=0,st?.disconnect(),it?.disconnect(),document.removeEventListener("visibilitychange",He),ee?.removeEventListener("webglcontextlost",ke),ee?.removeEventListener("webglcontextrestored",ze)}},[p]),x.useEffect(()=>{i!==void 0&&(i?ye.current.burn():ye.current.restore())},[i]),x.useEffect(()=>{ye.current.kick()},[B,F,V,$,X]),x.useEffect(()=>{const z=te.current,ee=se.current;z&&(G==="before"?z.removeAttribute("inert"):z.setAttribute("inert","")),ee&&(G==="after"?ee.removeAttribute("inert"):ee.setAttribute("inert",""))},[G]);const ge=()=>{me.current.lastTouch=me.current.last||performance.now(),me.current.demoHold=!1},We=()=>{if(q)return;const z=me.current;ge(),z.phase==="idle"&&(z.hold=!0,ye.current.kick())},Ve=()=>{const z=me.current;z.hold&&(z.hold=!1,z.phase==="idle"&&z.c>.02&&z.c<1&&h?.(),ye.current.kick())},ve=()=>{ge(),i===void 0&&ye.current.restore(),m?.(!1)},Ce="#6f6f76",M=T(kt,{children:[d("div",{style:{fontSize:ae(11),lineHeight:1.3,color:Ce,letterSpacing:"0.01em"},children:"Project, Harbor Notes"}),d("div",{role:"heading","aria-level":2,style:{fontSize:ae(24),lineHeight:1.2,fontWeight:650,color:"#111113",letterSpacing:"-0.02em",marginTop:ae(7)},children:"Burn this project?"}),d("div",{style:{fontSize:ae(12),lineHeight:1.35,color:Ce,marginTop:ae(7)},children:"Every page, draft and share link goes up in smoke."})]}),re=T("form",{onSubmit:z=>{z.preventDefault(),b?.(Z)},style:{display:"flex",flexDirection:"column",alignItems:"center",width:ae(240),maxWidth:"100%",margin:0},children:[d("div",{role:"heading","aria-level":2,style:{fontSize:ae(26),lineHeight:1.2,fontWeight:600,color:"#ffffff",letterSpacing:"-0.02em"},children:"All clear"}),d("div",{style:{fontSize:ae(12),lineHeight:1.35,color:"#8e8e96",marginTop:ae(6)},children:"Nothing left but ash."}),d("input",{className:"ls-bc-field",value:Z,onChange:z=>E(z.target.value),placeholder:"Name the next one","aria-label":"Name of the next project",style:{marginTop:ae(22),width:"100%",height:ae(31),boxSizing:"border-box",borderRadius:ae(10),border:"1px solid #232327",background:"#19191c",color:"#f2f2f4",font:"inherit",fontSize:ae(12),textAlign:"center",padding:`0 ${ae(12)}`}}),d("button",{type:"submit",className:"ls-bc-go",style:{marginTop:ae(8),width:"100%",height:ae(33),borderRadius:ae(999),border:0,background:"#ffffff",color:"#111113",font:"inherit",fontSize:ae(11.5),fontWeight:600,cursor:"pointer"},children:"Start fresh"}),d("button",{type:"button",className:"ls-bc-link",onClick:ve,style:{marginTop:ae(14),border:0,background:"transparent",color:"#8e8e96",font:"inherit",fontSize:ae(11),cursor:"pointer",padding:`${ae(4)} ${ae(8)}`,borderRadius:ae(6)},children:"Undo and restore"})]}),k={position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center",padding:ae(20),boxSizing:"border-box"};return T("div",{ref:H,className:S,onPointerDown:ge,onKeyDown:ge,style:{position:"relative",width:"100%",height:"100%",minHeight:360,overflow:"hidden",background:$,fontFamily:D,WebkitFontSmoothing:"antialiased",isolation:"isolate",...Y},children:[d("style",{children:`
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
      `}),T("div",{ref:te,style:{...k,zIndex:1,background:$},children:[e??M,T("button",{ref:U,type:"button",className:"ls-bc-hold",disabled:q,"aria-describedby":Se,onPointerDown:z=>{if(z.button===0){try{z.currentTarget.setPointerCapture(z.pointerId)}catch{}We()}},onPointerUp:Ve,onPointerCancel:Ve,onLostPointerCapture:Ve,onContextMenu:z=>z.preventDefault(),onKeyDown:z=>{(z.key===" "||z.key==="Enter")&&!z.repeat?(z.preventDefault(),We()):(z.key===" "||z.key==="Enter")&&z.preventDefault()},onKeyUp:z=>{(z.key===" "||z.key==="Enter")&&Ve()},onBlur:Ve,style:{position:"relative",marginTop:ae(18),minWidth:ae(126),height:ae(33),padding:`0 ${ae(22)}`,borderRadius:ae(999),border:0,background:"#18181b",color:"#ffffff",font:"inherit",fontSize:ae(11.5),fontWeight:600,letterSpacing:"0.005em",cursor:"pointer",overflow:"hidden",flex:"none"},children:[d("span",{style:{position:"relative"},children:o}),d("span",{ref:O,"aria-hidden":"true",style:{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",color:"#2a0705",clipPath:"inset(0 100% 0 0)",opacity:0,borderRadius:"inherit"},children:o})]}),T("span",{id:Se,style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:["Press and hold for ",Math.round(r/100)/10," seconds to confirm. Release early to cancel."]})]}),d("canvas",{ref:de,"aria-hidden":"true",style:{position:"absolute",inset:0,width:"100%",height:"100%",zIndex:2,pointerEvents:"none",display:p||w?"none":"block"}}),d("div",{ref:se,className:p||w?"ls-bc-fade":void 0,style:{...k,zIndex:3,color:"#ffffff",pointerEvents:G==="after"?"auto":"none",visibility:W?"visible":"hidden",background:p||w?X:"transparent",opacity:(p||w)&&G==="before"?0:1},children:t??re}),d("span",{"aria-live":"polite",style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:G==="after"?"Confirmed.":""})]})}const ho={stiffness:220,damping:24,mass:.6},Nn=2400,In=8,Ln=.78,Pn=.17,Fe=(e,t,o)=>Math.min(o,Math.max(t,e)),On=e=>e*Math.PI/180,Dn=e=>Math.atan2(Math.sin(e),Math.cos(e)),Hn=e=>{let t=e|0;return()=>{t=t+1831565813|0;let o=Math.imul(t^t>>>15,1|t);return o=o+Math.imul(o^o>>>7,61|o)^o,((o^o>>>14)>>>0)/4294967296}},fe=e=>e.toFixed(2),Wn=(e,t,o,r,s,a,i,c,m)=>{const l=m?t:e,h=m?e:t,b=l-o,F=a/2,V=Math.max(1,Math.round(s)),$=h-2*i,X=Math.max(2,($-V*a)/(V+1)),D=Hn(V*7919+Math.round(h)),q=(O,W)=>m?{x:W,y:O}:{x:O,y:W},B=(O,W)=>m?`${fe(W)},${fe(O)}`:`${fe(O)},${fe(W)}`,S=(O,W,G,pe)=>`A${fe(O)},${fe(O)} 0 0 ${m?1-W:W} ${B(G,pe)}`,Y=[];for(let O=0;O<=V;O+=1){const W=i+O*(X+a),G=W+X,pe=Math.max(2,Math.round(X/2.2)),p=[];for(let _=1;_<pe;_+=1)p.push([b+(D()-.5)*2*c,W+X*_/pe]);Y.push({y0:W,y1:G,mid:(W+G)/2,pts:p,...q(b,(W+G)/2)})}let H=`M${B(r,0)}L${B(b-i,0)}${S(i,0,b,i)}`;Y.forEach((O,W)=>{O.pts.forEach(G=>{H+=`L${B(G[0],G[1])}`}),H+=`L${B(b,O.y1)}`,W<V&&(H+=S(F,0,b,O.y1+a))}),H+=`${S(i,0,b-i,h)}L${B(r,h)}${S(r,1,0,h-r)}L${B(0,r)}${S(r,1,r,0)}Z`;let te=`M${B(b+i,0)}L${B(l-r,0)}${S(r,1,l,r)}L${B(l,h-r)}${S(r,1,l-r,h)}L${B(b+i,h)}${S(i,0,b,h-i)}`;for(let O=V;O>=0;O-=1){const W=Y[O];for(let G=W.pts.length-1;G>=0;G-=1)te+=`L${B(W.pts[G][0],W.pts[G][1])}`;te+=`L${B(b,W.y0)}`,O>0&&(te+=S(F,0,b,W.y0-a))}te+=`${S(i,0,b+i,0)}Z`;const se=[{...q(b,i),v:i},{...q(b,h-i),v:h-i}],de=`M${B(b,h-i)}${S(i,0,b-i,h)}L${B(r,h)}${S(r,1,0,h-r)}L${B(0,r)}${S(r,1,r,0)}L${B(b-i,0)}${S(i,0,b,i)}`,U=`M${B(b,i)}${S(i,0,b+i,0)}L${B(l-r,0)}${S(r,1,l,r)}L${B(l,h-r)}${S(r,1,l-r,h)}L${B(b+i,h)}${S(i,0,b,h-i)}`;return{vertical:m,cross:h,body:H,stub:te,bridges:Y,ends:se,bodyOutline:de,stubOutline:U}};function qn({children:e=null,stub:t=null,image:o="",imageAlt:r="",scrim:s=!0,imageRadius:a=8,orientation:i="horizontal",torn:c,defaultTorn:m=!1,onTear:l,width:h=460,height:b=250,stubSize:F=150,radius:V=16,holes:$=12,holeSize:X=6,notch:D=3,roughness:q=0,tearAngle:B=30,stretch:S=30,resistance:Y=.45,rotate:H=4,tilt:te=!0,tiltMax:se=9,tiltReach:de=260,parallax:U=6,perspective:O=1e3,background:W="#1c1c1e",color:G="#f5f5f5",border:pe=!0,borderColor:p="",borderWidth:_=1,stubBackground:w="",fibreColor:ne="",bodyBackgroundLayer:Z=null,stubBackgroundLayer:E=null,recenter:Se=!0,disabled:me=!1,ariaLabel:Te="Tear off the stub",className:ye=""}){const ge=!!Dt(),We=c!==void 0,[Ve,ve]=x.useState(m),Ce=We?!!c:Ve,[M,re]=x.useState(!1),[k,z]=x.useState(Ce),[ee,u]=x.useState(1),De=x.useRef(null),qe=x.useRef(null),Ie=x.useRef(null),C=x.useRef(null),_e=x.useRef([]),Q=i==="vertical",ie=x.useMemo(()=>Wn(h,b,F,V,$,X,D,q,Q),[h,b,F,V,$,X,D,q,Q]),be=x.useRef({geo:ie,tearAngle:B,stretch:S,resistance:Y,height:b,notch:D,reduce:ge,onTear:l,controlled:We});be.current={geo:ie,tearAngle:B,stretch:S,resistance:Y,height:b,notch:D,reduce:ge,onTear:l,controlled:We};const ke=x.useRef({raf:0,last:0,phase:"idle",id:null,sign:1,hinge:{x:0,y:0},hingeV:0,grab:{x:0,y:0},start:{x:0,y:0},point:{x:0,y:0},a0:0,theta:0,thetaV:0,sx:0,sy:0,vx:0,vy:0,spin:0,pvx:0,pvy:0,pt:0,fade:1,age:0,bx:0,bv:0,snapped:[],snapAt:[],span:[]}),ze=Jt(0,ho),Be=Jt(0,ho),st=Ft`perspective(${O}px) rotate(${H}deg) rotateX(${ze}deg) rotateY(${Be}deg)`,Ye=se>0?U/se:0,Ge=Tt(Be,v=>-v*Ye),Ke=Tt(ze,v=>v*Ye),Ze=Ft`translate(${Ge}px, ${Ke}px)`,pt=Tt(Be,v=>v*Ye*.22),lt=Tt(ze,v=>-v*Ye*.22),mt=Ft`translate(${pt}px, ${lt}px)`;x.useLayoutEffect(()=>{const v=De.current;if(!v)return;const n=()=>u(Math.min(1,v.clientWidth/h)||1);n();const R=new ResizeObserver(n);return R.observe(v),()=>R.disconnect()},[h]);const nt=v=>{const n=ke.current,R=be.current,L=C.current,j=Ie.current;L&&(L.style.transform=`translate(${n.sx.toFixed(2)}px, ${n.sy.toFixed(2)}px) rotate(${(n.theta*n.sign*180/Math.PI).toFixed(3)}deg)`,L.style.opacity=n.fade.toFixed(3));const oe=R.geo.vertical;j&&(j.style.transform=`translate${oe?"Y":"X"}(${n.bx.toFixed(2)}px)`);const ue=Math.cos(n.theta*n.sign),K=Math.sin(n.theta*n.sign),J=oe?1.6:0,he=oe?0:1.6;let Pe=!1;return R.geo.bridges.forEach((Ne,Ue)=>{const Qe=Ne.x-n.hinge.x,_t=Ne.y-n.hinge.y,at=n.hinge.x+Qe*ue-_t*K+n.sx,ct=n.hinge.y+Qe*K+_t*ue+n.sy,Je=Ne.x+(oe?0:n.bx),et=Ne.y+(oe?n.bx:0),ut=at-Je,Xe=ct-et,Oe=Math.hypot(ut,Xe),je=_e.current[Ue*2],tt=_e.current[Ue*2+1];if(!je||!tt)return;const Wt=n.phase!=="idle"&&!R.reduce;if(!n.snapped[Ue]){if(!Wt||Oe<.35){je.style.opacity="0",tt.style.opacity="0";return}const To=Fe(Oe/R.stretch,0,1),jt=Oe*.18,Yt=(1.7-1.15*To).toFixed(2),Gt=(oe?jt:0)+ut/2,Kt=(oe?0:jt)+Xe/2;je.setAttribute("d",`M${fe(Je-J)},${fe(et-he)}Q${fe(Je-J+Gt)},${fe(et-he+Kt)} ${fe(at-J)},${fe(ct-he)}`),tt.setAttribute("d",`M${fe(Je+J)},${fe(et+he)}Q${fe(Je+J+ut-Gt)},${fe(et+he+Xe-Kt)} ${fe(at+J)},${fe(ct+he)}`),je.style.strokeWidth=Yt,tt.style.strokeWidth=Yt,je.style.opacity="1",tt.style.opacity="1",n.span[Ue]=Oe;return}const Bt=(v-n.snapAt[Ue])/1e3/Pn;if(!Wt||Bt>=1||!n.snapAt[Ue]){je.style.opacity="0",tt.style.opacity="0";return}Pe=!0;const Ut=(1-Bt)*(1-Bt),Rt=(n.span[Ue]||R.stretch)*.5*Ut,qt=Oe>.01?ut/Oe:1,Xt=Oe>.01?Xe/Oe:0;je.setAttribute("d",`M${fe(Je)},${fe(et)}L${fe(Je+qt*Rt)},${fe(et+Xt*Rt)}`),tt.setAttribute("d",`M${fe(at)},${fe(ct)}L${fe(at-qt*Rt)},${fe(ct-Xt*Rt)}`),je.style.strokeWidth="0.9",tt.style.strokeWidth="0.9",je.style.opacity=Ut.toFixed(2),tt.style.opacity=Ut.toFixed(2)}),Pe},rt=()=>{const v=be.current;C.current&&(C.current.style.visibility="hidden"),v.controlled||ve(!0),v.onTear?.()},Le=v=>{const n=ke.current,R=be.current,L=Fe((v-n.last)/1e3,.001,.034);n.last=v;const j=On(R.tearAngle);if(n.phase==="held"){const K=R.geo.bridges.length;let J=0;for(let Xe=0;Xe<K;Xe+=1)n.snapped[Xe]||(J+=1);const he=K?J/K:0,Pe=.92*(1-Fe(R.resistance,0,.95)*he),Ne=Math.atan2(n.point.y-n.hinge.y,n.point.x-n.hinge.x),Ue=Fe(Dn(Ne-n.a0)*n.sign*Pe,0,j+.1);n.theta+=(Ue-n.theta)*(1-Math.exp(-L/.035));const Qe=R.geo.vertical,_t=Fe(((Qe?n.point.y-n.start.y:n.point.x-n.start.x)||0)*.05,-2,4),at=Fe(((Qe?n.point.x-n.start.x:n.point.y-n.start.y)||0)*.05,-3,3),ct=Qe?at:_t,Je=Qe?_t:at;n.sx+=(ct-n.sx)*(1-Math.exp(-L/.05)),n.sy+=(Je-n.sy)*(1-Math.exp(-L/.05));const et=Math.hypot(n.sx,n.sy);let ut=0;R.geo.bridges.forEach((Xe,Oe)=>{if(n.snapped[Oe])return;2*Math.abs(Xe.mid-n.hingeV)*Math.sin(n.theta/2)+et>R.stretch||n.theta>=j?(n.snapped[Oe]=!0,n.snapAt[Oe]=v,n.bv-=560/R.geo.bridges.length):ut+=1}),ut===0&&(n.phase="free",n.bv-=150)}else if(n.phase==="free"){const K=Math.cos(n.theta*n.sign),J=Math.sin(n.theta*n.sign),he=n.grab.x-n.hinge.x,Pe=n.grab.y-n.hinge.y,Ne=n.point.x-n.hinge.x-(he*K-Pe*J),Ue=n.point.y-n.hinge.y-(he*J+Pe*K);n.sx+=(Ne-n.sx)*(1-Math.exp(-L/.045)),n.sy+=(Ue-n.sy)*(1-Math.exp(-L/.045));const Qe=j*.55+Fe(n.pvx*9e-4*n.sign,-.3,.3);n.theta+=(Qe-n.theta)*(1-Math.exp(-L/.12))}else n.phase==="drop"?(n.age+=L,n.vy+=Nn*L,n.sx+=n.vx*L,n.sy+=n.vy*L,n.theta+=n.spin*L,n.age>.16&&(n.fade=Fe(1-(n.age-.16)/.42,0,1)),n.fade<=0&&(n.phase="idle",rt())):n.phase==="return"&&(n.thetaV+=(-300*n.theta-24*n.thetaV)*L,n.theta+=n.thetaV*L,n.sx+=(0-n.sx)*(1-Math.exp(-L/.07)),n.sy+=(0-n.sy)*(1-Math.exp(-L/.07)),Math.abs(n.theta)<8e-4&&Math.abs(n.thetaV)<.01&&Math.hypot(n.sx,n.sy)<.05&&(n.theta=0,n.thetaV=0,n.sx=0,n.sy=0,n.snapped=[],n.snapAt=[],n.span=[],n.phase="idle"));n.bv+=(-520*n.bx-30*n.bv)*L,n.bx+=n.bv*L;const oe=nt(v),ue=Math.abs(n.bx)>.02||Math.abs(n.bv)>.5;n.phase!=="idle"||ue||oe?n.raf=requestAnimationFrame(Le):(n.bx=0,n.bv=0,nt(v),n.raf=0)},it=()=>{const v=ke.current;v.raf||(v.last=performance.now(),v.raf=requestAnimationFrame(Le))},He=()=>{const v=ke.current;cancelAnimationFrame(v.raf),Object.assign(v,{raf:0,phase:"idle",id:null,theta:0,thetaV:0,sx:0,sy:0,fade:1,age:0,bx:0,bv:0}),v.snapped=[],v.snapAt=[],v.span=[],C.current&&(C.current.style.visibility=""),nt(performance.now())};x.useEffect(()=>{if(Ce){ke.current.phase==="idle"&&C.current&&(C.current.style.visibility="hidden");return}z(!1),He()},[Ce]),x.useEffect(()=>{He()},[ie]),x.useEffect(()=>{const v=ke.current;return()=>cancelAnimationFrame(v.raf)},[]);const g=v=>{const n=qe.current?.getBoundingClientRect();if(!n)return{x:0,y:0};const R=n.width/h||1;return{x:(v.clientX-n.left)/R,y:(v.clientY-n.top)/R}},f=()=>{const v=ke.current;cancelAnimationFrame(v.raf),v.raf=0,v.phase="idle",z(!0),rt()},N=v=>{const n=ke.current;if(me||Ce||v.button!==0||n.id!==null||n.phase==="drop")return;try{v.currentTarget.setPointerCapture(v.pointerId)}catch{}n.phase==="return"&&n.snapped.some(Boolean)&&He();const R=g(v);if(n.id=v.pointerId,n.start=R,n.point=R,n.pt=performance.now(),n.pvx=0,n.pvy=0,n.theta<.01){const K=(ie.vertical?R.x:R.y)<ie.cross/2,J=ie.ends[K?1:0];n.sign=(K?1:-1)*(ie.vertical?-1:1),n.hinge={x:J.x,y:J.y},n.hingeV=J.v,C.current&&(C.current.style.transformOrigin=`${n.hinge.x}px ${n.hinge.y}px`)}const L=Math.cos(-n.theta*n.sign),j=Math.sin(-n.theta*n.sign),oe=R.x-n.sx-n.hinge.x,ue=R.y-n.sy-n.hinge.y;n.grab={x:n.hinge.x+oe*L-ue*j,y:n.hinge.y+oe*j+ue*L},n.a0=Math.atan2(n.grab.y-n.hinge.y,n.grab.x-n.hinge.x)-n.theta*n.sign/.92,n.phase="held",n.thetaV=0,ze.set(0),Be.set(0),re(!0),be.current.reduce||it()},y=v=>{const n=ke.current;if(n.id!==v.pointerId)return;const R=g(v),L=performance.now(),j=Math.max(.004,(L-n.pt)/1e3);n.pvx+=((R.x-n.point.x)/j-n.pvx)*.35,n.pvy+=((R.y-n.point.y)/j-n.pvy)*.35,n.pt=L,n.point=R},I=v=>{const n=ke.current;if(n.id===v.pointerId){n.id=null;try{v.currentTarget.hasPointerCapture(v.pointerId)&&v.currentTarget.releasePointerCapture(v.pointerId)}catch{}if(re(!1),be.current.reduce){v.type==="pointerup"&&Math.hypot(n.point.x-n.start.x,n.point.y-n.start.y)>28?f():He();return}if(n.phase==="free"&&v.type!=="pointerup")n.phase="return";else if(n.phase==="free"){const R=performance.now()-n.pt>80;n.vx=R?0:Fe(n.pvx,-1600,1600),n.vy=R?0:Fe(n.pvy,-1600,1200),n.spin=Fe(n.vx*.004,-6,6)+1.2*n.sign,n.age=0,n.phase="drop"}else n.phase==="held"&&(n.phase="return");it()}},A=v=>{const n=ke.current;if(v.key==="Escape"&&n.id!==null){v.stopPropagation();const R=n.id;n.id=null,v.currentTarget.hasPointerCapture(R)&&v.currentTarget.releasePointerCapture(R),re(!1),be.current.reduce?He():(n.phase="return",it());return}me||Ce||n.id!==null||n.phase==="drop"||v.key!=="Enter"&&v.key!==" "||(v.preventDefault(),v.repeat||f())};x.useEffect(()=>{const v=()=>{ze.set(0),Be.set(0)};if(!te||ge||me){v();return}const n=R=>{const L=De.current;if(!L||R.pointerType==="touch"||ke.current.id!==null)return;const j=L.getBoundingClientRect(),oe=R.clientX-j.left-j.width/2,ue=R.clientY-j.top-j.height/2,K=Math.hypot(Math.max(0,Math.abs(oe)-j.width/2),Math.max(0,Math.abs(ue)-j.height/2)),J=1-Fe(K/Math.max(1,de),0,1),he=se*J*J*(3-2*J);Be.set(Fe(oe/(j.width/2+de*.4),-1,1)*he),ze.set(-Fe(ue/(j.height/2+de*.4),-1,1)*he)};return window.addEventListener("pointermove",n),document.addEventListener("pointerleave",v),window.addEventListener("blur",v),()=>{window.removeEventListener("pointermove",n),document.removeEventListener("pointerleave",v),window.removeEventListener("blur",v)}},[te,ge,me,se,de,ze,Be]);const ce={"--tt-w":`${h}px`,"--tt-h":`${b}px`,"--tt-stub":`${F}px`,"--tt-bg":W,"--tt-stub-bg":w||W,"--tt-fibre":ne||W,"--tt-ink":G,"--tt-edge":p||`color-mix(in srgb, ${G} 16%, transparent)`,"--tt-edge-w":_,"--tt-parallax":`${U}px`,"--tt-body-w":`${Q?h:h-F}px`,"--tt-body-h":`${Q?b-F:b}px`,"--tt-inset":`${In}px`,"--tt-span":Ln,"--tt-art-radius":`${a}px`,"--tt-fit":ee,height:`${b*ee}px`};return T("div",{ref:De,className:`tear-ticket${ye?` ${ye}`:""}`,"data-used":Ce?"":void 0,"data-orientation":i,"data-shift":Ce&&Se?Q?"y":"x":void 0,"data-instant":k?"":void 0,"data-grabbing":M?"":void 0,"data-disabled":me?"":void 0,style:ce,children:[d("div",{ref:qe,className:"tear-ticket__stage",children:T(ot.div,{className:"tear-ticket__plane",style:{transform:st},children:[T("div",{ref:Ie,className:"tear-ticket__piece",children:[pe?d("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${h} ${b}`,"aria-hidden":"true",children:d("path",{d:ie.bodyOutline})}):null,T("div",{className:"tear-ticket__paper",style:{clipPath:`path('${ie.body}')`},children:[Z?d("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:Z}):null,o?T("div",{className:"tear-ticket__art",children:[d(ot.img,{className:"tear-ticket__image",src:o,alt:r,draggable:!1,style:ge?void 0:{transform:Ze}}),s?d("div",{className:"tear-ticket__scrim"}):null]}):null,d(ot.div,{className:"tear-ticket__content",style:ge?void 0:{transform:mt},children:e})]})]}),d("svg",{className:"tear-ticket__fibres","aria-hidden":"true",children:ie.bridges.map((v,n)=>T("g",{children:[d("path",{ref:R=>{_e.current[n*2]=R}}),d("path",{ref:R=>{_e.current[n*2+1]=R}})]},n))}),T("div",{ref:C,className:"tear-ticket__piece tear-ticket__piece--stub",role:"button",tabIndex:me||Ce?-1:0,"aria-label":Te,"aria-hidden":Ce||void 0,"aria-disabled":me||void 0,onPointerDown:N,onPointerMove:y,onPointerUp:I,onPointerCancel:I,onLostPointerCapture:I,onKeyDown:A,onDragStart:v=>v.preventDefault(),children:[pe?d("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${h} ${b}`,"aria-hidden":"true",children:d("path",{d:ie.stubOutline})}):null,T("div",{className:"tear-ticket__paper tear-ticket__paper--stub",style:{clipPath:`path('${ie.stub}')`},children:[E?d("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:E}):null,d("div",{className:"tear-ticket__stub",children:t})]})]})]})}),d("span",{className:"tear-ticket__sr",role:"status",children:Ce?"Used":""})]})}function Xn(e,t=2){const o=e.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const r=o.split(" ");if(r.length<=t)return r;const s=[],a=Math.ceil(r.length/t);for(let i=0;i<r.length;i+=a)s.push(r.slice(i,i+a).join(" "));return s}function jn(e,t,o,r,s){if(!e.length||r<=0||t<=0)return 1;const a=Math.max(...e.map(m=>m.length)),i=.61*r,c=e.length*s;return Math.max(.35,Math.min(1,i>0?t/(a*i):1,c>0&&o>0?o/c:1))}const po=({presenter:e,event:t,title:o,footerLeft:r,footerRight:s,stubLabel:a,stubHint:i="DRAG STUB",watermark:c,width:m=660,theme:l,disabled:h=!1,torn:b,onTear:F,ariaLabel:V="Tear off the right ticket stub to activate reward"})=>{const $=!!Dt(),X=ht.aspect,D=Math.round(m/X),q=Math.round((1-ht.perforation)*m),B=m-q,S=Math.round(ht.cornerRadius*m),Y=Math.max(10,Math.round(ht.notchRadius*m*.88)),H=$e.padding*m,te=$e.labelTop*m,se=Math.max(11,$e.labelSize*m),de=Math.max(15,$e.labelLead*m),U=$e.nameTop*m*.94,O=$e.nameSize*m*.95,W=$e.nameLead*m*.95,G=$e.footerTop*m,pe=x.useMemo(()=>Xn(o,2),[o]),p=x.useMemo(()=>jn(pe,B-H*1.45,G-U-m*.025,O,W),[pe,B,H,G,U,m,O,W]),_={position:"absolute",inset:0,width:m,height:D},w=()=>d(ko,{colorBack:l.colorBack,colorFront:l.colorFront,shape:l.shape,type:l.type,size:l.size,scale:l.scale,rotation:14,speed:$?0:l.speed,style:_});return d("div",{className:"w-full flex justify-center drop-shadow-[0_26px_54px_rgba(0,0,0,0.68)]",children:d(qn,{orientation:"horizontal",width:m,height:D,stubSize:q,radius:S,notch:Y,holes:13,holeSize:Math.max(5,Math.round(m*.0095)),roughness:.8,tearAngle:28,stretch:28,resistance:.42,rotate:0,tilt:!0,tiltMax:8,parallax:5,background:l.colorBack,stubBackground:l.colorBack,fibreColor:l.fibreColor,color:l.inkColor,border:!0,borderColor:l.borderColor,borderWidth:1.25,recenter:!0,disabled:h,torn:b,onTear:F,ariaLabel:V,bodyBackgroundLayer:w(),stubBackgroundLayer:w(),stub:T("div",{className:"relative w-full h-full flex items-center justify-center select-none overflow-hidden",style:{color:l.inkColor},children:[d("div",{"aria-hidden":"true",className:"pointer-events-none absolute left-0 top-5 bottom-5 w-[2px]",style:{backgroundImage:`repeating-linear-gradient(to bottom, ${l.inkColor}45 0 8px, transparent 8px 16px)`}}),d("div",{"aria-hidden":"true",className:"pointer-events-none absolute inset-0 grid place-items-center font-black tabular-nums",style:{color:l.watermarkColor,opacity:.45},children:d("span",{style:{writingMode:"vertical-rl",fontSize:Math.round($e.watermarkSize*m*.88),lineHeight:1,letterSpacing:"-0.04em"},children:c})}),T("div",{className:"relative z-10 flex items-center gap-2",children:[d("span",{className:"font-black uppercase whitespace-nowrap",style:{writingMode:"vertical-rl",fontSize:Math.max(18,Math.round($e.stubSize*m*.52)),letterSpacing:"0.04em"},children:a}),!h&&d("span",{className:"font-mono font-bold uppercase whitespace-nowrap opacity-80",style:{writingMode:"vertical-rl",fontSize:Math.max(9,Math.round(m*.016)),letterSpacing:"0.16em",color:l.secondaryInkColor},children:i})]})]}),children:T("div",{className:"relative w-full h-full select-none",style:{color:l.inkColor},children:[T("div",{className:"absolute uppercase font-bold tracking-[0.04em]",style:{left:H,top:te,fontSize:se,lineHeight:`${de}px`},children:[d("div",{style:{color:l.secondaryInkColor},children:e}),d("div",{children:t})]}),d("div",{className:"absolute font-black uppercase",style:{left:H,top:U,fontSize:O*p,lineHeight:`${W*p}px`,letterSpacing:"-0.025em"},children:pe.map((ne,Z)=>d("div",{children:ne},Z))}),T("div",{className:"absolute uppercase font-bold whitespace-nowrap flex items-center gap-2",style:{left:H,top:G,fontSize:Math.max(10.5,$e.footerSize*m*.92),letterSpacing:"0.03em",color:l.secondaryInkColor},children:[d("span",{children:r}),d("span",{"aria-hidden":"true",children:"·"}),d("span",{className:"font-mono",children:s})]})]})})})},Yn="m9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0",Gn="0 0 245.25 214.5";function Kn(e){return e==="mythic"?"MYTHIC JACKPOT":`${Ot[e].label.toUpperCase()} DROP`}const Zn={common:{cardColor:"#f8fafc",groundColor:"#cbd5e1",inkColor:"#0f172a",badgeTextColor:"#ffffff",lineColor:"#94a3b8",colors:["#94a3b8","#cbd5e1","#e2e8f0","#93c5fd","#cbd5e1"]},uncommon:{cardColor:"#ecfdf5",groundColor:"#a7f3d0",inkColor:"#064e3b",badgeTextColor:"#ecfdf5",lineColor:"#34d399",colors:["#10b981","#34d399","#6ee7b7","#2dd4bf","#a7f3d0"]},rare:{cardColor:"#f0f9ff",groundColor:"#bae6fd",inkColor:"#0c4a6e",badgeTextColor:"#ffffff",lineColor:"#38bdf8",colors:["#06b6d4","#38bdf8","#818cf8","#67e8f9","#3b82f6"]},epic:{cardColor:"#faf5ff",groundColor:"#ddd6fe",inkColor:"#2e1065",badgeTextColor:"#ffffff",lineColor:"#a855f7",colors:["#a855f7","#d946ef","#818cf8","#f472b6","#c084fc"]},legendary:{cardColor:"#fffbeb",groundColor:"#fde68a",inkColor:"#451a03",badgeTextColor:"#fffbeb",lineColor:"#f59e0b",colors:["#f59e0b","#fbbf24","#fef08a","#fb923c","#facc15"]},mythic:{cardColor:"#fff7ed",groundColor:"#fed7aa",inkColor:"#450a19",badgeTextColor:"#fffbeb",lineColor:"#f43f5e",colors:["#f43f5e","#fbbf24","#ec4899","#fde047","#fb923c"]}};function Qn(e,t){return e==="mythic"||t>=30?{texture:{...St,colorBack:"#f43f5e",colorFront:"#fef08a",colorHighlight:"#fda4af",shape:"warp",type:"random",size:.55,scale:1.4,speed:.45},gradient:{...Ct,colorLight:"#fef9c3",colorMid:"#fb7185",colorDark:"#e11d48"},layout:{...$e,inkColor:"#3b0614",watermarkColor:"#fffbeb",watermarkOpacity:.55}}:e==="legendary"||t>=25?{texture:{...St,colorBack:"#ea580c",colorFront:"#fef3c7",colorHighlight:"#fbbf24",shape:"warp",type:"random",size:.55,scale:1.35,speed:.4},gradient:{...Ct,colorLight:"#fffbeb",colorMid:"#fbbf24",colorDark:"#d97706"},layout:{...$e,inkColor:"#361503",watermarkColor:"#fffbeb",watermarkOpacity:.58}}:e==="epic"||t>=20?{texture:{...St,colorBack:"#9333ea",colorFront:"#f5d0fe",colorHighlight:"#e9d5ff",shape:"warp",type:"random",size:.55,scale:1.45,speed:.38},gradient:{...Ct,colorLight:"#fdf4ff",colorMid:"#d8b4fe",colorDark:"#9333ea"},layout:{...$e,inkColor:"#240747",watermarkColor:"#fdf4ff",watermarkOpacity:.56}}:{texture:{...St,colorBack:"#0284c7",colorFront:"#e0f2fe",colorHighlight:"#7dd3fc",shape:"wave",type:"random",size:.55,scale:1.3,speed:.36},gradient:{...Ct,colorLight:"#f0f9ff",colorMid:"#7dd3fc",colorDark:"#0284c7"},layout:{...$e,inkColor:"#062238",watermarkColor:"#f0f9ff",watermarkOpacity:.56}}}function mo(e,t){return e==="nano"||t==="legendary"||t==="mythic"?{colorBack:"#d97706",colorFront:"#fef3c7",inkColor:"#2e1203",secondaryInkColor:"#5c2608",watermarkColor:"#fffbeb",fibreColor:"#fef3c7",borderColor:"rgba(253, 230, 138, 0.65)",shape:"warp",type:"random",size:.6,scale:1.4,speed:.42}:t==="epic"?{colorBack:"#9333ea",colorFront:"#f3e8ff",inkColor:"#210740",secondaryInkColor:"#4a1278",watermarkColor:"#faf5ff",fibreColor:"#f3e8ff",borderColor:"rgba(233, 213, 255, 0.6)",shape:"warp",type:"random",size:.6,scale:1.45,speed:.38}:{colorBack:"#0284c7",colorFront:"#e0f2fe",inkColor:"#062338",secondaryInkColor:"#0b3e63",watermarkColor:"#f0f9ff",fibreColor:"#e0f2fe",borderColor:"rgba(186, 230, 253, 0.6)",shape:"wave",type:"random",size:.58,scale:1.35,speed:.36}}function Jn(e,t){if(t?.discount_percent)return t.discount_percent;const o=e.match(/(\d+)\s*%/);return o?parseInt(o[1],10):15}function er(e,t){if(t?.days)return t.days;const o=e.match(/\+?(\d+)\s*(?:Free\s*)?(?:VPS\s*)?Day/i);return o?parseInt(o[1],10):3}function tr(e){const t=e.replace(/[^A-Z0-9#]/gi,"").toUpperCase();return t.length<=6?t:`#${t.slice(-4)}`}const or=({servers:e,selectedId:t,onChange:o,isPreview:r})=>{const[s,a]=x.useState(!1),i=x.useRef(null),c=e.find(m=>m.id===t)||e[0];return x.useEffect(()=>{if(!s)return;const m=h=>{i.current&&!i.current.contains(h.target)&&a(!1)},l=h=>{h.key==="Escape"&&a(!1)};return document.addEventListener("mousedown",m),document.addEventListener("keydown",l),()=>{document.removeEventListener("mousedown",m),document.removeEventListener("keydown",l)}},[s]),e.length===0?T("div",{className:"inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-slate-300",children:[d(Qt,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),d("span",{children:r?"Preview Target: vps-demo-01":"No active VPS — saved in Loot Bag"})]}):T("div",{ref:i,className:"relative",children:[T("button",{type:"button",onClick:()=>a(m=>!m),"aria-haspopup":"listbox","aria-expanded":s,className:"inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0c111e]/90 hover:bg-[#131a2d] px-4 py-2.5 text-xs font-bold text-white shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition cursor-pointer",children:[d("span",{className:"w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]"}),d(Qt,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),d("span",{className:"max-w-[180px] truncate",children:c?.name}),d(Io,{className:`w-4 h-4 text-slate-400 transition-transform duration-150 ${s?"rotate-180 text-white":""}`})]}),d(go,{children:s&&T(ot.div,{role:"listbox",initial:{opacity:0,y:6,scale:.96},animate:{opacity:1,y:0,scale:1},exit:{opacity:0,y:4,scale:.96},transition:{duration:.16,ease:[.23,1,.32,1]},className:"absolute left-0 bottom-full mb-2 z-50 min-w-[230px] max-h-[210px] overflow-y-auto rounded-2xl border border-white/15 bg-[#0b0f1b]/98 backdrop-blur-xl p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.9)]",children:[d("div",{className:"px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400",children:"Select Target Server"}),e.map(m=>{const l=m.id===c?.id;return T("button",{type:"button",role:"option","aria-selected":l,onClick:()=>{o(m.id),a(!1)},className:`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition cursor-pointer ${l?"bg-white/12 text-white":"text-slate-300 hover:bg-white/[0.06] hover:text-white"}`,children:[T("span",{className:"flex items-center gap-2 min-w-0",children:[d("span",{className:`w-1.5 h-1.5 rounded-full shrink-0 ${l?"bg-cyan-400":"bg-slate-600"}`}),d("span",{className:"truncate",children:m.name})]}),l&&d(Lo,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"})]},m.id)})]})})]})},lr=({rarity:e,prizeLabel:t,prizeType:o,finalBolts:r,bonusBolts:s=0,multiplierApplied:a=1,sourceTag:i="VERTEX DROP",serial:c="#2027",notice:m,badgeAwarded:l,delivery:h,isPreview:b=!1,servers:F=[],fromGiftBox:V=!1,onClose:$,onBurnRecharge:X,onActivateFreeVps:D,onRedeemVpsDays:q})=>{const B=!!Dt(),S=Ot[e],Y=e==="epic"||e==="legendary"||e==="mythic",H=e==="mythic",[te,se]=x.useState(0),[de,U]=x.useState(!1),[O,W]=x.useState(!1),[G,pe]=x.useState(!1),[p,_]=x.useState(!1),[w,ne]=x.useState(F[0]?.id??0),Z=x.useRef(null),[E,Se]=x.useState(680);x.useEffect(()=>{F.length>0&&!w&&ne(F[0].id)},[F,w]),x.useEffect(()=>{const Q=setTimeout(()=>se(Math.round(r)),140);return()=>clearTimeout(Q)},[r]),x.useEffect(()=>{const Q=Z.current;if(!Q)return;const ie=()=>{Se(Math.max(310,Math.min(720,Q.clientWidth)))};ie();const be=new ResizeObserver(ie);return be.observe(Q),()=>be.disconnect()},[o]);const me=Zn[e],Te=Jn(t,h),ye=er(t,h),ge=h?.voucher_code||"VTX-LOOTBAG",We=h?.expires_days||(Te>=25?21:14),Ve=tr(c),ve=F.find(Q=>Q.id===w)?.name||(b?"vps-demo-01":"your server"),Ce=x.useMemo(()=>Qn(e,Te),[e,Te]),M=x.useMemo(()=>mo("nano",e),[e]),re=x.useMemo(()=>mo("days",e),[e]),k=o!=="vps_voucher"&&o!=="wheel_recharge"&&o!=="vps_nano_pass"&&o!=="vps_days",z=x.useMemo(()=>{if(o==="two_x_token")return[{label:"BOOST",value:"2× NEXT SPIN"},{label:"LIMIT",value:"UP TO 1,000 BOLTs"},{label:"STATUS",value:"LOOT BAG READY"}];if(o==="site_slot")return[{label:"UPGRADE",value:"+1 SITE SLOT"},{label:"DURATION",value:"PERMANENT"},{label:"STATUS",value:"ACTIVE NOW"}];const Q=i.replace(/\s*·\s*2027/i,"").trim(),ie=H?"MYTHIC":S.label.toUpperCase();return[{label:"REWARD",value:r>0?`+${Math.round(r).toLocaleString()} BOLTs`:t.toUpperCase()},{label:"TIER",value:`${ie} · ${Q}`},{label:"STATUS",value:a>1?`${a}× BOOSTED`:"WALLET CREDITED"}]},[o,r,t,S.label,H,i,a]),ee=()=>{typeof navigator<"u"&&navigator.clipboard&&navigator.clipboard.writeText(ge).catch(()=>{}),U(!0),setTimeout(()=>U(!1),1800)},u=async()=>{if(!G){pe(!0);try{Vt.playVaultBurst("epic"),await X?.(h?.inventory_id??null,b),W(!0)}finally{pe(!1)}}},De=()=>{Vt.playVaultBurst("legendary"),setTimeout(()=>{D?.(h?.inventory_id??null,b)},440)},qe=async()=>{Vt.playVaultBurst(e),!(!w&&!b)&&(await q?.(h?.inventory_id??null,w,b),_(!0))},Ie=Math.max(310,Math.min(700,E)),C=Math.max(310,Math.min(670,E)),_e=m||l?T("div",{className:"mt-3.5 flex flex-col items-center gap-1.5 text-center max-w-md",children:[m&&T("p",{className:"inline-flex items-center gap-1.5 text-[11px] font-medium text-cyan-200/90 leading-snug",children:[d($o,{className:"w-3.5 h-3.5 text-cyan-300 shrink-0"}),d("span",{children:m})]}),l&&T("span",{className:"inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-200/95",children:[d(Bo,{className:"w-3.5 h-3.5 text-amber-300 shrink-0"}),T("span",{children:["Commemorative Badge Unlocked · ",l.label]})]})]}):null;return T(ot.div,{ref:Z,initial:B?{opacity:0}:{opacity:0,y:V?64:26,scale:V?.82:.92,rotateY:Y&&k?-72:0},animate:{opacity:1,y:0,scale:1,rotateY:0},exit:{opacity:0,y:16,scale:.95},transition:{type:"spring",stiffness:240,damping:23,mass:.9},style:{perspective:"1200px"},className:"relative w-full max-w-[720px] mx-auto flex flex-col items-center",children:[d("div",{"aria-hidden":"true",className:"pointer-events-none absolute -inset-12 rounded-full blur-3xl opacity-45",style:{background:`radial-gradient(circle, ${S.glow} 0%, transparent 66%)`}}),d("div",{className:"relative z-10 mb-3 flex items-center justify-center",children:T("div",{className:"inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.18em] border bg-[#080c16]/85 backdrop-blur-md",style:{color:S.text,borderColor:S.border,boxShadow:`0 8px 24px -6px rgba(0,0,0,0.7), 0 0 18px ${S.glow}`},children:[d(Uo,{className:"w-3.5 h-3.5 shrink-0"}),d("span",{children:Kn(e)}),d("span",{className:"opacity-40",children:"·"}),d("span",{className:"text-[10px] font-mono tracking-wider text-slate-200",children:i}),b&&T(kt,{children:[d("span",{className:"opacity-40",children:"·"}),d("span",{className:"text-[10px] font-bold text-amber-300",children:"PREVIEW"})]})]})}),T("div",{className:"relative z-10 w-full flex flex-col items-center",children:[o==="vps_voucher"&&T("div",{className:"w-full flex flex-col items-center",children:[d("div",{className:"drop-shadow-[0_28px_56px_rgba(0,0,0,0.75)]",children:d(Bn,{name:`-${Te}% OFF VPS`,presenter:"VERTEX CLOUD PRESENTS",event:"VPS DISCOUNT VOUCHER",venue:`CODE: ${ge}`,dates:`VALID ${We} DAYS`,stubText:"VOUCHER",watermark:`-${Te}%`,width:Ie,texture:Ce.texture,gradient:Ce.gradient,layout:Ce.layout,tilt:{maxTilt:10,scale:1.025,glare:.18}})}),T("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[d("button",{type:"button",onClick:ee,className:"inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:de?T(kt,{children:[d(Fo,{className:"w-4 h-4 text-emerald-300 shrink-0"}),T("span",{children:["Copied ",ge]})]}):T(kt,{children:[d(Vo,{className:"w-4 h-4 text-cyan-300 shrink-0"}),d("span",{children:"Copy"}),d("span",{className:"font-mono text-cyan-200",children:ge})]})}),d("button",{type:"button",onClick:()=>$(!1),className:"rounded-full px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_30px_rgba(0,0,0,0.55)] transition cursor-pointer hover:brightness-105 active:scale-[0.98]",style:{background:`linear-gradient(135deg, #FFFFFF, ${S.color})`},children:"Save & Continue"})]}),_e]}),o==="wheel_recharge"&&T("div",{className:"w-full max-w-[470px] flex flex-col items-center",children:[d("div",{className:"w-full rounded-3xl overflow-hidden border bg-[#0b0f1b]",style:{borderColor:"rgba(244, 63, 94, 0.36)",boxShadow:"0 26px 64px -12px rgba(0,0,0,0.88), 0 0 42px rgba(244,63,94,0.2)"},children:d(zn,{label:"Hold to Burn Cooldown",holdMs:1200,burnMs:2050,background:"#0c101c",afterBackground:"#070a13",glow:"#f43f5e",colors:["#3b0764","#be123c","#f59e0b","#fef3c7"],onConfirm:u,style:{width:"100%",minHeight:315},after:T("div",{className:"flex flex-col items-center justify-center text-center px-7 py-7",children:[d("div",{className:"w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mb-3",children:d(Zt,{className:"w-6 h-6 text-emerald-300"})}),d("div",{className:"text-xl font-black text-white",children:"Cooldown Incinerated"}),d("p",{className:"text-xs text-slate-200 mt-1.5 max-w-xs leading-relaxed",children:b?"Preview complete — in live mode this immediately wipes your Daily Wheel timer.":"Your Daily Wheel timer has been wiped clean. Spin again right now."}),d("button",{type:"button",onClick:()=>$(!0),className:"mt-5 rounded-full bg-gradient-to-r from-emerald-300 to-cyan-300 px-8 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_28px_rgba(0,0,0,0.6)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer",children:"Spin Again Now"})]}),children:T("div",{className:"flex flex-col items-center text-center px-5 pt-2",children:[d("div",{className:"w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-rose-300 mb-3",children:d(Zt,{className:"w-6 h-6"})}),d("h3",{className:"text-2xl font-black text-white tracking-tight",children:"Wheel Recharge Token"}),d("p",{className:"text-xs text-slate-300 mt-1.5 max-w-[300px] leading-relaxed",children:"Press and hold below to burn away your active wheel cooldown immediately, or store it in your Loot Bag."})]})})}),!O&&d("button",{type:"button",onClick:()=>$(!1),className:"mt-4 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer px-4 py-1.5 rounded-full hover:bg-white/[0.06]",children:"Save to Loot Bag for later"}),_e]}),o==="vps_nano_pass"&&T("div",{className:"w-full flex flex-col items-center",children:[d(po,{presenter:"VERTEX CLOUD PRESENTS",event:"FREE 1-MONTH SERVER PASS",title:"FREE VPS NANO",footerLeft:"13GB RAM · 3 vCPU · 100GB NVMe",footerRight:"0 BOLTs",stubLabel:"TEAR TO DEPLOY",stubHint:"DRAG STUB",watermark:"NANO",width:C,theme:M,onTear:De,ariaLabel:"Tear off the right ticket stub to launch your Free VPS Nano"}),T("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-4",children:[T("span",{className:"text-xs font-medium text-amber-100/90",children:["Drag the right stub to launch ",d("strong",{className:"text-white",children:"VPS Nano (0 BOLTs)"})]}),d("button",{type:"button",onClick:()=>$(!1),className:"rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2 text-xs font-bold text-white transition cursor-pointer",children:"Keep in Loot Bag"})]}),_e]}),o==="vps_days"&&T("div",{className:"w-full flex flex-col items-center",children:[d(po,{presenter:"VERTEX CLOUD PRESENTS",event:p?"EXTENSION VALIDATED":"SERVER EXPIRY EXTENSION",title:`+${ye} VPS DAYS`,footerLeft:p?`APPLIED TO ${ve.toUpperCase()}`:"EXTENDS EXPIRY & ACTIVITY",footerRight:p?"REDEEMED":Ve,stubLabel:!b&&F.length===0?"LOOT BAG":"TEAR TO APPLY",stubHint:"DRAG STUB",watermark:`+${ye}D`,width:C,theme:re,torn:p,disabled:!b&&F.length===0,onTear:qe,ariaLabel:`Tear off the right ticket stub to apply +${ye} free VPS days`}),p?T(ot.div,{initial:{opacity:0,y:8},animate:{opacity:1,y:0},transition:{duration:.24,ease:[.23,1,.32,1]},className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[T("span",{className:"inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200",children:[d(zo,{className:"w-4 h-4 text-emerald-300 shrink-0"}),T("span",{children:["+",ye," Days Applied to ",d("strong",{className:"text-white",children:ve}),b?" (Preview)":""]})]}),d("button",{type:"button",onClick:()=>$(!1),className:"rounded-full bg-emerald-400 hover:bg-emerald-300 px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition cursor-pointer active:scale-[0.98]",children:"Done"})]}):T("div",{className:"mt-5 flex flex-wrap items-center justify-center gap-3",children:[d(or,{servers:F,selectedId:w,onChange:ne,isPreview:b}),d("button",{type:"button",onClick:()=>$(!1),className:"rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:"Save to Loot Bag"})]}),_e]}),k&&T("div",{className:"w-full flex flex-col items-center",children:[d("div",{className:"w-full max-w-[460px] h-[495px] -my-4",children:d(nn,{fields:z,link:"https://vertexnodes.top",badge:"VT",footer:"vertexnodes.top",serial:Ve,markPath:Yn,markViewBox:Gn,autoSpin:!0,spinSpeed:28,defaultAngle:16,background:"transparent",cardColor:me.cardColor,groundColor:me.groundColor,inkColor:me.inkColor,badgeTextColor:me.badgeTextColor,lineColor:me.lineColor,colors:me.colors,style:{width:"100%",height:"100%"},ariaLabel:`Vertex ${t} Pass`})}),T("div",{className:"mt-2 flex flex-wrap items-center justify-center gap-4",children:[r>0?T("div",{className:"inline-flex items-center gap-2",children:[d(Po,{className:"w-6 h-6 text-amber-400 shrink-0"}),T("span",{className:"text-3xl font-black tabular-nums tracking-tight",style:{color:H?"#FEF08A":S.text},children:["+",d(No,{value:te})]}),d("span",{className:"text-xs font-extrabold uppercase tracking-wider text-amber-300",children:"BOLTs"})]}):d("span",{className:"text-lg font-black text-white",children:t}),d("button",{type:"button",onClick:()=>$(!1),className:"rounded-full px-8 py-3 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_14px_34px_rgba(0,0,0,0.65)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer",style:{background:H?"linear-gradient(135deg, #FEF08A, #F59E0B, #FB7185)":`linear-gradient(135deg, #FFFFFF, ${S.color})`},children:b?"Close Preview":"Collect & Continue"})]}),s>0&&T("p",{className:"mt-1.5 text-[11px] font-semibold text-cyan-200",children:["Includes +",Math.round(s).toLocaleString()," Booster Bonus (",a,"×)"]}),_e]})]})]})};export{lr as R,sr as a,Kn as f,Vt as s};
