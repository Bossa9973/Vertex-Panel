var Ro=Object.defineProperty;var Mo=(e,t,o)=>t in e?Ro(e,t,{enumerable:!0,configurable:!0,writable:!0,value:o}):e[t]=o;var N=(e,t,o)=>(Mo(e,typeof t!="symbol"?t+"":t,o),o);import{r as x,D as g,E as z,O as _t,j as pe,dd as Et,am as ko,bP as To,bQ as Ao,de as jt,ao as Eo,bV as $o,d7 as Vo,df as Bo}from"./vendor-react-223a9507.js";import{R as ho,d as Uo}from"./main-02891aed.js";import{a as Ze,A as zo,u as Fo,b as Yt,c as $t,d as Ct}from"./vendor-ui-heavy-77d168cc.js";const Gt="vertex_rewards_sfx_muted";class No{constructor(){N(this,"ctx",null);N(this,"muted",!1);try{this.muted=typeof window<"u"&&window.localStorage.getItem(Gt)==="true"}catch{this.muted=!1}}isMuted(){return this.muted}setMuted(t){this.muted=t;try{typeof window<"u"&&window.localStorage.setItem(Gt,String(t))}catch{}}toggleMute(){const t=!this.muted;return this.setMuted(t),t}ensureContext(){if(this.muted||typeof window>"u")return null;const t=window.AudioContext||window.webkitAudioContext;return t?(this.ctx||(this.ctx=new t),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}vibrate(t=20){try{typeof navigator<"u"&&typeof navigator.vibrate=="function"&&navigator.vibrate(t)}catch{}}playTick(t=.5){const o=this.ensureContext();if(!o)return;const i=o.currentTime,s=o.createOscillator(),a=o.createGain(),r=620+Math.min(1,Math.max(0,t))*520;s.type="triangle",s.frequency.setValueAtTime(r,i),s.frequency.exponentialRampToValueAtTime(220,i+.032),a.gain.setValueAtTime(.08,i),a.gain.exponentialRampToValueAtTime(1e-4,i+.04),s.connect(a),a.connect(o.destination),s.start(i),s.stop(i+.045)}playSpinWhoosh(){const t=this.ensureContext();if(!t)return;const o=t.currentTime,i=t.createOscillator(),s=t.createGain(),a=t.createBiquadFilter();i.type="sawtooth",i.frequency.setValueAtTime(140,o),i.frequency.exponentialRampToValueAtTime(520,o+.32),i.frequency.exponentialRampToValueAtTime(180,o+.65),a.type="lowpass",a.frequency.setValueAtTime(300,o),a.frequency.exponentialRampToValueAtTime(1800,o+.3),a.frequency.exponentialRampToValueAtTime(400,o+.65),s.gain.setValueAtTime(.001,o),s.gain.linearRampToValueAtTime(.06,o+.14),s.gain.exponentialRampToValueAtTime(1e-4,o+.68),i.connect(a),a.connect(s),s.connect(t.destination),i.start(o),i.stop(o+.7)}playNearMiss(){const t=this.ensureContext();if(!t)return;const o=t.currentTime,i=t.createOscillator(),s=t.createGain();i.type="sine",i.frequency.setValueAtTime(310,o),i.frequency.exponentialRampToValueAtTime(195,o+.18),s.gain.setValueAtTime(.06,o),s.gain.exponentialRampToValueAtTime(1e-4,o+.2),i.connect(s),s.connect(t.destination),i.start(o),i.stop(o+.22)}playVaultRattle(t){const o=this.ensureContext();if(!o)return;const i=o.currentTime,s=o.createOscillator(),a=o.createGain();s.type="square";const r=95+t*240;s.frequency.setValueAtTime(r,i),s.frequency.exponentialRampToValueAtTime(r*1.45,i+.05),a.gain.setValueAtTime(.02+t*.035,i),a.gain.exponentialRampToValueAtTime(1e-4,i+.07),s.connect(a),a.connect(o.destination),s.start(i),s.stop(i+.08)}playVaultBurst(t){const o=this.ensureContext();if(!o)return;const i=o.currentTime,s=t==="legendary"||t==="mythic"||t==="epic",a=o.createOscillator(),r=o.createGain();a.type="sine",a.frequency.setValueAtTime(s?180:140,i),a.frequency.exponentialRampToValueAtTime(38,i+(s?.55:.28)),r.gain.setValueAtTime(s?.22:.12,i),r.gain.exponentialRampToValueAtTime(1e-4,i+(s?.6:.3)),a.connect(r),r.connect(o.destination),a.start(i),a.stop(i+.62);const c=o.createOscillator(),_=o.createGain();c.type="triangle",c.frequency.setValueAtTime(520,i),c.frequency.exponentialRampToValueAtTime(s?2100:1200,i+.35),_.gain.setValueAtTime(.05,i),_.gain.exponentialRampToValueAtTime(1e-4,i+.38),c.connect(_),_.connect(o.destination),c.start(i),c.stop(i+.4)}playWinFanfare(t){const o=this.ensureContext();if(!o)return;const i=o.currentTime,s={common:[440,554.37],uncommon:[440,554.37,659.25],rare:[523.25,659.25,783.99,1046.5],epic:[440,554.37,659.25,880,1108.73],legendary:[392,493.88,587.33,783.99,987.77,1174.66],mythic:[261.63,329.63,392,523.25,659.25,783.99,1046.5,1318.51]},a=s[t]||s.common,r=t==="mythic"?.065:t==="legendary"?.075:.06;a.forEach((c,_)=>{const u=o.createOscillator(),m=o.createGain(),v=i+_*r;u.type=t==="mythic"||t==="legendary"?"triangle":"sine",u.frequency.setValueAtTime(c,v),m.gain.setValueAtTime(.001,v),m.gain.linearRampToValueAtTime(t==="mythic"?.11:.08,v+.025),m.gain.exponentialRampToValueAtTime(1e-4,v+(t==="mythic"?.95:.52)),u.connect(m),m.connect(o.destination),u.start(v),u.stop(v+1)}),t==="mythic"?this.vibrate([40,30,60,30,100]):(t==="legendary"||t==="epic")&&this.vibrate([30,20,45])}}const Vt=new No,Po={common:["#94A3B8","#CBD5E1","#E2E8F0"],uncommon:["#10B981","#34D399","#A7F3D0","#E2E8F0"],rare:["#22D3EE","#38BDF8","#A5F3FC","#8B5CF6"],epic:["#A855F7","#C084FC","#22D3EE","#F0ABFC","#FFFFFF"],legendary:["#F59E0B","#FBBF24","#FDE68A","#FFFFFF","#FB923C"],mythic:["#F43F5E","#FBBF24","#FDE047","#22D3EE","#A855F7","#FFFFFF"]},Gn=({active:e,rarity:t,triggerKey:o})=>{const i=x.useRef(null),s=ho[t],a=t==="legendary"||t==="mythic",r=t==="mythic";return x.useEffect(()=>{if(!e||typeof window<"u"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;const _=i.current;if(!_)return;const u=_.getContext("2d");if(!u)return;let m=0;const v=()=>{_.width=window.innerWidth*Math.min(window.devicePixelRatio||1,2),_.height=window.innerHeight*Math.min(window.devicePixelRatio||1,2),u.setTransform(Math.min(window.devicePixelRatio||1,2),0,0,Math.min(window.devicePixelRatio||1,2),0,0)};v(),window.addEventListener("resize",v);const B=window.innerWidth,E=window.innerHeight,V=Po[t],W=[],D=r?200:a?135:t==="epic"?88:t==="rare"?44:t==="uncommon"?28:18,H=t==="epic"||a,R=(Q,le,ue,L=1)=>{for(let I=0;I<ue;I++){const q=Math.random()*Math.PI*2,G=(2.6+Math.random()*(a?11.5:8.5))*L,de=Math.random(),h=H&&de<=.52;W.push({x:Q,y:le,vx:Math.cos(q)*G,vy:Math.sin(q)*G-(a?4.8:2.2),size:h?6+Math.random()*7:2.6+Math.random()*3.8,color:V[Math.floor(Math.random()*V.length)],alpha:1,decay:(H?.006:.011)+Math.random()*.008,rotation:Math.random()*Math.PI*2,vRot:(Math.random()-.5)*.25,tilt:Math.random()*Math.PI*2,vTilt:.08+Math.random()*.14,shape:h?"ribbon":"spark",gravity:h?.2:.12})}};R(B/2,E*.45,D,r?1.25:1);let $=null;(t==="epic"||a)&&($=window.setTimeout(()=>{R(B*.12,E*.8,Math.floor(D*.45),1.35),R(B*.88,E*.8,Math.floor(D*.45),1.35)},220));const X=performance.now(),j=Q=>{u.clearRect(0,0,B,E);const le=Q-X;if(le<700){const L=le/700,I=20+Math.pow(L,.6)*Math.max(B,E)*(a?.52:.32);u.save(),u.beginPath(),u.arc(B/2,E*.45,I,0,Math.PI*2),u.strokeStyle=s.color,u.globalAlpha=(1-L)*(a?.65:.35),u.lineWidth=(1-L)*(r?18:10),u.stroke(),u.restore()}let ue=0;for(const L of W)if(!(L.alpha<=.01)){if(ue++,L.vx*=.985,L.vy+=L.gravity,L.x+=L.vx,L.y+=L.vy,L.rotation+=L.vRot,L.tilt+=L.vTilt,L.alpha-=L.decay,u.save(),u.globalAlpha=Math.max(0,L.alpha),u.translate(L.x,L.y),u.rotate(L.rotation),u.fillStyle=L.color,L.shape==="ribbon"){const I=Math.cos(L.tilt);u.fillRect(-L.size/2,-L.size*.45*I/2,L.size,Math.max(1.5,Math.abs(L.size*.45*I)))}else u.shadowBlur=a?12:6,u.shadowColor=L.color,u.beginPath(),u.arc(0,0,L.size*.55,0,Math.PI*2),u.fill();u.restore()}(ue>0||le<750)&&(m=requestAnimationFrame(j))};return m=requestAnimationFrame(j),()=>{cancelAnimationFrame(m),$&&window.clearTimeout($),window.removeEventListener("resize",v)}},[e,t,o,a,r,s.color]),g(zo,{children:e&&z(Ze.div,{className:"pointer-events-none fixed inset-0 z-[90] overflow-hidden",initial:{opacity:0},animate:{opacity:1},exit:{opacity:0},transition:{duration:.25},children:[(t==="epic"||a)&&g(Ze.div,{className:"absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 w-[140vmax] h-[140vmax] rounded-full",style:{background:r?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.22) 0deg 9deg, transparent 9deg 22deg, rgba(244,63,94,0.18) 22deg 28deg, transparent 28deg 45deg)":t==="legendary"?"repeating-conic-gradient(from 0deg, rgba(251,191,36,0.18) 0deg 10deg, transparent 10deg 30deg)":"repeating-conic-gradient(from 0deg, rgba(168,85,247,0.14) 0deg 10deg, transparent 10deg 36deg)",maskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)",WebkitMaskImage:"radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)"},initial:{rotate:0,scale:.4,opacity:0},animate:{rotate:r?90:45,scale:1.05,opacity:[0,.9,.55]},transition:{duration:4.5,ease:"easeOut"}}),g(Ze.div,{className:"absolute inset-0",style:{background:r?"radial-gradient(circle at 50% 45%, rgba(255,255,255,0.85), rgba(251,191,36,0.35) 35%, transparent 72%)":`radial-gradient(circle at 50% 45%, ${s.glow}, transparent 68%)`},initial:{opacity:a?.95:.45},animate:{opacity:0},transition:{duration:a?.65:.35,ease:"easeOut"}}),g("canvas",{ref:i,className:"w-full h-full"})]},`burst-${o}`)})},Lo="M466.0 847.5C468.2 847.2 470.5 846.7 472.5 845.8C484.4 840.0 495.5 832.8 507.5 827.3C512.6 825.0 518.1 823.6 523.5 822.3C528.1 821.3 532.8 820.6 537.5 820.3C543.5 820.0 549.5 820.2 555.5 820.7C566.2 821.5 576.8 823.3 587.5 824.3C594.5 825.0 601.5 825.6 608.5 825.6C637.2 825.9 665.8 824.9 694.5 825.3C699.9 825.4 705.2 826.3 710.5 827.3C719.2 829.0 727.7 832.0 736.5 833.3C743.4 834.3 750.5 834.3 757.5 834.3C760.5 834.2 763.5 833.6 766.5 833.0C789.2 828.2 811.9 823.2 834.5 818.0C837.1 817.4 839.6 816.5 842.0 815.5C844.9 814.3 847.9 813.1 850.5 811.3C853.8 808.9 857.0 806.2 859.5 803.0C861.2 800.8 862.1 798.0 862.5 795.3C862.9 792.2 862.3 788.9 861.3 785.9C858.6 778.4 853.3 772.1 849.0 765.5C845.0 759.3 840.3 753.4 837.3 746.7C835.3 742.2 834.0 737.4 833.0 732.5C831.9 727.0 831.5 721.4 831.3 715.8C831.0 708.0 831.8 700.2 831.8 692.5C831.8 686.2 831.5 679.9 830.5 673.7C829.5 667.9 827.9 662.2 825.7 656.8C823.8 652.0 821.2 647.5 818.2 643.3C815.0 638.9 811.3 634.9 807.3 631.3C798.6 623.4 788.1 617.6 777.6 612.4C767.7 607.5 757.3 603.5 747.0 599.6C739.0 596.6 730.9 593.8 723.2 590.2C719.8 588.6 716.5 586.9 713.6 584.6C711.5 582.9 709.4 580.9 708.3 578.5C707.4 576.6 707.2 574.3 707.6 572.2C708.0 569.9 709.1 567.7 710.5 565.9C712.3 563.6 714.7 561.8 717.2 560.4C720.6 558.5 724.4 557.4 728.2 556.8C732.6 556.1 737.2 556.2 741.7 556.7C746.6 557.3 751.4 558.6 756.1 560.2C761.8 562.2 767.2 564.8 772.7 567.3C776.6 569.1 780.6 571.1 784.8 572.0C787.3 572.5 790.0 572.6 792.5 572.0C794.9 571.4 797.1 570.0 798.8 568.2C800.7 566.2 802.0 563.6 802.7 560.9C803.5 557.7 803.4 554.3 802.7 551.0C801.9 547.3 800.3 543.8 798.2 540.6C795.3 536.3 791.6 532.6 787.5 529.4C782.4 525.5 776.7 522.4 770.8 520.0C763.9 517.2 756.6 515.4 749.2 514.4C741.0 513.3 732.6 513.3 724.4 514.2C715.8 515.2 707.3 517.3 699.3 520.6C691.4 523.9 683.9 528.4 677.4 534.0C671.4 539.2 666.3 545.6 662.8 552.7C659.8 558.8 658.2 565.6 657.8 572.4C657.5 578.3 658.3 584.3 660.3 589.9C662.3 595.4 665.6 600.4 669.6 604.6C674.5 609.7 680.4 613.8 686.6 617.2C693.2 620.8 700.2 623.6 707.3 626.0C716.9 629.2 726.8 631.6 736.4 634.7C742.6 636.7 748.8 638.8 754.6 641.9C758.0 643.7 761.3 645.8 764.0 648.6C766.0 650.7 767.6 653.3 768.4 656.1C769.2 658.8 769.2 661.8 768.5 664.5C767.7 667.4 766.0 670.0 763.8 672.0C761.0 674.6 757.5 676.2 753.9 677.2C749.5 678.4 744.8 678.6 740.2 678.3C734.3 677.9 728.5 676.6 722.9 674.8C715.8 672.5 709.0 669.3 702.4 665.8C698.0 663.5 693.6 661.0 688.9 659.4C686.4 658.6 683.7 658.0 681.1 658.4C678.6 658.8 676.2 660.0 674.4 661.8C672.3 663.9 670.9 666.6 670.1 669.4C669.1 672.9 669.0 676.6 669.4 680.2C669.9 684.4 671.2 688.5 673.2 692.2C675.8 697.0 679.5 701.1 683.6 704.6C689.5 709.6 696.4 713.3 703.6 716.1C711.6 719.2 720.0 721.1 728.5 722.0C737.9 723.0 747.5 722.7 756.8 721.0C764.3 719.6 771.6 717.3 778.3 713.6C784.5 710.3 790.1 705.8 794.6 700.4C798.4 695.8 801.4 690.5 803.3 684.8C804.9 679.9 805.6 674.7 805.6 669.6C805.6 666.5 805.4 663.4 805.8 660.3C806.0 658.8 806.4 657.2 807.4 656.1C808.1 655.3 809.1 654.8 810.2 654.8C811.3 654.9 812.3 655.6 813.1 656.4C814.8 658.3 815.7 660.8 816.4 663.2C817.5 667.2 817.9 671.4 818.0 675.5C818.1 680.8 817.4 686.1 816.2 691.3C814.7 697.6 812.4 703.7 809.6 709.6C806.6 715.8 803.0 721.8 799.1 727.5C794.5 734.2 789.4 740.6 783.6 746.4C777.3 752.7 770.3 758.3 762.8 763.1C755.1 768.0 746.7 771.9 738.0 774.8C728.5 778.0 718.6 779.9 708.6 780.8C698.4 781.7 688.1 781.5 677.9 780.4C670.0 779.6 662.2 778.1 654.6 776.0C650.3 774.8 646.0 773.4 641.8 771.7C637.7 770.0 633.6 768.0 630.1 765.2C627.7 763.3 625.6 760.9 624.4 758.1C623.5 756.1 623.2 753.9 623.1 751.7C622.9 747.8 623.4 743.9 623.5 740.0C623.6 735.4 623.1 730.7 621.6 726.4C620.6 723.5 619.0 720.7 616.9 718.5C615.1 716.7 612.7 715.4 610.2 714.9C607.6 714.4 604.8 714.8 602.3 715.7C599.3 716.8 596.6 718.6 594.2 720.7C590.8 723.6 588.0 727.2 585.4 730.9C582.4 735.2 579.8 739.8 576.8 744.1C575.2 746.3 573.4 748.5 571.2 750.1C569.6 751.2 567.7 752.0 565.8 752.0C563.8 752.1 561.8 751.3 560.2 750.1C558.1 748.5 556.6 746.2 555.5 743.8C553.8 740.1 553.0 736.0 552.5 732.0C551.8 726.3 551.8 720.5 551.8 714.8C551.7 654.4 551.9 594.0 551.6 533.6C551.6 504.1 551.6 474.6 551.5 445.1C551.5 423.4 551.6 401.7 551.0 380.0C550.8 372.0 550.4 364.0 549.4 356.1C548.7 350.6 547.6 345.0 545.7 339.8C544.4 336.1 542.6 332.5 540.2 329.4C537.9 326.4 535.0 323.8 531.8 321.7C528.0 319.2 523.8 317.4 519.4 316.2C514.0 314.6 508.4 313.9 502.8 313.6C496.0 313.3 489.1 313.8 482.4 315.0C474.9 316.4 467.5 318.6 460.5 321.9C454.3 324.8 448.3 328.5 443.4 333.3C439.2 337.4 435.8 342.3 433.6 347.7C431.4 353.0 430.6 358.8 430.2 364.5C429.7 372.5 430.0 380.6 430.0 388.6C429.8 458.4 430.2 528.1 429.9 597.9C429.8 628.7 429.5 659.5 429.1 690.3C428.9 703.5 428.6 716.7 427.4 729.9C426.8 736.6 425.9 743.4 424.3 750.0C423.1 754.9 421.4 759.8 418.8 764.1C416.6 767.8 413.6 771.0 410.2 773.6C405.4 777.3 399.9 779.8 394.3 782.0C385.7 785.4 376.6 787.9 368.1 791.6C361.3 794.6 354.6 798.3 349.4 803.6C346.7 806.4 344.4 809.6 343.1 813.2C342.0 816.3 341.6 819.6 342.0 822.8C342.4 826.3 343.7 829.6 345.8 832.3C348.5 835.8 352.3 838.3 356.3 840.1C362.6 843.0 369.4 844.4 376.2 845.3C384.1 846.4 392.0 846.8 400.0 847.1C422.0 847.8 444.0 847.9 466.0 847.5Z",Io="337 309 532 544",Bt={M:{ecc:[0,10,16,26,18,24,16,18,22,22],blocks:[0,1,1,1,2,2,4,4,4,5],bits:0},L:{ecc:[0,7,10,15,20,26,18,20,24,30],blocks:[0,1,1,1,1,1,2,2,2,2],bits:1}};function zt(e,t){let o=0;for(let i=7;i>=0;i--)o=o<<1^(o>>>7)*285,o^=(t>>>i&1)*e;return o&255}function Oo(e){const t=new Array(e).fill(0);t[e-1]=1;let o=1;for(let i=0;i<e;i++){for(let s=0;s<t.length;s++)t[s]=zt(t[s],o),s+1<t.length&&(t[s]^=t[s+1]);o=zt(o,2)}return t}function Do(e,t){const o=new Array(t.length).fill(0);for(const i of e){const s=i^o.shift();o.push(0),t.forEach((a,r)=>o[r]^=zt(a,s))}return o}function Kt(e){let t=(16*e+128)*e+64;if(e>=2){const o=Math.floor(e/7)+2;t-=(25*o-10)*o-55,e>=7&&(t-=36)}return t}function Wo(e){let t=Array.from(new TextEncoder().encode(e)),o=0,i="M";const s=(h,w)=>12+8*t.length<=(Math.floor(Kt(h)/8)-Bt[w].ecc[h]*Bt[w].blocks[h])*8;for(const h of["M","L"]){for(let w=1;w<=6&&!o;w++)s(w,h)&&(o=w,i=h);if(o)break}if(!o)for(o=6,i="L";!s(6,"L");)t=t.slice(0,-1);const a=Bt[i],r=o*4+17,c=Math.floor(Kt(o)/8),_=c-a.ecc[o]*a.blocks[o],u=[],m=(h,w)=>{for(let M=w-1;M>=0;M--)u.push(h>>>M&1)};m(4,4),m(t.length,8),t.forEach(h=>m(h,8)),m(0,Math.min(4,_*8-u.length)),m(0,(8-u.length%8)%8);for(let h=236;u.length<_*8;h^=253)m(h,8);const v=[];for(let h=0;h<u.length;h+=8)v.push(u.slice(h,h+8).reduce((w,M)=>w<<1|M,0));const B=a.blocks[o],E=a.ecc[o],V=B-c%B,W=Math.floor(c/B),D=Oo(E),H=[];for(let h=0,w=0;h<B;h++){const M=v.slice(w,w+W-E+(h<V?0:1));w+=M.length;const se=Do(M,D);h<V&&M.push(0),H.push(M.concat(se))}const R=[];for(let h=0;h<H[0].length;h++)H.forEach((w,M)=>(h!==W-E||M>=V)&&R.push(w[h]));const $=Array.from({length:r},()=>new Array(r).fill(!1)),X=Array.from({length:r},()=>new Array(r).fill(!1)),j=(h,w,M)=>{$[w][h]=M,X[w][h]=!0};for(let h=0;h<r;h++)j(6,h,h%2===0),j(h,6,h%2===0);const Q=(h,w)=>{for(let M=-4;M<=4;M++)for(let se=-4;se<=4;se++){const P=h+se,T=w+M,he=Math.max(Math.abs(se),Math.abs(M));P>=0&&P<r&&T>=0&&T<r&&j(P,T,he!==2&&he!==4)}};if(Q(3,3),Q(r-4,3),Q(3,r-4),o>1){const h=[6,r-7];h.forEach((w,M)=>h.forEach((se,P)=>{if(!(M===0&&P===0||M===0&&P===1||M===1&&P===0))for(let T=-2;T<=2;T++)for(let he=-2;he<=2;he++)j(w+he,se+T,Math.max(Math.abs(he),Math.abs(T))!==1)}))}const le=h=>{const w=a.bits<<3|h;let M=w;for(let T=0;T<10;T++)M=M<<1^(M>>>9)*1335;const se=(w<<10|M)^21522,P=T=>(se>>>T&1)!==0;for(let T=0;T<=5;T++)j(8,T,P(T));j(8,7,P(6)),j(8,8,P(7)),j(7,8,P(8));for(let T=9;T<15;T++)j(14-T,8,P(T));for(let T=0;T<8;T++)j(r-1-T,8,P(T));for(let T=8;T<15;T++)j(8,r-15+T,P(T));j(8,r-8,!0)};le(0);let ue=0;for(let h=r-1;h>=1;h-=2){h===6&&(h=5);for(let w=0;w<r;w++)for(let M=0;M<2;M++){const se=h-M,P=h+1&2?w:r-1-w;!X[P][se]&&ue<R.length*8&&($[P][se]=(R[ue>>>3]>>>7-(ue&7)&1)!==0,ue++)}}const L=[(h,w)=>(h+w)%2===0,(h,w)=>w%2===0,h=>h%3===0,(h,w)=>(h+w)%3===0,(h,w)=>(Math.floor(h/3)+Math.floor(w/2))%2===0,(h,w)=>h*w%2+h*w%3===0,(h,w)=>(h*w%2+h*w%3)%2===0,(h,w)=>((h+w)%2+h*w%3)%2===0],I=h=>{for(let w=0;w<r;w++)for(let M=0;M<r;M++)!X[w][M]&&L[h](M,w)&&($[w][M]=!$[w][M])},q=()=>{let h=0,w=0;for(let M=0;M<r;M++){let se=1,P=1;for(let T=0;T<r;T++)$[M][T]&&w++,T>0&&(se=$[M][T]===$[M][T-1]?se+1:1,P=$[T][M]===$[T-1][M]?P+1:1,se===5?h+=3:se>5&&h++,P===5?h+=3:P>5&&h++),M>0&&T>0&&$[M][T]===$[M-1][T]&&$[M][T]===$[M][T-1]&&$[M][T]===$[M-1][T-1]&&(h+=3)}return h+Math.floor(Math.abs(w*20-r*r*10)/(r*r))*10};let G=0,de=1/0;for(let h=0;h<8;h++){I(h),le(h);const w=q();w<de&&(de=w,G=h),I(h)}return I(G),le(G),$}const Ft=1.4,Nt=60,pt=1/240,Rt=2600,Ho=[[76,0],[77,2.02],[78,5.89],[79,10.04],[80,13.95],[81,15.91],[82,18.24],[83,18.95],[84,20.62],[85,21.5],[93,21.54],[94,24.04],[95,38.26],[96,62.61],[97,78.44],[98,99.99],[99,103.29]];function Zt(e,t=30){const o=[{at:18/t,grab:!0},{at:19/t,turn:0},{at:20/t,turn:56.94},{at:21/t,turn:116.48,release:1760},{at:74/t,grab:!0}];return Ho.forEach(([i,s])=>o.push({at:i/t,turn:i>=94?21.54+(s-21.54)*e:s})),o.push({at:104/t,turn:21.54+(103.29-21.54)*e,release:85}),o}function po(e,t){return{th:e,w:t,held:!1,grabTh:e,holdTh:e,grabAt:0,turns:null,target:null,restUntil:0,settle:!1,t:0}}function dt(e,t,o){const i=o?360:180,s=o==="back"?180:0,a=(e-s)/i;return(t>25?Math.ceil(a):t<-25?Math.floor(a):Math.round(a))*i+s}function mo(e,t,o){if(e.held){e.th=e.holdTh,e.w=0;return}if(e.target!==null){const c=2*Math.sqrt(110)*.62;e.w+=(-110*(e.th-e.target)-c*e.w)*o,e.th+=e.w*o,Math.abs(e.th-e.target)<.03&&Math.abs(e.w)<1.5&&(e.th=e.target,e.w=0,t.autoSpin&&(e.target=null,e.restUntil=e.t+1.4));return}const i=t.autoSpin&&e.t>=e.restUntil?t.idle:0;let s=(e.w-i)*Math.exp(-t.k1*o);const a=t.k0*o;s=Math.abs(s)<=a?0:s-Math.sign(s)*a,e.w=i+s,e.th+=e.w*o,!t.autoSpin&&e.settle&&Math.abs(e.w)<160&&(e.target=dt(e.th,e.w,t.side),e.settle=!1)}function Qt(e,t){const o=e.turns||[];let i=e.grabAt,s=0;for(const a of o){if(a.at>=t){const r=a.at-i;return r<=1e-9?a.turn:s+(a.turn-s)*(t-i)/r}i=a.at,s=a.turn}return s}function go(e,t,o,i){for(let s=0;s<t.length;s++){const a=t[s];if(!(a.at<=o||a.at>i)){if(a.grab){e.held=!0,e.target=null,e.grabTh=e.th,e.holdTh=e.th,e.grabAt=a.at;const r=[];for(let c=s+1;c<t.length&&!(t[c].grab||(typeof t[c].turn=="number"&&r.push(t[c]),typeof t[c].release=="number"));c++);e.turns=r}typeof a.release=="number"&&e.held&&(e.holdTh=e.grabTh+(typeof a.turn=="number"?a.turn:Qt(e,a.at)),e.th=e.holdTh,e.held=!1,e.w=a.release,e.turns=null)}}e.held&&e.turns&&(e.holdTh=e.grabTh+Qt(e,i))}let Mt=null;function qo(){if(Mt)return Mt;const e={idle:42,k1:Ft,k0:Nt,autoSpin:!0,side:null},t=s=>{const a=Zt(s),r=po(0,42),c=Math.round(12/pt);for(let _=1;_<=c;_++){const u=_/240;go(r,a,(_-1)/240,u),r.t=u,mo(r,e,pt)}return r.th};let o=.5,i=4;for(let s=0;s<40;s++){const a=(o+i)/2;t(a)<1800?o=a:i=a}return Mt={length:12,steps:Zt((o+i)/2)},Mt}const Xo=[{label:"DATE",value:"FRI DEC 12"},{label:"TIME",value:"7:30 PM GMT+1:00"},{label:"USERNAME",value:"LOUIS.STUDIOS"}],Jt=["#ecc94a","#f0a862","#f095ba","#e18ada","#b893f2"],eo=1.328,ae=2,ut=1.2,jo=3*ut/360,mt=.866,gt=.5,xo=(e,t)=>({left:-(ut*e*mt+4),top:-(ut*e*gt+4),width:e*(1+ut*mt)+12,height:t+ut*e*gt+12});function Yo(e,t){const o=xo(e,t),i=o.width*mt+o.height*gt,s=o.left+o.width/2,a=o.top+o.height/2;return(s-i/2*mt)*mt+(a-i/2*gt)*gt}function Go(e){const t=e.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);if(!t){const i=e.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);return i?[+i[1],+i[2],+i[3]]:[255,255,255]}let o=t[1];return o.length===3&&(o=o.split("").map(i=>i+i).join("")),[parseInt(o.slice(0,2),16),parseInt(o.slice(2,4),16),parseInt(o.slice(4,6),16)]}const ct=(e,t)=>{const[o,i,s]=Go(e);return`rgba(${o}, ${i}, ${s}, ${t})`};function Ko(e,t){const o=.034*e,i=.057*e,s=e/2,a=ae,r=c=>c.toFixed(2);return`M${r(a+o)} ${r(a)}H${r(a+s-i)}A${r(i)} ${r(i)} 0 0 0 ${r(a+s+i)} ${r(a)}H${r(a+e-o)}A${r(o)} ${r(o)} 0 0 1 ${r(a+e)} ${r(a+o)}V${r(a+t-o)}A${r(o)} ${r(o)} 0 0 1 ${r(a+e-o)} ${r(a+t)}H${r(a+s+i)}A${r(i)} ${r(i)} 0 0 0 ${r(a+s-i)} ${r(a+t)}H${r(a+o)}A${r(o)} ${r(o)} 0 0 1 ${r(a)} ${r(a+t-o)}V${r(a+o)}A${r(o)} ${r(o)} 0 0 1 ${r(a+o)} ${r(a)}Z`}function Zo(e,t){const[o,i,s,a]=t.split(/[\s,]+/).map(Number),r=60/Math.max(s,a),c=(100-s*r)/2,_=(100-a*r)/2,u=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path transform='translate(${c.toFixed(2)} ${_.toFixed(2)}) scale(${r.toFixed(5)}) translate(${-o} ${-i})' d='${e}' fill='none' stroke='#000' stroke-width='${(4.6/r).toFixed(1)}' stroke-linejoin='round'/></svg>`;return`url("data:image/svg+xml,${encodeURIComponent(u)}")`}const Qo=`
.lsp-root{position:relative;overflow:hidden;isolation:isolate;touch-action:pan-y;cursor:grab;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;outline:none}
.lsp-root:active{cursor:grabbing}
.lsp-root:focus-visible .lsp-ring{opacity:1}
.lsp-ring{position:absolute;inset:6px;border-radius:14px;box-shadow:0 0 0 2px var(--lsp-ring);opacity:0;transition:opacity .2s;pointer-events:none}
.lsp-face{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.lsp-face *{box-sizing:border-box}
.lsp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;function to({fields:e=Xo,link:t="https://louisstudios.dev",badge:o="LS",footer:i="louisstudios.dev",serial:s="#0042",markPath:a=Lo,markViewBox:r=Io,autoSpin:c=!0,spinSpeed:_=42,friction:u=1,defaultAngle:m=20,side:v,defaultSide:B="front",onSideChange:E,onFlick:V,demo:W=!1,demoScript:D,background:H="#000000",cardColor:R="#fffcff",groundColor:$="#cbc6cb",inkColor:X="#0b0b0c",badgeTextColor:j="#ffffff",lineColor:Q="#cfccd2",colors:le=Jt,sheen:ue=1,font:L='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',monoFont:I='ui-monospace, "SF Mono", SFMono-Regular, Menlo, "Roboto Mono", Consolas, "Liberation Mono", monospace',ariaLabel:q="Invite pass",className:G,style:de}){const h=x.useRef(null),w=x.useRef(null),M=[x.useRef(null),x.useRef(null)],se=[x.useRef(null),x.useRef(null)],P=[x.useRef(null),x.useRef(null)],T=[x.useRef(null),x.useRef(null)],he=x.useRef(null),xe=x.useId().replace(/:/g,""),[Ee,we]=x.useState({w:0,h:0}),[Re,Se]=x.useState(!1),Ue=m+((v??B)==="back"?180:0),me=x.useRef(po(Ue,c?_:0)),S=x.useRef({params:{idle:_,k1:Ft*u,k0:Nt*u,autoSpin:c,side:v??null},demo:W,script:D||null,demoN:0,userAt:-1e9,side:Math.cos(Ue*Math.PI/180)>=0?"front":"back",onSideChange:E,onFlick:V,wake:()=>{},reduced:!1,grabX:0,pid:-1,samples:[]}).current;S.params={idle:_,k1:Ft*Math.max(.05,u),k0:Nt*Math.max(.05,u),autoSpin:c&&!Re,side:v??null},S.demo=W&&!Re,S.script=D||null,S.onSideChange=E,S.onFlick=V,S.reduced=Re,x.useLayoutEffect(()=>{const p=h.current;if(!p)return;const f=()=>we({w:p.clientWidth,h:p.clientHeight});f();const U=new ResizeObserver(f);return U.observe(p),()=>U.disconnect()},[]),x.useEffect(()=>{const p=window.matchMedia?.("(prefers-reduced-motion: reduce)");if(!p)return;const f=()=>Se(p.matches);return f(),p.addEventListener?.("change",f),()=>p.removeEventListener?.("change",f)},[]);const ie=Math.max(0,Math.min(Ee.h*.66,Ee.w*.78*eo)),A=ie/eo,F=Math.max(1.5,A*.006),J=x.useCallback(p=>{const f=w.current;if(!f||!A)return;f.style.transform=`rotateY(${p.toFixed(3)}deg)`;const U=p*Math.PI/180,y=Math.sin(U),d=Math.cos(U)>=0,n=d?0:1,C=d?-y:y,O=.5+.8*C,b=se[n].current;b&&(b.style.transform=`translate3d(${((O-1.1)*A).toFixed(2)}px,0,0)`);const ee=P[n].current;if(ee){const Y=ut*A,ne=((((d?.6:.025)-jo*p)*A-Yo(A,ie))%Y+Y)%Y;ee.style.transform=`translate3d(${(ne*mt).toFixed(2)}px,${(ne*gt).toFixed(2)}px,0)`}const oe=T[n].current;oe&&(oe.style.opacity=(Math.min(1,Math.abs(y)*1.15)*.55).toFixed(3),oe.style.transform=`scaleX(${C<0?1:-1})`);const K=d?"front":"back";K!==S.side&&(S.side=K,S.onSideChange?.(K))},[A]);x.useEffect(()=>{const p=h.current;if(!p||!A)return;let f=0,U=-1,y=0,d=!0;const n=me.current,C=oe=>{f=0;const K=oe/1e3;for(U<0&&(U=K),y+=Math.min(.1,Math.max(0,K-U)),U=K;y>=pt;){y-=pt;const te=n.t+pt;if(S.demo&&(n.turns||!n.held&&te-S.userAt>6)){const ne=S.script||qo(),fe=Math.max(1,Math.round(ne.length*240)),ge=S.demoN;S.demoN=ge+1,go(n,ne.steps,ge/240,S.demoN/240),S.demoN>=fe&&(S.demoN=0)}n.t=te,mo(n,S.params,pt)}if(!n.held&&Math.abs(n.th)>7200){const te=Math.trunc(n.th/360)*360;n.th-=te,n.grabTh-=te,n.holdTh-=te,n.target!==null&&(n.target-=te)}J(n.th+(n.held?0:n.w*y));const Y=n.held||n.target!==null||Math.abs(n.w)>.001||S.params.autoSpin||S.demo;d&&Y&&!document.hidden&&(f=requestAnimationFrame(C))},O=()=>{f||!d||document.hidden||(U=-1,f=requestAnimationFrame(C))};S.wake=O,J(n.th),O();const b=new IntersectionObserver(([oe])=>{d=oe.isIntersecting,d?O():f&&(cancelAnimationFrame(f),f=0)});b.observe(p);const ee=()=>{document.hidden&&f?(cancelAnimationFrame(f),f=0):O()};return document.addEventListener("visibilitychange",ee),()=>{b.disconnect(),document.removeEventListener("visibilitychange",ee),f&&cancelAnimationFrame(f),S.wake=()=>{}}},[A,J]),x.useEffect(()=>{S.wake()},[c,W,Re,_,u,S]),x.useEffect(()=>{if(!v)return;const p=me.current;v===S.side&&!p.held||(p.held=!1,p.target=dt(p.th,p.w>=0?100:-100,v),S.wake())},[v,S]),x.useEffect(()=>{if(!Re)return;const p=me.current;p.w=0,S.wake()},[Re,S]);const l=()=>{S.userAt=me.current.t,S.demoN=0,me.current.held&&me.current.turns&&(me.current.held=!1,me.current.turns=null)},Me=p=>{if(p.button!==0||S.pid!==-1)return;const f=me.current;l(),S.pid=p.pointerId,S.grabX=p.clientX,f.held=!0,f.turns=null,f.target=null,f.grabTh=f.th,f.holdTh=f.th,S.samples=[{t:performance.now(),th:f.th}];try{p.currentTarget.setPointerCapture(p.pointerId)}catch{}S.wake()},Le=p=>{if(p.pointerId!==S.pid)return;const f=me.current,U=200/Math.max(120,A);f.holdTh=f.grabTh+(p.clientX-S.grabX)*U;const y=performance.now();for(S.samples.push({t:y,th:f.holdTh});S.samples.length>2&&y-S.samples[0].t>100;)S.samples.shift();S.userAt=f.t},Be=p=>{if(p.pointerId!==S.pid)return;S.pid=-1;const f=me.current,U=performance.now(),y=S.samples.filter(n=>U-n.t<=90);let d=0;if(y.length>=2&&U-y[y.length-1].t<60){const n=y[0],C=y[y.length-1];d=(C.th-n.th)/Math.max(16,C.t-n.t)*1e3}d=Math.max(-Rt,Math.min(Rt,d)),f.th=f.holdTh,f.held=!1,f.settle=!0,S.reduced?(f.w=0,f.target=dt(f.th,d,S.params.side)):f.w=d,Math.abs(d)>200&&S.onFlick?.(d),S.userAt=f.t,S.wake()},k=p=>{he.current&&(he.current.textContent=p)},ke=p=>{const f=me.current,U=p.key;if(["ArrowLeft","ArrowRight","Enter"," ","Home","End"].includes(U)){if(p.preventDefault(),l(),f.held=!1,U==="ArrowLeft"||U==="ArrowRight"){const y=U==="ArrowRight"?1:-1;if(S.reduced)f.target=dt(f.th+y*100,y,null);else{f.target=null;const d=y*(p.shiftKey?1500:720);f.w=(Math.sign(f.w)===y?f.w:0)+d,f.w=Math.max(-Rt,Math.min(Rt,f.w)),f.settle=!0,S.onFlick?.(f.w)}}else{const y=U==="Home"?"front":U==="End"||S.side==="front"?"back":"front";f.target=dt(f.th+(f.w>=0?1:-1)*.001,f.w>=0?1:-1,y),(U==="Enter"||U===" ")&&(f.target=dt(f.th+(f.w>=0?90:-90),f.w>=0?1:-1,y)),k(y==="front"?"Front of the pass":"Back of the pass")}S.wake()}},Z=x.useMemo(()=>t?Wo(t):null,[t]),ve=x.useMemo(()=>{if(!Z)return"";let p="";return Z.forEach((f,U)=>f.forEach((y,d)=>y&&(p+=`M${d} ${U}h1v1h-1z`))),p},[Z]),ye=x.useMemo(()=>Zo(a,r),[a,r]),ot=A?`path("${Ko(A,ie)}")`:void 0,Ie=le.length?le:Jt,He=ut*A,nt=[...Ie,...Ie.slice(0,-1).reverse()],ft=`repeating-linear-gradient(120deg, ${nt.map((p,f)=>`${p} ${(f/(nt.length-1)*He).toFixed(1)}px`).join(", ")})`,qe=xo(A,ie),Xe=Math.max(11,A*.038),je=Math.max(14,A*.0725),Qe=Math.max(11,A*.04),Je=(p,f)=>p-.145*f,it=[[.105,.1535],[.2726,.3207],[.442,.4925]],et=p=>({left:-ae,top:-ae,width:A+ae*2,height:ie+ae*2,clipPath:ot,WebkitClipPath:ot,background:$,transform:`${p?"rotateY(180deg) ":""}translateZ(${(F/2).toFixed(2)}px)`}),Ne=p=>z(_t,{children:[g("div",{style:{position:"absolute",inset:0,WebkitMaskImage:ye,maskImage:ye,WebkitMaskSize:`${(A*.0455).toFixed(2)}px`,maskSize:`${(A*.0455).toFixed(2)}px`,WebkitMaskPosition:`${ae}px ${ae}px`,maskPosition:`${ae}px ${ae}px`,overflow:"hidden"},children:g("div",{ref:P[p],style:{position:"absolute",left:ae+qe.left,top:ae+qe.top,width:qe.width,height:qe.height,background:ft}})}),g("div",{ref:se[p],style:{position:"absolute",left:ae,top:ae+.5*ie-ie,width:A*2.2,height:ie*2,opacity:Math.max(0,Math.min(1,ue)),background:`radial-gradient(${(A*.6).toFixed(1)}px ${(ie*.86).toFixed(1)}px at 50% 50%, ${R} 0%, ${R} 58%, ${ct(R,.75)} 72%, ${ct(R,.25)} 88%, ${ct(R,0)} 100%)`}}),g("div",{ref:T[p],style:{position:"absolute",inset:0,opacity:0,background:`linear-gradient(90deg, ${ct(X,0)} 0%, ${ct(X,0)} 30%, ${ct(X,.34)} 100%)`}}),g("div",{style:{position:"absolute",left:ae,width:A,top:ae+.785*ie,height:Math.max(1,A*.0026),background:`repeating-linear-gradient(90deg, ${Q} 0 ${(A*.016).toFixed(1)}px, transparent ${(A*.016).toFixed(1)}px ${(A*.027).toFixed(1)}px)`}})]}),ze=(p,f,U)=>{const[,,y,d]=r.split(/[\s,]+/).map(Number),n=p,C=p*y/d;return g("svg",{viewBox:r,width:C,height:n,style:{position:"absolute",left:ae+f-C/2,top:ae+U-n/2,overflow:"visible"},"aria-hidden":"true",children:g("path",{d:a,fill:X})})},rt={width:"100%",height:"100%",minHeight:360,background:H,perspective:`${(A*2.98).toFixed(1)}px`,perspectiveOrigin:"50% 50%",["--lsp-ring"]:ct(R,.85),...de},at=`${xe}-hint`;return z("div",{ref:h,className:`lsp-root${G?" "+G:""}`,style:rt,role:"group","aria-roledescription":"invite pass","aria-label":q,"aria-describedby":at,tabIndex:0,onPointerDown:Me,onPointerMove:Le,onPointerUp:Be,onPointerCancel:Be,onLostPointerCapture:Be,onKeyDown:ke,children:[g("style",{children:Qo}),A>0&&z("div",{ref:w,style:{position:"absolute",left:"50%",top:"50%",width:A,height:ie,marginLeft:-A/2,marginTop:-ie/2,transformStyle:"preserve-3d",transform:`rotateY(${me.current.th}deg)`},children:[[-1,1].map(p=>g("div",{"aria-hidden":"true",style:{position:"absolute",left:(A-F)/2,top:.034*A,width:F,height:ie-.068*A,background:Q,transform:`translateX(${(p*A/2).toFixed(2)}px) rotateY(90deg)`}},p)),z("div",{ref:M[0],className:"lsp-face",style:et(0),children:[Ne(0),e.slice(0,3).map((p,f)=>z(x.Fragment,{children:[g("div",{style:{position:"absolute",left:ae+.078*A,top:ae+Je(it[f][0]*ie,Xe),fontFamily:I,fontSize:Xe,fontWeight:600,letterSpacing:A*.0022,lineHeight:1,whiteSpace:"nowrap",color:X},children:p.label}),g("div",{style:{position:"absolute",left:ae+.0765*A,top:ae+Je(it[f][1]*ie,je),fontFamily:I,fontSize:je,fontWeight:400,lineHeight:1,whiteSpace:"nowrap",color:X},children:p.value})]},f)),ze(.13*A,.861*A,.16*ie),Z&&g("svg",{viewBox:`0 0 ${Z.length} ${Z.length}`,width:.141*A,height:.141*A,shapeRendering:"crispEdges",style:{position:"absolute",left:ae+.0815*A,top:ae+.605*ie},role:"img","aria-label":`QR code: ${t}`,children:g("path",{d:ve,fill:X})}),g("div",{style:{position:"absolute",left:ae+.122*A-.0455*A,top:ae+.871*ie-.0455*A,width:.091*A,height:.091*A,borderRadius:"50%",background:X,color:j,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:L,fontWeight:800,fontSize:Math.max(11,A*.05),letterSpacing:-.04*A*.05},children:o}),g("div",{style:{position:"absolute",left:ae+.213*A,top:ae+.871*ie,transform:"translateY(-50%)",maxWidth:Math.max(0,A*(1-.072-.213-.035)-s.length*.62*Xe),overflow:"hidden",textOverflow:"ellipsis",padding:"0.2em 0",fontFamily:L,fontWeight:600,fontSize:Qe,lineHeight:1,whiteSpace:"nowrap",color:X},children:i}),g("div",{style:{position:"absolute",right:ae+.072*A,top:ae+.866*ie,transform:"translateY(-50%)",fontFamily:I,fontWeight:500,fontSize:Xe,lineHeight:1,whiteSpace:"nowrap",color:X},children:s})]}),z("div",{ref:M[1],className:"lsp-face",style:et(1),"aria-hidden":"true",children:[Ne(1),ze(.32*ie,.5*A,.415*ie)]})]}),g("span",{className:"lsp-ring","aria-hidden":"true"}),g("span",{id:at,className:"lsp-sr",children:"Drag or use the arrow keys to spin it. Enter turns it over."}),g("span",{ref:he,className:"lsp-sr","aria-live":"polite"})]})}var Jo=`#version 300 es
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
}`,oo=1920*1080*4,en=class{constructor(e,t,o,i,s=0,a=0,r=2,c=oo,_=[]){N(this,"parentElement");N(this,"canvasElement");N(this,"gl");N(this,"program",null);N(this,"uniformLocations",{});N(this,"fragmentShader");N(this,"rafId",null);N(this,"lastRenderTime",0);N(this,"currentFrame",0);N(this,"speed",0);N(this,"currentSpeed",0);N(this,"providedUniforms");N(this,"mipmaps",[]);N(this,"hasBeenDisposed",!1);N(this,"resolutionChanged",!0);N(this,"textures",new Map);N(this,"minPixelRatio");N(this,"maxPixelCount");N(this,"isSafari",nn());N(this,"uniformCache",{});N(this,"textureUnitMap",new Map);N(this,"initProgram",()=>{const e=tn(this.gl,Jo,this.fragmentShader);e&&(this.program=e)});N(this,"setupPositionAttribute",()=>{const e=this.gl.getAttribLocation(this.program,"a_position"),t=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,t);const o=[-1,-1,1,-1,-1,1,-1,1,1,-1,1,1];this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array(o),this.gl.STATIC_DRAW),this.gl.enableVertexAttribArray(e),this.gl.vertexAttribPointer(e,2,this.gl.FLOAT,!1,0,0)});N(this,"setupUniforms",()=>{const e={u_time:this.gl.getUniformLocation(this.program,"u_time"),u_pixelRatio:this.gl.getUniformLocation(this.program,"u_pixelRatio"),u_resolution:this.gl.getUniformLocation(this.program,"u_resolution")};Object.entries(this.providedUniforms).forEach(([t,o])=>{if(e[t]=this.gl.getUniformLocation(this.program,t),o instanceof HTMLImageElement){const i=`${t}AspectRatio`;e[i]=this.gl.getUniformLocation(this.program,i)}}),this.uniformLocations=e});N(this,"renderScale",1);N(this,"parentWidth",0);N(this,"parentHeight",0);N(this,"parentDevicePixelWidth",0);N(this,"parentDevicePixelHeight",0);N(this,"devicePixelsSupported",!1);N(this,"resizeObserver",null);N(this,"setupResizeObserver",()=>{this.resizeObserver=new ResizeObserver(([e])=>{if(e?.borderBoxSize[0]){const t=e.devicePixelContentBoxSize?.[0];t!==void 0&&(this.devicePixelsSupported=!0,this.parentDevicePixelWidth=t.inlineSize,this.parentDevicePixelHeight=t.blockSize),this.parentWidth=e.borderBoxSize[0].inlineSize,this.parentHeight=e.borderBoxSize[0].blockSize}this.handleResize()}),this.resizeObserver.observe(this.parentElement)});N(this,"handleVisualViewportChange",()=>{this.resizeObserver?.disconnect(),this.setupResizeObserver()});N(this,"handleResize",()=>{let e=0,t=0;const o=Math.max(1,window.devicePixelRatio),i=visualViewport?.scale??1;if(this.devicePixelsSupported){const u=Math.max(1,this.minPixelRatio/o);e=this.parentDevicePixelWidth*u*i,t=this.parentDevicePixelHeight*u*i}else{let u=Math.max(o,this.minPixelRatio)*i;if(this.isSafari){const m=rn();u*=Math.max(1,m)}e=Math.round(this.parentWidth)*u,t=Math.round(this.parentHeight)*u}const s=Math.sqrt(this.maxPixelCount)/Math.sqrt(e*t),a=Math.min(1,s),r=Math.round(e*a),c=Math.round(t*a),_=r/Math.round(this.parentWidth);(this.canvasElement.width!==r||this.canvasElement.height!==c||this.renderScale!==_)&&(this.renderScale=_,this.canvasElement.width=r,this.canvasElement.height=c,this.resolutionChanged=!0,this.gl.viewport(0,0,this.gl.canvas.width,this.gl.canvas.height),this.render(performance.now()))});N(this,"render",e=>{if(this.hasBeenDisposed)return;if(this.program===null){console.warn("Tried to render before program or gl was initialized");return}const t=e-this.lastRenderTime;this.lastRenderTime=e,this.currentSpeed!==0&&(this.currentFrame+=t*this.currentSpeed),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.useProgram(this.program),this.gl.uniform1f(this.uniformLocations.u_time,this.currentFrame*.001),this.resolutionChanged&&(this.gl.uniform2f(this.uniformLocations.u_resolution,this.gl.canvas.width,this.gl.canvas.height),this.gl.uniform1f(this.uniformLocations.u_pixelRatio,this.renderScale),this.resolutionChanged=!1),this.gl.drawArrays(this.gl.TRIANGLES,0,6),this.currentSpeed!==0?this.requestRender():this.rafId=null});N(this,"requestRender",()=>{this.rafId!==null&&cancelAnimationFrame(this.rafId),this.rafId=requestAnimationFrame(this.render)});N(this,"setTextureUniform",(e,t)=>{if(!t.complete||t.naturalWidth===0)throw new Error(`Paper Shaders: image for uniform ${e} must be fully loaded`);const o=this.textures.get(e);o&&this.gl.deleteTexture(o),this.textureUnitMap.has(e)||this.textureUnitMap.set(e,this.textureUnitMap.size);const i=this.textureUnitMap.get(e);this.gl.activeTexture(this.gl.TEXTURE0+i);const s=this.gl.createTexture();this.gl.bindTexture(this.gl.TEXTURE_2D,s),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.gl.RGBA,this.gl.UNSIGNED_BYTE,t),this.mipmaps.includes(e)&&(this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR));const a=this.gl.getError();if(a!==this.gl.NO_ERROR||s===null){console.error("Paper Shaders: WebGL error when uploading texture:",a);return}this.textures.set(e,s);const r=this.uniformLocations[e];if(r){this.gl.uniform1i(r,i);const c=`${e}AspectRatio`,_=this.uniformLocations[c];if(_){const u=t.naturalWidth/t.naturalHeight;this.gl.uniform1f(_,u)}}});N(this,"areUniformValuesEqual",(e,t)=>e===t?!0:Array.isArray(e)&&Array.isArray(t)&&e.length===t.length?e.every((o,i)=>this.areUniformValuesEqual(o,t[i])):!1);N(this,"setUniformValues",e=>{this.gl.useProgram(this.program),Object.entries(e).forEach(([t,o])=>{let i=o;if(o instanceof HTMLImageElement&&(i=`${o.src.slice(0,200)}|${o.naturalWidth}x${o.naturalHeight}`),this.areUniformValuesEqual(this.uniformCache[t],i))return;this.uniformCache[t]=i;const s=this.uniformLocations[t];if(!s){console.warn(`Uniform location for ${t} not found`);return}if(o instanceof HTMLImageElement)this.setTextureUniform(t,o);else if(Array.isArray(o)){let a=null,r=null;if(o[0]!==void 0&&Array.isArray(o[0])){const c=o[0].length;if(o.every(_=>_.length===c))a=o.flat(),r=c;else{console.warn(`All child arrays must be the same length for ${t}`);return}}else a=o,r=a.length;switch(r){case 2:this.gl.uniform2fv(s,a);break;case 3:this.gl.uniform3fv(s,a);break;case 4:this.gl.uniform4fv(s,a);break;case 9:this.gl.uniformMatrix3fv(s,!1,a);break;case 16:this.gl.uniformMatrix4fv(s,!1,a);break;default:console.warn(`Unsupported uniform array length: ${r}`)}}else typeof o=="number"?this.gl.uniform1f(s,o):typeof o=="boolean"?this.gl.uniform1i(s,o?1:0):console.warn(`Unsupported uniform type for ${t}: ${typeof o}`)})});N(this,"getCurrentFrame",()=>this.currentFrame);N(this,"setFrame",e=>{this.currentFrame=e,this.lastRenderTime=performance.now(),this.render(performance.now())});N(this,"setSpeed",(e=1)=>{this.speed=e,this.setCurrentSpeed(document.hidden?0:e)});N(this,"setCurrentSpeed",e=>{this.currentSpeed=e,this.rafId===null&&e!==0&&(this.lastRenderTime=performance.now(),this.rafId=requestAnimationFrame(this.render)),this.rafId!==null&&e===0&&(cancelAnimationFrame(this.rafId),this.rafId=null)});N(this,"setMaxPixelCount",(e=oo)=>{this.maxPixelCount=e,this.handleResize()});N(this,"setMinPixelRatio",(e=2)=>{this.minPixelRatio=e,this.handleResize()});N(this,"setUniforms",e=>{this.setUniformValues(e),this.providedUniforms={...this.providedUniforms,...e},this.render(performance.now())});N(this,"handleDocumentVisibilityChange",()=>{this.setCurrentSpeed(document.hidden?0:this.speed)});N(this,"dispose",()=>{this.hasBeenDisposed=!0,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.gl&&this.program&&(this.textures.forEach(e=>{this.gl.deleteTexture(e)}),this.textures.clear(),this.gl.deleteProgram(this.program),this.program=null,this.gl.bindBuffer(this.gl.ARRAY_BUFFER,null),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,null),this.gl.bindRenderbuffer(this.gl.RENDERBUFFER,null),this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null),this.gl.getError()),this.resizeObserver&&(this.resizeObserver.disconnect(),this.resizeObserver=null),visualViewport?.removeEventListener("resize",this.handleVisualViewportChange),document.removeEventListener("visibilitychange",this.handleDocumentVisibilityChange),this.uniformLocations={},this.canvasElement.remove(),delete this.parentElement.paperShaderMount});if(e instanceof HTMLElement)this.parentElement=e;else throw new Error("Paper Shaders: parent element must be an HTMLElement");if(!document.querySelector("style[data-paper-shader]")){const v=document.createElement("style");v.innerHTML=on,v.setAttribute("data-paper-shader",""),document.head.prepend(v)}const u=document.createElement("canvas");this.canvasElement=u,this.parentElement.prepend(u),this.fragmentShader=t,this.providedUniforms=o,this.mipmaps=_,this.currentFrame=a,this.minPixelRatio=r,this.maxPixelCount=c;const m=u.getContext("webgl2",i);if(!m)throw new Error("Paper Shaders: WebGL is not supported in this browser");this.gl=m,this.initProgram(),this.setupPositionAttribute(),this.setupUniforms(),this.setUniformValues(this.providedUniforms),this.setupResizeObserver(),visualViewport?.addEventListener("resize",this.handleVisualViewportChange),this.setSpeed(s),this.parentElement.setAttribute("data-paper-shader",""),this.parentElement.paperShaderMount=this,document.addEventListener("visibilitychange",this.handleDocumentVisibilityChange)}};function no(e,t,o){const i=e.createShader(t);return i?(e.shaderSource(i,o),e.compileShader(i),e.getShaderParameter(i,e.COMPILE_STATUS)?i:(console.error("An error occurred compiling the shaders: "+e.getShaderInfoLog(i)),e.deleteShader(i),null)):null}function tn(e,t,o){const i=e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT),s=i?i.precision:null;s&&s<23&&(t=t.replace(/precision\s+(lowp|mediump)\s+float;/g,"precision highp float;"),o=o.replace(/precision\s+(lowp|mediump)\s+float/g,"precision highp float").replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g,"$1 highp $3"));const a=no(e,e.VERTEX_SHADER,t),r=no(e,e.FRAGMENT_SHADER,o);if(!a||!r)return null;const c=e.createProgram();return c?(e.attachShader(c,a),e.attachShader(c,r),e.linkProgram(c),e.getProgramParameter(c,e.LINK_STATUS)?(e.detachShader(c,a),e.detachShader(c,r),e.deleteShader(a),e.deleteShader(r),c):(console.error("Unable to initialize the shader program: "+e.getProgramInfoLog(c)),e.deleteProgram(c),e.deleteShader(a),e.deleteShader(r),null)):null}var on=`@layer paper-shaders {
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
}`;function nn(){const e=navigator.userAgent.toLowerCase();return e.includes("safari")&&!e.includes("chrome")&&!e.includes("android")}function rn(){const e=visualViewport?.scale??1,t=visualViewport?.width??window.innerWidth,o=window.innerWidth-document.documentElement.clientWidth,i=e*t+o,s=outerWidth/i,a=Math.round(100*s);return a%5===0?a/100:a===33?1/3:a===67?2/3:a===133?4/3:s}var an={fit:"contain",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},sn={fit:"none",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},vo={none:0,contain:1,cover:2},bo=`
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
`,ln=`
  float hash11(float p) {
    p = fract(p * 0.3183099) + 0.1;
    p *= p + 19.19;
    return fract(p * p);
  }
`,yo=`
  float hash21(vec2 p) {
    p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
  }
`,cn=`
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
`,un=`#version 300 es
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

${cn}
${bo}
${ln}
${yo}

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
`,fn={simplex:1,warp:2,dots:3,wave:4,ripple:5,swirl:6,sphere:7},_o={random:1,"2x2":2,"4x4":3,"8x8":4},dn=`#version 300 es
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


${yo}
${bo}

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
`;function wt(e){if(Array.isArray(e))return e.length===4?e:e.length===3?[...e,1]:Ut;if(typeof e!="string")return Ut;let t,o,i,s=1;if(e.startsWith("#"))[t,o,i,s]=hn(e);else if(e.startsWith("rgb"))[t,o,i,s]=pn(e);else if(e.startsWith("hsl"))[t,o,i,s]=gn(mn(e));else return console.error("Unsupported color format",e),Ut;return[kt(t,0,1),kt(o,0,1),kt(i,0,1),kt(s,0,1)]}function hn(e){e=e.replace(/^#/,""),e.length===3&&(e=e.split("").map(a=>a+a).join("")),e.length===6&&(e=e+"ff");const t=parseInt(e.slice(0,2),16)/255,o=parseInt(e.slice(2,4),16)/255,i=parseInt(e.slice(4,6),16)/255,s=parseInt(e.slice(6,8),16)/255;return[t,o,i,s]}function pn(e){const t=e.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??"0")/255,parseInt(t[2]??"0")/255,parseInt(t[3]??"0")/255,t[4]===void 0?1:parseFloat(t[4])]:[0,0,0,1]}function mn(e){const t=e.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??"0"),parseInt(t[2]??"0"),parseInt(t[3]??"0"),t[4]===void 0?1:parseFloat(t[4])]:[0,0,0,1]}function gn(e){const[t,o,i,s]=e,a=t/360,r=o/100,c=i/100;let _,u,m;if(o===0)_=u=m=c;else{const v=(V,W,D)=>(D<0&&(D+=1),D>1&&(D-=1),D<.16666666666666666?V+(W-V)*6*D:D<.5?W:D<.6666666666666666?V+(W-V)*(.6666666666666666-D)*6:V),B=c<.5?c*(1+r):c+r-c*r,E=2*c-B;_=v(E,B,a+1/3),u=v(E,B,a),m=v(E,B,a-1/3)}return[_,u,m,s]}var kt=(e,t,o)=>Math.min(Math.max(e,t),o),Ut=[0,0,0,1];function xn(){if(typeof window>"u"){console.warn("Paper Shaders: can’t create an image on the server");return}const e=new Image;return e.src=vn,e}var vn="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";function bn(e){const t=x.useRef(void 0),o=x.useCallback(i=>{const s=e.map(a=>{if(a!=null){if(typeof a=="function"){const r=a,c=r(i);return typeof c=="function"?c:()=>{r(null)}}return a.current=i,()=>{a.current=null}}});return()=>{s.forEach(a=>a?.())}},e);return x.useMemo(()=>e.every(i=>i==null)?null:i=>{t.current&&(t.current(),t.current=void 0),i!=null&&(t.current=o(i))},e)}function io(e){if(e.naturalWidth<1024&&e.naturalHeight<1024){if(e.naturalWidth<1||e.naturalHeight<1)return;const t=e.naturalWidth/e.naturalHeight;e.width=Math.round(t>1?1024*t:1024),e.height=Math.round(t>1?1024:1024/t)}}async function ro(e){const t={},o=[],i=a=>{try{return a.startsWith("/")||new URL(a),!0}catch{return!1}},s=a=>{try{return a.startsWith("/")?!1:new URL(a,window.location.origin).origin!==window.location.origin}catch{return!1}};return Object.entries(e).forEach(([a,r])=>{if(typeof r=="string"){if(!r){t[a]=xn();return}if(!i(r)){console.warn(`Uniform "${a}" has invalid URL "${r}". Skipping image loading.`);return}const c=new Promise((_,u)=>{const m=new Image;s(r)&&(m.crossOrigin="anonymous"),m.onload=()=>{io(m),t[a]=m,_()},m.onerror=()=>{console.error(`Could not set uniforms. Failed to load image at ${r}`),u()},m.src=r});o.push(c)}else r instanceof HTMLImageElement&&io(r),t[a]=r}),await Promise.all(o),t}var Pt=x.forwardRef(function({fragmentShader:t,uniforms:o,webGlContextAttributes:i,speed:s=0,frame:a=0,width:r,height:c,minPixelRatio:_,maxPixelCount:u,mipmaps:m,style:v,...B},E){const[V,W]=x.useState(!1),D=x.useRef(null),H=x.useRef(null),R=x.useRef(i);x.useEffect(()=>((async()=>{const j=await ro(o);D.current&&!H.current&&(H.current=new en(D.current,t,j,R.current,s,a,_,u,m),W(!0))})(),()=>{H.current?.dispose(),H.current=null}),[t]),x.useEffect(()=>{let X=!1;return(async()=>{const Q=await ro(o);X||H.current?.setUniforms(Q)})(),()=>{X=!0}},[o,V]),x.useEffect(()=>{H.current?.setSpeed(s)},[s,V]),x.useEffect(()=>{H.current?.setMaxPixelCount(u)},[u,V]),x.useEffect(()=>{H.current?.setMinPixelRatio(_)},[_,V]),x.useEffect(()=>{H.current?.setFrame(a)},[a,V]);const $=bn([D,E]);return pe.jsx("div",{ref:$,style:r!==void 0||c!==void 0?{width:typeof r=="string"&&isNaN(+r)===!1?+r:r,height:typeof c=="string"&&isNaN(+c)===!1?+c:c,...v}:v,...B})});Pt.displayName="ShaderMount";function yn(e,t){for(const o in e){if(o==="colors"){const i=Array.isArray(e.colors),s=Array.isArray(t.colors);if(!i||!s){if(Object.is(e.colors,t.colors)===!1)return!1;continue}if(e.colors?.length!==t.colors?.length||!e.colors?.every((a,r)=>a===t.colors?.[r]))return!1;continue}if(Object.is(e[o],t[o])===!1)return!1}return!0}var Te={name:"Default",params:{...sn,speed:1,frame:0,scale:.6,colorBack:"#000000",colorFront:"#00b2ff",shape:"sphere",type:"4x4",size:2}},_n=x.memo(function({speed:t=Te.params.speed,frame:o=Te.params.frame,colorBack:i=Te.params.colorBack,colorFront:s=Te.params.colorFront,shape:a=Te.params.shape,type:r=Te.params.type,pxSize:c,size:_=c===void 0?Te.params.size:c,fit:u=Te.params.fit,scale:m=Te.params.scale,rotation:v=Te.params.rotation,originX:B=Te.params.originX,originY:E=Te.params.originY,offsetX:V=Te.params.offsetX,offsetY:W=Te.params.offsetY,worldWidth:D=Te.params.worldWidth,worldHeight:H=Te.params.worldHeight,...R}){const $={u_colorBack:wt(i),u_colorFront:wt(s),u_shape:fn[a],u_type:_o[r],u_pxSize:_,u_fit:vo[u],u_scale:m,u_rotation:v,u_offsetX:V,u_offsetY:W,u_originX:B,u_originY:E,u_worldWidth:D,u_worldHeight:H};return pe.jsx(Pt,{...R,speed:t,frame:o,fragmentShader:un,uniforms:$})}),be={name:"Default",params:{...an,fit:"cover",speed:0,frame:0,colorFront:"#94ffaf",colorBack:"#000c38",colorHighlight:"#eaff94",type:"8x8",size:2,colorSteps:2,originalColors:!1,inverted:!1}},wn=x.memo(function({speed:t=be.params.speed,frame:o=be.params.frame,colorFront:i=be.params.colorFront,colorBack:s=be.params.colorBack,colorHighlight:a=be.params.colorHighlight,image:r="",type:c=be.params.type,colorSteps:_=be.params.colorSteps,originalColors:u=be.params.originalColors,inverted:m=be.params.inverted,pxSize:v,size:B=v===void 0?be.params.size:v,fit:E=be.params.fit,scale:V=be.params.scale,rotation:W=be.params.rotation,originX:D=be.params.originX,originY:H=be.params.originY,offsetX:R=be.params.offsetX,offsetY:$=be.params.offsetY,worldWidth:X=be.params.worldWidth,worldHeight:j=be.params.worldHeight,...Q}){const le={u_image:r,u_colorFront:wt(i),u_colorBack:wt(s),u_colorHighlight:wt(a),u_type:_o[c],u_pxSize:B,u_colorSteps:_,u_originalColors:u,u_inverted:m,u_fit:vo[E],u_rotation:W,u_scale:V,u_offsetX:R,u_offsetY:$,u_originX:D,u_originY:H,u_worldWidth:X,u_worldHeight:j};return pe.jsx(Pt,{...Q,speed:t,frame:o,fragmentShader:dn,uniforms:le})},yn),Ae=741,Lt={aspect:741/425,cornerRadius:25/Ae,notchRadius:21/Ae,perforation:562/Ae},vt={padding:57/Ae,labelTop:58/Ae,labelSize:19.72/Ae,labelLead:28/Ae,labelTracking:.016,nameTop:185/Ae,nameSize:64.79/Ae,nameLead:65/Ae,nameTracking:-.01,footerTop:348/Ae,footerSize:19.72/Ae,footerTracking:.016,stubSize:67.61/Ae,stubTracking:0,stubOpacity:.88,watermarkSize:144/Ae,watermarkOpacity:.6,watermarkColor:"#ffdcbe",inkColor:"#5a3520"},bt={engine:"generative",colorBack:"#ef671c",colorFront:"#ffc691",colorHighlight:"#fe9046",shape:"warp",type:"random",size:.5,colorSteps:4,originalColors:!0,scale:1,rotation:0,offsetX:0,offsetY:0,speed:.4},yt={centreX:.62,centreY:.3,radius:.58,midStop:.45,colorLight:"#ffc691",colorMid:"#fe9046",colorDark:"#ef671c"};function wo(e,t,o=Lt){const i=o.cornerRadius*e,s=o.notchRadius*e,a=o.perforation*e;return[`M ${i} 0`,`L ${a-s} 0`,`A ${s} ${s} 0 0 0 ${a+s} 0`,`L ${e-i} 0`,`A ${i} ${i} 0 0 0 ${e} ${i}`,`L ${e} ${t-i}`,`A ${i} ${i} 0 0 0 ${e-i} ${t}`,`L ${a+s} ${t}`,`A ${s} ${s} 0 0 0 ${a-s} ${t}`,`L ${i} ${t}`,`A ${i} ${i} 0 0 0 0 ${t-i}`,`L 0 ${i}`,`A ${i} ${i} 0 0 0 ${i} 0`,"Z"].join(" ")}function Sn(e,t=3){const o=e.trim().replace(/\s+/g," ").toUpperCase();if(!o)return[];const i=[];for(const s of o.split(" "))i.length<t?i.push(s):i[i.length-1]=`${i[i.length-1]} ${s}`;return i}function Cn(e,t){if(e.length===0)return 1;const{availableWidth:o,availableHeight:i,fontSize:s,lineHeight:a,tracking:r}=t;if(s<=0||o<=0)return 1;const c=Math.max(...e.map(m=>m.length)),_=(.6+r)*s,u=e.length*a;return Math.max(.05,Math.min(1,_>0?o/(c*_):1,u>0&&i>0?i/u:1))}var ao="(prefers-reduced-motion: reduce)";function So(){return x.useSyncExternalStore(e=>{const t=window.matchMedia(ao);return t.addEventListener("change",e),()=>t.removeEventListener("change",e)},()=>window.matchMedia(ao).matches,()=>!1)}function Rn(e){const[t,o]=x.useState({x:0,y:0}),i=So(),s=e>0&&!i;return x.useEffect(()=>{if(!s)return;let a=0,r=0;const c=_=>{r||(r=_);const u=(_-r)/1e3*e;o({x:.06*Math.sin(.37*u),y:.045*Math.cos(.23*u)}),a=requestAnimationFrame(c)};return a=requestAnimationFrame(c),()=>cancelAnimationFrame(a)},[s,e]),s?t:{x:0,y:0}}function Mn(e,t){if(typeof document>"u")return"";const o=512,i=Math.max(1,Math.round(o/t)),s=document.createElement("canvas");s.width=o,s.height=i;const a=s.getContext("2d");if(!a)return"";a.fillStyle=e.colorDark,a.fillRect(0,0,o,i);const r=a.createRadialGradient(o*e.centreX,i*e.centreY,0,o*e.centreX,i*e.centreY,Math.max(1,o*e.radius));return r.addColorStop(0,e.colorLight),r.addColorStop(Math.min(.99,Math.max(.01,e.midStop)),e.colorMid),r.addColorStop(1,e.colorDark),a.fillStyle=r,a.fillRect(0,0,o,i),s.toDataURL("image/png")}function so({name:e,presenter:t,event:o,venue:i,dates:s,stubText:a,watermark:r,width:c=Ae,geometry:_=Lt,layout:u=vt,texture:m=bt,gradient:v=yt,className:B}){const E=c/_.aspect,V=_.perforation*c,W=So(),D=Rn(m.engine==="image"?m.speed:0),H=Sn(e),R=Cn(H,{availableWidth:V-u.padding*c-.03*c,availableHeight:u.footerTop*c-u.nameTop*c-.02*c,fontSize:u.nameSize*c,lineHeight:u.nameLead*c,tracking:u.nameTracking}),$=x.useMemo(()=>m.engine==="image"?Mn(v,_.aspect):"",[m.engine,v,_.aspect]),X={position:"absolute",inset:0,width:c,height:E};return pe.jsxs("div",{className:`relative select-none ${B??""}`,style:{width:c,height:E,clipPath:`path('${wo(c,E,_)}')`},children:[pe.jsx("div",{className:"absolute inset-0",style:{background:m.colorBack}}),m.engine==="image"&&$?pe.jsx(wn,{image:$,colorBack:m.colorBack,colorFront:m.colorFront,colorHighlight:m.colorHighlight,type:m.type,size:m.size,colorSteps:m.colorSteps,originalColors:m.originalColors,scale:m.scale,rotation:m.rotation,offsetX:m.offsetX+D.x,offsetY:m.offsetY+D.y,fit:"cover",style:X}):pe.jsx(_n,{colorBack:m.colorBack,colorFront:m.colorFront,shape:m.shape,type:m.type,size:m.size,scale:m.scale,rotation:m.rotation,offsetX:m.offsetX,offsetY:m.offsetY,speed:W?0:m.speed,style:X}),pe.jsx("div",{className:"absolute top-0 bottom-0",style:{left:V,width:Math.max(1,.0022*c),backgroundImage:`repeating-linear-gradient(to bottom, ${u.inkColor}55 0 ${.012*c}px, transparent ${.012*c}px ${.024*c}px)`}}),pe.jsx("div",{className:"pointer-events-none absolute grid place-items-center font-bold tabular-nums",style:{left:V,top:0,width:c-V,height:E,color:u.watermarkColor,opacity:u.watermarkOpacity},children:pe.jsx("span",{style:{writingMode:"vertical-rl",fontSize:u.watermarkSize*c,lineHeight:1,letterSpacing:"-0.04em"},children:r})}),pe.jsxs("div",{className:"absolute inset-0",style:{color:u.inkColor},children:[pe.jsxs("div",{className:"absolute whitespace-pre uppercase",style:{left:u.padding*c,top:u.labelTop*c,fontSize:u.labelSize*c,lineHeight:`${u.labelLead*c}px`,letterSpacing:`${u.labelTracking}em`},children:[t,`
`,o]}),pe.jsx("div",{className:"absolute font-medium",style:{left:u.padding*c,top:u.nameTop*c,fontSize:u.nameSize*c*R,lineHeight:`${u.nameLead*c*R}px`,letterSpacing:`${u.nameTracking}em`},children:H.map((j,Q)=>pe.jsx("div",{children:j},Q))}),pe.jsxs("div",{className:"absolute whitespace-nowrap uppercase",style:{left:u.padding*c,top:u.footerTop*c,fontSize:u.footerSize*c,letterSpacing:`${u.footerTracking}em`},children:[i," · ",s]}),pe.jsx("div",{className:"absolute grid place-items-center font-medium whitespace-nowrap uppercase",style:{left:V,top:0,width:c-V,height:E,fontSize:u.stubSize*c,letterSpacing:`${u.stubTracking}em`,opacity:u.stubOpacity},children:pe.jsx("span",{style:{writingMode:"vertical-rl"},children:a})})]})]})}function kn({children:e,clipPath:t,maxTilt:o=9,scale:i=1.02,glare:s=.16,className:a}){const r=x.useRef(null),c=x.useRef(null),[_,u]=x.useState(!1),m=x.useCallback(B=>{const E=r.current;if(!E)return;const V=E.getBoundingClientRect(),W=(B.clientX-V.left)/V.width-.5,D=(B.clientY-V.top)/V.height-.5;E.style.transform=`perspective(1200px) rotateX(${-(D*2)*o}deg) rotateY(${W*2*o}deg) scale(${i})`,c.current&&(c.current.style.background=`radial-gradient(38% 55% at ${(W+.5)*100}% ${(D+.5)*100}%, rgba(255,255,255,${s}) 0%, rgba(255,255,255,0) 70%)`)},[o,i,s]),v=x.useCallback(()=>{u(!1),r.current&&(r.current.style.transform="perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)"),c.current&&(c.current.style.background="transparent")},[]);return pe.jsxs("div",{ref:r,onPointerEnter:()=>u(!0),onPointerMove:m,onPointerLeave:v,className:`relative w-fit will-change-transform ${a??""}`,style:{transition:_?"none":"transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",transform:"perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)",transformStyle:"preserve-3d"},children:[e,s>0&&pe.jsx("div",{ref:c,"aria-hidden":!0,className:"pointer-events-none absolute inset-0",style:{clipPath:t,transition:_?"none":"background 420ms ease-out"}})]})}function Tn({tilt:e,...t}){const o=t.width??Ae,i=t.geometry??Lt;return e===!1?pe.jsx(so,{...t}):pe.jsx(kn,{clipPath:`path('${wo(o,o/i.aspect,i)}')`,...e,children:pe.jsx(so,{...t})})}const An='-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Helvetica Neue", Arial, sans-serif',re=e=>`calc(var(--bc-u, 1px) * ${e})`;function Ce(e,t){const o=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((e||"").trim());if(!o)return t;let i=o[1];i.length===3&&(i=i[0]+i[0]+i[1]+i[1]+i[2]+i[2]);const s=parseInt(i,16);return[(s>>16&255)/255,(s>>8&255)/255,(s&255)/255]}const _e=(e,t)=>`rgba(${Math.round(e[0]*255)}, ${Math.round(e[1]*255)}, ${Math.round(e[2]*255)}, ${t})`,ht=(e,t,o)=>Math.min(o,Math.max(t,e)),xt=(e,t,o)=>{const i=ht((o-e)/(t-e),0,1);return i*i*(3-2*i)},En="attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }",$n=`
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
}`;function Vn({children:e,after:t,label:o="Hold to burn",holdMs:i=1600,burnMs:s=4e3,restoreMs:a=2400,burned:r,defaultBurned:c=!1,onBurnedChange:_,onConfirm:u,onCancel:m,onAfterAction:v,colors:B=["#6e0f14","#ee4136","#ff9a2e","#fffaf2"],glow:E="#5a3df2",background:V="#ffffff",afterBackground:W="#050507",font:D=An,disabled:H=!1,demo:R=!1,className:$,style:X}){const j=x.useRef(null),Q=x.useRef(null),le=x.useRef(null),ue=x.useRef(null),L=x.useRef(null),I=x.useRef(null),q=r!==void 0?r:c,[G,de]=x.useState(q?"after":"before"),[h,w]=x.useState(!1),[M,se]=x.useState(!1),[P,T]=x.useState(""),he=x.useId(),xe=x.useRef({phase:q?"burned":"idle",c:0,p:q?1:0,hold:!1,demoHold:!1,demoT:0,since:1e9,ox:0,oy:0,w:0,h:0,t0:0,last:0,raf:0,lastTouch:-1e9,seed:3.7}),Ee=x.useRef({holdMs:i,burnMs:s,restoreMs:a,onBurnedChange:_,onConfirm:u,onCancel:m,colors:B,glow:E,background:V,afterBackground:W,demo:R,disabled:H,controlled:r!==void 0});Ee.current={holdMs:i,burnMs:s,restoreMs:a,onBurnedChange:_,onConfirm:u,onCancel:m,colors:B,glow:E,background:V,afterBackground:W,demo:R,disabled:H,controlled:r!==void 0};const we=x.useRef({kick(){},burn(){},restore(){}});x.useEffect(()=>{if(typeof window>"u"||!window.matchMedia)return;const F=window.matchMedia("(prefers-reduced-motion: reduce)"),J=()=>w(F.matches);return J(),F.addEventListener?.("change",J),()=>F.removeEventListener?.("change",J)},[]),x.useEffect(()=>{const F=j.current,J=ue.current;if(!F)return;const l=xe.current;let Me=!1,Le=!0,Be=!1,k=null,ke=null,Z={},ve=1;if(J&&!h){try{if(window.__burnConfirm2d||(k=J.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,powerPreference:"low-power"})),k){const p=(U,y)=>{const d=k.createShader(U);return k.shaderSource(d,y),k.compileShader(d),d},f=k.createProgram();if(k.attachShader(f,p(k.VERTEX_SHADER,En)),k.attachShader(f,p(k.FRAGMENT_SHADER,$n)),k.linkProgram(f),!k.getProgramParameter(f,k.LINK_STATUS))k=null;else{k.useProgram(f);const U=k.createBuffer();k.bindBuffer(k.ARRAY_BUFFER,U),k.bufferData(k.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),k.STATIC_DRAW);const y=k.getAttribLocation(f,"p");k.enableVertexAttribArray(y),k.vertexAttribPointer(y,2,k.FLOAT,!1,0,0);for(const d of["u_res","u_org","u_s","u_t","u_r","u_heat","u_mode","u_fl","u_smoke","u_stars","u_seed","u_c0","u_c1","u_c2","u_c3","u_glow","u_dark","u_paper"])Z[d]=k.getUniformLocation(f,d)}}}catch{k=null}if(!k)try{ke=J.getContext("2d")}catch{ke=null}se(!k&&!ke)}else se(!0);const ye=!!(k||ke),ot=p=>{p.preventDefault(),Be=!0},Ie=()=>{Be=!1,we.current.kick()};J?.addEventListener("webglcontextlost",ot),J?.addEventListener("webglcontextrestored",Ie);const He=()=>{const p=F.getBoundingClientRect();l.w=p.width,l.h=p.height;const f=ht(Math.min(p.width,p.height)/600,1,1.6);F.style.setProperty("--bc-u",`${f}px`);const U=L.current;if(U){const y=U.getBoundingClientRect();y.width&&(l.ox=y.left-p.left+y.width/2,l.oy=y.top-p.top+y.height/2)}else l.ox=p.width/2,l.oy=p.height*.56;if(J&&ye){ve=Math.min(window.devicePixelRatio||1,2);const y=Math.sqrt(22e5/Math.max(1,p.width*p.height));ve=Math.max(.75,Math.min(ve,y));const d=Math.max(1,Math.round(p.width*ve)),n=Math.max(1,Math.round(p.height*ve));(J.width!==d||J.height!==n)&&(J.width=d,J.height=n)}};He();const nt=typeof ResizeObserver<"u"?new ResizeObserver(()=>{He(),we.current.kick()}):null;nt?.observe(F);const ft=p=>{let f=0;for(const[d,n]of[[0,0],[l.w,0],[0,l.h],[l.w,l.h]])f=Math.max(f,Math.hypot((d-l.ox)/p*.86,(n-l.oy)/p));const U=f*1.12+.05,y=l.p;return l.phase==="burning"?U*(.11*(1-Math.pow(1-Math.min(1,y/.12),2))+.6*y+.29*Math.pow(y,8)):l.phase==="restoring"?U*(.65*y+.35*Math.pow(y,10)):l.phase==="burned"?U:0},qe=p=>{const f=Ee.current,U=Ce(f.colors[0],[.43,.06,.08]),y=Ce(f.colors[1],[.93,.25,.21]),d=Ce(f.colors[2],[1,.6,.18]),n=Ce(f.glow,[.35,.24,.95]),C=I.current,O=L.current,b=le.current,ee=Q.current,oe=l.phase==="idle"?ht(1-l.since/950,0,1):0;if(C&&O){const K=l.phase==="idle"?Math.max(l.c,0):1,Y=oe>0?0:(1-K)*100;C.style.clipPath=`inset(0 ${Y.toFixed(2)}% 0 0)`,C.style.opacity=oe>0?String(Math.min(1,oe*1.6)):K>.001?"1":"0";const te=oe>0?1:K;C.style.background=oe>0?`linear-gradient(90deg, ${_e(y,1)}, ${_e(d,1)} 60%, ${_e([1,.84,.35],1)})`:`linear-gradient(90deg, ${_e(U,1)} 0%, ${_e(y,1)} ${(te*52).toFixed(1)}%, ${_e(d,1)} ${(te*93).toFixed(1)}%, ${_e([1,.84,.35],1)} ${(te*99.5).toFixed(1)}%)`;const ne=l.phase==="idle"?Math.max(xt(.3,1,l.c),oe*.8):0;O.style.boxShadow=ne>.01?`0 0 ${(4+16*ne).toFixed(1)}px ${_e(d,.55*ne)}, 0 0 ${(10+30*ne).toFixed(1)}px ${_e(n,.35*ne)}`:"none";const fe=l.hold||l.demoHold?1:0,ge=h?0:l.c*l.c*.9*fe,$e=Math.sin(p*.09)*ge,Oe=Math.cos(p*.13)*ge;O.style.transform=`translate(${$e.toFixed(2)}px, ${Oe.toFixed(2)}px) scale(${(1-.035*fe).toFixed(3)})`}if(b&&ee){const K=Math.max(1,Math.min(l.w,l.h));if(h||!ye){const Y=l.phase==="burned"||l.phase==="burning"?1:0;b.style.opacity=String(Y),b.style.visibility="visible",b.style.background=f.afterBackground,b.style.webkitMaskImage=b.style.maskImage="none",ee.style.visibility="visible"}else if(b.style.opacity="1",b.style.background="transparent",l.phase==="idle")b.style.visibility="hidden",ee.style.visibility="visible";else if(l.phase==="burned")b.style.visibility="visible",b.style.webkitMaskImage=b.style.maskImage="none",ee.style.visibility="hidden";else{const Y=ft(K)*K,te=`radial-gradient(ellipse ${(Y/.86*.78).toFixed(1)}px ${(Y*.76).toFixed(1)}px at ${l.ox.toFixed(1)}px ${l.oy.toFixed(1)}px, #000 84%, transparent 100%)`;b.style.visibility="visible",ee.style.visibility="visible",b.style.webkitMaskImage=b.style.maskImage=te}}},Xe=p=>{if(!J||!ye||Be)return;const f=Ee.current,U=Math.max(1,Math.min(l.w,l.h)),y=ft(U),d=l.phase==="idle"?Math.max(xt(.6,1,l.c),Math.pow(ht(1-l.since/700,0,1),2)*.55):1,n=l.phase==="restoring"?xt(.05,.6,1-l.p):l.phase==="idle"?Math.pow(ht(1-l.since/2600,0,1),1.5):0,C=l.phase==="burning"?1-xt(.86,1,l.p):l.phase==="restoring"?xt(0,.08,1-l.p):0,O=l.phase==="idle"&&d<=0&&n<=0;if(k){if(k.viewport(0,0,J.width,J.height),O){l.t0=p,k.clearColor(0,0,0,0),k.clear(k.COLOR_BUFFER_BIT);return}const b=(ee,oe)=>k.uniform3f(Z[ee],oe[0],oe[1],oe[2]);k.uniform2f(Z.u_res,J.width,J.height),k.uniform2f(Z.u_org,l.ox*ve,l.oy*ve),k.uniform1f(Z.u_s,U*ve),k.uniform1f(Z.u_t,(p-l.t0)%6e5/1e3+4),k.uniform1f(Z.u_r,y),k.uniform1f(Z.u_heat,d),k.uniform1f(Z.u_mode,l.phase==="restoring"?1:0),k.uniform1f(Z.u_fl,C),k.uniform1f(Z.u_smoke,n),k.uniform1f(Z.u_stars,l.phase==="burned"?.35:1),k.uniform1f(Z.u_seed,l.seed),b("u_c0",Ce(f.colors[0],[.43,.06,.08])),b("u_c1",Ce(f.colors[1],[.93,.25,.21])),b("u_c2",Ce(f.colors[2],[1,.6,.18])),b("u_c3",Ce(f.colors[3],[1,.96,.92])),b("u_glow",Ce(f.glow,[.35,.24,.95])),b("u_dark",Ce(f.afterBackground,[.02,.02,.03])),b("u_paper",Ce(f.background,[1,1,1])),k.drawArrays(k.TRIANGLE_STRIP,0,4)}else if(ke){const b=ke;if(b.setTransform(ve,0,0,ve,0,0),b.clearRect(0,0,l.w,l.h),O)return;const ee=y*U,oe=ne=>1+.1*Math.sin(ne*3+l.seed)+.055*Math.sin(ne*5+1.3+p*5e-4)+.03*Math.sin(ne*9+2.1-p*8e-4),K=ne=>{b.beginPath();for(let fe=0;fe<=200;fe++){const ge=fe/200*Math.PI*2,$e=ee*oe(ge)*ne,Oe=l.ox+Math.cos(ge)*$e/.86,Pe=l.oy+Math.sin(ge)*$e;fe?b.lineTo(Oe,Pe):b.moveTo(Oe,Pe)}b.closePath()};if(ee<2){const ne=10+60*d,fe=b.createRadialGradient(l.ox,l.oy,0,l.ox,l.oy,ne);fe.addColorStop(0,_e(Ce(f.colors[3],[1,.96,.92]),d)),fe.addColorStop(.6,_e(Ce(f.colors[2],[1,.6,.18]),.35*d)),fe.addColorStop(1,_e(Ce(f.colors[2],[1,.6,.18]),0)),b.fillStyle=fe,b.fillRect(l.ox-ne,l.oy-ne,ne*2,ne*2);return}b.lineJoin="round";const Y=Ce(f.colors[3],[1,.98,.95]),te=Ce(f.glow,[.35,.24,.95]);K(1),b.shadowColor=_e(Y,1),b.shadowBlur=34,b.fillStyle=_e(Y,1),b.fill(),b.fill(),b.shadowBlur=0,K(.985),b.fillStyle=f.afterBackground,b.fill(),b.save(),K(.985),b.clip(),K(.985),b.shadowColor=_e(te,1),b.shadowBlur=30,b.strokeStyle=_e(te,.9),b.lineWidth=10,b.stroke(),b.shadowColor=_e(Ce(f.colors[1],[.93,.25,.21]),1),b.shadowBlur=10,b.strokeStyle=_e(Y,1),b.lineWidth=4,b.stroke(),b.restore(),b.shadowBlur=0}},je=p=>{l.phase=p,de(p==="idle"?"before":p==="burned"?"after":"moving")},Qe=()=>{He(),l.c=1,l.p=0,l.hold=!1,l.demoHold=!1,l.demoT=0,je("burning")},Je=()=>{He(),l.phase==="burned"&&(l.p=1),l.demoT=0,je("restoring")},it=p=>{const f=Ee.current,U=f.demo&&!h&&l.last-l.lastTouch>3e3;U||(l.demoHold=!1);let y=p,d=0;for(l.since+=p;y>0&&d++<8;)if(l.phase==="idle")if(l.hold||l.demoHold){const n=(1-l.c)*f.holdMs;if(y>=n){y-=n;const C=l.hold;Qe(),C&&(f.onConfirm?.(),f.onBurnedChange?.(!0));continue}l.c+=y/f.holdMs,y=0}else if(U&&l.c<=0){const n=2700-l.demoT;if(y>=n){y-=n,l.demoT=0,He(),l.demoHold=!0;continue}l.demoT+=y,y=0}else l.c=Math.max(0,l.c-y/420),y=0;else if(l.phase==="burning"){const n=h||!ye?260:f.burnMs,C=(1-l.p)*n;if(y>=C){y-=C,l.p=1,je("burned");continue}l.p+=y/n,y=0}else if(l.phase==="burned"){if(U){const n=900-l.demoT;if(y>=n){y-=n,Je();continue}l.demoT+=y}y=0}else{const n=h||!ye?260:f.restoreMs,C=l.p*n;if(y>=C){y-=C,l.p=0,l.c=0,l.since=h||!ye?1e9:y,l.demoT=0,je("idle");continue}l.p-=y/n,y=0}},et=()=>{const p=Ee.current;return l.phase==="burning"||l.phase==="restoring"?!0:l.phase==="burned"?ye||p.demo:l.hold||l.demoHold||l.c>0||l.since<2700||p.demo&&!h},Ne=p=>{if(l.raf=0,Me)return;const f=l.last?ht(p-l.last,0,100):0;l.last=p,it(f),qe(p),Xe(p),Le&&!document.hidden&&et()?l.raf=requestAnimationFrame(Ne):l.last=0},ze=()=>{!l.raf&&!Me&&(l.raf=requestAnimationFrame(Ne))};we.current={kick:ze,burn:()=>{if(l.phase==="idle"||l.phase==="restoring"){const p=l.phase==="restoring"?l.p:0;Qe(),l.p=p,ze()}},restore:()=>{(l.phase==="burned"||l.phase==="burning")&&(Je(),ze())}};const rt=typeof IntersectionObserver<"u"?new IntersectionObserver(p=>{Le=p[0]?.isIntersecting??!0,Le&&ze()}):null;rt?.observe(F);const at=()=>{document.hidden||ze()};return document.addEventListener("visibilitychange",at),qe(0),Xe(0),ze(),()=>{Me=!0,l.raf&&cancelAnimationFrame(l.raf),l.raf=0,l.last=0,nt?.disconnect(),rt?.disconnect(),document.removeEventListener("visibilitychange",at),J?.removeEventListener("webglcontextlost",ot),J?.removeEventListener("webglcontextrestored",Ie)}},[h]),x.useEffect(()=>{r!==void 0&&(r?we.current.burn():we.current.restore())},[r]),x.useEffect(()=>{we.current.kick()},[R,B,E,V,W]),x.useEffect(()=>{const F=Q.current,J=le.current;F&&(G==="before"?F.removeAttribute("inert"):F.setAttribute("inert","")),J&&(G==="after"?J.removeAttribute("inert"):J.setAttribute("inert",""))},[G]);const Re=()=>{xe.current.lastTouch=xe.current.last||performance.now(),xe.current.demoHold=!1},Se=()=>{if(H)return;const F=xe.current;Re(),F.phase==="idle"&&(F.hold=!0,we.current.kick())},Ue=()=>{const F=xe.current;F.hold&&(F.hold=!1,F.phase==="idle"&&F.c>.02&&F.c<1&&m?.(),we.current.kick())},me=()=>{Re(),r===void 0&&we.current.restore(),_?.(!1)},tt="#6f6f76",S=z(_t,{children:[g("div",{style:{fontSize:re(11),lineHeight:1.3,color:tt,letterSpacing:"0.01em"},children:"Project, Harbor Notes"}),g("div",{role:"heading","aria-level":2,style:{fontSize:re(24),lineHeight:1.2,fontWeight:650,color:"#111113",letterSpacing:"-0.02em",marginTop:re(7)},children:"Burn this project?"}),g("div",{style:{fontSize:re(12),lineHeight:1.35,color:tt,marginTop:re(7)},children:"Every page, draft and share link goes up in smoke."})]}),ie=z("form",{onSubmit:F=>{F.preventDefault(),v?.(P)},style:{display:"flex",flexDirection:"column",alignItems:"center",width:re(240),maxWidth:"100%",margin:0},children:[g("div",{role:"heading","aria-level":2,style:{fontSize:re(26),lineHeight:1.2,fontWeight:600,color:"#ffffff",letterSpacing:"-0.02em"},children:"All clear"}),g("div",{style:{fontSize:re(12),lineHeight:1.35,color:"#8e8e96",marginTop:re(6)},children:"Nothing left but ash."}),g("input",{className:"ls-bc-field",value:P,onChange:F=>T(F.target.value),placeholder:"Name the next one","aria-label":"Name of the next project",style:{marginTop:re(22),width:"100%",height:re(31),boxSizing:"border-box",borderRadius:re(10),border:"1px solid #232327",background:"#19191c",color:"#f2f2f4",font:"inherit",fontSize:re(12),textAlign:"center",padding:`0 ${re(12)}`}}),g("button",{type:"submit",className:"ls-bc-go",style:{marginTop:re(8),width:"100%",height:re(33),borderRadius:re(999),border:0,background:"#ffffff",color:"#111113",font:"inherit",fontSize:re(11.5),fontWeight:600,cursor:"pointer"},children:"Start fresh"}),g("button",{type:"button",className:"ls-bc-link",onClick:me,style:{marginTop:re(14),border:0,background:"transparent",color:"#8e8e96",font:"inherit",fontSize:re(11),cursor:"pointer",padding:`${re(4)} ${re(8)}`,borderRadius:re(6)},children:"Undo and restore"})]}),A={position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center",padding:re(20),boxSizing:"border-box"};return z("div",{ref:j,className:$,onPointerDown:Re,onKeyDown:Re,style:{position:"relative",width:"100%",height:"100%",minHeight:360,overflow:"hidden",background:V,fontFamily:D,WebkitFontSmoothing:"antialiased",isolation:"isolate",...X},children:[g("style",{children:`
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
      `}),z("div",{ref:Q,style:{...A,zIndex:1,background:V},children:[e??S,z("button",{ref:L,type:"button",className:"ls-bc-hold",disabled:H,"aria-describedby":he,onPointerDown:F=>{if(F.button===0){try{F.currentTarget.setPointerCapture(F.pointerId)}catch{}Se()}},onPointerUp:Ue,onPointerCancel:Ue,onLostPointerCapture:Ue,onContextMenu:F=>F.preventDefault(),onKeyDown:F=>{(F.key===" "||F.key==="Enter")&&!F.repeat?(F.preventDefault(),Se()):(F.key===" "||F.key==="Enter")&&F.preventDefault()},onKeyUp:F=>{(F.key===" "||F.key==="Enter")&&Ue()},onBlur:Ue,style:{position:"relative",marginTop:re(18),minWidth:re(126),height:re(33),padding:`0 ${re(22)}`,borderRadius:re(999),border:0,background:"#18181b",color:"#ffffff",font:"inherit",fontSize:re(11.5),fontWeight:600,letterSpacing:"0.005em",cursor:"pointer",overflow:"hidden",flex:"none"},children:[g("span",{style:{position:"relative"},children:o}),g("span",{ref:I,"aria-hidden":"true",style:{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",color:"#2a0705",clipPath:"inset(0 100% 0 0)",opacity:0,borderRadius:"inherit"},children:o})]}),z("span",{id:he,style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:["Press and hold for ",Math.round(i/100)/10," seconds to confirm. Release early to cancel."]})]}),g("canvas",{ref:ue,"aria-hidden":"true",style:{position:"absolute",inset:0,width:"100%",height:"100%",zIndex:2,pointerEvents:"none",display:h||M?"none":"block"}}),g("div",{ref:le,className:h||M?"ls-bc-fade":void 0,style:{...A,zIndex:3,color:"#ffffff",pointerEvents:G==="after"?"auto":"none",visibility:q?"visible":"hidden",background:h||M?W:"transparent",opacity:(h||M)&&G==="before"?0:1},children:t??ie}),g("span",{"aria-live":"polite",style:{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)",whiteSpace:"nowrap"},children:G==="after"?"Confirmed.":""})]})}const lo={stiffness:220,damping:24,mass:.6},Bn=2400,Un=8,zn=.78,Fn=.17,Ve=(e,t,o)=>Math.min(o,Math.max(t,e)),Nn=e=>e*Math.PI/180,Pn=e=>Math.atan2(Math.sin(e),Math.cos(e)),Ln=e=>{let t=e|0;return()=>{t=t+1831565813|0;let o=Math.imul(t^t>>>15,1|t);return o=o+Math.imul(o^o>>>7,61|o)^o,((o^o>>>14)>>>0)/4294967296}},ce=e=>e.toFixed(2),In=(e,t,o,i,s,a,r,c,_)=>{const u=_?t:e,m=_?e:t,v=u-o,B=a/2,E=Math.max(1,Math.round(s)),V=m-2*r,W=Math.max(2,(V-E*a)/(E+1)),D=Ln(E*7919+Math.round(m)),H=(I,q)=>_?{x:q,y:I}:{x:I,y:q},R=(I,q)=>_?`${ce(q)},${ce(I)}`:`${ce(I)},${ce(q)}`,$=(I,q,G,de)=>`A${ce(I)},${ce(I)} 0 0 ${_?1-q:q} ${R(G,de)}`,X=[];for(let I=0;I<=E;I+=1){const q=r+I*(W+a),G=q+W,de=Math.max(2,Math.round(W/2.2)),h=[];for(let w=1;w<de;w+=1)h.push([v+(D()-.5)*2*c,q+W*w/de]);X.push({y0:q,y1:G,mid:(q+G)/2,pts:h,...H(v,(q+G)/2)})}let j=`M${R(i,0)}L${R(v-r,0)}${$(r,0,v,r)}`;X.forEach((I,q)=>{I.pts.forEach(G=>{j+=`L${R(G[0],G[1])}`}),j+=`L${R(v,I.y1)}`,q<E&&(j+=$(B,0,v,I.y1+a))}),j+=`${$(r,0,v-r,m)}L${R(i,m)}${$(i,1,0,m-i)}L${R(0,i)}${$(i,1,i,0)}Z`;let Q=`M${R(v+r,0)}L${R(u-i,0)}${$(i,1,u,i)}L${R(u,m-i)}${$(i,1,u-i,m)}L${R(v+r,m)}${$(r,0,v,m-r)}`;for(let I=E;I>=0;I-=1){const q=X[I];for(let G=q.pts.length-1;G>=0;G-=1)Q+=`L${R(q.pts[G][0],q.pts[G][1])}`;Q+=`L${R(v,q.y0)}`,I>0&&(Q+=$(B,0,v,q.y0-a))}Q+=`${$(r,0,v+r,0)}Z`;const le=[{...H(v,r),v:r},{...H(v,m-r),v:m-r}],ue=`M${R(v,m-r)}${$(r,0,v-r,m)}L${R(i,m)}${$(i,1,0,m-i)}L${R(0,i)}${$(i,1,i,0)}L${R(v-r,0)}${$(r,0,v,r)}`,L=`M${R(v,r)}${$(r,0,v+r,0)}L${R(u-i,0)}${$(i,1,u,i)}L${R(u,m-i)}${$(i,1,u-i,m)}L${R(v+r,m)}${$(r,0,v,m-r)}`;return{vertical:_,cross:m,body:j,stub:Q,bridges:X,ends:le,bodyOutline:ue,stubOutline:L}};function co({children:e=null,stub:t=null,image:o="",imageAlt:i="",scrim:s=!0,imageRadius:a=8,orientation:r="horizontal",torn:c,defaultTorn:_=!1,onTear:u,width:m=460,height:v=250,stubSize:B=150,radius:E=16,holes:V=12,holeSize:W=6,notch:D=3,roughness:H=0,tearAngle:R=30,stretch:$=30,resistance:X=.45,rotate:j=4,tilt:Q=!0,tiltMax:le=9,tiltReach:ue=260,parallax:L=6,perspective:I=1e3,background:q="#1c1c1e",color:G="#f5f5f5",border:de=!0,borderColor:h="",borderWidth:w=1,stubBackground:M="",recenter:se=!0,disabled:P=!1,ariaLabel:T="Tear off the stub",className:he=""}){const xe=!!Fo(),Ee=c!==void 0,[we,Re]=x.useState(_),Se=Ee?!!c:we,[Ue,me]=x.useState(!1),[tt,S]=x.useState(Se),[ie,A]=x.useState(1),F=x.useRef(null),J=x.useRef(null),l=x.useRef(null),Me=x.useRef(null),Le=x.useRef([]),Be=r==="vertical",k=x.useMemo(()=>In(m,v,B,E,V,W,D,H,Be),[m,v,B,E,V,W,D,H,Be]),ke=x.useRef({geo:k,tearAngle:R,stretch:$,resistance:X,height:v,notch:D,reduce:xe,onTear:u,controlled:Ee});ke.current={geo:k,tearAngle:R,stretch:$,resistance:X,height:v,notch:D,reduce:xe,onTear:u,controlled:Ee};const Z=x.useRef({raf:0,last:0,phase:"idle",id:null,sign:1,hinge:{x:0,y:0},hingeV:0,grab:{x:0,y:0},start:{x:0,y:0},point:{x:0,y:0},a0:0,theta:0,thetaV:0,sx:0,sy:0,vx:0,vy:0,spin:0,pvx:0,pvy:0,pt:0,fade:1,age:0,bx:0,bv:0,snapped:[],snapAt:[],span:[]}),ve=Yt(0,lo),ye=Yt(0,lo),ot=$t`perspective(${I}px) rotate(${j}deg) rotateX(${ve}deg) rotateY(${ye}deg)`,Ie=le>0?L/le:0,He=Ct(ye,d=>-d*Ie),nt=Ct(ve,d=>d*Ie),ft=$t`translate(${He}px, ${nt}px)`,qe=Ct(ye,d=>d*Ie*.22),Xe=Ct(ve,d=>-d*Ie*.22),je=$t`translate(${qe}px, ${Xe}px)`;x.useLayoutEffect(()=>{const d=F.current;if(!d)return;const n=()=>A(Math.min(1,d.clientWidth/m)||1);n();const C=new ResizeObserver(n);return C.observe(d),()=>C.disconnect()},[m]);const Qe=d=>{const n=Z.current,C=ke.current,O=Me.current,b=l.current;O&&(O.style.transform=`translate(${n.sx.toFixed(2)}px, ${n.sy.toFixed(2)}px) rotate(${(n.theta*n.sign*180/Math.PI).toFixed(3)}deg)`,O.style.opacity=n.fade.toFixed(3));const ee=C.geo.vertical;b&&(b.style.transform=`translate${ee?"Y":"X"}(${n.bx.toFixed(2)}px)`);const oe=Math.cos(n.theta*n.sign),K=Math.sin(n.theta*n.sign),Y=ee?1.6:0,te=ee?0:1.6;let ne=!1;return C.geo.bridges.forEach((fe,ge)=>{const $e=fe.x-n.hinge.x,Oe=fe.y-n.hinge.y,Pe=n.hinge.x+$e*oe-Oe*K+n.sx,st=n.hinge.y+$e*K+Oe*oe+n.sy,Ye=fe.x+(ee?0:n.bx),Ge=fe.y+(ee?n.bx:0),lt=Pe-Ye,De=st-Ge,Fe=Math.hypot(lt,De),We=Le.current[ge*2],Ke=Le.current[ge*2+1];if(!We||!Ke)return;const It=n.phase!=="idle"&&!C.reduce;if(!n.snapped[ge]){if(!It||Fe<.35){We.style.opacity="0",Ke.style.opacity="0";return}const Co=Ve(Fe/C.stretch,0,1),Wt=Fe*.18,Ht=(1.7-1.15*Co).toFixed(2),qt=(ee?Wt:0)+lt/2,Xt=(ee?0:Wt)+De/2;We.setAttribute("d",`M${ce(Ye-Y)},${ce(Ge-te)}Q${ce(Ye-Y+qt)},${ce(Ge-te+Xt)} ${ce(Pe-Y)},${ce(st-te)}`),Ke.setAttribute("d",`M${ce(Ye+Y)},${ce(Ge+te)}Q${ce(Ye+Y+lt-qt)},${ce(Ge+te+De-Xt)} ${ce(Pe+Y)},${ce(st+te)}`),We.style.strokeWidth=Ht,Ke.style.strokeWidth=Ht,We.style.opacity="1",Ke.style.opacity="1",n.span[ge]=Fe;return}const Tt=(d-n.snapAt[ge])/1e3/Fn;if(!It||Tt>=1||!n.snapAt[ge]){We.style.opacity="0",Ke.style.opacity="0";return}ne=!0;const At=(1-Tt)*(1-Tt),St=(n.span[ge]||C.stretch)*.5*At,Ot=Fe>.01?lt/Fe:1,Dt=Fe>.01?De/Fe:0;We.setAttribute("d",`M${ce(Ye)},${ce(Ge)}L${ce(Ye+Ot*St)},${ce(Ge+Dt*St)}`),Ke.setAttribute("d",`M${ce(Pe)},${ce(st)}L${ce(Pe-Ot*St)},${ce(st-Dt*St)}`),We.style.strokeWidth="0.9",Ke.style.strokeWidth="0.9",We.style.opacity=At.toFixed(2),Ke.style.opacity=At.toFixed(2)}),ne},Je=()=>{const d=ke.current;Me.current&&(Me.current.style.visibility="hidden"),d.controlled||Re(!0),d.onTear?.()},it=d=>{const n=Z.current,C=ke.current,O=Ve((d-n.last)/1e3,.001,.034);n.last=d;const b=Nn(C.tearAngle);if(n.phase==="held"){const K=C.geo.bridges.length;let Y=0;for(let De=0;De<K;De+=1)n.snapped[De]||(Y+=1);const te=K?Y/K:0,ne=.92*(1-Ve(C.resistance,0,.95)*te),fe=Math.atan2(n.point.y-n.hinge.y,n.point.x-n.hinge.x),ge=Ve(Pn(fe-n.a0)*n.sign*ne,0,b+.1);n.theta+=(ge-n.theta)*(1-Math.exp(-O/.035));const $e=C.geo.vertical,Oe=Ve((($e?n.point.y-n.start.y:n.point.x-n.start.x)||0)*.05,-2,4),Pe=Ve((($e?n.point.x-n.start.x:n.point.y-n.start.y)||0)*.05,-3,3),st=$e?Pe:Oe,Ye=$e?Oe:Pe;n.sx+=(st-n.sx)*(1-Math.exp(-O/.05)),n.sy+=(Ye-n.sy)*(1-Math.exp(-O/.05));const Ge=Math.hypot(n.sx,n.sy);let lt=0;C.geo.bridges.forEach((De,Fe)=>{if(n.snapped[Fe])return;2*Math.abs(De.mid-n.hingeV)*Math.sin(n.theta/2)+Ge>C.stretch||n.theta>=b?(n.snapped[Fe]=!0,n.snapAt[Fe]=d,n.bv-=560/C.geo.bridges.length):lt+=1}),lt===0&&(n.phase="free",n.bv-=150)}else if(n.phase==="free"){const K=Math.cos(n.theta*n.sign),Y=Math.sin(n.theta*n.sign),te=n.grab.x-n.hinge.x,ne=n.grab.y-n.hinge.y,fe=n.point.x-n.hinge.x-(te*K-ne*Y),ge=n.point.y-n.hinge.y-(te*Y+ne*K);n.sx+=(fe-n.sx)*(1-Math.exp(-O/.045)),n.sy+=(ge-n.sy)*(1-Math.exp(-O/.045));const $e=b*.55+Ve(n.pvx*9e-4*n.sign,-.3,.3);n.theta+=($e-n.theta)*(1-Math.exp(-O/.12))}else n.phase==="drop"?(n.age+=O,n.vy+=Bn*O,n.sx+=n.vx*O,n.sy+=n.vy*O,n.theta+=n.spin*O,n.age>.16&&(n.fade=Ve(1-(n.age-.16)/.42,0,1)),n.fade<=0&&(n.phase="idle",Je())):n.phase==="return"&&(n.thetaV+=(-300*n.theta-24*n.thetaV)*O,n.theta+=n.thetaV*O,n.sx+=(0-n.sx)*(1-Math.exp(-O/.07)),n.sy+=(0-n.sy)*(1-Math.exp(-O/.07)),Math.abs(n.theta)<8e-4&&Math.abs(n.thetaV)<.01&&Math.hypot(n.sx,n.sy)<.05&&(n.theta=0,n.thetaV=0,n.sx=0,n.sy=0,n.snapped=[],n.snapAt=[],n.span=[],n.phase="idle"));n.bv+=(-520*n.bx-30*n.bv)*O,n.bx+=n.bv*O;const ee=Qe(d),oe=Math.abs(n.bx)>.02||Math.abs(n.bv)>.5;n.phase!=="idle"||oe||ee?n.raf=requestAnimationFrame(it):(n.bx=0,n.bv=0,Qe(d),n.raf=0)},et=()=>{const d=Z.current;d.raf||(d.last=performance.now(),d.raf=requestAnimationFrame(it))},Ne=()=>{const d=Z.current;cancelAnimationFrame(d.raf),Object.assign(d,{raf:0,phase:"idle",id:null,theta:0,thetaV:0,sx:0,sy:0,fade:1,age:0,bx:0,bv:0}),d.snapped=[],d.snapAt=[],d.span=[],Me.current&&(Me.current.style.visibility=""),Qe(performance.now())};x.useEffect(()=>{if(Se){Z.current.phase==="idle"&&Me.current&&(Me.current.style.visibility="hidden");return}S(!1),Ne()},[Se]),x.useEffect(()=>{Ne()},[k]),x.useEffect(()=>{const d=Z.current;return()=>cancelAnimationFrame(d.raf)},[]);const ze=d=>{const n=J.current?.getBoundingClientRect();if(!n)return{x:0,y:0};const C=n.width/m||1;return{x:(d.clientX-n.left)/C,y:(d.clientY-n.top)/C}},rt=()=>{const d=Z.current;cancelAnimationFrame(d.raf),d.raf=0,d.phase="idle",S(!0),Je()},at=d=>{const n=Z.current;if(P||Se||d.button!==0||n.id!==null||n.phase==="drop")return;try{d.currentTarget.setPointerCapture(d.pointerId)}catch{}n.phase==="return"&&n.snapped.some(Boolean)&&Ne();const C=ze(d);if(n.id=d.pointerId,n.start=C,n.point=C,n.pt=performance.now(),n.pvx=0,n.pvy=0,n.theta<.01){const K=(k.vertical?C.x:C.y)<k.cross/2,Y=k.ends[K?1:0];n.sign=(K?1:-1)*(k.vertical?-1:1),n.hinge={x:Y.x,y:Y.y},n.hingeV=Y.v,Me.current&&(Me.current.style.transformOrigin=`${n.hinge.x}px ${n.hinge.y}px`)}const O=Math.cos(-n.theta*n.sign),b=Math.sin(-n.theta*n.sign),ee=C.x-n.sx-n.hinge.x,oe=C.y-n.sy-n.hinge.y;n.grab={x:n.hinge.x+ee*O-oe*b,y:n.hinge.y+ee*b+oe*O},n.a0=Math.atan2(n.grab.y-n.hinge.y,n.grab.x-n.hinge.x)-n.theta*n.sign/.92,n.phase="held",n.thetaV=0,ve.set(0),ye.set(0),me(!0),ke.current.reduce||et()},p=d=>{const n=Z.current;if(n.id!==d.pointerId)return;const C=ze(d),O=performance.now(),b=Math.max(.004,(O-n.pt)/1e3);n.pvx+=((C.x-n.point.x)/b-n.pvx)*.35,n.pvy+=((C.y-n.point.y)/b-n.pvy)*.35,n.pt=O,n.point=C},f=d=>{const n=Z.current;if(n.id===d.pointerId){n.id=null;try{d.currentTarget.hasPointerCapture(d.pointerId)&&d.currentTarget.releasePointerCapture(d.pointerId)}catch{}if(me(!1),ke.current.reduce){d.type==="pointerup"&&Math.hypot(n.point.x-n.start.x,n.point.y-n.start.y)>28?rt():Ne();return}if(n.phase==="free"&&d.type!=="pointerup")n.phase="return";else if(n.phase==="free"){const C=performance.now()-n.pt>80;n.vx=C?0:Ve(n.pvx,-1600,1600),n.vy=C?0:Ve(n.pvy,-1600,1200),n.spin=Ve(n.vx*.004,-6,6)+1.2*n.sign,n.age=0,n.phase="drop"}else n.phase==="held"&&(n.phase="return");et()}},U=d=>{const n=Z.current;if(d.key==="Escape"&&n.id!==null){d.stopPropagation();const C=n.id;n.id=null,d.currentTarget.hasPointerCapture(C)&&d.currentTarget.releasePointerCapture(C),me(!1),ke.current.reduce?Ne():(n.phase="return",et());return}P||Se||n.id!==null||n.phase==="drop"||d.key!=="Enter"&&d.key!==" "||(d.preventDefault(),d.repeat||rt())};x.useEffect(()=>{const d=()=>{ve.set(0),ye.set(0)};if(!Q||xe||P){d();return}const n=C=>{const O=F.current;if(!O||C.pointerType==="touch"||Z.current.id!==null)return;const b=O.getBoundingClientRect(),ee=C.clientX-b.left-b.width/2,oe=C.clientY-b.top-b.height/2,K=Math.hypot(Math.max(0,Math.abs(ee)-b.width/2),Math.max(0,Math.abs(oe)-b.height/2)),Y=1-Ve(K/Math.max(1,ue),0,1),te=le*Y*Y*(3-2*Y);ye.set(Ve(ee/(b.width/2+ue*.4),-1,1)*te),ve.set(-Ve(oe/(b.height/2+ue*.4),-1,1)*te)};return window.addEventListener("pointermove",n),document.addEventListener("pointerleave",d),window.addEventListener("blur",d),()=>{window.removeEventListener("pointermove",n),document.removeEventListener("pointerleave",d),window.removeEventListener("blur",d)}},[Q,xe,P,le,ue,ve,ye]);const y={"--tt-w":`${m}px`,"--tt-h":`${v}px`,"--tt-stub":`${B}px`,"--tt-bg":q,"--tt-stub-bg":M||q,"--tt-ink":G,"--tt-edge":h||`color-mix(in srgb, ${G} 16%, transparent)`,"--tt-edge-w":w,"--tt-parallax":`${L}px`,"--tt-body-w":`${Be?m:m-B}px`,"--tt-body-h":`${Be?v-B:v}px`,"--tt-inset":`${Un}px`,"--tt-span":zn,"--tt-art-radius":`${a}px`,"--tt-fit":ie,height:`${v*ie}px`};return z("div",{ref:F,className:`tear-ticket${he?` ${he}`:""}`,"data-used":Se?"":void 0,"data-orientation":r,"data-shift":Se&&se?Be?"y":"x":void 0,"data-instant":tt?"":void 0,"data-grabbing":Ue?"":void 0,"data-disabled":P?"":void 0,style:y,children:[g("div",{ref:J,className:"tear-ticket__stage",children:z(Et.div,{className:"tear-ticket__plane",style:{transform:ot},children:[z("div",{ref:l,className:"tear-ticket__piece",children:[de?g("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${m} ${v}`,"aria-hidden":"true",children:g("path",{d:k.bodyOutline})}):null,z("div",{className:"tear-ticket__paper",style:{clipPath:`path('${k.body}')`},children:[o?z("div",{className:"tear-ticket__art",children:[g(Et.img,{className:"tear-ticket__image",src:o,alt:i,draggable:!1,style:xe?void 0:{transform:ft}}),s?g("div",{className:"tear-ticket__scrim"}):null]}):null,g(Et.div,{className:"tear-ticket__content",style:xe?void 0:{transform:je},children:e})]})]}),g("svg",{className:"tear-ticket__fibres","aria-hidden":"true",children:k.bridges.map((d,n)=>z("g",{children:[g("path",{ref:C=>{Le.current[n*2]=C}}),g("path",{ref:C=>{Le.current[n*2+1]=C}})]},n))}),z("div",{ref:Me,className:"tear-ticket__piece tear-ticket__piece--stub",role:"button",tabIndex:P||Se?-1:0,"aria-label":T,"aria-hidden":Se||void 0,"aria-disabled":P||void 0,onPointerDown:at,onPointerMove:p,onPointerUp:f,onPointerCancel:f,onLostPointerCapture:f,onKeyDown:U,onDragStart:d=>d.preventDefault(),children:[de?g("svg",{className:"tear-ticket__edge",viewBox:`0 0 ${m} ${v}`,"aria-hidden":"true",children:g("path",{d:k.stubOutline})}):null,g("div",{className:"tear-ticket__paper tear-ticket__paper--stub",style:{clipPath:`path('${k.stub}')`},children:g("div",{className:"tear-ticket__stub",children:t})})]})]})}),g("span",{className:"tear-ticket__sr",role:"status",children:Se?"Used":""})]})}const uo="m9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0",fo="0 0 245.25 214.5",On={common:{cardColor:"#f8fafc",groundColor:"#cbd5e1",inkColor:"#0f172a",badgeTextColor:"#ffffff",lineColor:"#94a3b8",colors:["#94a3b8","#cbd5e1","#e2e8f0","#93c5fd","#cbd5e1"]},uncommon:{cardColor:"#ecfdf5",groundColor:"#a7f3d0",inkColor:"#064e3b",badgeTextColor:"#ecfdf5",lineColor:"#34d399",colors:["#10b981","#34d399","#6ee7b7","#2dd4bf","#a7f3d0"]},rare:{cardColor:"#f0f9ff",groundColor:"#bae6fd",inkColor:"#0c4a6e",badgeTextColor:"#ffffff",lineColor:"#38bdf8",colors:["#06b6d4","#38bdf8","#818cf8","#67e8f9","#3b82f6"]},epic:{cardColor:"#faf5ff",groundColor:"#ddd6fe",inkColor:"#2e1065",badgeTextColor:"#ffffff",lineColor:"#a855f7",colors:["#a855f7","#d946ef","#818cf8","#f472b6","#c084fc"]},legendary:{cardColor:"#fffbeb",groundColor:"#fde68a",inkColor:"#451a03",badgeTextColor:"#fffbeb",lineColor:"#f59e0b",colors:["#f59e0b","#fbbf24","#fef08a","#fb923c","#facc15"]},mythic:{cardColor:"#fff1f2",groundColor:"#fecdd3",inkColor:"#4c0519",badgeTextColor:"#fff1f2",lineColor:"#f43f5e",colors:["#f43f5e","#fbbf24","#ec4899","#fde047","#a855f7"]}};function Dn(e,t){return e==="mythic"||t>=30?{texture:{...bt,colorBack:"#9f1239",colorFront:"#fde047",colorHighlight:"#fb7185",shape:"swirl",type:"4x4",size:.75,speed:.55},gradient:{...yt,colorLight:"#fef08a",colorMid:"#f43f5e",colorDark:"#881337"},layout:{...vt,inkColor:"#2a0612",watermarkColor:"#fef08a",watermarkOpacity:.55}}:e==="legendary"||t>=25?{texture:{...bt,colorBack:"#b45309",colorFront:"#fef08a",colorHighlight:"#fbbf24",shape:"warp",type:"random",size:.65,speed:.45},gradient:{...yt,colorLight:"#fef9c3",colorMid:"#f59e0b",colorDark:"#92400e"},layout:{...vt,inkColor:"#3b1804",watermarkColor:"#fef3c7",watermarkOpacity:.58}}:e==="epic"||t>=20?{texture:{...bt,colorBack:"#4c1d95",colorFront:"#e9d5ff",colorHighlight:"#c084fc",shape:"ripple",type:"4x4",size:.7,speed:.42},gradient:{...yt,colorLight:"#f3e8ff",colorMid:"#a855f7",colorDark:"#3b0764"},layout:{...vt,inkColor:"#1e0638",watermarkColor:"#f3e8ff",watermarkOpacity:.5}}:{texture:{...bt,colorBack:"#0369a1",colorFront:"#bae6fd",colorHighlight:"#38bdf8",shape:"wave",type:"random",size:.6,speed:.38},gradient:{...yt,colorLight:"#e0f2fe",colorMid:"#0ea5e9",colorDark:"#0c4a6e"},layout:{...vt,inkColor:"#062033",watermarkColor:"#e0f2fe",watermarkOpacity:.52}}}function Wn(e,t){if(t?.discount_percent)return t.discount_percent;const o=e.match(/(\d+)\s*%/);return o?parseInt(o[1],10):15}function Hn(e,t){if(t?.days)return t.days;const o=e.match(/\+?(\d+)\s*(?:Free\s*)?(?:VPS\s*)?Day/i);return o?parseInt(o[1],10):3}const Kn=({rarity:e,prizeLabel:t,prizeType:o,finalBolts:i,baseBolts:s,bonusBolts:a,multiplierApplied:r,sourceTag:c="VERTEX DROP",serial:_="#VT-2027",notice:u,badgeAwarded:m,delivery:v,isPreview:B=!1,servers:E=[],onClose:V,onBurnRecharge:W,onActivateFreeVps:D,onRedeemVpsDays:H})=>{const R=ho[e],[$,X]=x.useState(0),[j,Q]=x.useState(!1),[le,ue]=x.useState(!1),[L,I]=x.useState(!1),[q,G]=x.useState(!1),[de,h]=x.useState(E[0]?.id??0),w=x.useRef(null),[M,se]=x.useState(500);x.useEffect(()=>{E.length>0&&!de&&h(E[0].id)},[E,de]),x.useEffect(()=>{const S=setTimeout(()=>X(i),180);return()=>clearTimeout(S)},[i]),x.useEffect(()=>{const S=w.current;if(!S)return;const ie=()=>{se(Math.max(290,Math.min(540,S.clientWidth-8)))};ie();const A=new ResizeObserver(ie);return A.observe(S),()=>A.disconnect()},[o]);const P=On[e],T=Wn(t,v),he=Hn(t,v),xe=v?.voucher_code||"VTX-LOOTBAG",Ee=v?.expires_days||(T>=25?21:14),we=x.useMemo(()=>Dn(e,T),[e,T]),Re=x.useMemo(()=>o==="vps_nano_pass"?[{label:"PLAN",value:"VPS NANO · FREE"},{label:"RESOURCES",value:"13GB RAM · 3 vCPU"},{label:"STORAGE",value:"100GB NVMe · 0 BOLTs"}]:o==="two_x_token"?[{label:"BOOST",value:"2× NEXT SPIN"},{label:"LIMIT",value:"UP TO 1,000 BOLTs"},{label:"STORAGE",value:"SAVED TO LOOT BAG"}]:o==="site_slot"?[{label:"UPGRADE",value:"+1 FREE SITE SLOT"},{label:"DURATION",value:"PERMANENT"},{label:"STATUS",value:"APPLIED INSTANTLY"}]:[{label:"REWARD",value:i>0?`+${i.toLocaleString()} BOLTs`:t.toUpperCase()},{label:"TIER",value:`${R.label.toUpperCase()} · ${c.toUpperCase()}`},{label:"STATUS",value:r&&r>1?`${r}× BOOST APPLIED`:"CREDITED TO WALLET"}],[o,i,t,R.label,c,r]),Se=()=>{typeof navigator<"u"&&navigator.clipboard&&navigator.clipboard.writeText(xe).catch(()=>{}),Q(!0),setTimeout(()=>Q(!1),1800)},Ue=async()=>{if(!L){I(!0);try{Vt.playVaultBurst("epic"),await W?.(v?.inventory_id??null,B),ue(!0)}finally{I(!1)}}},me=()=>{Vt.playVaultBurst("legendary"),setTimeout(()=>{D?.(v?.inventory_id??null,B)},420)},tt=async()=>{Vt.playVaultBurst(e),!(!de&&!B)&&(await H?.(v?.inventory_id??null,de,B),G(!0))};return z(Ze.div,{initial:{opacity:0,y:26,scale:.88,filter:"blur(8px)"},animate:{opacity:1,y:0,scale:1,filter:"blur(0px)"},exit:{opacity:0,y:18,scale:.94,filter:"blur(6px)"},transition:{type:"spring",stiffness:250,damping:24,mass:.85},className:"relative w-full max-w-[580px] mx-auto flex flex-col items-center",children:[g("div",{className:"pointer-events-none absolute -inset-12 rounded-full blur-3xl opacity-45",style:{background:`radial-gradient(circle, ${R.glow} 0%, transparent 66%)`}}),z(Ze.div,{initial:{opacity:0,y:-12},animate:{opacity:1,y:0},transition:{delay:.08,type:"spring",stiffness:320,damping:26},className:"relative z-10 flex flex-col items-center text-center mb-3",children:[z("div",{className:"flex items-center gap-2 mb-1.5",children:[z("span",{className:"inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.2em]",style:{color:R.text,background:`${R.color}24`,border:`1px solid ${R.border}`,boxShadow:`0 0 22px ${R.glow}`},children:[g(ko,{className:"w-3.5 h-3.5"}),R.label," ",e==="mythic"?"JACKPOT":"DROP"]}),g("span",{className:"text-[10px] font-mono uppercase tracking-widest text-neutral-400",children:c})]}),B&&g("span",{className:"text-[10px] font-bold uppercase tracking-widest text-amber-300 bg-amber-500/15 border border-amber-500/35 px-2.5 py-0.5 rounded-full",children:"Admin Test Mode · Preview Only"})]}),z("div",{className:"relative z-10 w-full flex flex-col items-center",children:[o==="vps_voucher"&&z("div",{ref:w,className:"w-full flex flex-col items-center",children:[g(Ze.div,{initial:{rotateX:16,scale:.86,opacity:0},animate:{rotateX:0,scale:1,opacity:1},transition:{delay:.1,type:"spring",stiffness:230,damping:22},className:"drop-shadow-[0_24px_48px_rgba(0,0,0,0.65)]",children:g(Tn,{name:`-${T}% OFF VPS`,presenter:"VERTEX CLOUD PRESENTS",event:"VPS DISCOUNT VOUCHER",venue:`CODE: ${xe}`,dates:`VALID ${Ee} DAYS`,stubText:"VOUCHER",watermark:`-${T}%`,width:M,texture:we.texture,gradient:we.gradient,layout:we.layout,tilt:{maxTilt:11,scale:1.03,glare:.2}})}),z("div",{className:"mt-4 flex flex-wrap items-center justify-center gap-2.5",children:[g("button",{type:"button",onClick:Se,className:"inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 hover:bg-white/15 px-4 py-2.5 text-xs font-bold text-white transition cursor-pointer",children:j?z(_t,{children:[g(To,{className:"w-4 h-4 text-emerald-400"}),"Copied ",xe,"!"]}):z(_t,{children:[g(Ao,{className:"w-4 h-4 text-cyan-300"}),"Copy Code: ",g("span",{className:"font-mono text-cyan-200",children:xe})]})}),g("button",{type:"button",onClick:V,className:"rounded-xl px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-neutral-950 transition cursor-pointer hover:brightness-110",style:{background:`linear-gradient(135deg, ${R.text}, ${R.color})`},children:"Save & Continue"})]})]}),o==="wheel_recharge"&&z("div",{className:"w-full max-w-[440px] flex flex-col items-center",children:[g("div",{className:"w-full rounded-2xl overflow-hidden border border-rose-500/35 shadow-[0_24px_60px_rgba(244,63,94,0.28)]",children:g(Vn,{label:"Hold to Burn Cooldown",holdMs:1250,burnMs:2100,background:"#0d111d",afterBackground:"#070a12",glow:"#f43f5e",colors:["#2e1065","#be123c","#f59e0b","#fef3c7"],onConfirm:Ue,style:{width:"100%",minHeight:280},after:z("div",{className:"flex flex-col items-center justify-center text-center px-6 py-6",children:[g("div",{className:"w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mb-3",children:g(jt,{className:"w-6 h-6 text-emerald-300"})}),g("div",{className:"text-lg font-black text-white",children:"Cooldown Burned!"}),g("p",{className:"text-xs text-neutral-300 mt-1 max-w-xs",children:B?"Preview complete — in live mode this instantly resets your Daily Wheel timer.":"Your Daily Wheel cooldown has been completely wiped. Spin again right now!"}),g("button",{type:"button",onClick:V,className:"mt-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-neutral-950 shadow-lg hover:brightness-110 transition cursor-pointer",children:"Spin Again Now"})]}),children:z("div",{className:"flex flex-col items-center text-center pt-1",children:[z("span",{className:"inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-[0.2em] text-rose-300 mb-2",children:[g(jt,{className:"w-3.5 h-3.5"})," VERTEX COOLDOWN INCINERATOR"]}),g("h3",{className:"text-xl font-black text-white leading-tight",children:"Wheel Recharge Token"}),g("p",{className:"text-xs text-neutral-300 mt-1.5 max-w-[290px]",children:"Press & hold below to incinerate your Daily Wheel cooldown immediately, or save it in your Loot Bag."})]})})}),!le&&g("button",{type:"button",onClick:V,className:"mt-3.5 text-xs font-semibold text-neutral-400 hover:text-white underline underline-offset-4 transition cursor-pointer",children:"Save to Loot Bag for later"})]}),o==="vps_nano_pass"&&z("div",{className:"w-full flex flex-col items-center",children:[g("div",{className:"w-full max-w-[360px] h-[340px] -mb-3",children:g(to,{fields:Re,link:"https://vertexnodes.top",badge:"VT",footer:"vertexnodes.top",serial:_,markPath:uo,markViewBox:fo,autoSpin:!0,spinSpeed:30,defaultAngle:16,background:"transparent",cardColor:P.cardColor,groundColor:P.groundColor,inkColor:P.inkColor,badgeTextColor:P.badgeTextColor,lineColor:P.lineColor,colors:P.colors,style:{width:"100%",height:"100%"},ariaLabel:"Vertex Free VPS Nano Pass"})}),g("div",{className:"w-full flex justify-center mt-1",children:g(co,{orientation:"horizontal",width:420,height:106,stubSize:154,radius:16,holes:7,holeSize:5,rotate:0,tilt:!0,tiltMax:6,background:"#0f172a",stubBackground:"#064e3b",color:"#ecfdf5",borderColor:"rgba(52, 211, 153, 0.55)",onTear:me,ariaLabel:"Tear off stub to deploy your Free VPS Nano",stub:z("div",{className:"w-full h-full flex flex-col items-center justify-center px-3 text-center",children:[g("span",{className:"text-[10px] font-black uppercase tracking-[0.18em] text-emerald-300",children:"PULL TO TEAR"}),g("span",{className:"text-xs font-extrabold text-white mt-0.5",children:"ACTIVATE VPS"}),g("span",{className:"text-[10px] text-emerald-200/80 mt-0.5",children:"Drag stub →"})]}),children:z("div",{className:"w-full h-full flex flex-col justify-center px-5",children:[g("span",{className:"text-[10px] font-mono uppercase tracking-[0.18em] text-amber-300",children:"FREE 1-MONTH SERVER PASS"}),g("div",{className:"text-sm font-black text-white mt-0.5",children:"VPS Nano · 0 BOLTs Deploy"}),g("div",{className:"text-[11px] text-neutral-300 mt-0.5",children:"Opens Deploy Wizard locked to VPS Nano"})]})})}),g("button",{type:"button",onClick:V,className:"mt-3 text-xs font-semibold text-neutral-400 hover:text-white underline underline-offset-4 transition cursor-pointer",children:"Keep in Loot Bag for later"})]}),o==="vps_days"&&g("div",{className:"w-full flex flex-col items-center",children:q?z("div",{className:"rounded-2xl border border-emerald-500/35 bg-emerald-950/40 px-6 py-6 text-center max-w-sm",children:[g($o,{className:"w-10 h-10 text-emerald-400 mx-auto mb-2"}),z("div",{className:"text-base font-black text-white",children:["+",he," Free VPS Days Applied!"]}),g("p",{className:"text-xs text-emerald-200/80 mt-1",children:B?"Preview complete — in live mode your selected server expiry is extended immediately.":"Your server expiration timer has been extended."}),g("button",{type:"button",onClick:V,className:"mt-4 rounded-xl bg-emerald-500 px-6 py-2 text-xs font-extrabold uppercase tracking-wider text-neutral-950 cursor-pointer",children:"Done"})]}):z(_t,{children:[g(co,{orientation:"vertical",width:356,height:292,stubSize:92,radius:18,holes:11,holeSize:5,rotate:0,tilt:!0,tiltMax:7,background:"#0d1323",stubBackground:e==="legendary"||e==="mythic"?"#78350f":"#3b0764",color:"#f8fafc",borderColor:R.border,disabled:!B&&E.length===0,onTear:tt,ariaLabel:`Tear stub to add +${he} free VPS days`,stub:z("div",{className:"w-full h-full flex flex-col items-center justify-center text-center px-4",children:[g("span",{className:"text-[10px] font-black uppercase tracking-[0.22em] text-amber-200",children:!B&&E.length===0?"NO SERVER YET":"DRAG DOWN TO TEAR"}),g("span",{className:"text-sm font-black text-white mt-0.5",children:!B&&E.length===0?"SAVE TO LOOT BAG":`APPLY +${he} DAYS`})]}),children:z("div",{className:"w-full h-full flex flex-col justify-between p-5",children:[z("div",{children:[z("div",{className:"flex items-center justify-between",children:[g("span",{className:"text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300",children:"VERTEX EXTENSION PASS"}),g("span",{className:"text-[10px] font-mono text-neutral-400",children:_})]}),z("div",{className:"mt-2 text-2xl font-black text-white tracking-tight",children:["+",he," Free VPS Days"]}),g("p",{className:"text-[11px] text-neutral-400 mt-0.5",children:"Instantly extends server expiry & activity window."})]}),z("div",{className:"pt-2",onPointerDown:S=>S.stopPropagation(),children:[z("label",{className:"text-[10px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1 mb-1",children:[g(Eo,{className:"w-3.5 h-3.5 text-cyan-400"}),"Target Server"]}),E.length>0?g("select",{value:de,onChange:S=>h(Number(S.target.value)),className:"w-full rounded-lg bg-black/70 border border-white/15 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400",children:E.map(S=>g("option",{value:S.id,className:"bg-neutral-900",children:S.name},S.id))}):g("div",{className:"rounded-lg bg-black/40 border border-white/10 px-3 py-1.5 text-[11px] text-neutral-400",children:B?"Preview Server · vps-demo-01 (Test Mode)":"Deploy a VPS first — item is safely stored in Loot Bag."})]})]})}),g("button",{type:"button",onClick:V,className:"mt-3.5 text-xs font-semibold text-neutral-400 hover:text-white underline underline-offset-4 transition cursor-pointer",children:"Save to Loot Bag for later"})]})}),o!=="vps_voucher"&&o!=="wheel_recharge"&&o!=="vps_nano_pass"&&o!=="vps_days"&&z("div",{className:"w-full flex flex-col items-center",children:[g("div",{className:"w-full max-w-[390px] h-[390px]",children:g(to,{fields:Re,link:"https://vertexnodes.top",badge:"VT",footer:"vertexnodes.top",serial:_,markPath:uo,markViewBox:fo,autoSpin:!0,spinSpeed:28,defaultAngle:18,background:"transparent",cardColor:P.cardColor,groundColor:P.groundColor,inkColor:P.inkColor,badgeTextColor:P.badgeTextColor,lineColor:P.lineColor,colors:P.colors,style:{width:"100%",height:"100%"},ariaLabel:`Vertex ${t} Pass`})}),z(Ze.div,{initial:{opacity:0,y:14},animate:{opacity:1,y:0},transition:{delay:.16,type:"spring",stiffness:280,damping:25},className:"flex flex-col items-center text-center -mt-3",children:[i>0?z("div",{className:"inline-flex items-center gap-2 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-2",children:[g(Uo,{className:"w-5 h-5 text-amber-400"}),z("span",{className:"text-2xl font-black text-amber-300 tabular-nums",children:["+",g(Vo,{value:$})]}),g("span",{className:"text-xs font-extrabold uppercase tracking-wider text-amber-200/80",children:"BOLTs"})]}):g("div",{className:"text-lg font-black text-white",children:t}),s!==void 0&&a!==void 0&&a>0&&z("p",{className:"text-[11px] font-semibold text-cyan-300 mt-1.5",children:["Base ",s.toLocaleString()," + ",a.toLocaleString()," Booster Bonus (",r,"×)"]}),g("p",{className:"text-[10px] text-neutral-400 mt-1",children:"Tip: Grab & flick the 3D pass to spin it!"}),g("button",{type:"button",onClick:V,className:"mt-3.5 rounded-xl px-8 py-2.5 text-xs font-extrabold uppercase tracking-widest text-neutral-950 shadow-lg hover:brightness-110 active:scale-[0.98] transition cursor-pointer",style:{background:`linear-gradient(135deg, ${R.text}, ${R.color})`,boxShadow:`0 10px 30px ${R.glow}`},children:"Collect & Continue"})]})]})]}),u&&g(Ze.div,{initial:{opacity:0,y:10},animate:{opacity:1,y:0},transition:{delay:.24},className:"relative z-10 mt-3 max-w-md rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-4 py-2 text-center text-xs font-medium text-emerald-200",children:u}),m&&z(Ze.div,{initial:{opacity:0,scale:.92},animate:{opacity:1,scale:1},transition:{delay:.28,type:"spring",stiffness:320,damping:24},className:"relative z-10 mt-3 max-w-md rounded-xl border border-amber-400/45 bg-amber-500/15 px-4 py-2 text-center text-xs font-bold text-amber-200 flex items-center justify-center gap-2",children:[g(Bo,{className:"w-4 h-4 text-amber-300 shrink-0"}),"Commemorative Badge Unlocked: ",m.label]})]})};export{Kn as R,Gn as a,Vt as s};
