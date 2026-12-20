var zo=Object.defineProperty;var Lo=(e,t,o)=>t in e?zo(e,t,{enumerable:!0,configurable:!0,writable:!0,value:o}):e[t]=o;var W=(e,t,o)=>(Lo(e,typeof t!="symbol"?t+"":t,o),o);import{r as g,D as l,E as b,O as ft,j as be,db as Jt,c_ as So,dc as Io,c6 as Po,d0 as Oo,ah as Do,ai as Ho,c3 as Wo,d3 as qo,d5 as Ot,cK as jo,bX as eo,dd as xt,am as Xo,bP as Yo,bQ as Go,de as to,ao as Ko,bV as Zo}from"./vendor-react-dbc1aae8.js";import{R as Bt,d as Qo}from"./main-2f40015a.js";import{m as ze,A as Jo,u as Ut,a as oo,b as zt,c as Et}from"./vendor-ui-heavy-1e12ff13.js";const ro="vertex_rewards_sfx_muted";class er{constructor(){W(this,"ctx",null);W(this,"muted",!1);try{this.muted=typeof window<"u"&&window.localStorage.getItem(ro)==="true"}catch{this.muted=!1}}isMuted(){return this.muted}setMuted(t){this.muted=t;try{typeof window<"u"&&window.localStorage.setItem(ro,String(t))}catch{}}toggleMute(){const t=!this.muted;return this.setMuted(t),t}ensureContext(){if(this.muted||typeof window>"u")return null;const t=window.AudioContext||window.webkitAudioContext;return t?(this.ctx||(this.ctx=new t),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}vibrate(t=20){try{typeof navigator<"u"&&typeof navigator.vibrate=="function"&&navigator.vibrate(t)}catch{}}playTick(t=.5){const o=this.ensureContext();if(!o)return;const n=o.currentTime,s=o.createOscillator(),i=o.createGain(),a=620+Math.min(1,Math.max(0,t))*520;s.type="triangle",s.frequency.setValueAtTime(a,n),s.frequency.exponentialRampToValueAtTime(220,n+.032),i.gain.setValueAtTime(.08,n),i.gain.exponentialRampToValueAtTime(1e-4,n+.04),s.connect(i),i.connect(o.destination),s.start(n),s.stop(n+.045)}playSpinWhoosh(){const t=this.ensureContext();if(!t)return;const o=t.currentTime,n=t.createOscillator(),s=t.createGain(),i=t.createBiquadFilter();n.type="sawtooth",n.frequency.setValueAtTime(140,o),n.frequency.exponentialRampToValueAtTime(520,o+.32),n.frequency.exponentialRampToValueAtTime(180,o+.65),i.type="lowpass",i.frequency.setValueAtTime(300,o),i.frequency.exponentialRampToValueAtTime(1800,o+.3),i.frequency.exponentialRampToValueAtTime(400,o+.65),s.gain.setValueAtTime(.001,o),s.gain.linearRampToValueAtTime(.06,o+.14),s.gain.exponentialRampToValueAtTime(1e-4,o+.68),n.connect(i),i.connect(s),s.connect(t.destination),n.start(o),n.stop(o+.7)}playNearMiss(){const t=this.ensureContext();if(!t)return;const o=t.currentTime,n=t.createOscillator(),s=t.createGain();n.type="sine",n.frequency.setValueAtTime(310,o),n.frequency.exponentialRampToValueAtTime(195,o+.18),s.gain.setValueAtTime(.06,o),s.gain.exponentialRampToValueAtTime(1e-4,o+.2),n.connect(s),s.connect(t.destination),n.start(o),n.stop(o+.22)}playVaultRattle(t){const o=this.ensureContext();if(!o)return;const n=o.currentTime,s=o.createOscillator(),i=o.createGain();s.type="square";const a=95+t*240;s.frequency.setValueAtTime(a,n),s.frequency.exponentialRampToValueAtTime(a*1.45,n+.05),i.gain.setValueAtTime(.02+t*.035,n),i.gain.exponentialRampToValueAtTime(1e-4,n+.07),s.connect(i),i.connect(o.destination),s.start(n),s.stop(n+.08)}playVaultBurst(t){const o=this.ensureContext();if(!o)return;const n=o.currentTime,s=t==="legendary"||t==="mythic"||t==="epic",i=o.createOscillator(),a=o.createGain();i.type="sine",i.frequency.setValueAtTime(s?180:140,n),i.frequency.exponentialRampToValueAtTime(38,n+(s?.55:.28)),a.gain.setValueAtTime(s?.22:.12,n),a.gain.exponentialRampToValueAtTime(1e-4,n+(s?.6:.3)),i.connect(a),a.connect(o.destination),i.start(n),i.stop(n+.62);const u=o.createOscillator(),x=o.createGain();u.type="triangle",u.frequency.setValueAtTime(520,n),u.frequency.exponentialRampToValueAtTime(s?2100:1200,n+.35),x.gain.setValueAtTime(.05,n),x.gain.exponentialRampToValueAtTime(1e-4,n+.38),u.connect(x),x.connect(o.destination),u.start(n),u.stop(n+.4)}playWinFanfare(t){const o=this.ensureContext();if(!o)return;const n=o.currentTime,s={common:[440,554.37],uncommon:[440,554.37,659.25],rare:[523.25,659.25,783.99,1046.5],epic:[440,554.37,659.25,880,1108.73],legendary:[392,493.88,587.33,783.99,987.77,1174.66],mythic:[261.63,329.63,392,523.25,659.25,783.99,1046.5,1318.51]},i=s[t]||s.common,a=t==="mythic"?.065:t==="legendary"?.075:.06;i.forEach((u,x)=>{const c=o.createOscillator(),f=o.createGain(),v=n+x*a;c.type=t==="mythic"||t==="legendary"?"triangle":"sine",c.frequency.setValueAtTime(u,v),f.gain.setValueAtTime(.001,v),f.gain.linearRampToValueAtTime(t==="mythic"?.11:.08,v+.025),f.gain.exponentialRampToValueAtTime(1e-4,v+(t==="mythic"?.95:.52)),c.connect(f),f.connect(o.destination),c.start(v),c.stop(v+1)}),t==="mythic"?this.vibrate([40,30,60,30,100]):(t==="legendary"||t==="epic")&&this.vibrate([30,20,45])}}const Lt=new er,tr={common:["#94A3B8","#CBD5E1","#E2E8F0"],uncommon:["#10B981","#34D399","#A7F3D0","#E2E8F0"],rare:["#22D3EE","#38BDF8","#A5F3FC","#8B5CF6"],epic:["#A855F7","#C084FC","#22D3EE","#F0ABFC","#FFFFFF"],legendary:["#F59E0B","#FBBF24","#FDE68A","#FFFFFF","#FB923C"],mythic:["#F43F5E","#FBBF24","#FDE047","#22D3EE","#A855F7","#FFFFFF"]},xn=({active:e,rarity:t,triggerKey:o})=>{const n=g.useRef(null),s=Bt[t],i=t==="legendary"||t==="mythic",a=t==="mythic";return g.useEffect(()=>{if(!e||typeof window<"u"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;const x=n.current;if(!x)return;const c=x.getContext("2d");if(!c)return;let f=0;const v=()=>{x.width=window.innerWidth*Math.min(window.devicePixelRatio||1,2),x.height=window.innerHeight*Math.min(window.devicePixelRatio||1,2),c.setTransform(Math.min(window.devicePixelRatio||1,2),0,0,Math.min(window.devicePixelRatio||1,2),0,0)};v(),window.addEventListener("resize",v);const M=window.innerWidth,B=window.innerHeight,z=tr[t],X=[],S=a?200:i?135:t==="epic"?88:t==="rare"?44:t==="uncommon"?28:18,P=t==="epic"||i,R=(J,Z,ae,V=1)=>{for(let O=0;O<ae;O++){const j=Math.random()*Math.PI*2,G=(2.6+Math.random()*(i?11.5:8.5))*V,ge=Math.random(),h=P&&ge<=.52;X.push({x:J,y:Z,vx:Math.cos(j)*G,vy:Math.sin(j)*G-(i?4.8:2.2),size:h?6+Math.random()*7:2.6+Math.random()*3.8,color:z[Math.floor(Math.random()*z.length)],alpha:1,decay:(P?.006:.011)+Math.random()*.008,rotation:Math.random()*Math.PI*2,vRot:(Math.random()-.5)*.25,tilt:Math.random()*Math.PI*2,vTilt:.08+Math.random()*.14,shape:h?"ribbon":"spark",gravity:h?.2:.12})}};R(M/2,B*.45,S,a?1.25:1);let T=null;(t==="epic"||i)&&(T=window.setTimeout(()=>{R(M*.12,B*.8,Math.floor(S*.45),1.35),R(M*.88,B*.8,Math.floor(S*.45),1.35)},220));const q=performance.now(),E=J=>{c.clearRect(0,0,M,B);const Z=J-q;if(Z<700){const V=Z/700,O=20+Math.pow(V,.6)*Math.max(M,B)*(i?.52:.32);c.save(),c.beginPath(),c.arc(M/2,B*.45,O,0,Math.PI*2),c.strokeStyle=s.color,c.globalAlpha=(1-V)*(i?.65:.35),c.lineWidth=(1-V)*(a?18:10),c.stroke(),c.restore()}let ae=0;for(const V of X)if(!(V.alpha<=.01)){if(ae++,V.vx*=.985,V.vy+=V.gravity,V.x+=V.vx,V.y+=V.vy,V.rotation+=V.vRot,V.tilt+=V.vTilt,V.alpha-=V.decay,c.save(),c.globalAlpha=Math.max(0,V.alpha),c.translate(V.x,V.y),c.rotate(V.rotation),c.fillStyle=V.color,V.shape==="ribbon"){const O=Math.cos(V.tilt);c.fillRect(-V.size/2,-V.size*.45*O/2,V.size,Math.max(1.5,Math.abs(V.size*.45*O)))}else c.shadowBlur=i?12:6,c.shadowColor=V.color,c.beginPath(),c.arc(0,0,V.size*.55,0,Math.PI*2),c.fill();c.restore()}(ae>0||Z<750)&&(f=requestAnimationFrame(E))};return f=requestAnimationFrame(E),()=>{cancelAnimationFrame(f),T&&window.clearTimeout(T),window.removeEventListener("resize",v)}},[e,t,o,i,a,s.color]),l(Jo,{children:e&&b(ze.div,{className:"pointer-events-none fixed inset-0 z-[90] overflow-hidden",initial:{opacity:0},animate:{opacity:1},exit:{opacity:0},transition:{duration:.25},children:[(t==="epic"||i)&&l(ze.div,{className:"absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 w-[140vmax] h-[140vmax] rounded-full",style:{background:a?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.22) 0deg 9deg, transparent 9deg 22deg, rgba(244,63,94,0.18) 22deg 28deg, transparent 28deg 45deg)":t==="legendary"?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.18) 0deg 10deg, transparent 10deg 30deg)":"repeating-conic-gradient(from 0deg, rgba(168,85,247,0.14) 0deg 10deg, transparent 10deg 36deg)",maskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)",WebkitMaskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)"},initial:{rotate:0,scale:.4,opacity:0},animate:{rotate:a?90:45,scale:1.05,opacity:[0,.9,.55]},transition:{duration:4.5,ease:"easeOut"}}),l(ze.div,{className:"absolute inset-0",style:{background:a?"radial-gradient(circle at 50% 45%, rgba(255,255,255,0.85), rgba(251,191,36,0.35) 35%, transparent 72%)":`radial-gradient(circle at 50% 45%, ${s.glow}, transparent 68%)`},initial:{opacity:i?.95:.45},animate:{opacity:0},transition:{duration:i?.65:.35,ease:"easeOut"}}),l("canvas",{ref:n,className:"w-full h-full"})]},`burst-${o}`)})},or="M466.0 847.5C468.2 847.2 470.5 846.7 472.5 845.8C484.4 840.0 495.5 832.8 507.5 827.3C512.6 825.0 518.1 823.6 523.5 822.3C528.1 821.3 532.8 820.6 537.5 820.3C543.5 820.0 549.5 820.2 555.5 820.7C566.2 821.5 576.8 823.3 587.5 824.3C594.5 825.0 601.5 825.6 608.5 825.6C637.2 825.9 665.8 824.9 694.5 825.3C699.9 825.4 705.2 826.3 710.5 827.3C719.2 829.0 727.7 832.0 736.5 833.3C743.4 834.3 750.5 834.3 757.5 834.3C760.5 834.2 763.5 833.6 766.5 833.0C789.2 828.2 811.9 823.2 834.5 818.0C837.1 817.4 839.6 816.5 842.0 815.5C844.9 814.3 847.9 813.1 850.5 811.3C853.8 808.9 857.0 806.2 859.5 803.0C861.2 800.8 862.1 798.0 862.5 795.3C862.9 792.2 862.3 788.9 861.3 785.9C858.6 778.4 853.3 772.1 849.0 765.5C845.0 759.3 840.3 753.4 837.3 746.7C835.3 742.2 834.0 737.4 833.0 732.5C831.9 727.0 831.5 721.4 831.3 715.8C831.0 708.0 831.8 700.2 831.8 692.5C831.8 686.2 831.5 679.9 830.5 673.7C829.5 667.9 827.9 662.2 825.7 656.8C823.8 652.0 821.2 647.5 818.2 643.3C815.0 638.9 811.3 634.9 807.3 631.3C798.6 623.4 788.1 617.6 777.6 612.4C767.7 607.5 757.3 603.5 747.0 599.6C739.0 596.6 730.9 593.8 723.2 590.2C719.8 588.6 716.5 586.9 713.6 584.6C711.5 582.9 709.4 580.9 708.3 578.5C707.4 576.6 707.2 574.3 707.6 572.2C708.0 569.9 709.1 567.7 710.5 565.9C712.3 563.6 714.7 561.8 717.2 560.4C720.6 558.5 724.4 557.4 728.2 556.8C732.6 556.1 737.2 556.2 741.7 556.7C746.6 557.3 751.4 558.6 756.1 560.2C761.8 562.2 767.2 564.8 772.7 567.3C776.6 569.1 780.6 571.1 784.8 572.0C787.3 572.5 790.0 572.6 792.5 572.0C794.9 571.4 797.1 570.0 798.8 568.2C800.7 566.2 802.0 563.6 802.7 560.9C803.5 557.7 803.4 554.3 802.7 551.0C801.9 547.3 800.3 543.8 798.2 540.6C795.3 536.3 791.6 532.6 787.5 529.4C782.4 525.5 776.7 522.4 770.8 520.0C763.9 517.2 756.6 515.4 749.2 514.4C741.0 513.3 732.6 513.3 724.4 514.2C715.8 515.2 707.3 517.3 699.3 520.6C691.4 523.9 683.9 528.4 677.4 534.0C671.4 539.2 666.3 545.6 662.8 552.7C659.8 558.8 658.2 565.6 657.8 572.4C657.5 578.3 658.3 584.3 660.3 589.9C662.3 595.4 665.6 600.4 669.6 604.6C674.5 609.7 680.4 613.8 686.6 617.2C693.2 620.8 700.2 623.6 707.3 626.0C716.9 629.2 726.8 631.6 736.4 634.7C742.6 636.7 748.8 638.8 754.6 641.9C758.0 643.7 761.3 645.8 764.0 648.6C766.0 650.7 767.6 653.3 768.4 656.1C769.2 658.8 769.2 661.8 768.5 664.5C767.7 667.4 766.0 670.0 763.8 672.0C761.0 674.6 757.5 676.2 753.9 677.2C749.5 678.4 744.8 678.6 740.2 678.3C734.3 677.9 728.5 676.6 722.9 674.8C715.8 672.5 709.0 669.3 702.4 665.8C698.0 663.5 693.6 661.0 688.9 659.4C686.4 658.6 683.7 658.0 681.1 658.4C678.6 658.8 676.2 660.0 674.4 661.8C672.3 663.9 670.9 666.6 670.1 669.4C669.1 672.9 669.0 676.6 669.4 680.2C669.9 684.4 671.2 688.5 673.2 692.2C675.8 697.0 679.5 701.1 683.6 704.6C689.5 709.6 696.4 713.3 703.6 716.1C711.6 719.2 720.0 721.1 728.5 722.0C737.9 723.0 747.5 722.7 756.8 721.0C764.3 719.6 771.6 717.3 778.3 713.6C784.5 710.3 790.1 705.8 794.6 700.4C798.4 695.8 801.4 690.5 803.3 684.8C804.9 679.9 805.6 674.7 805.6 669.6C805.6 666.5 805.4 663.4 805.8 660.3C806.0 658.8 806.4 657.2 807.4 656.1C808.1 655.3 809.1 654.8 810.2 654.8C811.3 654.9 812.3 655.6 813.1 656.4C814.8 658.3 815.7 660.8 816.4 663.2C817.5 667.2 817.9 671.4 818.0 675.5C818.1 680.8 817.4 686.1 816.2 691.3C814.7 697.6 812.4 703.7 809.6 709.6C806.6 715.8 803.0 721.8 799.1 727.5C794.5 734.2 789.4 740.6 783.6 746.4C777.3 752.7 770.3 758.3 762.8 763.1C755.1 768.0 746.7 771.9 738.0 774.8C728.5 778.0 718.6 779.9 708.6 780.8C698.4 781.7 688.1 781.5 677.9 780.4C670.0 779.6 662.2 778.1 654.6 776.0C650.3 774.8 646.0 773.4 641.8 771.7C637.7 770.0 633.6 768.0 630.1 765.2C627.7 763.3 625.6 760.9 624.4 758.1C623.5 756.1 623.2 753.9 623.1 751.7C622.9 747.8 623.4 743.9 623.5 740.0C623.6 735.4 623.1 730.7 621.6 726.4C620.6 723.5 619.0 720.7 616.9 718.5C615.1 716.7 612.7 715.4 610.2 714.9C607.6 714.4 604.8 714.8 602.3 715.7C599.3 716.8 596.6 718.6 594.2 720.7C590.8 723.6 588.0 727.2 585.4 730.9C582.4 735.2 579.8 739.8 576.8 744.1C575.2 746.3 573.4 748.5 571.2 750.1C569.6 751.2 567.7 752.0 565.8 752.0C563.8 752.1 561.8 751.3 560.2 750.1C558.1 748.5 556.6 746.2 555.5 743.8C553.8 740.1 553.0 736.0 552.5 732.0C551.8 726.3 551.8 720.5 551.8 714.8C551.7 654.4 551.9 594.0 551.6 533.6C551.6 504.1 551.6 474.6 551.5 445.1C551.5 423.4 551.6 401.7 551.0 380.0C550.8 372.0 550.4 364.0 549.4 356.1C548.7 350.6 547.6 345.0 545.7 339.8C544.4 336.1 542.6 332.5 540.2 329.4C537.9 326.4 535.0 323.8 531.8 321.7C528.0 319.2 523.8 317.4 519.4 316.2C514.0 314.6 508.4 313.9 502.8 313.6C496.0 313.3 489.1 313.8 482.4 315.0C474.9 316.4 467.5 318.6 460.5 321.9C454.3 324.8 448.3 328.5 443.4 333.3C439.2 337.4 435.8 342.3 433.6 347.7C431.4 353.0 430.6 358.8 430.2 364.5C429.7 372.5 430.0 380.6 430.0 388.6C429.8 458.4 430.2 528.1 429.9 597.9C429.8 628.7 429.5 659.5 429.1 690.3C428.9 703.5 428.6 716.7 427.4 729.9C426.8 736.6 425.9 743.4 424.3 750.0C423.1 754.9 421.4 759.8 418.8 764.1C416.6 767.8 413.6 771.0 410.2 773.6C405.4 777.3 399.9 779.8 394.3 782.0C385.7 785.4 376.6 787.9 368.1 791.6C361.3 794.6 354.6 798.3 349.4 803.6C346.7 806.4 344.4 809.6 343.1 813.2C342.0 816.3 341.6 819.6 342.0 822.8C342.4 826.3 343.7 829.6 345.8 832.3C348.5 835.8 352.3 838.3 356.3 840.1C362.6 843.0 369.4 844.4 376.2 845.3C384.1 846.4 392.0 846.8 400.0 847.1C422.0 847.8 444.0 847.9 466.0 847.5Z",rr="337 309 532 544",It={M:{ecc:[0,10,16,26,18,24,16,18,22,22],blocks:[0,1,1,1,2,2,4,4,4,5],bits:0},L:{ecc:[0,7,10,15,20,26,18,20,24,30],blocks:[0,1,1,1,1,1,2,2,2,2],bits:1}};function Dt(e,t){let o=0;for(let n=7;n>=0;n--)o=o<<1^(o>>>7)*285,o^=(t>>>n&1)*e;return o&255}function nr(e){const t=new Array(e).fill(0);t[e-1]=1;let o=1;for(let n=0;n<e;n++){for(let s=0;s<t.length;s++)t[s]=Dt(t[s],o),s+1<t.length&&(t[s]^=t[s+1]);o=Dt(o,2)}return t}function ar(e,t){const o=new Array(t.length).fill(0);for(const n of e){const s=n^o.shift();o.push(0),t.forEach((i,a)=>o[a]^=Dt(i,s))}return o}function no(e){let t=(16*e+128)*e+64;if(e>=2){const o=Math.floor(e/7)+2;t-=(25*o-10)*o-55,e>=7&&(t-=36)}return t}function ir(e){let t=Array.from(new TextEncoder().encode(e)),o=0,n="M";const s=(h,_)=>12+8*t.length<=(Math.floor(no(h)/8)-It[_].ecc[h]*It[_].blocks[h])*8;for(const h of["M","L"]){for(let _=1;_<=6&&!o;_++)s(_,h)&&(o=_,n=h);if(o)break}if(!o)for(o=6,n="L";!s(6,"L");)t=t.slice(0,-1);const i=It[n],a=o*4+17,u=Math.floor(no(o)/8),x=u-i.ecc[o]*i.blocks[o],c=[],f=(h,_)=>{for(let C=_-1;C>=0;C--)c.push(h>>>C&1)};f(4,4),f(t.length,8),t.forEach(h=>f(h,8)),f(0,Math.min(4,x*8-c.length)),f(0,(8-c.length%8)%8);for(let h=236;c.length<x*8;h^=253)f(h,8);const v=[];for(let h=0;h<c.length;h+=8)v.push(c.slice(h,h+8).reduce((_,C)=>_<<1|C,0));const M=i.blocks[o],B=i.ecc[o],z=M-u%M,X=Math.floor(u/M),S=nr(B),P=[];for(let h=0,_=0;h<M;h++){const C=v.slice(_,_+X-B+(h<z?0:1));_+=C.length;const ie=ar(C,S);h<z&&C.push(0),P.push(C.concat(ie))}const R=[];for(let h=0;h<P[0].length;h++)P.forEach((_,C)=>(h!==X-B||C>=z)&&R.push(_[h]));const T=Array.from({length:a},()=>new Array(a).fill(!1)),q=Array.from({length:a},()=>new Array(a).fill(!1)),E=(h,_,C)=>{T[_][h]=C,q[_][h]=!0};for(let h=0;h<a;h++)E(6,h,h%2===0),E(h,6,h%2===0);const J=(h,_)=>{for(let C=-4;C<=4;C++)for(let ie=-4;ie<=4;ie++){const K=h+ie,U=_+C,_e=Math.max(Math.abs(ie),Math.abs(C));K>=0&&K<a&&U>=0&&U<a&&E(K,U,_e!==2&&_e!==4)}};if(J(3,3),J(a-4,3),J(3,a-4),o>1){const h=[6,a-7];h.forEach((_,C)=>h.forEach((ie,K)=>{if(!(C===0&&K===0||C===0&&K===1||C===1&&K===0))for(let U=-2;U<=2;U++)for(let _e=-2;_e<=2;_e++)E(_+_e,ie+U,Math.max(Math.abs(_e),Math.abs(U))!==1)}))}const Z=h=>{const _=i.bits<<3|h;let C=_;for(let U=0;U<10;U++)C=C<<1^(C>>>9)*1335;const ie=(_<<10|C)^21522,K=U=>(ie>>>U&1)!==0;for(let U=0;U<=5;U++)E(8,U,K(U));E(8,7,K(6)),E(8,8,K(7)),E(7,8,K(8));for(let U=9;U<15;U++)E(14-U,8,K(U));for(let U=0;U<8;U++)E(a-1-U,8,K(U));for(let U=8;U<15;U++)E(8,a-15+U,K(U));E(8,a-8,!0)};Z(0);let ae=0;for(let h=a-1;h>=1;h-=2){h===6&&(h=5);for(let _=0;_<a;_++)for(let C=0;C<2;C++){const ie=h-C,K=h+1&2?_:a-1-_;!q[K][ie]&&ae<R.length*8&&(T[K][ie]=(R[ae>>>3]>>>7-(ae&7)&1)!==0,ae++)}}const V=[(h,_)=>(h+_)%2===0,(h,_)=>_%2===0,h=>h%3===0,(h,_)=>(h+_)%3===0,(h,_)=>(Math.floor(h/3)+Math.floor(_/2))%2===0,(h,_)=>h*_%2+h*_%3===0,(h,_)=>(h*_%2+h*_%3)%2===0,(h,_)=>((h+_)%2+h*_%3)%2===0],O=h=>{for(let _=0;_<a;_++)for(let C=0;C<a;C++)!q[_][C]&&V[h](C,_)&&(T[_][C]=!T[_][C])},j=()=>{let h=0,_=0;for(let C=0;C<a;C++){let ie=1,K=1;for(let U=0;U<a;U++)T[C][U]&&_++,U>0&&(ie=T[C][U]===T[C][U-1]?ie+1:1,K=T[U][C]===T[U-1][C]?K+1:1,ie===5?h+=3:ie>5&&h++,K===5?h+=3:K>5&&h++),C>0&&U>0&&T[C][U]===T[C-1][U]&&T[C][U]===T[C][U-1]&&T[C][U]===T[C-1][U-1]&&(h+=3)}return h+Math.floor(Math.abs(_*20-a*a*10)/(a*a))*10};let G=0,ge=1/0;for(let h=0;h<8;h++){O(h),Z(h);const _=j();_<ge&&(ge=_,G=h),O(h)}return O(G),Z(G),T}const Ht=1.4,Wt=60,yt=1/240,$t=2600,sr=[[76,0],[77,2.02],[78,5.89],[79,10.04],[80,13.95],[81,15.91],[82,18.24],[83,18.95],[84,20.62],[85,21.5],[93,21.54],[94,24.04],[95,38.26],[96,62.61],[97,78.44],[98,99.99],[99,103.29]];function ao(e,t=30){const o=[{at:18/t,grab:!0},{at:19/t,turn:0},{at:20/t,turn:56.94},{at:21/t,turn:116.48,release:1760},{at:74/t,grab:!0}];return sr.forEach(([n,s])=>o.push({at:n/t,turn:n>=94?21.54+(s-21.54)*e:s})),o.push({at:104/t,turn:21.54+(103.29-21.54)*e,release:85}),o}function Co(e,t){return{th:e,w:t,held:!1,grabTh:e,holdTh:e,grabAt:0,turns:null,target:null,restUntil:0,settle:!1,t:0}}function bt(e,t,o){const n=o?360:180,s=o==="back"?180:0,i=(e-s)/n;return(t>25?Math.ceil(i):t<-25?Math.floor(i):Math.round(i))*n+s}function ko(e,t,o){if(e.held){e.th=e.holdTh,e.w=0;return}if(e.target!==null){const u=2*Math.sqrt(110)*.62;e.w+=(-110*(e.th-e.target)-u*e.w)*o,e.th+=e.w*o,Math.abs(e.th-e.target)<.03&&Math.abs(e.w)<1.5&&(e.th=e.target,e.w=0,t.autoSpin&&(e.target=null,e.restUntil=e.t+1.4));return}const n=t.autoSpin&&e.t>=e.restUntil?t.idle:0;let s=(e.w-n)*Math.exp(-t.k1*o);const i=t.k0*o;s=Math.abs(s)<=i?0:s-Math.sign(s)*i,e.w=n+s,e.th+=e.w*o,!t.autoSpin&&e.settle&&Math.abs(e.w)<160&&(e.target=bt(e.th,e.w,t.side),e.settle=!1)}function io(e,t){const o=e.turns||[];let n=e.grabAt,s=0;for(const i of o){if(i.at>=t){const a=i.at-n;return a<=1e-9?i.turn:s+(i.turn-s)*(t-n)/a}n=i.at,s=i.turn}return s}function Mo(e,t,o,n){for(let s=0;s<t.length;s++){const i=t[s];if(!(i.at<=o||i.at>n)){if(i.grab){e.held=!0,e.target=null,e.grabTh=e.th,e.holdTh=e.th,e.grabAt=i.at;const a=[];for(let u=s+1;u<t.length&&!(t[u].grab||(typeof t[u].turn=="number"&&a.push(t[u]),typeof t[u].release=="number"));u++);e.turns=a}typeof i.release=="number"&&e.held&&(e.holdTh=e.grabTh+(typeof i.turn=="number"?i.turn:io(e,i.at)),e.th=e.holdTh,e.held=!1,e.w=i.release,e.turns=null)}}e.held&&e.turns&&(e.holdTh=e.grabTh+io(e,n))}let At=null;function lr(){if(At)return At;const e={idle:42,k1:Ht,k0:Wt,autoSpin:!0,side:null},t=s=>{const i=ao(s),a=Co(0,42),u=Math.round(12/yt);for(let x=1;x<=u;x++){const c=x/240;Mo(a,i,(x-1)/240,c),a.t=c,ko(a,e,yt)}return a.th};let o=.5,n=4;for(let s=0;s<40;s++){const i=(o+n)/2;t(i)<1800?o=i:n=i}return At={length:12,steps:ao((o+n)/2)},At}const cr=[{label:"DATE",value:"FRI DEC 12"},{label:"TIME",value:"7:30 PM GMT+1:00"},{label:"USERNAME",value:"LOUIS.STUDIOS"}],so=["#ecc94a","#f0a862","#f095ba","#e18ada","#b893f2"],lo=1.328,ce=2,pt=1.2,dr=3*pt/360,wt=.866,_t=.5,Ro=(e,t)=>({left:-(pt*e*wt+4),top:-(pt*e*_t+4),width:e*(1+pt*wt)+12,height:t+pt*e*_t+12});function ur(e,t){const o=Ro(e,t),n=o.width*wt+o.height*_t,s=o.left+o.width/2,i=o.top+o.height/2;return(s-n/2*wt)*wt+(i-n/2*_t)*_t}function fr(e){const t=e.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);if(!t){const n=e.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);return n?[+n[1],+n[2],+n[3]]:[255,255,255]}let o=t[1];return o.length===3&&(o=o.split("").map(n=>n+n).join("")),[parseInt(o.slice(0,2),16),parseInt(o.slice(2,4),16),parseInt(o.slice(4,6),16)]}const ut=(e,t)=>{const[o,n,s]=fr(e);return`rgba(${o}, ${n}, ${s}, ${t})`};function pr(e,t){const o=.034*e,n=.057*e,s=e/2,i=ce,a=u=>u.toFixed(2);return`M${a(i+o)} ${a(i)}H${a(i+s-n)}A${a(n)} ${a(n)} 0 0 0 ${a(i+s+n)} ${a(i)}H${a(i+e-o)}A${a(o)} ${a(o)} 0 0 1 ${a(i+e)} ${a(i+o)}V${a(i+t-o)}A${a(o)} ${a(o)} 0 0 1 ${a(i+e-o)} ${a(i+t)}H${a(i+s+n)}A${a(n)} ${a(n)} 0 0 0 ${a(i+s-n)} ${a(i+t)}H${a(i+o)}A${a(o)} ${a(o)} 0 0 1 ${a(i)} ${a(i+t-o)}V${a(i+o)}A${a(o)} ${a(o)} 0 0 1 ${a(i+o)} ${a(i)}Z`}function hr(e,t){const[o,n,s,i]=t.split(/[\s,]+/).map(Number),a=60/Math.max(s,i),u=(100-s*a)/2,x=(100-i*a)/2,c=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path transform='translate(${u.toFixed(2)} ${x.toFixed(2)}) scale(${a.toFixed(5)}) translate(${-o} ${-n})' d='${e}' fill='none' stroke='#000' stroke-width='${(4.6/a).toFixed(1)}' stroke-linejoin='round'/></svg>`;return`url("data:image/svg+xml,${encodeURIComponent(c)}")`}const mr=`
.lsp-root{position:relative;overflow:hidden;isolation:isolate;touch-action:pan-y;cursor:grab;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;outline:none}
.lsp-root:active{cursor:grabbing}
.lsp-root:focus-visible .lsp-ring{opacity:1}
.lsp-ring{position:absolute;inset:6px;border-radius:14px;box-shadow:0 0 0 2px var(--lsp-ring);opacity:0;transition:opacity .2s;pointer-events:none}
.lsp-face{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.lsp-face *{box-sizing:border-box}
.lsp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;function co({fields:e=cr,link:t="https://louisstudios.dev",badge:o="LS",footer:n="louisstudios.dev",serial:s="#0042",markPath:i=or,markViewBox:a=rr,autoSpin:u=!0,spinSpeed:x=42,friction:c=1,defaultAngle:f=20,side:v,defaultSide:M="front",onSideChange:B,onFlick:z,demo:X=!1,demoScript:S,background:P="#000000",cardColor:R="#fffcff",groundColor:T="#cbc6cb",inkColor:q="#0b0b0c",badgeTextColor:E="#ffffff",lineColor:J="#cfccd2",colors:Z=so,sheen:ae=1,font:V='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',monoFont:O='ui-monospace, "SF Mono", SFMono-Regular, Menlo, "Roboto Mono", Consolas, "Liberation Mono", monospace',ariaLabel:j="Invite pass",className:G,style:ge}){const h=g.useRef(null),_=g.useRef(null),C=[g.useRef(null),g.useRef(null)],ie=[g.useRef(null),g.useRef(null)],K=[g.useRef(null),g.useRef(null)],U=[g.useRef(null),g.useRef(null)],_e=g.useRef(null),Se=g.useId().replace(/:/g,""),[Ie,Ce]=g.useState({w:0,h:0}),[ve,ye]=g.useState(!1),$e=f+((v??M)==="back"?180:0),xe=g.useRef(Co($e,u?x:0)),A=g.useRef({params:{idle:x,k1:Ht*c,k0:Wt*c,autoSpin:u,side:v??null},demo:X,script:S||null,demoN:0,userAt:-1e9,side:Math.cos($e*Math.PI/180)>=0?"front":"back",onSideChange:B,onFlick:z,wake:()=>{},reduced:!1,grabX:0,pid:-1,samples:[]}).current;A.params={idle:x,k1:Ht*Math.max(.05,c),k0:Wt*Math.max(.05,c),autoSpin:u&&!ve,side:v??null},A.demo=X&&!ve,A.script=S||null,A.onSideChange=B,A.onFlick=z,A.reduced=ve,g.useLayoutEffect(()=>{const m=h.current;if(!m)return;const p=()=>Ce({w:m.clientWidth,h:m.clientHeight});p();const I=new ResizeObserver(p);return I.observe(m),()=>I.disconnect()},[]),g.useEffect(()=>{const m=window.matchMedia?.("(prefers-reduced-motion: reduce)");if(!m)return;const p=()=>ye(m.matches);return p(),m.addEventListener?.("change",p),()=>m.removeEventListener?.("change",p)},[]);const re=Math.max(0,Math.min(Ie.h*.66,Ie.w*.78*lo)),$=re/lo,L=Math.max(1.5,$*.006),oe=g.useCallback(m=>{const p=_.current;if(!p||!$)return;p.style.transform=`rotateY(${m.toFixed(3)}deg)`;const I=m*Math.PI/180,w=Math.sin(I),D=Math.cos(I)>=0,N=D?0:1,fe=D?-w:w,y=.5+.8*fe,r=ie[N].current;r&&(r.style.transform=`translate3d(${((y-1.1)*$).toFixed(2)}px,0,0)`);const F=K[N].current;if(F){const ne=pt*$,Q=((((D?.6:.025)-dr*m)*$-ur($,re))%ne+ne)%ne;F.style.transform=`translate3d(${(Q*wt).toFixed(2)}px,${(Q*_t).toFixed(2)}px,0)`}const H=U[N].current;H&&(H.style.opacity=(Math.min(1,Math.abs(w)*1.15)*.55).toFixed(3),H.style.transform=`scaleX(${fe<0?1:-1})`);const Y=D?"front":"back";Y!==A.side&&(A.side=Y,A.onSideChange?.(Y))},[$]);g.useEffect(()=>{const m=h.current;if(!m||!$)return;let p=0,I=-1,w=0,D=!0;const N=xe.current,fe=H=>{p=0;const Y=H/1e3;for(I<0&&(I=Y),w+=Math.min(.1,Math.max(0,Y-I)),I=Y;w>=yt;){w-=yt;const pe=N.t+yt;if(A.demo&&(N.turns||!N.held&&pe-A.userAt>6)){const Q=A.script||lr(),te=Math.max(1,Math.round(Q.length*240)),me=A.demoN;A.demoN=me+1,Mo(N,Q.steps,me/240,A.demoN/240),A.demoN>=te&&(A.demoN=0)}N.t=pe,ko(N,A.params,yt)}if(!N.held&&Math.abs(N.th)>7200){const pe=Math.trunc(N.th/360)*360;N.th-=pe,N.grabTh-=pe,N.holdTh-=pe,N.target!==null&&(N.target-=pe)}oe(N.th+(N.held?0:N.w*w));const ne=N.held||N.target!==null||Math.abs(N.w)>.001||A.params.autoSpin||A.demo;D&&ne&&!document.hidden&&(p=requestAnimationFrame(fe))},y=()=>{p||!D||document.hidden||(I=-1,p=requestAnimationFrame(fe))};A.wake=y,oe(N.th),y();const r=new IntersectionObserver(([H])=>{D=H.isIntersecting,D?y():p&&(cancelAnimationFrame(p),p=0)});r.observe(m);const F=()=>{document.hidden&&p?(cancelAnimationFrame(p),p=0):y()};return document.addEventListener("visibilitychange",F),()=>{r.disconnect(),document.removeEventListener("visibilitychange",F),p&&cancelAnimationFrame(p),A.wake=()=>{}}},[$,oe]),g.useEffect(()=>{A.wake()},[u,X,ve,x,c,A]),g.useEffect(()=>{if(!v)return;const m=xe.current;v===A.side&&!m.held||(m.held=!1,m.target=bt(m.th,m.w>=0?100:-100,v),A.wake())},[v,A]),g.useEffect(()=>{if(!ve)return;const m=xe.current;m.w=0,A.wake()},[ve,A]);const d=()=>{A.userAt=xe.current.t,A.demoN=0,xe.current.held&&xe.current.turns&&(xe.current.held=!1,xe.current.turns=null)},Pe=m=>{if(m.button!==0||A.pid!==-1)return;const p=xe.current;d(),A.pid=m.pointerId,A.grabX=m.clientX,p.held=!0,p.turns=null,p.target=null,p.grabTh=p.th,p.holdTh=p.th,A.samples=[{t:performance.now(),th:p.th}];try{m.currentTarget.setPointerCapture(m.pointerId)}catch{}A.wake()},je=m=>{if(m.pointerId!==A.pid)return;const p=xe.current,I=200/Math.max(120,$);p.holdTh=p.grabTh+(m.clientX-A.grabX)*I;const w=performance.now();for(A.samples.push({t:w,th:p.holdTh});A.samples.length>2&&w-A.samples[0].t>100;)A.samples.shift();A.userAt=p.t},Oe=m=>{if(m.pointerId!==A.pid)return;A.pid=-1;const p=xe.current,I=performance.now(),w=A.samples.filter(N=>I-N.t<=90);let D=0;if(w.length>=2&&I-w[w.length-1].t<60){const N=w[0],fe=w[w.length-1];D=(fe.th-N.th)/Math.max(16,fe.t-N.t)*1e3}D=Math.max(-$t,Math.min($t,D)),p.th=p.holdTh,p.held=!1,p.settle=!0,A.reduced?(p.w=0,p.target=bt(p.th,D,A.params.side)):p.w=D,Math.abs(D)>200&&A.onFlick?.(D),A.userAt=p.t,A.wake()},k=m=>{_e.current&&(_e.current.textContent=m)},Ue=m=>{const p=xe.current,I=m.key;if(["ArrowLeft","ArrowRight","Enter"," ","Home","End"].includes(I)){if(m.preventDefault(),d(),p.held=!1,I==="ArrowLeft"||I==="ArrowRight"){const w=I==="ArrowRight"?1:-1;if(A.reduced)p.target=bt(p.th+w*100,w,null);else{p.target=null;const D=w*(m.shiftKey?1500:720);p.w=(Math.sign(p.w)===w?p.w:0)+D,p.w=Math.max(-$t,Math.min($t,p.w)),p.settle=!0,A.onFlick?.(p.w)}}else{const w=I==="Home"?"front":I==="End"||A.side==="front"?"back":"front";p.target=bt(p.th+(p.w>=0?1:-1)*.001,p.w>=0?1:-1,w),(I==="Enter"||I===" ")&&(p.target=bt(p.th+(p.w>=0?90:-90),p.w>=0?1:-1,w)),k(w==="front"?"Front of the pass":"Back of the pass")}A.wake()}},de=g.useMemo(()=>t?ir(t):null,[t]),ue=g.useMemo(()=>{if(!de)return"";let m="";return de.forEach((p,I)=>p.forEach((w,D)=>w&&(m+=`M${D} ${I}h1v1h-1z`))),m},[de]),ee=g.useMemo(()=>hr(i,a),[i,a]),le=$?`path("${pr($,re)}")`:void 0,we=Z.length?Z:so,Re=pt*$,Xe=[...we,...we.slice(0,-1).reverse()],Ke=`repeating-linear-gradient(120deg, ${Xe.map((m,p)=>`${m} ${(p/(Xe.length-1)*Re).toFixed(1)}px`).join(", ")})`,Ze=Ro($,re),Qe=Math.max(11,$*.038),Je=Math.max(14,$*.0725),mt=Math.max(11,$*.04),lt=(m,p)=>m-.145*p,gt=[[.105,.1535],[.2726,.3207],[.442,.4925]],nt=m=>({left:-ce,top:-ce,width:$+ce*2,height:re+ce*2,clipPath:le,WebkitClipPath:le,background:T,transform:`${m?"rotateY(180deg) ":""}translateZ(${(L/2).toFixed(2)}px)`}),at=m=>b(ft,{children:[l("div",{style:{position:"absolute",inset:0,WebkitMaskImage:ee,maskImage:ee,WebkitMaskSize:`${($*.0455).toFixed(2)}px`,maskSize:`${($*.0455).toFixed(2)}px`,WebkitMaskPosition:`${ce}px ${ce}px`,maskPosition:`${ce}px ${ce}px`,overflow:"hidden"},children:l("div",{ref:K[m],style:{position:"absolute",left:ce+Ze.left,top:ce+Ze.top,width:Ze.width,height:Ze.height,background:Ke}})}),l("div",{ref:ie[m],style:{position:"absolute",left:ce,top:ce+.5*re-re,width:$*2.2,height:re*2,opacity:Math.max(0,Math.min(1,ae)),background:`radial-gradient(${($*.6).toFixed(1)}px ${(re*.86).toFixed(1)}px at 50% 50%, ${R} 0%, ${R} 58%, ${ut(R,.75)} 72%, ${ut(R,.25)} 88%, ${ut(R,0)} 100%)`}}),l("div",{ref:U[m],style:{position:"absolute",inset:0,opacity:0,background:`linear-gradient(90deg, ${ut(q,0)} 0%, ${ut(q,0)} 30%, ${ut(q,.34)} 100%)`}}),l("div",{style:{position:"absolute",left:ce,width:$,top:ce+.785*re,height:Math.max(1,$*.0026),background:`repeating-linear-gradient(90deg, ${J} 0 ${($*.016).toFixed(1)}px, transparent ${($*.016).toFixed(1)}px ${($*.027).toFixed(1)}px)`}})]}),De=(m,p,I)=>{const[,,w,D]=a.split(/[\s,]+/).map(Number),N=m,fe=m*w/D;return l("svg",{viewBox:a,width:fe,height:N,style:{position:"absolute",left:ce+p-fe/2,top:ce+I-N/2,overflow:"visible"},"aria-hidden":"true",children:l("path",{d:i,fill:q})})},it={width:"100%",height:"100%",minHeight:360,background:P,perspective:`${($*2.98).toFixed(1)}px`,perspectiveOrigin:"50% 50%",["--lsp-ring"]:ut(R,.85),...ge},qe=`${Se}-hint`;return b("div",{ref:h,className:`lsp-root${G?" "+G:""}`,style:it,role:"group","aria-roledescription":"invite pass","aria-label":j,"aria-describedby":qe,tabIndex:0,onPointerDown:Pe,onPointerMove:je,onPointerUp:Oe,onPointerCancel:Oe,onLostPointerCapture:Oe,onKeyDown:Ue,children:[l("style",{children:mr}),$>0&&b("div",{ref:_,style:{position:"absolute",left:"50%",top:"50%",width:$,height:re,marginLeft:-$/2,marginTop:-re/2,transformStyle:"preserve-3d",transform:`rotateY(${xe.current.th}deg)`},children:[[-1,1].map(m=>l("div",{"aria-hidden":"true",style:{position:"absolute",left:($-L)/2,top:.034*$,width:L,height:re-.068*$,background:J,transform:`translateX(${(m*$/2).toFixed(2)}px) rotateY(90deg)`}},m)),b("div",{ref:C[0],className:"lsp-face",style:nt(0),children:[at(0),e.slice(0,3).map((m,p)=>b(g.Fragment,{children:[l("div",{style:{position:"absolute",left:ce+.078*$,top:ce+lt(gt[p][0]*re,Qe),fontFamily:O,fontSize:Qe,fontWeight:600,letterSpacing:$*.0022,lineHeight:1,whiteSpace:"nowrap",color:q},children:m.label}),l("div",{style:{position:"absolute",left:ce+.0765*$,top:ce+lt(gt[p][1]*re,Je),fontFamily:O,fontSize:Je,fontWeight:400,lineHeight:1,whiteSpace:"nowrap",color:q},children:m.value})]},p)),De(.13*$,.861*$,.16*re),de&&l("svg",{viewBox:`0 0 ${de.length} ${de.length}`,width:.141*$,height:.141*$,shapeRendering:"crispEdges",style:{position:"absolute",left:ce+.0815*$,top:ce+.605*re},role:"img","aria-label":`QR code: ${t}`,children:l("path",{d:ue,fill:q})}),l("div",{style:{position:"absolute",left:ce+.122*$-.0455*$,top:ce+.871*re-.0455*$,width:.091*$,height:.091*$,borderRadius:"50%",background:q,color:E,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:V,fontWeight:800,fontSize:Math.max(11,$*.05),letterSpacing:-.04*$*.05},children:o}),l("div",{style:{position:"absolute",left:ce+.213*$,top:ce+.871*re,transform:"translateY(-50%)",maxWidth:Math.max(0,$*(1-.072-.213-.035)-s.length*.62*Qe),overflow:"hidden",textOverflow:"ellipsis",padding:"0.2em 0",fontFamily:V,fontWeight:600,fontSize:mt,lineHeight:1,whiteSpace:"nowrap",color:q},children:n}),l("div",{style:{position:"absolute",right:ce+.072*$,top:ce+.866*re,transform:"translateY(-50%)",fontFamily:O,fontWeight:500,fontSize:Qe,lineHeight:1,whiteSpace:"nowrap",color:q},children:s})]}),b("div",{ref:C[1],className:"lsp-face",style:nt(1),"aria-hidden":"true",children:[at(1),De(.32*re,.5*$,.415*re)]})]}),l("span",{className:"lsp-ring","aria-hidden":"true"}),l("span",{id:qe,className:"lsp-sr",children:"Drag or use the arrow keys to spin it. Enter turns it over."}),l("span",{ref:_e,className:"lsp-sr","aria-live":"polite"})]})}var gr=`#version 300 es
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
}`,uo=1920*1080*4,xr=class{constructor(e,t,o,n,s=0,i=0,a=2,u=uo,x=[]){W(this,"parentElement");W(this,"canvasElement");W(this,"gl");W(this,"program",null);W(this,"uniformLocations",{});W(this,"fragmentShader");W(this,"rafId",null);W(this,"lastRenderTime",0);W(this,"currentFrame",0);W(this,"speed",0);W(this,"currentSpeed",0);W(this,"providedUniforms");W(this,"mipmaps",[]);W(this,"hasBeenDisposed",!1);W(this,"resolutionChanged",!0);W(this,"textures",new Map);W(this,"minPixelRatio");W(this,"maxPixelCount");W(this,"isSafari",yr());W(this,"uniformCache",{});W(this,"textureUnitMap",new Map);W(this,"initProgram",()=>{const e=br(this.gl,gr,this.fragmentShader);e&&(this.program=e)});W(this,"setupPositionAttribute",()=>{const e=this.gl.getAttribLocation(this.program,"a_position"),t=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,t);const o=[-1,-1,1,-1,-1,1,-1,1,1,-1,1,1];this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array(o),this.gl.STATIC_DRAW),this.gl.enableVertexAttribArray(e),this.gl.vertexAttribPointer(e,2,this.gl.FLOAT,!1,0,0)});W(this,"setupUniforms",()=>{const e={u_time:this.gl.getUniformLocation(this.program,"u_time"),u_pixelRatio:this.gl.getUniformLocation(this.program,"u_pixelRatio"),u_resolution:this.gl.getUniformLocation(this.program,"u_resolution")};Object.entries(this.providedUniforms).forEach(([t,o])=>{if(e[t]=this.gl.getUniformLocation(this.program,t),o instanceof HTMLImageElement){const n=`${t}AspectRatio`;e[n]=this.gl.getUniformLocation(this.program,n)}}),this.uniformLocations=e});W(this,"renderScale",1);W(this,"parentWidth",0);W(this,"parentHeight",0);W(this,"parentDevicePixelWidth",0);W(this,"parentDevicePixelHeight",0);W(this,"devicePixelsSupported",!1);W(this,"resizeObserver",null);W(this,"setupResizeObserver",()=>{this.resizeObserver=new ResizeObserver(([e])=>{if(e?.borderBoxSize[0]){const t=e.devicePixelContentBoxSize?.[0];t!==void 0&&(this.devicePixelsSupported=!0,this.parentDevicePixelWidth=t.inlineSize,this.parentDevicePixelHeight=t.blockSize),this.parentWidth=e.borderBoxSize[0].inlineSize,this.parentHeight=e.borderBoxSize[0].blockSize}this.handleResize()}),this.resizeObserver.observe(this.parentElement)});W(this,"handleVisualViewportChange",()=>{this.resizeObserver?.disconnect(),this.setupResizeObserver()});W(this,"handleResize",()=>{let e=0,t=0;const o=Math.max(1,window.devicePixelRatio),n=visualViewport?.scale??1;if(this.devicePixelsSupported){const c=Math.max(1,this.minPixelRatio/o);e=this.parentDevicePixelWidth*c*n,t=this.parentDevicePixelHeight*c*n}else{let c=Math.max(o,this.minPixelRatio)*n;if(this.isSafari){const f=wr();c*=Math.max(1,f)}e=Math.round(this.parentWidth)*c,t=Math.round(this.parentHeight)*c}const s=Math.sqrt(this.maxPixelCount)/Math.sqrt(e*t),i=Math.min(1,s),a=Math.round(e*i),u=Math.round(t*i),x=a/Math.round(this.parentWidth);(this.canvasElement.width!==a||this.canvasElement.height!==u||this.renderScale!==x)&&(this.renderScale=x,this.canvasElement.width=a,this.canvasElement.height=u,this.resolutionChanged=!0,this.gl.viewport(0,0,this.gl.canvas.width,this.gl.canvas.height),this.render(performance.now()))});W(this,"render",e=>{if(this.hasBeenDisposed)return;if(this.program===null){console.warn("Tried to render before program or gl was initialized");return}const t=e-this.lastRenderTime;this.lastRenderTime=e,this.currentSpeed!==0&&(this.currentFrame+=t*this.currentSpeed),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.useProgram(this.program),this.gl.uniform1f(this.uniformLocations.u_time,this.currentFrame*.001),this.resolutionChanged&&(this.gl.uniform2f(this.uniformLocations.u_resolution,this.gl.canvas.width,this.gl.canvas.height),this.gl.uniform1f(this.uniformLocations.u_pixelRatio,this.renderScale),this.resolutionChanged=!1),this.gl.drawArrays(this.gl.TRIANGLES,0,6),this.currentSpeed!==0?this.requestRender():this.rafId=null});W(this,"requestRender",()=>{this.rafId!==null&&cancelAnimationFrame(this.rafId),this.rafId=requestAnimationFrame(this.render)});W(this,"setTextureUniform",(e,t)=>{if(!t.complete||t.naturalWidth===0)throw new Error(`Paper Shaders: image for uniform ${e} must be fully loaded`);const o=this.textures.get(e);o&&this.gl.deleteTexture(o),this.textureUnitMap.has(e)||this.textureUnitMap.set(e,this.textureUnitMap.size);const n=this.textureUnitMap.get(e);this.gl.activeTexture(this.gl.TEXTURE0+n);const s=this.gl.createTexture();this.gl.bindTexture(this.gl.TEXTURE_2D,s),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.gl.RGBA,this.gl.UNSIGNED_BYTE,t),this.mipmaps.includes(e)&&(this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR));const i=this.gl.getError();if(i!==this.gl.NO_ERROR||s===null){console.error("Paper Shaders: WebGL error when uploading texture:",i);return}this.textures.set(e,s);const a=this.uniformLocations[e];if(a){this.gl.uniform1i(a,n);const u=`${e}AspectRatio`,x=this.uniformLocations[u];if(x){const c=t.naturalWidth/t.naturalHeight;this.gl.uniform1f(x,c)}}});W(this,"areUniformValuesEqual",(e,t)=>e===t?!0:Array.isArray(e)&&Array.isArray(t)&&e.length===t.length?e.every((o,n)=>this.areUniformValuesEqual(o,t[n])):!1);W(this,"setUniformValues",e=>{this.gl.useProgram(this.program),Object.entries(e).forEach(([t,o])=>{let n=o;if(o instanceof HTMLImageElement&&(n=`${o.src.slice(0,200)}|${o.naturalWidth}x${o.naturalHeight}`),this.areUniformValuesEqual(this.uniformCache[t],n))return;this.uniformCache[t]=n;const s=this.uniformLocations[t];if(!s){console.warn(`Uniform location for ${t} not found`);return}if(o instanceof HTMLImageElement)this.setTextureUniform(t,o);else if(Array.isArray(o)){let i=null,a=null;if(o[0]!==void 0&&Array.isArray(o[0])){const u=o[0].length;if(o.every(x=>x.length===u))i=o.flat(),a=u;else{console.warn(`All child arrays must be the same length for ${t}`);return}}else i=o,a=i.length;switch(a){case 2:this.gl.uniform2fv(s,i);break;case 3:this.gl.uniform3fv(s,i);break;case 4:this.gl.uniform4fv(s,i);break;case 9:this.gl.uniformMatrix3fv(s,!1,i);break;case 16:this.gl.uniformMatrix4fv(s,!1,i);break;default:console.warn(`Unsupported uniform array length: ${a}`)}}else typeof o=="number"?this.gl.uniform1f(s,o):typeof o=="boolean"?this.gl.uniform1i(s,o?1:0):console.warn(`Unsupported uniform type for ${t}: ${typeof o}`)})});W(this,"getCurrentFrame",()=>this.currentFrame);W(this,"setFrame",e=>{this.currentFrame=e,this.lastRenderTime=performance.now(),this.render(performance.now())});W(this,"setSpeed",(e=1)=>{this.speed=e,this.setCurrentSpeed(document.hidden?0:e)});W(this,"setCurrentSpeed",e=>{this.currentSpeed=e,this.rafId===null&&e!==0&&(this.lastRenderTime=performance.now(),this.rafId=requestAnimationFrame(this.render)),this.rafId!==null&&e===0&&(cancelAnimationFrame(this.rafId),this.rafId=null)});W(this,"setMaxPixelCount",(e=uo)=>{this.maxPixelCount=e,this.handleResize()});W(this,"setMinPixelRatio",(e=2)=>{this.minPixelRatio=e,this.handleResize()});W(this,"setUniforms",e=>{this.setUniformValues(e),this.providedUniforms={...this.providedUniforms,...e},this.render(performance.now())});W(this,"handleDocumentVisibilityChange",()=>{this.setCurrentSpeed(document.hidden?0:this.speed)});W(this,"dispose",()=>{this.hasBeenDisposed=!0,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.gl&&this.program&&(this.textures.forEach(e=>{this.gl.deleteTexture(e)}),this.textures.clear(),this.gl.deleteProgram(this.program),this.program=null,this.gl.bindBuffer(this.gl.ARRAY_BUFFER,null),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,null),this.gl.bindRenderbuffer(this.gl.RENDERBUFFER,null),this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null),this.gl.getError()),this.resizeObserver&&(this.resizeObserver.disconnect(),this.resizeObserver=null),visualViewport?.removeEventListener("resize",this.handleVisualViewportChange),document.removeEventListener("visibilitychange",this.handleDocumentVisibilityChange),this.uniformLocations={},this.canvasElement.remove(),delete this.parentElement.paperShaderMount});if(e instanceof HTMLElement)this.parentElement=e;else throw new Error("Paper Shaders: parent element must be an HTMLElement");if(!document.querySelector("style[data-paper-shader]")){const v=document.createElement("style");v.innerHTML=vr,v.setAttribute("data-paper-shader",""),document.head.prepend(v)}const c=document.createElement("canvas");this.canvasElement=c,this.parentElement.prepend(c),this.fragmentShader=t,this.providedUniforms=o,this.mipmaps=x,this.currentFrame=i,this.minPixelRatio=a,this.maxPixelCount=u;const f=c.getContext("webgl2",n);if(!f)throw new Error("Paper Shaders: WebGL is not supported in this browser");this.gl=f,this.initProgram(),this.setupPositionAttribute(),this.setupUniforms(),this.setUniformValues(this.providedUniforms),this.setupResizeObserver(),visualViewport?.addEventListener("resize",this.handleVisualViewportChange),this.setSpeed(s),this.parentElement.setAttribute("data-paper-shader",""),this.parentElement.paperShaderMount=this,document.addEventListener("visibilitychange",this.handleDocumentVisibilityChange)}};function fo(e,t,o){const n=e.createShader(t);return n?(e.shaderSource(n,o),e.compileShader(n),e.getShaderParameter(n,e.COMPILE_STATUS)?n:(console.error("An error occurred compiling the shaders: "+e.getShaderInfoLog(n)),e.deleteShader(n),null)):null}function br(e,t,o){const n=e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT),s=n?n.precision:null;s&&s<23&&(t=t.replace(/precision\s+(lowp|mediump)\s+float;/g,"precision highp float;"),o=o.replace(/precision\s+(lowp|mediump)\s+float/g,"precision highp float").replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g,"$1 highp $3"));const i=fo(e,e.VERTEX_SHADER,t),a=fo(e,e.FRAGMENT_SHADER,o);if(!i||!a)return null;const u=e.createProgram();return u?(e.attachShader(u,i),e.attachShader(u,a),e.linkProgram(u),e.getProgramParameter(u,e.LINK_STATUS)?(e.detachShader(u,i),e.detachShader(u,a),e.deleteShader(i),e.deleteShader(a),u):(console.error("Unable to initialize the shader program: "+e.getProgramInfoLog(u)),e.deleteProgram(u),e.deleteShader(i),e.deleteShader(a),null)):null}var vr=`@layer paper-shaders {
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
}`;function yr(){const e=navigator.userAgent.toLowerCase();return e.includes("safari")&&!e.includes("chrome")&&!e.includes("android")}function wr(){const e=visualViewport?.scale??1,t=visualViewport?.width??window.innerWidth,o=window.innerWidth-document.documentElement.clientWidth,n=e*t+o,s=outerWidth/n,i=Math.round(100*s);return i%5===0?i/100:i===33?1/3:i===67?2/3:i===133?4/3:s}var _r={fit:"contain",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},Sr={fit:"none",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},To={none:0,contain:1,cover:2},Eo=`
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
`,Cr=`
  float hash11(float p) {
    p = fract(p * 0.3183099) + 0.1;
    p *= p + 19.19;
    return fract(p * p);
  }
`,$o=`
  float hash21(vec2 p) {
    p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
  }
`,kr=`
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
`,Mr=`#version 300 es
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

${kr}
${Eo}
${Cr}
${$o}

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
`,Rr={simplex:1,warp:2,dots:3,wave:4,ripple:5,swirl:6,sphere:7},Ao={random:1,"2x2":2,"4x4":3,"8x8":4},Tr=`#version 300 es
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


${$o}
${Eo}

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
`;function Rt(e){if(Array.isArray(e))return e.length===4?e:e.length===3?[...e,1]:Pt;if(typeof e!="string")return Pt;let t,o,n,s=1;if(e.startsWith("#"))[t,o,n,s]=Er(e);else if(e.startsWith("rgb"))[t,o,n,s]=$r(e);else if(e.startsWith("hsl"))[t,o,n,s]=Fr(Ar(e));else return console.error("Unsupported color format",e),Pt;return[Ft(t,0,1),Ft(o,0,1),Ft(n,0,1),Ft(s,0,1)]}function Er(e){e=e.replace(/^#/,""),e.length===3&&(e=e.split("").map(i=>i+i).join("")),e.length===6&&(e=e+"ff");const t=parseInt(e.slice(0,2),16)/255,o=parseInt(e.slice(2,4),16)/255,n=parseInt(e.slice(4,6),16)/255,s=parseInt(e.slice(6,8),16)/255;return[t,o,n,s]}function $r(e){const t=e.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??"0")/255,parseInt(t[2]??"0")/255,parseInt(t[3]??"0")/255,t[4]===void 0?1:parseFloat(t[4])]:[0,0,0,1]}function Ar(e){const t=e.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??"0"),parseInt(t[2]??"0"),parseInt(t[3]??"0"),t[4]===void 0?1:parseFloat(t[4])]:[0,0,0,1]}function Fr(e){const[t,o,n,s]=e,i=t/360,a=o/100,u=n/100;let x,c,f;if(o===0)x=c=f=u;else{const v=(z,X,S)=>(S<0&&(S+=1),S>1&&(S-=1),S<.16666666666666666?z+(X-z)*6*S:S<.5?X:S<.6666666666666666?z+(X-z)*(.6666666666666666-S)*6:z),M=u<.5?u*(1+a):u+a-u*a,B=2*u-M;x=v(B,M,i+1/3),c=v(B,M,i),f=v(B,M,i-1/3)}return[x,c,f,s]}var Ft=(e,t,o)=>Math.min(Math.max(e,t),o),Pt=[0,0,0,1];function Br(){if(typeof window>"u"){console.warn("Paper Shaders: can’t create an image on the server");return}const e=new Image;return e.src=Ur,e}var Ur="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";function Nr(e){const t=g.useRef(void 0),o=g.useCallback(n=>{const s=e.map(i=>{if(i!=null){if(typeof i=="function"){const a=i,u=a(n);return typeof u=="function"?u:()=>{a(null)}}return i.current=n,()=>{i.current=null}}});return()=>{s.forEach(i=>i?.())}},e);return g.useMemo(()=>e.every(n=>n==null)?null:n=>{t.current&&(t.current(),t.current=void 0),n!=null&&(t.current=o(n))},e)}function po(e){if(e.naturalWidth<1024&&e.naturalHeight<1024){if(e.naturalWidth<1||e.naturalHeight<1)return;const t=e.naturalWidth/e.naturalHeight;e.width=Math.round(t>1?1024*t:1024),e.height=Math.round(t>1?1024:1024/t)}}async function ho(e){const t={},o=[],n=i=>{try{return i.startsWith("/")||new URL(i),!0}catch{return!1}},s=i=>{try{return i.startsWith("/")?!1:new URL(i,window.location.origin).origin!==window.location.origin}catch{return!1}};return Object.entries(e).forEach(([i,a])=>{if(typeof a=="string"){if(!a){t[i]=Br();return}if(!n(a)){console.warn(`Uniform "${i}" has invalid URL "${a}". Skipping image loading.`);return}const u=new Promise((x,c)=>{const f=new Image;s(a)&&(f.crossOrigin="anonymous"),f.onload=()=>{po(f),t[i]=f,x()},f.onerror=()=>{console.error(`Could not set uniforms. Failed to load image at ${a}`),c()},f.src=a});o.push(u)}else a instanceof HTMLImageElement&&po(a),t[i]=a}),await Promise.all(o),t}var qt=g.forwardRef(function({fragmentShader:t,uniforms:o,webGlContextAttributes:n,speed:s=0,frame:i=0,width:a,height:u,minPixelRatio:x,maxPixelCount:c,mipmaps:f,style:v,...M},B){const[z,X]=g.useState(!1),S=g.useRef(null),P=g.useRef(null),R=g.useRef(n);g.useEffect(()=>((async()=>{const E=await ho(o);S.current&&!P.current&&(P.current=new xr(S.current,t,E,R.current,s,i,x,c,f),X(!0))})(),()=>{P.current?.dispose(),P.current=null}),[t]),g.useEffect(()=>{let q=!1;return(async()=>{const J=await ho(o);q||P.current?.setUniforms(J)})(),()=>{q=!0}},[o,z]),g.useEffect(()=>{P.current?.setSpeed(s)},[s,z]),g.useEffect(()=>{P.current?.setMaxPixelCount(c)},[c,z]),g.useEffect(()=>{P.current?.setMinPixelRatio(x)},[x,z]),g.useEffect(()=>{P.current?.setFrame(i)},[i,z]);const T=Nr([S,B]);return be.jsx("div",{ref:T,style:a!==void 0||u!==void 0?{width:typeof a=="string"&&isNaN(+a)===!1?+a:a,height:typeof u=="string"&&isNaN(+u)===!1?+u:u,...v}:v,...M})});qt.displayName="ShaderMount";function Vr(e,t){for(const o in e){if(o==="colors"){const n=Array.isArray(e.colors),s=Array.isArray(t.colors);if(!n||!s){if(Object.is(e.colors,t.colors)===!1)return!1;continue}if(e.colors?.length!==t.colors?.length||!e.colors?.every((i,a)=>i===t.colors?.[a]))return!1;continue}if(Object.is(e[o],t[o])===!1)return!1}return!0}var Ae={name:"Default",params:{...Sr,speed:1,frame:0,scale:.6,colorBack:"#000000",colorFront:"#00b2ff",shape:"sphere",type:"4x4",size:2}},Fo=g.memo(function({speed:t=Ae.params.speed,frame:o=Ae.params.frame,colorBack:n=Ae.params.colorBack,colorFront:s=Ae.params.colorFront,shape:i=Ae.params.shape,type:a=Ae.params.type,pxSize:u,size:x=u===void 0?Ae.params.size:u,fit:c=Ae.params.fit,scale:f=Ae.params.scale,rotation:v=Ae.params.rotation,originX:M=Ae.params.originX,originY:B=Ae.params.originY,offsetX:z=Ae.params.offsetX,offsetY:X=Ae.params.offsetY,worldWidth:S=Ae.params.worldWidth,worldHeight:P=Ae.params.worldHeight,...R}){const T={u_colorBack:Rt(n),u_colorFront:Rt(s),u_shape:Rr[i],u_type:Ao[a],u_pxSize:x,u_fit:To[c],u_scale:f,u_rotation:v,u_offsetX:z,u_offsetY:X,u_originX:M,u_originY:B,u_worldWidth:S,u_worldHeight:P};return be.jsx(qt,{...R,speed:t,frame:o,fragmentShader:Mr,uniforms:T})}),Me={name:"Default",params:{..._r,fit:"cover",speed:0,frame:0,colorFront:"#94ffaf",colorBack:"#000c38",colorHighlight:"#eaff94",type:"8x8",size:2,colorSteps:2,originalColors:!1,inverted:!1}},zr=g.memo(function({speed:t=Me.params.speed,frame:o=Me.params.frame,colorFront:n=Me.params.colorFront,colorBack:s=Me.params.colorBack,colorHighlight:i=Me.params.colorHighlight,image:a="",type:u=Me.params.type,colorSteps:x=Me.params.colorSteps,originalColors:c=Me.params.originalColors,inverted:f=Me.params.inverted,pxSize:v,size:M=v===void 0?Me.params.size:v,fit:B=Me.params.fit,scale:z=Me.params.scale,rotation:X=Me.params.rotation,originX:S=Me.params.originX,originY:P=Me.params.originY,offsetX:R=Me.params.offsetX,offsetY:T=Me.params.offsetY,worldWidth:q=Me.params.worldWidth,worldHeight:E=Me.params.worldHeight,...J}){const Z={u_image:a,u_colorFront:Rt(n),u_colorBack:Rt(s),u_colorHighlight:Rt(i),u_type:Ao[u],u_pxSize:M,u_colorSteps:x,u_originalColors:c,u_inverted:f,u_fit:To[B],u_rotation:X,u_scale:z,u_offsetX:R,u_offsetY:T,u_originX:S,u_originY:P,u_worldWidth:q,u_worldHeight:E};return be.jsx(qt,{...J,speed:t,frame:o,fragmentShader:Tr,uniforms:Z})},Vr),Fe=741,ht={aspect:741/425,cornerRadius:25/Fe,notchRadius:21/Fe,perforation:562/Fe},Be={padding:57/Fe,labelTop:58/Fe,labelSize:19.72/Fe,labelLead:28/Fe,labelTracking:.016,nameTop:185/Fe,nameSize:64.79/Fe,nameLead:65/Fe,nameTracking:-.01,footerTop:348/Fe,footerSize:19.72/Fe,footerTracking:.016,stubSize:67.61/Fe,stubTracking:0,stubOpacity:.88,watermarkSize:144/Fe,watermarkOpacity:.6,watermarkColor:"#ffdcbe",inkColor:"#5a3520"},kt={engine:"generative",colorBack:"#ef671c",colorFront:"#ffc691",colorHighlight:"#fe9046",shape:"warp",type:"random",size:.5,colorSteps:4,originalColors:!0,scale:1,rotation:0,offsetX:0,offsetY:0,speed:.4},Mt={centreX:.62,centreY:.3,radius:.58,midStop:.45,colorLight:"#ffc691",colorMid:"#fe9046",colorDark:"#ef671c"};function Bo(e,t,o=ht){const n=o.cornerRadius*e,s=o.notchRadius*e,i=o.perforation*e;return[`M ${n} 0`,`L ${i-s} 0`,`A ${s} ${s} 0 0 0 ${i+s} 0`,`L ${e-n} 0`,`A ${n} ${n} 0 0 0 ${e} ${n}`,`L ${e} ${t-n}`,`A ${n} ${n} 0 0 0 ${e-n} ${t}`,`L ${i+s} ${t}`,`A ${s} ${s} 0 0 0 ${i-s} ${t}`,`L ${n} ${t}`,`A ${n} ${n} 0 0 0 0 ${t-n}`,`L 0 ${n}`,`A ${n} ${n} 0 0 0 ${n} 0`,"Z"].join(" ")}function Lr(e,t=3){const o=e.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=[];for(const s of o.split(" "))n.length<t?n.push(s):n[n.length-1]=`${n[n.length-1]} ${s}`;return n}function Ir(e,t){if(e.length===0)return 1;const{availableWidth:o,availableHeight:n,fontSize:s,lineHeight:i,tracking:a}=t;if(s<=0||o<=0)return 1;const u=Math.max(...e.map(f=>f.length)),x=(.6+a)*s,c=e.length*i;return Math.max(.05,Math.min(1,x>0?o/(u*x):1,c>0&&n>0?n/c:1))}var mo="(prefers-reduced-motion: reduce)";function Uo(){return g.useSyncExternalStore(e=>{const t=window.matchMedia(mo);return t.addEventListener("change",e),()=>t.removeEventListener("change",e)},()=>window.matchMedia(mo).matches,()=>!1)}function Pr(e){const[t,o]=g.useState({x:0,y:0}),n=Uo(),s=e>0&&!n;return g.useEffect(()=>{if(!s)return;let i=0,a=0;const u=x=>{a||(a=x);const c=(x-a)/1e3*e;o({x:.06*Math.sin(.37*c),y:.045*Math.cos(.23*c)}),i=requestAnimationFrame(u)};return i=requestAnimationFrame(u),()=>cancelAnimationFrame(i)},[s,e]),s?t:{x:0,y:0}}function Or(e,t){if(typeof document>"u")return"";const o=512,n=Math.max(1,Math.round(o/t)),s=document.createElement("canvas");s.width=o,s.height=n;const i=s.getContext("2d");if(!i)return"";i.fillStyle=e.colorDark,i.fillRect(0,0,o,n);const a=i.createRadialGradient(o*e.centreX,n*e.centreY,0,o*e.centreX,n*e.centreY,Math.max(1,o*e.radius));return a.addColorStop(0,e.colorLight),a.addColorStop(Math.min(.99,Math.max(.01,e.midStop)),e.colorMid),a.addColorStop(1,e.colorDark),i.fillStyle=a,i.fillRect(0,0,o,n),s.toDataURL("image/png")}function go({name:e,presenter:t,event:o,venue:n,dates:s,stubText:i,watermark:a,width:u=Fe,geometry:x=ht,layout:c=Be,texture:f=kt,gradient:v=Mt,className:M}){const B=u/x.aspect,z=x.perforation*u,X=Uo(),S=Pr(f.engine==="image"?f.speed:0),P=Lr(e),R=Ir(P,{availableWidth:z-c.padding*u-.03*u,availableHeight:c.footerTop*u-c.nameTop*u-.02*u,fontSize:c.nameSize*u,lineHeight:c.nameLead*u,tracking:c.nameTracking}),T=g.useMemo(()=>f.engine==="image"?Or(v,x.aspect):"",[f.engine,v,x.aspect]),q={position:"absolute",inset:0,width:u,height:B};return be.jsxs("div",{className:`relative select-none ${M??""}`,style:{width:u,height:B,clipPath:`path('${Bo(u,B,x)}')`},children:[be.jsx("div",{className:"absolute inset-0",style:{background:f.colorBack}}),f.engine==="image"&&T?be.jsx(zr,{image:T,colorBack:f.colorBack,colorFront:f.colorFront,colorHighlight:f.colorHighlight,type:f.type,size:f.size,colorSteps:f.colorSteps,originalColors:f.originalColors,scale:f.scale,rotation:f.rotation,offsetX:f.offsetX+S.x,offsetY:f.offsetY+S.y,fit:"cover",style:q}):be.jsx(Fo,{colorBack:f.colorBack,colorFront:f.colorFront,shape:f.shape,type:f.type,size:f.size,scale:f.scale,rotation:f.rotation,offsetX:f.offsetX,offsetY:f.offsetY,speed:X?0:f.speed,style:q}),be.jsx("div",{className:"absolute top-0 bottom-0",style:{left:z,width:Math.max(1,.0022*u),backgroundImage:`repeating-linear-gradient(to bottom, ${c.inkColor}55 0 ${.012*u}px, transparent ${.012*u}px ${.024*u}px)`}}),be.jsx("div",{className:"pointer-events-none absolute grid place-items-center font-bold tabular-nums",style:{left:z,top:0,width:u-z,height:B,color:c.watermarkColor,opacity:c.watermarkOpacity},children:be.jsx("span",{style:{writingMode:"vertical-rl",fontSize:c.watermarkSize*u,lineHeight:1,letterSpacing:"-0.04em"},children:a})}),be.jsxs("div",{className:"absolute inset-0",style:{color:c.inkColor},children:[be.jsxs("div",{className:"absolute whitespace-pre uppercase",style:{left:c.padding*u,top:c.labelTop*u,fontSize:c.labelSize*u,lineHeight:`${c.labelLead*u}px`,letterSpacing:`${c.labelTracking}em`},children:[t,`
`,o]}),be.jsx("div",{className:"absolute font-medium",style:{left:c.padding*u,top:c.nameTop*u,fontSize:c.nameSize*u*R,lineHeight:`${c.nameLead*u*R}px`,letterSpacing:`${c.nameTracking}em`},children:P.map((E,J)=>be.jsx("div",{children:E},J))}),be.jsxs("div",{className:"absolute whitespace-nowrap uppercase",style:{left:c.padding*u,top:c.footerTop*u,fontSize:c.footerSize*u,letterSpacing:`${c.footerTracking}em`},children:[n," · ",s]}),be.jsx("div",{className:"absolute grid place-items-center font-medium whitespace-nowrap uppercase",style:{left:z,top:0,width:u-z,height:B,fontSize:c.stubSize*u,letterSpacing:`${c.stubTracking}em`,opacity:c.stubOpacity},children:be.jsx("span",{style:{writingMode:"vertical-rl"},children:i})})]})]})}function Dr({children:e,clipPath:t,maxTilt:o=9,scale:n=1.02,glare:s=.16,className:i}){const a=g.useRef(null),u=g.useRef(null),[x,c]=g.useState(!1),f=g.useCallback(M=>{const B=a.current;if(!B)return;const z=B.getBoundingClientRect(),X=(M.clientX-z.left)/z.width-.5,S=(M.clientY-z.top)/z.height-.5;B.style.transform=`perspective(1200px) rotateX(${-(S*2)*o}deg) rotateY(${X*2*o}deg) scale(${n})`,u.current&&(u.current.style.background=`radial-gradient(38% 55% at ${(X+.5)*100}% ${(S+.5)*100}%, rgba(255,255,255,${s}) 0%, rgba(255,255,255,0) 70%)`)},[o,n,s]),v=g.useCallback(()=>{c(!1),a.current&&(a.current.style.transform="perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)"),u.current&&(u.current.style.background="transparent")},[]);return be.jsxs("div",{ref:a,onPointerEnter:()=>c(!0),onPointerMove:f,onPointerLeave:v,className:`relative w-fit will-change-transform ${i??""}`,style:{transition:x?"none":"transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",transform:"perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)",transformStyle:"preserve-3d"},children:[e,s>0&&be.jsx("div",{ref:u,"aria-hidden":!0,className:"pointer-events-none absolute inset-0",style:{clipPath:t,transition:x?"none":"background 420ms ease-out"}})]})}function Hr({tilt:e,...t}){const o=t.width??Fe,n=t.geometry??ht;return e===!1?be.jsx(go,{...t}):be.jsx(Dr,{clipPath:`path('${Bo(o,o/n.aspect,n)}')`,...e,children:be.jsx(go,{...t})})}const Wr='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Helvetica Neue", Arial, sans-serif',se=e=>`calc(var(--bc-u, 1px) * ${e})`;function Ee(e,t){const o=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((e||"").trim());if(!o)return t;let n=o[1];n.length===3&&(n=n[0]+n[0]+n[1]+n[1]+n[2]+n[2]);const s=parseInt(n,16);return[(s>>16&255)/255,(s>>8&255)/255,(s&255)/255]}const Te=(e,t)=>`rgba(${Math.round(e[0]*255)}, ${Math.round(e[1]*255)}, ${Math.round(e[2]*255)}, ${t})`,vt=(e,t,o)=>Math.min(o,Math.max(t,e)),Ct=(e,t,o)=>{const n=vt((o-e)/(t-e),0,1);return n*n*(3-2*n)},qr="attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }",jr=`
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
}`;function Xr({children:e,after:t,label:o="Hold to burn",holdMs:n=1600,burnMs:s=4e3,restoreMs:i=2400,burned:a,defaultBurned:u=!1,onBurnedChange:x,onConfirm:c,onCancel:f,onAfterAction:v,colors:M=["#6e0f14","#ee4136","#ff9a2e","#fffaf2"],glow:B="#5a3df2",background:z="#ffffff",afterBackground:X="#050507",font:S=Wr,disabled:P=!1,demo:R=!1,className:T,style:q}){const E=g.useRef(null),J=g.useRef(null),Z=g.useRef(null),ae=g.useRef(null),V=g.useRef(null),O=g.useRef(null),j=a!==void 0?a:u,[G,ge]=g.useState(j?"after":"before"),[h,_]=g.useState(!1),[C,ie]=g.useState(!1),[K,U]=g.useState(""),_e=g.useId(),Se=g.useRef({phase:j?"burned":"idle",c:0,p:j?1:0,hold:!1,demoHold:!1,demoT:0,since:1e9,ox:0,oy:0,w:0,h:0,t0:0,last:0,raf:0,lastTouch:-1e9,seed:3.7}),Ie=g.useRef({holdMs:n,burnMs:s,restoreMs:i,onBurnedChange:x,onConfirm:c,onCancel:f,colors:M,glow:B,background:z,afterBackground:X,demo:R,disabled:P,controlled:a!==void 0});Ie.current={holdMs:n,burnMs:s,restoreMs:i,onBurnedChange:x,onConfirm:c,onCancel:f,colors:M,glow:B,background:z,afterBackground:X,demo:R,disabled:P,controlled:a!==void 0};const Ce=g.useRef({kick(){},burn(){},restore(){}});g.useEffect(()=>{if(typeof window>"u"||!window.matchMedia)return;const L=window.matchMedia("(prefers-reduced-motion: reduce)"),oe=()=>_(L.matches);return oe(),L.addEventListener?.("change",oe),()=>L.removeEventListener?.("change",oe)},[]),g.useEffect(()=>{const L=E.current,oe=ae.current;if(!L)return;const d=Se.current;let Pe=!1,je=!0,Oe=!1,k=null,Ue=null,de={},ue=1;if(oe&&!h){try{if(window.__burnConfirm2d||(k=oe.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,powerPreference:"low-power"})),k){const m=(I,w)=>{const D=k.createShader(I);return k.shaderSource(D,w),k.compileShader(D),D},p=k.createProgram();if(k.attachShader(p,m(k.VERTEX_SHADER,qr)),k.attachShader(p,m(k.FRAGMENT_SHADER,jr)),k.linkProgram(p),!k.getProgramParameter(p,k.LINK_STATUS))k=null;else{k.useProgram(p);const I=k.createBuffer();k.bindBuffer(k.ARRAY_BUFFER,I),k.bufferData(k.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),k.STATIC_DRAW);const w=k.getAttribLocation(p,"p");k.enableVertexAttribArray(w),k.vertexAttribPointer(w,2,k.FLOAT,!1,0,0);for(const D of["u_res","u_org","u_s","u_t","u_r","u_heat","u_mode","u_fl","u_smoke","u_stars","u_seed","u_c0","u_c1","u_c2","u_c3","u_glow","u_dark","u_paper"])de[D]=k.getUniformLocation(p,D)}}}catch{k=null}if(!k)try{Ue=oe.getContext("2d")}catch{Ue=null}ie(!k&&!Ue)}else ie(!0);const ee=!!(k||Ue),le=m=>{m.preventDefault(),Oe=!0},we=()=>{Oe=!1,Ce.current.kick()};oe?.addEventListener("webglcontextlost",le),oe?.addEventListener("webglcontextrestored",we);const Re=()=>{const m=L.getBoundingClientRect();d.w=m.width,d.h=m.height;const p=vt(Math.min(m.width,m.height)/600,1,1.6);L.style.setProperty("--bc-u",`${p}px`);const I=V.current;if(I){const w=I.getBoundingClientRect();w.width&&(d.ox=w.left-m.left+w.width/2,d.oy=w.top-m.top+w.height/2)}else d.ox=m.width/2,d.oy=m.height*.56;if(oe&&ee){ue=Math.min(window.devicePixelRatio||1,2);const w=Math.sqrt(22e5/Math.max(1,m.width*m.height));ue=Math.max(.75,Math.min(ue,w));const D=Math.max(1,Math.round(m.width*ue)),N=Math.max(1,Math.round(m.height*ue));(oe.width!==D||oe.height!==N)&&(oe.width=D,oe.height=N)}};Re();const Xe=typeof ResizeObserver<"u"?new ResizeObserver(()=>{Re(),Ce.current.kick()}):null;Xe?.observe(L);const Ke=m=>{let p=0;for(const[D,N]of[[0,0],[d.w,0],[0,d.h],[d.w,d.h]])p=Math.max(p,Math.hypot((D-d.ox)/m*.86,(N-d.oy)/m));const I=p*1.12+.05,w=d.p;return d.phase==="burning"?I*(.11*(1-Math.pow(1-Math.min(1,w/.12),2))+.6*w+.29*Math.pow(w,8)):d.phase==="restoring"?I*(.65*w+.35*Math.pow(w,10)):d.phase==="burned"?I:0},Ze=m=>{const p=Ie.current,I=Ee(p.colors[0],[.43,.06,.08]),w=Ee(p.colors[1],[.93,.25,.21]),D=Ee(p.colors[2],[1,.6,.18]),N=Ee(p.glow,[.35,.24,.95]),fe=O.current,y=V.current,r=Z.current,F=J.current,H=d.phase==="idle"?vt(1-d.since/950,0,1):0;if(fe&&y){const Y=d.phase==="idle"?Math.max(d.c,0):1,ne=H>0?0:(1-Y)*100;fe.style.clipPath=`inset(0 ${ne.toFixed(2)}% 0 0)`,fe.style.opacity=H>0?String(Math.min(1,H*1.6)):Y>.001?"1":"0";const pe=H>0?1:Y;fe.style.background=H>0?`linear-gradient(90deg, ${Te(w,1)}, ${Te(D,1)} 60%, ${Te([1,.84,.35],1)})`:`linear-gradient(90deg, ${Te(I,1)} 0%, ${Te(w,1)} ${(pe*52).toFixed(1)}%, ${Te(D,1)} ${(pe*93).toFixed(1)}%, ${Te([1,.84,.35],1)} ${(pe*99.5).toFixed(1)}%)`;const Q=d.phase==="idle"?Math.max(Ct(.3,1,d.c),H*.8):0;y.style.boxShadow=Q>.01?`0 0 ${(4+16*Q).toFixed(1)}px ${Te(D,.55*Q)}, 0 0 ${(10+30*Q).toFixed(1)}px ${Te(N,.35*Q)}`:"none";const te=d.hold||d.demoHold?1:0,me=h?0:d.c*d.c*.9*te,He=Math.sin(m*.09)*me,Le=Math.cos(m*.13)*me;y.style.transform=`translate(${He.toFixed(2)}px, ${Le.toFixed(2)}px) scale(${(1-.035*te).toFixed(3)})`}if(r&&F){const Y=Math.max(1,Math.min(d.w,d.h));if(h||!ee){const ne=d.phase==="burned"||d.phase==="burning"?1:0;r.style.opacity=String(ne),r.style.visibility="visible",r.style.background=p.afterBackground,r.style.webkitMaskImage=r.style.maskImage="none",F.style.visibility="visible"}else if(r.style.opacity="1",r.style.background="transparent",d.phase==="idle")r.style.visibility="hidden",F.style.visibility="visible";else if(d.phase==="burned")r.style.visibility="visible",r.style.webkitMaskImage=r.style.maskImage="none",F.style.visibility="hidden";else{const ne=Ke(Y)*Y,pe=`radial-gradient(ellipse ${(ne/.86*.78).toFixed(1)}px ${(ne*.76).toFixed(1)}px at ${d.ox.toFixed(1)}px ${d.oy.toFixed(1)}px, #000 84%, transparent 100%)`;r.style.visibility="visible",F.style.visibility="visible",r.style.webkitMaskImage=r.style.maskImage=pe}}},Qe=m=>{if(!oe||!ee||Oe)return;const p=Ie.current,I=Math.max(1,Math.min(d.w,d.h)),w=Ke(I),D=d.phase==="idle"?Math.max(Ct(.6,1,d.c),Math.pow(vt(1-d.since/700,0,1),2)*.55):1,N=d.phase==="restoring"?Ct(.05,.6,1-d.p):d.phase==="idle"?Math.pow(vt(1-d.since/2600,0,1),1.5):0,fe=d.phase==="burning"?1-Ct(.86,1,d.p):d.phase==="restoring"?Ct(0,.08,1-d.p):0,y=d.phase==="idle"&&D<=0&&N<=0;if(k){if(k.viewport(0,0,oe.width,oe.height),y){d.t0=m,k.clearColor(0,0,0,0),k.clear(k.COLOR_BUFFER_BIT);return}const r=(F,H)=>k.uniform3f(de[F],H[0],H[1],H[2]);k.uniform2f(de.u_res,oe.width,oe.height),k.uniform2f(de.u_org,d.ox*ue,d.oy*ue),k.uniform1f(de.u_s,I*ue),k.uniform1f(de.u_t,(m-d.t0)%6e5/1e3+4),k.uniform1f(de.u_r,w),k.uniform1f(de.u_heat,D),k.uniform1f(de.u_mode,d.phase==="restoring"?1:0),k.uniform1f(de.u_fl,fe),k.uniform1f(de.u_smoke,N),k.uniform1f(de.u_stars,d.phase==="burned"?.35:1),k.uniform1f(de.u_seed,d.seed),r("u_c0",Ee(p.colors[0],[.43,.06,.08])),r("u_c1",Ee(p.colors[1],[.93,.25,.21])),r("u_c2",Ee(p.colors[2],[1,.6,.18])),r("u_c3",Ee(p.colors[3],[1,.96,.92])),r("u_glow",Ee(p.glow,[.35,.24,.95])),r("u_dark",Ee(p.afterBackground,[.02,.02,.03])),r("u_paper",Ee(p.background,[1,1,1])),k.drawArrays(k.TRIANGLE_STRIP,0,4)}else if(Ue){const r=Ue;if(r.setTransform(ue,0,0,ue,0,0),r.clearRect(0,0,d.w,d.h),y)return;const F=w*I,H=Q=>1+.1*Math.sin(Q*3+d.seed)+.055*Math.sin(Q*5+1.3+m*5e-4)+.03*Math.sin(Q*9+2.1-m*8e-4),Y=Q=>{r.beginPath();for(let te=0;te<=200;te++){const me=te/200*Math.PI*2,He=F*H(me)*Q,Le=d.ox+Math.cos(me)*He/.86,Ne=d.oy+Math.sin(me)*He;te?r.lineTo(Le,Ne):r.moveTo(Le,Ne)}r.closePath()};if(F<2){const Q=10+60*D,te=r.createRadialGradient(d.ox,d.oy,0,d.ox,d.oy,Q);te.addColorStop(0,Te(Ee(p.colors[3],[1,.96,.92]),D)),te.addColorStop(.6,Te(Ee(p.colors[2],[1,.6,.18]),.35*D)),te.addColorStop(1,Te(Ee(p.colors[2],[1,.6,.18]),0)),r.fillStyle=te,r.fillRect(d.ox-Q,d.oy-Q,Q*2,Q*2);return}r.lineJoin="round";const ne=Ee(p.colors[3],[1,.98,.95]),pe=Ee(p.glow,[.35,.24,.95]);Y(1),r.shadowColor=Te(ne,1),r.shadowBlur=34,r.fillStyle=Te(ne,1),r.fill(),r.fill(),r.shadowBlur=0,Y(.985),r.fillStyle=p.afterBackground,r.fill(),r.save(),Y(.985),r.clip(),Y(.985),r.shadowColor=Te(pe,1),r.shadowBlur=30,r.strokeStyle=Te(pe,.9),r.lineWidth=10,r.stroke(),r.shadowColor=Te(Ee(p.colors[1],[.93,.25,.21]),1),r.shadowBlur=10,r.strokeStyle=Te(ne,1),r.lineWidth=4,r.stroke(),r.restore(),r.shadowBlur=0}},Je=m=>{d.phase=m,ge(m==="idle"?"before":m==="burned"?"after":"moving")},mt=()=>{Re(),d.c=1,d.p=0,d.hold=!1,d.demoHold=!1,d.demoT=0,Je("burning")},lt=()=>{Re(),d.phase==="burned"&&(d.p=1),d.demoT=0,Je("restoring")},gt=m=>{const p=Ie.current,I=p.demo&&!h&&d.last-d.lastTouch>3e3;I||(d.demoHold=!1);let w=m,D=0;for(d.since+=m;w>0&&D++<8;)if(d.phase==="idle")if(d.hold||d.demoHold){const N=(1-d.c)*p.holdMs;if(w>=N){w-=N;const fe=d.hold;mt(),fe&&(p.onConfirm?.(),p.onBurnedChange?.(!0));continue}d.c+=w/p.holdMs,w=0}else if(I&&d.c<=0){const N=2700-d.demoT;if(w>=N){w-=N,d.demoT=0,Re(),d.demoHold=!0;continue}d.demoT+=w,w=0}else d.c=Math.max(0,d.c-w/420),w=0;else if(d.phase==="burning"){const N=h||!ee?260:p.burnMs,fe=(1-d.p)*N;if(w>=fe){w-=fe,d.p=1,Je("burned");continue}d.p+=w/N,w=0}else if(d.phase==="burned"){if(I){const N=900-d.demoT;if(w>=N){w-=N,lt();continue}d.demoT+=w}w=0}else{const N=h||!ee?260:p.restoreMs,fe=d.p*N;if(w>=fe){w-=fe,d.p=0,d.c=0,d.since=h||!ee?1e9:w,d.demoT=0,Je("idle");continue}d.p-=w/N,w=0}},nt=()=>{const m=Ie.current;return d.phase==="burning"||d.phase==="restoring"?!0:d.phase==="burned"?ee||m.demo:d.hold||d.demoHold||d.c>0||d.since<2700||m.demo&&!h},at=m=>{if(d.raf=0,Pe)return;const p=d.last?vt(m-d.last,0,100):0;d.last=m,gt(p),Ze(m),Qe(m),je&&!document.hidden&&nt()?d.raf=requestAnimationFrame(at):d.last=0},De=()=>{!d.raf&&!Pe&&(d.raf=requestAnimationFrame(at))};Ce.current={kick:De,burn:()=>{if(d.phase==="idle"||d.phase==="restoring"){const m=d.phase==="restoring"?d.p:0;mt(),d.p=m,De()}},restore:()=>{(d.phase==="burned"||d.phase==="burning")&&(lt(),De())}};const it=typeof IntersectionObserver<"u"?new IntersectionObserver(m=>{je=m[0]?.isIntersecting??!0,je&&De()}):null;it?.observe(L);const qe=()=>{document.hidden||De()};return document.addEventListener("visibilitychange",qe),Ze(0),Qe(0),De(),()=>{Pe=!0,d.raf&&cancelAnimationFrame(d.raf),d.raf=0,d.last=0,Xe?.disconnect(),it?.disconnect(),document.removeEventListener("visibilitychange",qe),oe?.removeEventListener("webglcontextlost",le),oe?.removeEventListener("webglcontextrestored",we)}},[h]),g.useEffect(()=>{a!==void 0&&(a?Ce.current.burn():Ce.current.restore())},[a]),g.useEffect(()=>{Ce.current.kick()},[R,M,B,z,X]),g.useEffect(()=>{const L=J.current,oe=Z.current;L&&(G==="before"?L.removeAttribute("inert"):L.setAttribute("inert","")),oe&&(G==="after"?oe.removeAttribute("inert"):oe.setAttribute("inert",""))},[G]);const ve=()=>{Se.current.lastTouch=Se.current.last||performance.now(),Se.current.demoHold=!1},ye=()=>{if(P)return;const L=Se.current;ve(),L.phase==="idle"&&(L.hold=!0,Ce.current.kick())},$e=()=>{const L=Se.current;L.hold&&(L.hold=!1,L.phase==="idle"&&L.c>.02&&L.c<1&&f?.(),Ce.current.kick())},xe=()=>{ve(),a===void 0&&Ce.current.restore(),x?.(!1)},ke="#6f6f76",A=b(ft,{children:[l("div",{style:{fontSize:se(11),lineHeight:1.3,color:ke,letterSpacing:"0.01em"},children:"Project, Harbor Notes"}),l("div",{role:"heading","aria-level":2,style:{fontSize:se(24),lineHeight:1.2,fontWeight:650,color:"#111113",letterSpacing:"-0.02em",marginTop:se(7)},children:"Burn this project?"}),l("div",{style:{fontSize:se(12),lineHeight:1.35,color:ke,marginTop:se(7)},children:"Every page, draft and share link goes up in smoke."})]}),re=b("form",{onSubmit:L=>{L.preventDefault(),v?.(K)},style:{display:"flex",flexDirection:"column",alignItems:"center",width:se(240),maxWidth:"100%",margin:0},children:[l("div",{role:"heading","aria-level":2,style:{fontSize:se(26),lineHeight:1.2,fontWeight:600,color:"#ffffff",letterSpacing:"-0.02em"},children:"All clear"}),l("div",{style:{fontSize:se(12),lineHeight:1.35,color:"#8e8e96",marginTop:se(6)},children:"Nothing left but ash."}),l("input",{className:"ls-bc-field",value:K,onChange:L=>U(L.target.value),placeholder:"Name the next one","aria-label":"Name of the next project",style:{marginTop:se(22),width:"100%",height:se(31),boxSizing:"border-box",borderRadius:se(10),border:"1px solid #232327",background:"#19191c",color:"#f2f2f4",font:"inherit",fontSize:se(12),textAlign:"center",padding:`0 ${se(12)}`}}),l("button",{type:"submit",className:"ls-bc-go",style:{marginTop:se(8),width:"100%",height:se(33),borderRadius:se(999),border:0,background:"#ffffff",color:"#111113",font:"inherit",fontSize:se(11.5),fontWeight:600,cursor:"pointer"},children:"Start fresh"}),l("button",{type:"button",className:"ls-bc-link",onClick:xe,style:{marginTop:se(14),border:0,background:"transparent",color:"#8e8e96",font:"inherit",fontSize:se(11),cursor:"pointer",padding:`${se(4)} ${se(8)}`,borderRadius:se(6)},children:"Undo and restore"})]}),$={position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center",padding:se(20),boxSizing:"border-box"};return b("div",{ref:E,className:T,onPointerDown:ve,onKeyDown:ve,style:{position:"relative",width:"100%",height:"100%",minHeight:360,overflow:"hidden",background:z,fontFamily:S,WebkitFontSmoothing:"antialiased",isolation:"isolate",...q},children:[l("style",{children:`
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
      `}),b("div",{ref:J,style:{...$,zIndex:1,background:z},children:[e??A,b("button",{ref:V,type:"button",className:"ls-bc-hold",disabled:P,"aria-describedby":_e,onPointerDown:L=>{if(L.button===0){try{L.currentTarget.setPointerCapture(L.pointerId)}catch{}ye()}},onPointerUp:$e,onPointerCancel:$e,onLostPointerCapture:$e,onContextMenu:L=>L.preventDefault(),onKeyDown:L=>{(L.key===" "||L.key==="Enter")&&!L.repeat?(L.preventDefault(),ye()):(L.key===" "||L.key==="Enter")&&L.preventDefault()},onKeyUp:L=>{(L.key===" "||L.key==="Enter")&&$e()},onBlur:$e,style:{position:"relative",marginTop:se(18),minWidth:se(126),height:se(33),padding:`0 ${se(22)}`,borderRadius:se(999),border:0,background:"#18181b",color:"#ffffff",font:"inherit",fontSize:se(11.5),fontWeight:600,letterSpacing:"0.005em",cursor:"pointer",overflow:"hidden",flex:"none"},children:[l("span",{style:{position:"relative"},children:o}),l("span",{ref:O,"aria-hidden":"true",style:{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",color:"#2a0705",clipPath:"inset(0 100% 0 0)",opacity:0,borderRadius:"inherit"},children:o})]}),b("span",{id:_e,style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:["Press and hold for ",Math.round(n/100)/10," seconds to confirm. Release early to cancel."]})]}),l("canvas",{ref:ae,"aria-hidden":"true",style:{position:"absolute",inset:0,width:"100%",height:"100%",zIndex:2,pointerEvents:"none",display:h||C?"none":"block"}}),l("div",{ref:Z,className:h||C?"ls-bc-fade":void 0,style:{...$,zIndex:3,color:"#ffffff",pointerEvents:G==="after"?"auto":"none",visibility:j?"visible":"hidden",background:h||C?X:"transparent",opacity:(h||C)&&G==="before"?0:1},children:t??re}),l("span",{"aria-live":"polite",style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:G==="after"?"Confirmed.":""})]})}function Yr(e,t="w-12 h-12"){switch(e){case"bolts":return l(qo,{className:t});case"lucky_crate":return l(Jt,{className:t});case"wheel_recharge":return l(Wo,{className:t});case"two_x_token":return l(Ho,{className:t});case"vps_days":return l(Do,{className:t});case"vps_voucher":return l(Oo,{className:t});case"site_slot":return l(Po,{className:t});case"vps_nano_pass":return l(Io,{className:t});case"badge_2027":return l(So,{className:t});default:return l(Jt,{className:t})}}const Gr=({rarity:e,title:t,subtitle:o,prizeType:n,baseBolts:s=0,finalBolts:i=0,multiplierApplied:a=1,bonusBolts:u=0,tokenNotice:x,capNotice:c,badgeAwarded:f,isPreview:v=!1,ctaLabel:M="Claim & Continue",onClose:B,onSecondaryAction:z,secondaryLabel:X})=>{const S=Bt[e],P=e==="mythic",R=e==="epic"||e==="legendary"||P,T=!!Ut(),[q,E]=g.useState({rx:0,ry:0,px:50,py:50}),J=ae=>{const V=ae.currentTarget.getBoundingClientRect(),O=(ae.clientX-V.left)/V.width,j=(ae.clientY-V.top)/V.height;E({rx:(.5-j)*18,ry:(O-.5)*18,px:O*100,py:j*100})},Z=()=>E({rx:0,ry:0,px:50,py:50});return l("div",{className:"relative flex flex-col items-center justify-center",style:{perspective:"1200px"},children:b(ze.div,{onMouseMove:J,onMouseLeave:Z,initial:T?{opacity:0}:{scale:.78,rotateY:R?-150:-22,y:48,opacity:0},animate:{scale:1,rotateY:T?0:q.ry,rotateX:T?0:q.rx,y:0,opacity:1},transition:{type:"spring",stiffness:P?240:290,damping:P?16:20},style:{transformStyle:"preserve-3d",borderColor:S.border,boxShadow:`0 25px 70px -15px rgba(0,0,0,0.85), 0 0 ${P?"75px":R?"45px":"25px"} ${S.glow}`},className:"relative w-[340px] sm:w-[390px] rounded-3xl border-2 bg-[#0b0e17]/95 backdrop-blur-2xl p-6 sm:p-7 overflow-hidden select-none",children:[l("div",{className:"pointer-events-none absolute inset-0 transition-opacity duration-200",style:{background:P?`radial-gradient(circle at ${q.px}% ${q.py}%, rgba(255,255,255,0.34), rgba(251,191,36,0.2) 22%, rgba(244,63,94,0.16) 44%, transparent 72%)`:R?`radial-gradient(circle at ${q.px}% ${q.py}%, rgba(255,255,255,0.25), ${S.glow} 28%, transparent 70%)`:`radial-gradient(circle at ${q.px}% ${q.py}%, rgba(255,255,255,0.12), transparent 55%)`,mixBlendMode:"screen"}}),P&&l(ze.div,{className:"pointer-events-none absolute -inset-[2px] rounded-3xl opacity-55",style:{background:"linear-gradient(125deg, #F43F5E, #FBBF24, #22D3EE, #A855F7, #F43F5E)",backgroundSize:"300% 300%",mask:"linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",maskComposite:"exclude",WebkitMaskComposite:"xor",padding:"2px"},animate:{backgroundPosition:["0% 50%","100% 50%","0% 50%"]},transition:{duration:3.2,repeat:1/0,ease:"linear"}}),b("div",{className:"relative z-10 flex flex-col items-center text-center",style:{transform:"translateZ(26px)"},children:[b("div",{className:"flex items-center gap-2 mb-4",children:[l(ze.span,{initial:{scale:2,opacity:0},animate:{scale:1,opacity:1},transition:{delay:.16,type:"spring",stiffness:420,damping:18},className:"px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.18em] border",style:{color:S.text,backgroundColor:S.bg,borderColor:S.border,boxShadow:`0 0 20px ${S.glow}`},children:S.label}),v&&l("span",{className:"px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-400/30",children:"Preview"})]}),l(ze.div,{animate:{y:[-5,6,-5],rotateZ:R?[-2,2,-2]:[0,0,0]},transition:{repeat:1/0,duration:3.4,ease:"easeInOut"},className:"relative w-28 h-28 rounded-2xl flex items-center justify-center mb-5 border",style:{background:`linear-gradient(145deg, ${S.bg}, #0a0d16)`,borderColor:S.border,color:S.text,boxShadow:`inset 0 1px 0 rgba(255,255,255,0.22), 0 0 38px ${S.glow}`},children:Yr(n,"w-14 h-14 drop-shadow-[0_0_14px_currentColor]")}),l("h3",{className:"text-2xl font-black tracking-tight text-white leading-tight font-sans",children:t}),o&&l("p",{className:"text-xs text-slate-400 mt-1.5 font-sans",children:o}),i>0&&b("div",{className:"mt-4 px-5 py-2.5 rounded-2xl bg-black/40 border border-white/10 flex flex-col items-center",children:[b("div",{className:"flex items-baseline gap-1.5",children:[l("span",{className:"text-sm font-bold text-slate-400",children:"+"}),l("span",{className:"text-4xl font-black tracking-tight tabular-nums",style:{color:P?"#FEF08A":S.text},children:l(Ot,{value:Math.round(i)})}),l("span",{className:"text-xs font-extrabold uppercase tracking-widest text-amber-400 ml-1",children:"BOLTs"})]}),(a>1||u>0)&&b("div",{className:"text-[11px] font-bold text-cyan-300 mt-1",children:["Base ",Math.round(s).toLocaleString()," + ",Math.round(u>0?u:i-s).toLocaleString()," (",a,"× Boost!)"]})]}),(x||c)&&b(ze.div,{initial:{opacity:0,y:8},animate:{opacity:1,y:0},transition:{delay:.3},className:"mt-4 w-full rounded-xl bg-cyan-500/10 border border-cyan-400/35 px-3.5 py-2.5 flex items-start gap-2.5 text-left",children:[l(jo,{className:"w-4 h-4 text-cyan-300 shrink-0 mt-0.5"}),l("p",{className:"text-[11px] leading-relaxed font-medium text-cyan-100",children:x||c})]}),f&&b(ze.div,{initial:{opacity:0,scale:.9},animate:{opacity:1,scale:1},transition:{delay:.38},className:"mt-3 w-full rounded-xl bg-amber-500/15 border border-amber-400/40 px-3.5 py-2 flex items-center justify-center gap-2",children:[l(So,{className:"w-4 h-4 text-amber-300"}),b("span",{className:"text-[11px] font-extrabold text-amber-200 tracking-wide",children:["Unlocked Badge: ",f.label]})]}),b("div",{className:"mt-6 w-full flex flex-col sm:flex-row gap-2.5",children:[l("button",{onClick:B,className:"flex-1 py-3 px-4 rounded-xl text-sm font-extrabold text-slate-950 transition active:scale-95 cursor-pointer shadow-lg",style:{background:P?"linear-gradient(135deg, #FDE047, #F59E0B, #F43F5E)":R?`linear-gradient(135deg, #FFFFFF, ${S.color})`:"linear-gradient(135deg, #E2E8F0, #94A3B8)"},children:M}),z&&X&&l("button",{onClick:z,className:"py-3 px-4 rounded-xl text-xs font-bold text-slate-200 bg-white/5 hover:bg-white/10 border border-white/15 transition active:scale-95 cursor-pointer",children:X})]})]})]})})};const xo={stiffness:220,damping:24,mass:.6},Kr=2400,Zr=8,Qr=.78,Jr=.17,Ve=(e,t,o)=>Math.min(o,Math.max(t,e)),en=e=>e*Math.PI/180,tn=e=>Math.atan2(Math.sin(e),Math.cos(e)),on=e=>{let t=e|0;return()=>{t=t+1831565813|0;let o=Math.imul(t^t>>>15,1|t);return o=o+Math.imul(o^o>>>7,61|o)^o,((o^o>>>14)>>>0)/4294967296}},he=e=>e.toFixed(2),rn=(e,t,o,n,s,i,a,u,x)=>{const c=x?t:e,f=x?e:t,v=c-o,M=i/2,B=Math.max(1,Math.round(s)),z=f-2*a,X=Math.max(2,(z-B*i)/(B+1)),S=on(B*7919+Math.round(f)),P=(O,j)=>x?{x:j,y:O}:{x:O,y:j},R=(O,j)=>x?`${he(j)},${he(O)}`:`${he(O)},${he(j)}`,T=(O,j,G,ge)=>`A${he(O)},${he(O)} 0 0 ${x?1-j:j} ${R(G,ge)}`,q=[];for(let O=0;O<=B;O+=1){const j=a+O*(X+i),G=j+X,ge=Math.max(2,Math.round(X/2.2)),h=[];for(let _=1;_<ge;_+=1)h.push([v+(S()-.5)*2*u,j+X*_/ge]);q.push({y0:j,y1:G,mid:(j+G)/2,pts:h,...P(v,(j+G)/2)})}let E=`M${R(n,0)}L${R(v-a,0)}${T(a,0,v,a)}`;q.forEach((O,j)=>{O.pts.forEach(G=>{E+=`L${R(G[0],G[1])}`}),E+=`L${R(v,O.y1)}`,j<B&&(E+=T(M,0,v,O.y1+i))}),E+=`${T(a,0,v-a,f)}L${R(n,f)}${T(n,1,0,f-n)}L${R(0,n)}${T(n,1,n,0)}Z`;let J=`M${R(v+a,0)}L${R(c-n,0)}${T(n,1,c,n)}L${R(c,f-n)}${T(n,1,c-n,f)}L${R(v+a,f)}${T(a,0,v,f-a)}`;for(let O=B;O>=0;O-=1){const j=q[O];for(let G=j.pts.length-1;G>=0;G-=1)J+=`L${R(j.pts[G][0],j.pts[G][1])}`;J+=`L${R(v,j.y0)}`,O>0&&(J+=T(M,0,v,j.y0-i))}J+=`${T(a,0,v+a,0)}Z`;const Z=[{...P(v,a),v:a},{...P(v,f-a),v:f-a}],ae=`M${R(v,f-a)}${T(a,0,v-a,f)}L${R(n,f)}${T(n,1,0,f-n)}L${R(0,n)}${T(n,1,n,0)}L${R(v-a,0)}${T(a,0,v,a)}`,V=`M${R(v,a)}${T(a,0,v+a,0)}L${R(c-n,0)}${T(n,1,c,n)}L${R(c,f-n)}${T(n,1,c-n,f)}L${R(v+a,f)}${T(a,0,v,f-a)}`;return{vertical:x,cross:f,body:E,stub:J,bridges:q,ends:Z,bodyOutline:ae,stubOutline:V}};function nn({children:e=null,stub:t=null,image:o="",imageAlt:n="",scrim:s=!0,imageRadius:i=8,orientation:a="horizontal",torn:u,defaultTorn:x=!1,onTear:c,width:f=460,height:v=250,stubSize:M=150,radius:B=16,holes:z=12,holeSize:X=6,notch:S=3,roughness:P=0,tearAngle:R=30,stretch:T=30,resistance:q=.45,rotate:E=4,tilt:J=!0,tiltMax:Z=9,tiltReach:ae=260,parallax:V=6,perspective:O=1e3,background:j="#1c1c1e",color:G="#f5f5f5",border:ge=!0,borderColor:h="",borderWidth:_=1,stubBackground:C="",fibreColor:ie="",bodyBackgroundLayer:K=null,stubBackgroundLayer:U=null,recenter:_e=!0,disabled:Se=!1,ariaLabel:Ie="Tear off the stub",className:Ce=""}){const ve=!!Ut(),ye=u!==void 0,[$e,xe]=g.useState(x),ke=ye?!!u:$e,[A,re]=g.useState(!1),[$,L]=g.useState(ke),[oe,d]=g.useState(1),Pe=g.useRef(null),je=g.useRef(null),Oe=g.useRef(null),k=g.useRef(null),Ue=g.useRef([]),de=a==="vertical",ue=g.useMemo(()=>rn(f,v,M,B,z,X,S,P,de),[f,v,M,B,z,X,S,P,de]),ee=g.useRef({geo:ue,tearAngle:R,stretch:T,resistance:q,height:v,notch:S,reduce:ve,onTear:c,controlled:ye});ee.current={geo:ue,tearAngle:R,stretch:T,resistance:q,height:v,notch:S,reduce:ve,onTear:c,controlled:ye};const le=g.useRef({raf:0,last:0,phase:"idle",id:null,sign:1,hinge:{x:0,y:0},hingeV:0,grab:{x:0,y:0},start:{x:0,y:0},point:{x:0,y:0},a0:0,theta:0,thetaV:0,sx:0,sy:0,vx:0,vy:0,spin:0,pvx:0,pvy:0,pt:0,fade:1,age:0,bx:0,bv:0,snapped:[],snapAt:[],span:[]}),we=oo(0,xo),Re=oo(0,xo),Xe=zt`perspective(${O}px) rotate(${E}deg) rotateX(${we}deg) rotateY(${Re}deg)`,Ke=Z>0?V/Z:0,Ze=Et(Re,y=>-y*Ke),Qe=Et(we,y=>y*Ke),Je=zt`translate(${Ze}px, ${Qe}px)`,mt=Et(Re,y=>y*Ke*.22),lt=Et(we,y=>-y*Ke*.22),gt=zt`translate(${mt}px, ${lt}px)`;g.useLayoutEffect(()=>{const y=Pe.current;if(!y)return;const r=()=>d(Math.min(1,y.clientWidth/f)||1);r();const F=new ResizeObserver(r);return F.observe(y),()=>F.disconnect()},[f]);const nt=y=>{const r=le.current,F=ee.current,H=k.current,Y=Oe.current;H&&(H.style.transform=`translate(${r.sx.toFixed(2)}px, ${r.sy.toFixed(2)}px) rotate(${(r.theta*r.sign*180/Math.PI).toFixed(3)}deg)`,H.style.opacity=r.fade.toFixed(3));const ne=F.geo.vertical;Y&&(Y.style.transform=`translate${ne?"Y":"X"}(${r.bx.toFixed(2)}px)`);const pe=Math.cos(r.theta*r.sign),Q=Math.sin(r.theta*r.sign),te=ne?1.6:0,me=ne?0:1.6;let He=!1;return F.geo.bridges.forEach((Le,Ne)=>{const et=Le.x-r.hinge.x,St=Le.y-r.hinge.y,st=r.hinge.x+et*pe-St*Q+r.sx,ct=r.hinge.y+et*Q+St*pe+r.sy,tt=Le.x+(ne?0:r.bx),ot=Le.y+(ne?r.bx:0),dt=st-tt,Ye=ct-ot,We=Math.hypot(dt,Ye),Ge=Ue.current[Ne*2],rt=Ue.current[Ne*2+1];if(!Ge||!rt)return;const jt=r.phase!=="idle"&&!F.reduce;if(!r.snapped[Ne]){if(!jt||We<.35){Ge.style.opacity="0",rt.style.opacity="0";return}const Vo=Ve(We/F.stretch,0,1),Gt=We*.18,Kt=(1.7-1.15*Vo).toFixed(2),Zt=(ne?Gt:0)+dt/2,Qt=(ne?0:Gt)+Ye/2;Ge.setAttribute("d",`M${he(tt-te)},${he(ot-me)}Q${he(tt-te+Zt)},${he(ot-me+Qt)} ${he(st-te)},${he(ct-me)}`),rt.setAttribute("d",`M${he(tt+te)},${he(ot+me)}Q${he(tt+te+dt-Zt)},${he(ot+me+Ye-Qt)} ${he(st+te)},${he(ct+me)}`),Ge.style.strokeWidth=Kt,rt.style.strokeWidth=Kt,Ge.style.opacity="1",rt.style.opacity="1",r.span[Ne]=We;return}const Nt=(y-r.snapAt[Ne])/1e3/Jr;if(!jt||Nt>=1||!r.snapAt[Ne]){Ge.style.opacity="0",rt.style.opacity="0";return}He=!0;const Vt=(1-Nt)*(1-Nt),Tt=(r.span[Ne]||F.stretch)*.5*Vt,Xt=We>.01?dt/We:1,Yt=We>.01?Ye/We:0;Ge.setAttribute("d",`M${he(tt)},${he(ot)}L${he(tt+Xt*Tt)},${he(ot+Yt*Tt)}`),rt.setAttribute("d",`M${he(st)},${he(ct)}L${he(st-Xt*Tt)},${he(ct-Yt*Tt)}`),Ge.style.strokeWidth="0.9",rt.style.strokeWidth="0.9",Ge.style.opacity=Vt.toFixed(2),rt.style.opacity=Vt.toFixed(2)}),He},at=()=>{const y=ee.current;k.current&&(k.current.style.visibility="hidden"),y.controlled||xe(!0),y.onTear?.()},De=y=>{const r=le.current,F=ee.current,H=Ve((y-r.last)/1e3,.001,.034);r.last=y;const Y=en(F.tearAngle);if(r.phase==="held"){const Q=F.geo.bridges.length;let te=0;for(let Ye=0;Ye<Q;Ye+=1)r.snapped[Ye]||(te+=1);const me=Q?te/Q:0,He=.92*(1-Ve(F.resistance,0,.95)*me),Le=Math.atan2(r.point.y-r.hinge.y,r.point.x-r.hinge.x),Ne=Ve(tn(Le-r.a0)*r.sign*He,0,Y+.1);r.theta+=(Ne-r.theta)*(1-Math.exp(-H/.035));const et=F.geo.vertical,St=Ve(((et?r.point.y-r.start.y:r.point.x-r.start.x)||0)*.05,-2,4),st=Ve(((et?r.point.x-r.start.x:r.point.y-r.start.y)||0)*.05,-3,3),ct=et?st:St,tt=et?St:st;r.sx+=(ct-r.sx)*(1-Math.exp(-H/.05)),r.sy+=(tt-r.sy)*(1-Math.exp(-H/.05));const ot=Math.hypot(r.sx,r.sy);let dt=0;F.geo.bridges.forEach((Ye,We)=>{if(r.snapped[We])return;2*Math.abs(Ye.mid-r.hingeV)*Math.sin(r.theta/2)+ot>F.stretch||r.theta>=Y?(r.snapped[We]=!0,r.snapAt[We]=y,r.bv-=560/F.geo.bridges.length):dt+=1}),dt===0&&(r.phase="free",r.bv-=150)}else if(r.phase==="free"){const Q=Math.cos(r.theta*r.sign),te=Math.sin(r.theta*r.sign),me=r.grab.x-r.hinge.x,He=r.grab.y-r.hinge.y,Le=r.point.x-r.hinge.x-(me*Q-He*te),Ne=r.point.y-r.hinge.y-(me*te+He*Q);r.sx+=(Le-r.sx)*(1-Math.exp(-H/.045)),r.sy+=(Ne-r.sy)*(1-Math.exp(-H/.045));const et=Y*.55+Ve(r.pvx*9e-4*r.sign,-.3,.3);r.theta+=(et-r.theta)*(1-Math.exp(-H/.12))}else r.phase==="drop"?(r.age+=H,r.vy+=Kr*H,r.sx+=r.vx*H,r.sy+=r.vy*H,r.theta+=r.spin*H,r.age>.16&&(r.fade=Ve(1-(r.age-.16)/.42,0,1)),r.fade<=0&&(r.phase="idle",at())):r.phase==="return"&&(r.thetaV+=(-300*r.theta-24*r.thetaV)*H,r.theta+=r.thetaV*H,r.sx+=(0-r.sx)*(1-Math.exp(-H/.07)),r.sy+=(0-r.sy)*(1-Math.exp(-H/.07)),Math.abs(r.theta)<8e-4&&Math.abs(r.thetaV)<.01&&Math.hypot(r.sx,r.sy)<.05&&(r.theta=0,r.thetaV=0,r.sx=0,r.sy=0,r.snapped=[],r.snapAt=[],r.span=[],r.phase="idle"));r.bv+=(-520*r.bx-30*r.bv)*H,r.bx+=r.bv*H;const ne=nt(y),pe=Math.abs(r.bx)>.02||Math.abs(r.bv)>.5;r.phase!=="idle"||pe||ne?r.raf=requestAnimationFrame(De):(r.bx=0,r.bv=0,nt(y),r.raf=0)},it=()=>{const y=le.current;y.raf||(y.last=performance.now(),y.raf=requestAnimationFrame(De))},qe=()=>{const y=le.current;cancelAnimationFrame(y.raf),Object.assign(y,{raf:0,phase:"idle",id:null,theta:0,thetaV:0,sx:0,sy:0,fade:1,age:0,bx:0,bv:0}),y.snapped=[],y.snapAt=[],y.span=[],k.current&&(k.current.style.visibility=""),nt(performance.now())};g.useEffect(()=>{if(ke){le.current.phase==="idle"&&k.current&&(k.current.style.visibility="hidden");return}L(!1),qe()},[ke]),g.useEffect(()=>{qe()},[ue]),g.useEffect(()=>{const y=le.current;return()=>cancelAnimationFrame(y.raf)},[]);const m=y=>{const r=je.current?.getBoundingClientRect();if(!r)return{x:0,y:0};const F=r.width/f||1;return{x:(y.clientX-r.left)/F,y:(y.clientY-r.top)/F}},p=()=>{const y=le.current;cancelAnimationFrame(y.raf),y.raf=0,y.phase="idle",L(!0),at()},I=y=>{const r=le.current;if(Se||ke||y.button!==0||r.id!==null||r.phase==="drop")return;try{y.currentTarget.setPointerCapture(y.pointerId)}catch{}r.phase==="return"&&r.snapped.some(Boolean)&&qe();const F=m(y);if(r.id=y.pointerId,r.start=F,r.point=F,r.pt=performance.now(),r.pvx=0,r.pvy=0,r.theta<.01){const Q=(ue.vertical?F.x:F.y)<ue.cross/2,te=ue.ends[Q?1:0];r.sign=(Q?1:-1)*(ue.vertical?-1:1),r.hinge={x:te.x,y:te.y},r.hingeV=te.v,k.current&&(k.current.style.transformOrigin=`${r.hinge.x}px ${r.hinge.y}px`)}const H=Math.cos(-r.theta*r.sign),Y=Math.sin(-r.theta*r.sign),ne=F.x-r.sx-r.hinge.x,pe=F.y-r.sy-r.hinge.y;r.grab={x:r.hinge.x+ne*H-pe*Y,y:r.hinge.y+ne*Y+pe*H},r.a0=Math.atan2(r.grab.y-r.hinge.y,r.grab.x-r.hinge.x)-r.theta*r.sign/.92,r.phase="held",r.thetaV=0,we.set(0),Re.set(0),re(!0),ee.current.reduce||it()},w=y=>{const r=le.current;if(r.id!==y.pointerId)return;const F=m(y),H=performance.now(),Y=Math.max(.004,(H-r.pt)/1e3);r.pvx+=((F.x-r.point.x)/Y-r.pvx)*.35,r.pvy+=((F.y-r.point.y)/Y-r.pvy)*.35,r.pt=H,r.point=F},D=y=>{const r=le.current;if(r.id===y.pointerId){r.id=null;try{y.currentTarget.hasPointerCapture(y.pointerId)&&y.currentTarget.releasePointerCapture(y.pointerId)}catch{}if(re(!1),ee.current.reduce){y.type==="pointerup"&&Math.hypot(r.point.x-r.start.x,r.point.y-r.start.y)>28?p():qe();return}if(r.phase==="free"&&y.type!=="pointerup")r.phase="return";else if(r.phase==="free"){const F=performance.now()-r.pt>80;r.vx=F?0:Ve(r.pvx,-1600,1600),r.vy=F?0:Ve(r.pvy,-1600,1200),r.spin=Ve(r.vx*.004,-6,6)+1.2*r.sign,r.age=0,r.phase="drop"}else r.phase==="held"&&(r.phase="return");it()}},N=y=>{const r=le.current;if(y.key==="Escape"&&r.id!==null){y.stopPropagation();const F=r.id;r.id=null,y.currentTarget.hasPointerCapture(F)&&y.currentTarget.releasePointerCapture(F),re(!1),ee.current.reduce?qe():(r.phase="return",it());return}Se||ke||r.id!==null||r.phase==="drop"||y.key!=="Enter"&&y.key!==" "||(y.preventDefault(),y.repeat||p())};g.useEffect(()=>{const y=()=>{we.set(0),Re.set(0)};if(!J||ve||Se){y();return}const r=F=>{const H=Pe.current;if(!H||F.pointerType==="touch"||le.current.id!==null)return;const Y=H.getBoundingClientRect(),ne=F.clientX-Y.left-Y.width/2,pe=F.clientY-Y.top-Y.height/2,Q=Math.hypot(Math.max(0,Math.abs(ne)-Y.width/2),Math.max(0,Math.abs(pe)-Y.height/2)),te=1-Ve(Q/Math.max(1,ae),0,1),me=Z*te*te*(3-2*te);Re.set(Ve(ne/(Y.width/2+ae*.4),-1,1)*me),we.set(-Ve(pe/(Y.height/2+ae*.4),-1,1)*me)};return window.addEventListener("pointermove",r),document.addEventListener("pointerleave",y),window.addEventListener("blur",y),()=>{window.removeEventListener("pointermove",r),document.removeEventListener("pointerleave",y),window.removeEventListener("blur",y)}},[J,ve,Se,Z,ae,we,Re]);const fe={"--tt-w":`${f}px`,"--tt-h":`${v}px`,"--tt-stub":`${M}px`,"--tt-bg":j,"--tt-stub-bg":C||j,"--tt-fibre":ie||j,"--tt-ink":G,"--tt-edge":h||`color-mix(in srgb, ${G} 16%, transparent)`,"--tt-edge-w":_,"--tt-parallax":`${V}px`,"--tt-body-w":`${de?f:f-M}px`,"--tt-body-h":`${de?v-M:v}px`,"--tt-inset":`${Zr}px`,"--tt-span":Qr,"--tt-art-radius":`${i}px`,"--tt-fit":oe,height:`${v*oe}px`};return b("div",{ref:Pe,className:`tear-ticket${Ce?` ${Ce}`:""}`,"data-used":ke?"":void 0,"data-orientation":a,"data-shift":ke&&_e?de?"y":"x":void 0,"data-instant":$?"":void 0,"data-grabbing":A?"":void 0,"data-disabled":Se?"":void 0,style:fe,children:[l("div",{ref:je,className:"tear-ticket__stage",children:b(ze.div,{className:"tear-ticket__plane",style:{transform:Xe},children:[b("div",{ref:Oe,className:"tear-ticket__piece",children:[ge?l("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${f} ${v}`,"aria-hidden":"true",children:l("path",{d:ue.bodyOutline})}):null,b("div",{className:"tear-ticket__paper",style:{clipPath:`path('${ue.body}')`},children:[K?l("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:K}):null,o?b("div",{className:"tear-ticket__art",children:[l(ze.img,{className:"tear-ticket__image",src:o,alt:n,draggable:!1,style:ve?void 0:{transform:Je}}),s?l("div",{className:"tear-ticket__scrim"}):null]}):null,l(ze.div,{className:"tear-ticket__content",style:ve?void 0:{transform:gt},children:e})]})]}),l("svg",{className:"tear-ticket__fibres","aria-hidden":"true",children:ue.bridges.map((y,r)=>b("g",{children:[l("path",{ref:F=>{Ue.current[r*2]=F}}),l("path",{ref:F=>{Ue.current[r*2+1]=F}})]},r))}),b("div",{ref:k,className:"tear-ticket__piece tear-ticket__piece--stub",role:"button",tabIndex:Se||ke?-1:0,"aria-label":Ie,"aria-hidden":ke||void 0,"aria-disabled":Se||void 0,onPointerDown:I,onPointerMove:w,onPointerUp:D,onPointerCancel:D,onLostPointerCapture:D,onKeyDown:N,onDragStart:y=>y.preventDefault(),children:[ge?l("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${f} ${v}`,"aria-hidden":"true",children:l("path",{d:ue.stubOutline})}):null,b("div",{className:"tear-ticket__paper tear-ticket__paper--stub",style:{clipPath:`path('${ue.stub}')`},children:[U?l("div",{className:"tear-ticket__bg-layer","aria-hidden":"true",children:U}):null,l("div",{className:"tear-ticket__stub",children:t})]})]})]})}),l("span",{className:"tear-ticket__sr",role:"status",children:ke?"Used":""})]})}function an(e,t=2){const o=e.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const n=o.split(" ");if(n.length<=t)return n;const s=[],i=Math.ceil(n.length/t);for(let a=0;a<n.length;a+=i)s.push(n.slice(a,a+i).join(" "));return s}function sn(e,t,o,n,s){if(!e.length||n<=0||t<=0)return 1;const i=Math.max(...e.map(x=>x.length)),a=.61*n,u=e.length*s;return Math.max(.35,Math.min(1,a>0?t/(i*a):1,u>0&&o>0?o/u:1))}const bo=({presenter:e,event:t,title:o,footerLeft:n,footerRight:s,stubLabel:i,stubHint:a="DRAG STUB",watermark:u,width:x=660,theme:c,disabled:f=!1,torn:v,onTear:M,ariaLabel:B="Tear off the right ticket stub to activate reward"})=>{const z=!!Ut(),X=ht.aspect,S=Math.round(x/X),P=Math.round((1-ht.perforation)*x),R=x-P,T=Math.round(ht.cornerRadius*x),q=Math.max(10,Math.round(ht.notchRadius*x*.88)),E=Be.padding*x,J=Be.labelTop*x,Z=Math.max(11,Be.labelSize*x),ae=Math.max(15,Be.labelLead*x),V=Be.nameTop*x*.94,O=Be.nameSize*x*.95,j=Be.nameLead*x*.95,G=Be.footerTop*x,ge=g.useMemo(()=>an(o,2),[o]),h=g.useMemo(()=>sn(ge,R-E*1.45,G-V-x*.025,O,j),[ge,R,E,G,V,x,O,j]),_={position:"absolute",inset:0,width:x,height:S},C=()=>l(Fo,{colorBack:c.colorBack,colorFront:c.colorFront,shape:c.shape,type:c.type,size:c.size,scale:c.scale,rotation:14,speed:z?0:c.speed,style:_});return l("div",{className:"w-full flex justify-center drop-shadow-[0_26px_54px_rgba(0,0,0,0.68)]",children:l(nn,{orientation:"horizontal",width:x,height:S,stubSize:P,radius:T,notch:q,holes:13,holeSize:Math.max(5,Math.round(x*.0095)),roughness:.8,tearAngle:28,stretch:28,resistance:.42,rotate:0,tilt:!0,tiltMax:8,parallax:5,background:c.colorBack,stubBackground:c.colorBack,fibreColor:c.fibreColor,color:c.inkColor,border:!0,borderColor:c.borderColor,borderWidth:1.25,recenter:!0,disabled:f,torn:v,onTear:M,ariaLabel:B,bodyBackgroundLayer:C(),stubBackgroundLayer:C(),stub:b("div",{className:"relative w-full h-full flex items-center justify-center select-none overflow-hidden",style:{color:c.inkColor},children:[l("div",{"aria-hidden":"true",className:"pointer-events-none absolute left-0 top-5 bottom-5 w-[2px]",style:{backgroundImage:`repeating-linear-gradient(to bottom, ${c.inkColor}45 0 8px, transparent 8px 16px)`}}),l("div",{"aria-hidden":"true",className:"pointer-events-none absolute inset-0 grid place-items-center font-black tabular-nums",style:{color:c.watermarkColor,opacity:.45},children:l("span",{style:{writingMode:"vertical-rl",fontSize:Math.round(Be.watermarkSize*x*.88),lineHeight:1,letterSpacing:"-0.04em"},children:u})}),b("div",{className:"relative z-10 flex items-center gap-2",children:[l("span",{className:"font-black uppercase whitespace-nowrap",style:{writingMode:"vertical-rl",fontSize:Math.max(18,Math.round(Be.stubSize*x*.52)),letterSpacing:"0.04em"},children:i}),!f&&l("span",{className:"font-mono font-bold uppercase whitespace-nowrap opacity-80",style:{writingMode:"vertical-rl",fontSize:Math.max(9,Math.round(x*.016)),letterSpacing:"0.16em",color:c.secondaryInkColor},children:a})]})]}),children:b("div",{className:"relative w-full h-full select-none",style:{color:c.inkColor},children:[b("div",{className:"absolute uppercase font-bold tracking-[0.04em]",style:{left:E,top:J,fontSize:Z,lineHeight:`${ae}px`},children:[l("div",{style:{color:c.secondaryInkColor},children:e}),l("div",{children:t})]}),l("div",{className:"absolute font-black uppercase",style:{left:E,top:V,fontSize:O*h,lineHeight:`${j*h}px`,letterSpacing:"-0.025em"},children:ge.map((ie,K)=>l("div",{children:ie},K))}),b("div",{className:"absolute uppercase font-bold whitespace-nowrap flex items-center gap-2",style:{left:E,top:G,fontSize:Math.max(10.5,Be.footerSize*x*.92),letterSpacing:"0.03em",color:c.secondaryInkColor},children:[l("span",{children:n}),l("span",{"aria-hidden":"true",children:"·"}),l("span",{className:"font-mono",children:s})]})]})})})},vo="m9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0",yo="0 0 245.25 214.5",No="vertex_admin_bolts_card_style";function bn(){if(typeof window>"u")return"classic";const e=window.localStorage.getItem(No);return e==="spinpass"||e==="hybrid"||e==="classic"?e:"classic"}function vn(e){if(!(typeof window>"u"))try{window.localStorage.setItem(No,e)}catch{}}function wo(e){return e==="mythic"?"MYTHIC JACKPOT":`${Bt[e].label.toUpperCase()} DROP`}const ln={common:{cardColor:"#f8fafc",groundColor:"#cbd5e1",inkColor:"#0f172a",badgeTextColor:"#ffffff",lineColor:"#94a3b8",colors:["#94a3b8","#cbd5e1","#e2e8f0","#93c5fd","#cbd5e1"]},uncommon:{cardColor:"#ecfdf5",groundColor:"#a7f3d0",inkColor:"#064e3b",badgeTextColor:"#ecfdf5",lineColor:"#34d399",colors:["#10b981","#34d399","#6ee7b7","#2dd4bf","#a7f3d0"]},rare:{cardColor:"#f0f9ff",groundColor:"#bae6fd",inkColor:"#0c4a6e",badgeTextColor:"#ffffff",lineColor:"#38bdf8",colors:["#06b6d4","#38bdf8","#818cf8","#67e8f9","#3b82f6"]},epic:{cardColor:"#faf5ff",groundColor:"#ddd6fe",inkColor:"#2e1065",badgeTextColor:"#ffffff",lineColor:"#a855f7",colors:["#a855f7","#d946ef","#818cf8","#f472b6","#c084fc"]},legendary:{cardColor:"#fffbeb",groundColor:"#fde68a",inkColor:"#451a03",badgeTextColor:"#fffbeb",lineColor:"#f59e0b",colors:["#f59e0b","#fbbf24","#fef08a","#fb923c","#facc15"]},mythic:{cardColor:"#fff7ed",groundColor:"#fed7aa",inkColor:"#450a19",badgeTextColor:"#fffbeb",lineColor:"#f43f5e",colors:["#f43f5e","#fbbf24","#ec4899","#fde047","#fb923c"]}};function cn(e,t){return e==="mythic"||t>=30?{texture:{...kt,colorBack:"#f43f5e",colorFront:"#fef08a",colorHighlight:"#fda4af",shape:"warp",type:"random",size:.55,scale:1.4,speed:.45},gradient:{...Mt,colorLight:"#fef9c3",colorMid:"#fb7185",colorDark:"#e11d48"},layout:{...Be,inkColor:"#3b0614",watermarkColor:"#fffbeb",watermarkOpacity:.55}}:e==="legendary"||t>=25?{texture:{...kt,colorBack:"#ea580c",colorFront:"#fef3c7",colorHighlight:"#fbbf24",shape:"warp",type:"random",size:.55,scale:1.35,speed:.4},gradient:{...Mt,colorLight:"#fffbeb",colorMid:"#fbbf24",colorDark:"#d97706"},layout:{...Be,inkColor:"#361503",watermarkColor:"#fffbeb",watermarkOpacity:.58}}:e==="epic"||t>=20?{texture:{...kt,colorBack:"#9333ea",colorFront:"#f5d0fe",colorHighlight:"#e9d5ff",shape:"warp",type:"random",size:.55,scale:1.45,speed:.38},gradient:{...Mt,colorLight:"#fdf4ff",colorMid:"#d8b4fe",colorDark:"#9333ea"},layout:{...Be,inkColor:"#240747",watermarkColor:"#fdf4ff",watermarkOpacity:.56}}:{texture:{...kt,colorBack:"#0284c7",colorFront:"#e0f2fe",colorHighlight:"#7dd3fc",shape:"wave",type:"random",size:.55,scale:1.3,speed:.36},gradient:{...Mt,colorLight:"#f0f9ff",colorMid:"#7dd3fc",colorDark:"#0284c7"},layout:{...Be,inkColor:"#062238",watermarkColor:"#f0f9ff",watermarkOpacity:.56}}}function _o(e,t){return e==="nano"||t==="legendary"||t==="mythic"?{colorBack:"#d97706",colorFront:"#fef3c7",inkColor:"#2e1203",secondaryInkColor:"#5c2608",watermarkColor:"#fffbeb",fibreColor:"#fef3c7",borderColor:"rgba(253, 230, 138, 0.65)",shape:"warp",type:"random",size:.6,scale:1.4,speed:.42}:t==="epic"?{colorBack:"#9333ea",colorFront:"#f3e8ff",inkColor:"#210740",secondaryInkColor:"#4a1278",watermarkColor:"#faf5ff",fibreColor:"#f3e8ff",borderColor:"rgba(233, 213, 255, 0.6)",shape:"warp",type:"random",size:.6,scale:1.45,speed:.38}:{colorBack:"#0284c7",colorFront:"#e0f2fe",inkColor:"#062338",secondaryInkColor:"#0b3e63",watermarkColor:"#f0f9ff",fibreColor:"#e0f2fe",borderColor:"rgba(186, 230, 253, 0.6)",shape:"wave",type:"random",size:.58,scale:1.35,speed:.36}}function dn(e,t){if(t?.discount_percent)return t.discount_percent;const o=e.match(/(\d+)\s*%/);return o?parseInt(o[1],10):15}function un(e,t){if(t?.days)return t.days;const o=e.match(/\+?(\d+)\s*(?:Free\s*)?(?:VPS\s*)?Day/i);return o?parseInt(o[1],10):3}function fn(e){const t=e.replace(/[^A-Z0-9#]/gi,"").toUpperCase();return t.length<=6?t:`#${t.slice(-4)}`}const yn=({rarity:e,prizeLabel:t,prizeType:o,finalBolts:n,baseBolts:s=0,bonusBolts:i=0,multiplierApplied:a=1,sourceTag:u="VERTEX DROP",serial:x="#2027",notice:c,badgeAwarded:f,delivery:v,isPreview:M=!1,servers:B=[],boltsCardStyle:z="classic",fromGiftBox:X=!1,onClose:S,onBurnRecharge:P,onActivateFreeVps:R,onRedeemVpsDays:T})=>{const q=!!Ut(),E=Bt[e],J=e==="epic"||e==="legendary"||e==="mythic",Z=e==="mythic",[ae,V]=g.useState(0),[O,j]=g.useState(!1),[G,ge]=g.useState(!1),[h,_]=g.useState(!1),[C,ie]=g.useState(!1),[K,U]=g.useState(B[0]?.id??0),_e=g.useRef(null),[Se,Ie]=g.useState(680),[Ce,ve]=g.useState({rx:0,ry:0,px:50,py:50});g.useEffect(()=>{B.length>0&&!K&&U(B[0].id)},[B,K]),g.useEffect(()=>{const ee=setTimeout(()=>V(Math.round(n)),140);return()=>clearTimeout(ee)},[n]),g.useEffect(()=>{const ee=_e.current;if(!ee)return;const le=()=>{Ie(Math.max(310,Math.min(720,ee.clientWidth)))};le();const we=new ResizeObserver(le);return we.observe(ee),()=>we.disconnect()},[o]);const ye=ln[e],$e=dn(t,v),xe=un(t,v),ke=v?.voucher_code||"VTX-LOOTBAG",A=v?.expires_days||($e>=25?21:14),re=fn(x),$=g.useMemo(()=>cn(e,$e),[e,$e]),L=g.useMemo(()=>_o("nano",e),[e]),oe=g.useMemo(()=>_o("days",e),[e]),d=o!=="vps_voucher"&&o!=="wheel_recharge"&&o!=="vps_nano_pass"&&o!=="vps_days",Pe=g.useMemo(()=>{if(o==="two_x_token")return[{label:"BOOST",value:"2× NEXT SPIN"},{label:"LIMIT",value:"UP TO 1,000 BOLTs"},{label:"STATUS",value:"LOOT BAG READY"}];if(o==="site_slot")return[{label:"UPGRADE",value:"+1 SITE SLOT"},{label:"DURATION",value:"PERMANENT"},{label:"STATUS",value:"ACTIVE NOW"}];const ee=u.replace(/\s*·\s*2027/i,"").trim(),le=Z?"MYTHIC":E.label.toUpperCase();return[{label:"REWARD",value:n>0?`+${Math.round(n).toLocaleString()} BOLTs`:t.toUpperCase()},{label:"TIER",value:`${le} · ${ee}`},{label:"STATUS",value:a>1?`${a}× BOOSTED`:"WALLET CREDITED"}]},[o,n,t,E.label,Z,u,a]),je=()=>{typeof navigator<"u"&&navigator.clipboard&&navigator.clipboard.writeText(ke).catch(()=>{}),j(!0),setTimeout(()=>j(!1),1800)},Oe=async()=>{if(!h){_(!0);try{Lt.playVaultBurst("epic"),await P?.(v?.inventory_id??null,M),ge(!0)}finally{_(!1)}}},k=()=>{Lt.playVaultBurst("legendary"),setTimeout(()=>{R?.(v?.inventory_id??null,M)},440)},Ue=async()=>{Lt.playVaultBurst(e),!(!K&&!M)&&(await T?.(v?.inventory_id??null,K,M),ie(!0))};if(d&&z==="classic"){const ee=M?"Read-only preview — no credits or cooldowns modified.":o==="site_slot"?"+1 permanent Vertex Site slot unlocked on your account.":o==="two_x_token"?"Saved inside your Loot Bag for your next eligible BOLT spin.":"Added to your Vertex wallet instantly.";return l("div",{className:"w-full flex justify-center",children:l(Gr,{rarity:e,title:n>0?Math.round(n).toLocaleString():t,subtitle:ee,prizeType:o,baseBolts:s,finalBolts:n,multiplierApplied:a,bonusBolts:i,tokenNotice:c,badgeAwarded:f?{badge_key:f.badge_key||"2027_pioneer",label:f.label,rarity:f.rarity}:null,isPreview:M,ctaLabel:M?"Close Preview":"Collect & Continue",onClose:()=>S(!1)})})}if(d&&z==="hybrid"){const ee=le=>{const we=le.currentTarget.getBoundingClientRect(),Re=(le.clientX-we.left)/we.width,Xe=(le.clientY-we.top)/we.height;ve({rx:(.5-Xe)*10,ry:(Re-.5)*10,px:Re*100,py:Xe*100})};return l("div",{className:"relative flex flex-col items-center justify-center",style:{perspective:"1200px"},children:b(ze.div,{onMouseMove:ee,onMouseLeave:()=>ve({rx:0,ry:0,px:50,py:50}),initial:q?{opacity:0}:{scale:X?.72:.6,rotateY:J?-140:-20,y:X?68:34,opacity:0},animate:{scale:1,rotateY:Ce.ry,rotateX:Ce.rx,y:0,opacity:1},transition:{type:"spring",stiffness:Z?240:280,damping:Z?18:22},style:{transformStyle:"preserve-3d",borderColor:E.border,boxShadow:`0 28px 72px -14px rgba(0,0,0,0.88), 0 0 ${Z?"70px":"40px"} ${E.glow}`},className:"relative w-[360px] sm:w-[430px] rounded-3xl border-2 bg-[#0b0e17]/95 backdrop-blur-2xl p-6 overflow-hidden select-none",children:[l("div",{className:"pointer-events-none absolute inset-0 transition-opacity duration-200",style:{background:`radial-gradient(circle at ${Ce.px}% ${Ce.py}%, rgba(255,255,255,0.22), ${E.glow} 28%, transparent 68%)`,mixBlendMode:"screen"}}),b("div",{className:"relative z-10 flex flex-col items-center text-center",children:[b("div",{className:"flex items-center gap-2 mb-2",children:[l("span",{className:"px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.16em] border",style:{color:E.text,backgroundColor:E.bg,borderColor:E.border,boxShadow:`0 4px 18px ${E.glow}`},children:wo(e)}),M&&l("span",{className:"px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-200 border border-amber-400/35",children:"Preview"})]}),l("div",{className:"w-full h-[310px] -my-2",onMouseMove:le=>le.stopPropagation(),children:l(co,{fields:Pe,link:"https://vertexnodes.top",badge:"VT",footer:"vertexnodes.top",serial:re,markPath:vo,markViewBox:yo,autoSpin:!0,spinSpeed:28,defaultAngle:16,background:"transparent",cardColor:ye.cardColor,groundColor:ye.groundColor,inkColor:ye.inkColor,badgeTextColor:ye.badgeTextColor,lineColor:ye.lineColor,colors:ye.colors,style:{width:"100%",height:"100%"},ariaLabel:`Vertex ${t} Pass`})}),n>0?b("div",{className:"mt-1 w-full px-5 py-3 rounded-2xl bg-black/45 border border-white/10 flex flex-col items-center",children:[b("div",{className:"flex items-baseline gap-1.5",children:[l("span",{className:"text-sm font-bold text-slate-300",children:"+"}),l("span",{className:"text-4xl font-black tracking-tight tabular-nums",style:{color:Z?"#FEF08A":E.text},children:l(Ot,{value:ae})}),l("span",{className:"text-xs font-extrabold uppercase tracking-widest text-amber-300 ml-1",children:"BOLTs"})]}),(a>1||i>0)&&b("div",{className:"text-[11px] font-bold text-cyan-200 mt-1",children:["Base ",Math.round(s).toLocaleString()," +"," ",Math.round(i>0?i:n-s).toLocaleString()," ","(",a,"× Boost)"]})]}):l("div",{className:"mt-1 text-xl font-black text-white",children:t}),c&&b("div",{className:"mt-3 w-full rounded-xl bg-cyan-500/12 border border-cyan-400/35 px-3.5 py-2.5 flex items-start gap-2.5 text-left",children:[l(eo,{className:"w-4 h-4 text-cyan-300 shrink-0 mt-0.5"}),l("p",{className:"text-[11px] leading-relaxed font-medium text-cyan-100",children:c})]}),f&&b("div",{className:"mt-2.5 w-full rounded-xl bg-amber-500/15 border border-amber-400/40 px-3.5 py-2 flex items-center justify-center gap-2",children:[l(xt,{className:"w-4 h-4 text-amber-300 shrink-0"}),b("span",{className:"text-[11px] font-extrabold text-amber-100",children:["Unlocked Badge: ",f.label]})]}),l("button",{type:"button",onClick:()=>S(!1),className:"mt-5 w-full py-3 px-4 rounded-xl text-sm font-extrabold text-slate-950 transition active:scale-[0.98] cursor-pointer shadow-[0_10px_28px_rgba(0,0,0,0.45)] hover:brightness-105",style:{background:Z?"linear-gradient(135deg, #FDE047, #F59E0B, #F43F5E)":J?`linear-gradient(135deg, #FFFFFF, ${E.color})`:"linear-gradient(135deg, #F1F5F9, #94A3B8)"},children:M?"Close Preview":"Collect & Continue"})]})]})})}const de=Math.max(310,Math.min(700,Se)),ue=Math.max(310,Math.min(670,Se));return b(ze.div,{ref:_e,initial:q?{opacity:0}:{opacity:0,y:X?72:28,scale:X?.76:.9,rotateY:J&&d?-90:0},animate:{opacity:1,y:0,scale:1,rotateY:0},exit:{opacity:0,y:16,scale:.95},transition:{type:"spring",stiffness:250,damping:22,mass:.88},style:{perspective:"1200px"},className:"relative w-full max-w-[720px] mx-auto flex flex-col items-center",children:[l("div",{"aria-hidden":"true",className:"pointer-events-none absolute -inset-12 rounded-full blur-3xl opacity-45",style:{background:`radial-gradient(circle, ${E.glow} 0%, transparent 66%)`}}),l("div",{className:"relative z-10 mb-3 flex items-center justify-center",children:b("div",{className:"inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.18em] border bg-[#080c16]/85 backdrop-blur-md",style:{color:E.text,borderColor:E.border,boxShadow:`0 8px 24px -6px rgba(0,0,0,0.7), 0 0 20px ${E.glow}`},children:[l(Xo,{className:"w-3.5 h-3.5 shrink-0"}),l("span",{children:wo(e)}),l("span",{className:"opacity-40",children:"·"}),l("span",{className:"text-[10px] font-mono tracking-wider text-slate-200",children:u}),M&&b(ft,{children:[l("span",{className:"opacity-40",children:"·"}),l("span",{className:"text-[10px] font-bold text-amber-300",children:"PREVIEW"})]})]})}),b("div",{className:"relative z-10 w-full flex flex-col items-center",children:[o==="vps_voucher"&&b("div",{className:"w-full flex flex-col items-center",children:[l("div",{className:"drop-shadow-[0_28px_56px_rgba(0,0,0,0.75)]",children:l(Hr,{name:`-${$e}% OFF VPS`,presenter:"VERTEX CLOUD PRESENTS",event:"VPS DISCOUNT VOUCHER",venue:`CODE: ${ke}`,dates:`VALID ${A} DAYS`,stubText:"VOUCHER",watermark:`-${$e}%`,width:de,texture:$.texture,gradient:$.gradient,layout:$.layout,tilt:{maxTilt:10,scale:1.025,glare:.18}})}),b("div",{className:"mt-5 w-full max-w-[540px] rounded-2xl border border-white/12 bg-[#0a0e18]/92 backdrop-blur-xl p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] space-y-3",children:[b("div",{className:"flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5",children:[l("button",{type:"button",onClick:je,className:"flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.06] hover:bg-white/[0.12] px-4 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:O?b(ft,{children:[l(Yo,{className:"w-4 h-4 text-emerald-300 shrink-0"}),b("span",{children:["Copied ",ke]})]}):b(ft,{children:[l(Go,{className:"w-4 h-4 text-cyan-300 shrink-0"}),l("span",{children:"Copy Code:"}),l("span",{className:"font-mono text-cyan-200",children:ke})]})}),l("button",{type:"button",onClick:()=>S(!1),className:"rounded-xl px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 transition cursor-pointer hover:brightness-105 active:scale-[0.98]",style:{background:`linear-gradient(135deg, #FFFFFF, ${E.color})`},children:"Save & Continue"})]}),(c||f)&&b("div",{className:"pt-2.5 border-t border-white/10 space-y-1.5 text-xs",children:[c&&l("p",{className:"text-cyan-100 font-medium text-center",children:c}),f&&b("div",{className:"flex items-center justify-center gap-1.5 font-bold text-amber-200",children:[l(xt,{className:"w-4 h-4 text-amber-300 shrink-0"}),b("span",{children:["Unlocked Badge: ",f.label]})]})]})]})]}),o==="wheel_recharge"&&b("div",{className:"w-full max-w-[470px] flex flex-col items-center",children:[l("div",{className:"w-full rounded-3xl overflow-hidden border bg-[#0b0f1b]",style:{borderColor:"rgba(244, 63, 94, 0.38)",boxShadow:"0 26px 64px -12px rgba(0,0,0,0.85), 0 0 42px rgba(244,63,94,0.22)"},children:l(Xr,{label:"Hold to Burn Cooldown",holdMs:1200,burnMs:2050,background:"#0c101c",afterBackground:"#070a13",glow:"#f43f5e",colors:["#3b0764","#be123c","#f59e0b","#fef3c7"],onConfirm:Oe,style:{width:"100%",minHeight:310},after:b("div",{className:"flex flex-col items-center justify-center text-center px-7 py-7",children:[l("div",{className:"w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mb-3",children:l(to,{className:"w-6 h-6 text-emerald-300"})}),l("div",{className:"text-xl font-black text-white",children:"Cooldown Incinerated"}),l("p",{className:"text-xs text-slate-200 mt-1.5 max-w-xs leading-relaxed",children:M?"Preview complete — in live mode this immediately resets your Daily Wheel timer.":"Your Daily Wheel timer has been wiped clean. Spin again right now."}),l("button",{type:"button",onClick:()=>S(!0),className:"mt-5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-7 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg hover:brightness-105 active:scale-[0.98] transition cursor-pointer",children:"Spin Again Now"})]}),children:b("div",{className:"flex flex-col items-center text-center px-4 pt-2",children:[l("div",{className:"w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-rose-300 mb-3",children:l(to,{className:"w-6 h-6"})}),l("h3",{className:"text-2xl font-black text-white tracking-tight",children:"Wheel Recharge Token"}),l("p",{className:"text-xs text-slate-300 mt-1.5 max-w-[300px] leading-relaxed",children:"Press and hold below to burn away your active wheel cooldown immediately, or store it in your Loot Bag."})]})})}),(!G||c||f)&&b("div",{className:"mt-4 w-full rounded-2xl border border-white/10 bg-[#0a0e18]/90 backdrop-blur-xl px-4 py-3 shadow-[0_16px_40px_rgba(0,0,0,0.65)] space-y-2 text-center",children:[!G&&l("button",{type:"button",onClick:()=>S(!1),className:"w-full py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-bold text-slate-200 hover:text-white transition cursor-pointer",children:"Save to Loot Bag for Later"}),c&&l("p",{className:"text-xs text-cyan-100 font-medium",children:c}),f&&b("div",{className:"flex items-center justify-center gap-1.5 text-xs font-bold text-amber-200 pt-0.5",children:[l(xt,{className:"w-4 h-4 text-amber-300 shrink-0"}),b("span",{children:["Unlocked Badge: ",f.label]})]})]})]}),o==="vps_nano_pass"&&b("div",{className:"w-full flex flex-col items-center",children:[l(bo,{presenter:"VERTEX CLOUD PRESENTS",event:"FREE 1-MONTH SERVER PASS",title:"FREE VPS NANO",footerLeft:"13GB RAM · 3 vCPU · 100GB NVMe",footerRight:"0 BOLTs",stubLabel:"TEAR TO DEPLOY",stubHint:"DRAG STUB",watermark:"NANO",width:ue,theme:L,onTear:k,ariaLabel:"Tear off the right ticket stub to launch your Free VPS Nano"}),b("div",{className:"mt-5 w-full max-w-[540px] rounded-2xl border border-white/12 bg-[#0a0e18]/92 backdrop-blur-xl px-4 py-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] space-y-2.5",children:[b("div",{className:"flex flex-col sm:flex-row items-center justify-between gap-3",children:[b("p",{className:"text-xs text-amber-100/90 font-medium text-center sm:text-left",children:["Drag the perforated right stub to launch the Deploy Wizard locked to ",l("strong",{className:"text-white",children:"VPS Nano (0 BOLTs)"}),"."]}),l("button",{type:"button",onClick:()=>S(!1),className:"shrink-0 rounded-xl border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-4 py-2 text-xs font-bold text-white transition cursor-pointer",children:"Keep in Loot Bag"})]}),(c||f)&&b("div",{className:"pt-2 border-t border-white/10 space-y-1 text-xs text-center",children:[c&&l("p",{className:"text-cyan-100 font-medium",children:c}),f&&b("div",{className:"flex items-center justify-center gap-1.5 font-bold text-amber-200",children:[l(xt,{className:"w-4 h-4 text-amber-300 shrink-0"}),b("span",{children:["Unlocked Badge: ",f.label]})]})]})]})]}),o==="vps_days"&&l("div",{className:"w-full flex flex-col items-center",children:C?b("div",{className:"w-full max-w-[420px] rounded-3xl border border-emerald-400/40 bg-[#0b121e]/95 p-7 text-center shadow-[0_26px_64px_rgba(0,0,0,0.85)]",children:[l(Zo,{className:"w-12 h-12 text-emerald-300 mx-auto mb-3"}),b("div",{className:"text-xl font-black text-white",children:["+",xe," Free VPS Days Applied"]}),l("p",{className:"text-xs text-slate-200 mt-1.5 leading-relaxed",children:M?"Preview complete — in live mode your selected server expiry is extended immediately.":"Your server expiration & activity timers have been extended."}),l("button",{type:"button",onClick:()=>S(!1),className:"mt-5 w-full rounded-xl bg-emerald-400 hover:bg-emerald-300 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 transition cursor-pointer",children:"Done"})]}):b(ft,{children:[l(bo,{presenter:"VERTEX CLOUD PRESENTS",event:"SERVER EXPIRY EXTENSION",title:`+${xe} VPS DAYS`,footerLeft:"EXTENDS EXPIRY & ACTIVITY",footerRight:re,stubLabel:!M&&B.length===0?"LOOT BAG":"TEAR TO APPLY",stubHint:"DRAG STUB",watermark:`+${xe}D`,width:ue,theme:oe,disabled:!M&&B.length===0,onTear:Ue,ariaLabel:`Tear off the right ticket stub to apply +${xe} free VPS days`}),b("div",{className:"mt-5 w-full max-w-[560px] rounded-2xl border border-white/12 bg-[#0a0e18]/92 backdrop-blur-xl p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] space-y-2.5",children:[b("div",{className:"flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5",children:[b("div",{className:"flex-1 flex items-center gap-2.5 rounded-xl bg-black/55 border border-white/12 px-3 py-2",children:[l(Ko,{className:"w-4 h-4 text-cyan-300 shrink-0"}),B.length>0?l("select",{value:K,onChange:ee=>U(Number(ee.target.value)),"aria-label":"Target Server",className:"w-full bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer",children:B.map(ee=>l("option",{value:ee.id,className:"bg-neutral-900 text-white",children:ee.name},ee.id))}):l("span",{className:"text-xs text-slate-300 truncate",children:M?"Preview Target: vps-demo-01":"No active VPS — stored safely in Loot Bag"})]}),l("button",{type:"button",onClick:()=>S(!1),className:"shrink-0 rounded-xl border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-4 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:"Save to Loot Bag"})]}),(c||f)&&b("div",{className:"pt-2 border-t border-white/10 space-y-1 text-xs text-center",children:[c&&l("p",{className:"text-cyan-100 font-medium",children:c}),f&&b("div",{className:"flex items-center justify-center gap-1.5 font-bold text-amber-200",children:[l(xt,{className:"w-4 h-4 text-amber-300 shrink-0"}),b("span",{children:["Unlocked Badge: ",f.label]})]})]})]})]})}),d&&z==="spinpass"&&b("div",{className:"w-full flex flex-col items-center",children:[l("div",{className:"w-full max-w-[460px] h-[500px] -my-3",children:l(co,{fields:Pe,link:"https://vertexnodes.top",badge:"VT",footer:"vertexnodes.top",serial:re,markPath:vo,markViewBox:yo,autoSpin:!0,spinSpeed:28,defaultAngle:16,background:"transparent",cardColor:ye.cardColor,groundColor:ye.groundColor,inkColor:ye.inkColor,badgeTextColor:ye.badgeTextColor,lineColor:ye.lineColor,colors:ye.colors,style:{width:"100%",height:"100%"},ariaLabel:`Vertex ${t} Pass`})}),b("div",{className:"w-full max-w-[480px] rounded-2xl border border-white/12 bg-[#0a0e18]/92 backdrop-blur-xl p-4 shadow-[0_22px_54px_rgba(0,0,0,0.78)] space-y-3",children:[b("div",{className:"flex flex-col sm:flex-row items-center justify-between gap-3",children:[l("div",{className:"flex items-center gap-2.5",children:n>0?b(ft,{children:[l(Qo,{className:"w-6 h-6 text-amber-400 shrink-0"}),b("div",{children:[b("div",{className:"flex items-baseline gap-1.5",children:[b("span",{className:"text-2xl sm:text-3xl font-black tabular-nums leading-none",style:{color:Z?"#FEF08A":E.text},children:["+",l(Ot,{value:ae})]}),l("span",{className:"text-xs font-extrabold uppercase tracking-wider text-amber-300",children:"BOLTs"})]}),i>0&&b("div",{className:"text-[11px] font-semibold text-cyan-200 mt-0.5",children:["Includes +",Math.round(i).toLocaleString()," Booster Bonus (",a,"×)"]})]})]}):l("div",{className:"text-lg font-black text-white",children:t})}),l("button",{type:"button",onClick:()=>S(!1),className:"w-full sm:w-auto rounded-xl px-7 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg hover:brightness-105 active:scale-[0.98] transition cursor-pointer",style:{background:Z?"linear-gradient(135deg, #FDE047, #F59E0B, #F43F5E)":`linear-gradient(135deg, #FFFFFF, ${E.color})`},children:M?"Close Preview":"Collect & Continue"})]}),(c||f)&&b("div",{className:"pt-2.5 border-t border-white/10 space-y-1.5 text-xs",children:[c&&b("div",{className:"flex items-start gap-2 text-cyan-100 font-medium",children:[l(eo,{className:"w-4 h-4 text-cyan-300 shrink-0 mt-0.5"}),l("span",{children:c})]}),f&&b("div",{className:"flex items-center gap-2 font-bold text-amber-200",children:[l(xt,{className:"w-4 h-4 text-amber-300 shrink-0"}),b("span",{children:["Unlocked Badge: ",f.label]})]})]})]})]})]})]})};export{yn as R,bn as a,vn as b,xn as c,wo as f,Yr as g,Lt as s};
