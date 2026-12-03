import{r as w,j as n}from"./react-CNvHvvCs.js";import{C as A,r as j}from"./cosmetics-data-Cp_r_lGb.js";import{E as N}from"./index-B5oA-dqz.js";function E({effectId:c=null,auraItem:x=null,speciesId:m="cowdi",stage:d=0,layer:r="behind",petSize:f=140,overrides:y=null,configOverride:s=null}){const e=x||(c?A[c]:null),a=w.useMemo(()=>{if(!e&&!s)return null;const t=j(e,m,d,y);return s?{...t,...s}:t},[e,m,d,y,s]);if(!a||r==="front"&&a.layer!=="both")return null;const l=Math.max(1,Math.min(16,Number(a.count)||6)),o=Math.round(f*(Number(a.radius)||.62)),u=Math.max(1.2,6/Math.max(.25,Number(a.speed)||1)),p=Math.max(16,Math.round(f*.16)),g=[];for(let t=0;t<l;t++){const i=a.layer==="both"&&t%3===0;(r==="front"&&i||r==="behind"&&!i)&&g.push(t)}const b={left:`${50+(Number(a.offsetX)||0)*100}%`,top:`${50+(Number(a.offsetY)||0)*100}%`,transform:`translate(-50%, -50%) scale(${Number(a.scale)||1})`,opacity:Number(a.opacity??.85),zIndex:r==="front"?3:1,pointerEvents:"none"};return n.jsxs("div",{className:`pet-aura-layer pet-aura-${r} pet-aura-type-${a.type||"orbit"}`,style:b,"aria-hidden":"true",children:[r==="behind"&&n.jsx("div",{className:"pet-aura-glow",style:{width:`${Math.round(o*1.9)}px`,height:`${Math.round(o*1.9)}px`,background:`radial-gradient(circle, ${a.glowColor||"rgba(255,215,0,0.42)"} 0%, transparent 70%)`,borderColor:a.type==="ring"?a.glowColor||"rgba(255,215,0,0.55)":"transparent",animationDuration:`${u}s`}}),a.type!=="glow"&&g.map(t=>{const i=360/l*t,h=i*Math.PI/180,v=Math.round(Math.cos(h)*o),M=Math.round(Math.sin(h)*o*(a.type==="ring"?.82:.9)),$=`${(t/l*-u).toFixed(2)}s`;return n.jsx("span",{className:"pet-aura-particle",style:{"--aura-x":`${v}px`,"--aura-y":`${M}px`,"--aura-r":`${o}px`,"--aura-angle":`${i}deg`,animationDuration:`${u}s`,animationDelay:$},children:a.image?n.jsx("img",{src:a.image,alt:"",style:{width:p,height:p,objectFit:"contain"}}):n.jsx(N,{e:a.emoji||(e==null?void 0:e.emoji)||"✨",size:p})},t)}),n.jsx("style",{children:`
        .pet-aura-layer {
          position: absolute;
          width: 0;
          height: 0;
          pointer-events: none;
        }
        .pet-aura-glow {
          position: absolute;
          left: 0;
          top: 0;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          border: 2px solid transparent;
          animation: petAuraGlowPulse 3s ease-in-out infinite;
        }
        .pet-aura-type-ring .pet-aura-glow {
          border-style: dashed;
          animation: petAuraSpin 10s linear infinite;
        }
        .pet-aura-particle {
          position: absolute;
          left: 0;
          top: 0;
          transform: translate(calc(-50% + var(--aura-x)), calc(-50% + var(--aura-y)));
          filter: drop-shadow(0 2px 6px rgba(0,0,0,0.16));
        }
        .pet-aura-type-orbit .pet-aura-particle,
        .pet-aura-type-ring .pet-aura-particle {
          animation: petAuraOrbit linear infinite;
        }
        .pet-aura-type-rise .pet-aura-particle {
          animation: petAuraRise ease-in-out infinite;
        }
        .pet-aura-type-fall .pet-aura-particle {
          animation: petAuraFall ease-in-out infinite;
        }
        @keyframes petAuraGlowPulse {
          0%, 100% { transform: translate(-50%, -50%) scale(0.95); opacity: 0.72; }
          50% { transform: translate(-50%, -50%) scale(1.06); opacity: 1; }
        }
        @keyframes petAuraSpin {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
        @keyframes petAuraOrbit {
          from {
            transform: translate(-50%, -50%) rotate(var(--aura-angle)) translateX(var(--aura-r)) rotate(calc(-1 * var(--aura-angle)));
          }
          to {
            transform: translate(-50%, -50%) rotate(calc(var(--aura-angle) + 360deg)) translateX(var(--aura-r)) rotate(calc(-1 * (var(--aura-angle) + 360deg)));
          }
        }
        @keyframes petAuraRise {
          0% { transform: translate(calc(-50% + var(--aura-x) * 0.7), calc(-50% + var(--aura-r) * 0.7)) scale(0.8); opacity: 0; }
          25% { opacity: 0.95; }
          80% { opacity: 0.9; }
          100% { transform: translate(calc(-50% + var(--aura-x) * 0.85), calc(-50% - var(--aura-r) * 0.85)) scale(1.05); opacity: 0; }
        }
        @keyframes petAuraFall {
          0% { transform: translate(calc(-50% + var(--aura-x) * 0.85), calc(-50% - var(--aura-r) * 0.85)) rotate(-12deg); opacity: 0; }
          25% { opacity: 0.95; }
          80% { opacity: 0.9; }
          100% { transform: translate(calc(-50% + var(--aura-x) * 0.65), calc(-50% + var(--aura-r) * 0.85)) rotate(16deg); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .pet-aura-particle { display: none !important; }
          .pet-aura-glow { animation: none !important; opacity: 0.85 !important; }
        }
      `})]})}export{E as P};
