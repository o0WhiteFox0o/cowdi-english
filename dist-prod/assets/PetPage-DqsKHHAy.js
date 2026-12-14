import{r as l,j as e}from"./react-CNvHvvCs.js";import{I as n,E as j,u as Ae,c as Oe,a as Re,b as Le,n as Be,e as $e,P as fe,g as De,aw as Me,ax as Ye,d as Ke,ay as Ge,az as He,O as _,i as Qe,t as Ue,j as We,ac as M,aA as Y,H as Xe,G as Ve,k as qe,S as Je,C as Ze}from"./index-9L0T8wji.js";import{L as S}from"./router-BOo3HnLP.js";import{C as je}from"./cosmetics-data-Cp_r_lGb.js";import{P as we}from"./PetAura-BrqRG5ou.js";import{P as es}from"./PetSpeech-CDfUnXJf.js";import{B as P,S as Ne}from"./CollectionPage-BY5TwQkr.js";import"./react-dom-BE6ITXpc.js";import"./vendor-DtHKninq.js";import"./data-lessons-DYWoVgT1.js";import"./data-vocab-BlQJqcEv.js";import"./data-quiz-Qe99LTqT.js";function ss({oldEvo:t,newEvo:g,petName:w,onComplete:v,onSkip:A}){const[p,z]=l.useState("intro");l.useEffect(()=>{const I=setTimeout(()=>z("flashing"),500),d=setTimeout(()=>z("reveal"),3e3),F=setTimeout(()=>{z("done"),v&&v()},3800);return()=>{clearTimeout(I),clearTimeout(d),clearTimeout(F)}},[]);const h=p==="reveal"||p==="done"?g:t;return e.jsxs("div",{className:"cowdi-evo-overlay",role:"dialog","aria-label":"Pet đang tiến hóa",children:[e.jsx("div",{className:`cowdi-evo-rays ${p}`}),e.jsx("div",{className:"cowdi-evo-sparkles",children:Array.from({length:14}).map((I,d)=>e.jsx("span",{className:"cowdi-evo-spark",style:{left:`${d*73%100}%`,top:`${d*41%100}%`,animationDelay:`${d*137%1800}ms`},children:e.jsx(n,{name:"sparkles",size:22})},d))}),e.jsxs("div",{className:`cowdi-evo-stage ${p}`,children:[e.jsxs("div",{className:"cowdi-evo-pet-wrap",children:[h!=null&&h.image?e.jsx("img",{src:h.image,alt:h.name,className:"cowdi-evo-pet-img",draggable:!1}):e.jsx("span",{className:"cowdi-evo-pet-emoji emoji-big",children:e.jsx(j,{e:(h==null?void 0:h.emoji)||"🥚",size:144})}),e.jsx("div",{className:"cowdi-evo-flash"})]}),e.jsxs("div",{className:"cowdi-evo-caption",children:[p==="intro"&&e.jsxs("span",{children:[w||(t==null?void 0:t.name)," đang tiến hóa…"]}),p==="flashing"&&e.jsx("span",{children:"Một luồng sáng bao trùm…"}),(p==="reveal"||p==="done")&&e.jsxs("span",{className:"cowdi-evo-newname",children:[e.jsx(n,{name:"party",size:28})," ",g==null?void 0:g.name,"!"]})]})]}),e.jsx("button",{type:"button",className:"cowdi-evo-skip",onClick:A,children:"Bỏ qua ›"}),e.jsx("style",{children:`
        .cowdi-evo-overlay {
          position: fixed; inset: 0; z-index: 1200;
          background: radial-gradient(circle at 50% 50%, #1a1330 0%, #060410 70%);
          display: flex; align-items: center; justify-content: center;
          overflow: hidden;
          animation: cowdiEvoFadeIn 0.3s ease-out;
        }
        @keyframes cowdiEvoFadeIn { from { opacity: 0; } to { opacity: 1; } }

        .cowdi-evo-rays {
          position: absolute; inset: -25%;
          background: conic-gradient(from 0deg,
            rgba(255,255,255,0.0) 0deg, rgba(255,221,87,0.35) 12deg,
            rgba(255,255,255,0.0) 24deg, rgba(120,200,255,0.30) 36deg,
            rgba(255,255,255,0.0) 48deg, rgba(255,221,87,0.35) 60deg,
            rgba(255,255,255,0.0) 72deg);
          animation: cowdiEvoSpin 6s linear infinite;
          opacity: 0.6;
          mix-blend-mode: screen;
        }
        .cowdi-evo-rays.flashing { animation-duration: 1.5s; opacity: 0.95; }
        .cowdi-evo-rays.reveal   { animation-duration: 3s;   opacity: 0.85; }
        @keyframes cowdiEvoSpin { to { transform: rotate(360deg); } }

        .cowdi-evo-sparkles { position: absolute; inset: 0; pointer-events: none; }
        .cowdi-evo-spark {
          position: absolute; font-size: 1.4rem;
          animation: cowdiEvoSparkFloat 1.8s ease-in-out infinite;
          opacity: 0;
          filter: drop-shadow(0 0 6px #fff8a8);
        }
        @keyframes cowdiEvoSparkFloat {
          0%   { opacity: 0; transform: translateY(20px) scale(0.4); }
          50%  { opacity: 1; transform: translateY(-10px) scale(1.1); }
          100% { opacity: 0; transform: translateY(-40px) scale(0.6); }
        }

        .cowdi-evo-stage {
          position: relative; z-index: 2;
          display: flex; flex-direction: column; align-items: center; gap: 24px;
        }
        .cowdi-evo-pet-wrap {
          position: relative; width: 220px; height: 220px;
          display: flex; align-items: center; justify-content: center;
        }
        .cowdi-evo-pet-img {
          width: 100%; height: 100%; object-fit: contain;
          filter: drop-shadow(0 8px 24px rgba(0,0,0,0.6));
          animation: cowdiEvoBob 1.4s ease-in-out infinite;
        }
        .cowdi-evo-pet-emoji {
          font-size: 9rem; line-height: 1;
          animation: cowdiEvoBob 1.4s ease-in-out infinite;
        }
        @keyframes cowdiEvoBob {
          0%, 100% { transform: translateY(0) scale(1); }
          50%      { transform: translateY(-10px) scale(1.04); }
        }

        /* Flash overlay – white silhouette pulse during flashing phase */
        .cowdi-evo-flash {
          position: absolute; inset: 0;
          background: #fff; border-radius: 50%;
          opacity: 0; pointer-events: none;
          mix-blend-mode: screen;
        }
        .cowdi-evo-stage.flashing .cowdi-evo-flash {
          animation: cowdiEvoFlash 0.35s ease-in-out infinite alternate;
        }
        .cowdi-evo-stage.flashing .cowdi-evo-pet-img,
        .cowdi-evo-stage.flashing .cowdi-evo-pet-emoji {
          animation: cowdiEvoFlashShake 0.35s ease-in-out infinite alternate;
          filter: brightness(2) drop-shadow(0 0 30px #fff8a8);
        }
        @keyframes cowdiEvoFlash {
          from { opacity: 0; transform: scale(0.9); }
          to   { opacity: 0.85; transform: scale(1.15); }
        }
        @keyframes cowdiEvoFlashShake {
          0%   { transform: translateX(-6px) scale(1); }
          100% { transform: translateX(6px)  scale(1.08); }
        }

        /* Reveal: scale up burst */
        .cowdi-evo-stage.reveal .cowdi-evo-pet-img,
        .cowdi-evo-stage.reveal .cowdi-evo-pet-emoji {
          animation: cowdiEvoReveal 0.8s cubic-bezier(.2,1.4,.4,1) forwards;
        }
        @keyframes cowdiEvoReveal {
          0%   { transform: scale(0.4) rotate(-20deg); opacity: 0; filter: brightness(3); }
          60%  { transform: scale(1.25) rotate(8deg);  opacity: 1; filter: brightness(1.4); }
          100% { transform: scale(1) rotate(0); opacity: 1; filter: brightness(1); }
        }

        .cowdi-evo-caption {
          color: #fff; font-weight: 700; font-size: 1.15rem;
          text-shadow: 0 2px 8px rgba(0,0,0,0.6);
          letter-spacing: 0.5px;
          text-align: center; min-height: 1.8em;
        }
        .cowdi-evo-newname {
          font-size: 1.6rem;
          background: linear-gradient(90deg, #ffd86b, #ff9a3c);
          -webkit-background-clip: text; background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: cowdiEvoNamePop 0.6s ease-out;
        }
        @keyframes cowdiEvoNamePop {
          0%   { transform: scale(0.6); opacity: 0; }
          100% { transform: scale(1);   opacity: 1; }
        }

        .cowdi-evo-skip {
          position: absolute; top: 18px; right: 18px;
          background: rgba(255,255,255,0.12);
          color: #fff; border: 1px solid rgba(255,255,255,0.25);
          padding: 6px 14px; border-radius: 999px; font-size: 0.9rem;
          backdrop-filter: blur(8px);
          cursor: pointer;
        }
        .cowdi-evo-skip:hover { background: rgba(255,255,255,0.22); }
      `})]})}const ye={room_beach:"linear-gradient(180deg, rgba(79, 195, 247, 0.35) 0%, rgba(255, 224, 130, 0.5) 100%), url('/image/icons-ui/cosmetics/bg_beach.webp') center / cover no-repeat",room_forest:"linear-gradient(180deg, rgba(129, 199, 132, 0.35) 0%, rgba(200, 230, 201, 0.5) 100%), url('/image/icons-ui/cosmetics/bg_forest.webp') center / cover no-repeat",room_volcano:"linear-gradient(180deg, rgba(239, 83, 80, 0.35) 0%, rgba(255, 205, 210, 0.5) 100%), url('/image/icons-ui/cosmetics/bg_volcano.webp') center / cover no-repeat",room_bamboo:"linear-gradient(180deg, rgba(174, 213, 129, 0.35) 0%, rgba(220, 237, 200, 0.5) 100%), url('/image/icons-ui/cosmetics/bg_bamboo.webp') center / cover no-repeat",room_space:"linear-gradient(180deg, rgba(26, 35, 126, 0.6) 0%, rgba(40, 53, 147, 0.75) 100%), url('/image/icons-ui/cosmetics/bg_space.webp') center / cover no-repeat",room_ocean:"linear-gradient(180deg, rgba(2, 119, 189, 0.45) 0%, rgba(3, 155, 229, 0.6) 100%), url('/image/icons-ui/cosmetics/bg_ocean.webp') center / cover no-repeat",room_deep_sea:"linear-gradient(180deg, rgba(2, 119, 189, 0.45) 0%, rgba(3, 155, 229, 0.6) 100%), url('/image/icons-ui/cosmetics/bg_ocean.webp') center / cover no-repeat",room_library:"url('/image/background_character/bg_library.webp') center / cover no-repeat",room_collection:"url('/image/background_character/bg_collection.webp') center / cover no-repeat",room_game_category:"url('/image/background_character/bg_game_category.webp') center / cover no-repeat",room_discovery:"url('/image/background_character/bg_discovery.webp') center / cover no-repeat",room_latest_updates:"url('/image/background_character/bg_latest_updates.webp') center / cover no-repeat",room_featured_events:"url('/image/background_character/bg_featured_events.webp') center / cover no-repeat"};function xs(){var ae,ie,te,ne,ce,oe,le,re,de,me;Ae(Je["/pet"]);const{petData:t,getActivePetWithDecay:g,feedPet:w,renamePet:v,useFood:A,completeDailyQuest:p,addCoins:z,evolvePet:K,starterState:h,resolveStarter:I}=Oe(),{userData:d,refreshWallet:F}=Re(),{user:N,authFetch:G}=Le(),[C,ke]=l.useState({map:{},overrides:null});l.useEffect(()=>{if(!N)return;let s=!1;return G("/api/shop/cosmetics").then(i=>i.ok?i.json():null).then(i=>{if(!s&&(i!=null&&i.ok)){const r=[...i.backgrounds||[],...i.effects||[]];ke({map:Object.fromEntries(r.map(f=>[f.id,f])),overrides:i.auraOverrides||null})}}).catch(()=>{}),()=>{s=!0}},[N,G]);const T=Be(),[Ee,H]=l.useState(!1),[O,Q]=l.useState(""),[R,U]=l.useState(!1),W=l.useRef(null),{register:X,dispatch:u,speech:L}=$e();l.useEffect(()=>{const s=X("pet",W);return u("screen_enter",{screen:"pet"}),s},[X,u]);const[c,k]=l.useState(null),[_e,V]=l.useState(!1),[Se,ze]=l.useState(""),a=g();t.activePetId||a!=null&&a.instanceId;const m=a?fe[a.speciesId]:null,o=a&&m?De(a.speciesId,a.evolution):null,b=m&&o&&m.evolutions[o.stage+1]||null,y=a?Me(a):null,q=a?Ye(a):0,B=a?Ke(a.needs):"happy",J=L&&L.slot==="pet"?L:null,Ie=d.wallet||{milk:d.availableXP||0,gem:0,stone:0},E=a?Ge(a,Ie):{ok:!1,checks:[]};async function Fe(){if(!(!E.ok||R||!t.activePetId)){U(!0);try{const s=await K(t.activePetId);s.ok?(F&&await F(),k({stage:"animation",oldEvo:o,newEvo:b,petName:a.customName}),T("Tiến hóa thành công! 🎉","success")):T(s.error||"Tiến hóa thất bại.","danger")}catch{T("Lỗi mạng khi tiến hóa.","danger")}finally{U(!1)}}}function Ce(){var i;if(!c)return;const s=`Cowdi của mình vừa tiến hóa thành ${((i=c.newEvo)==null?void 0:i.name)||"pet mới"}! 🎉
Học tiếng Anh chung cho vui nha 🐾`;ze(s),k(null),V(!0)}const Z=l.useMemo(()=>He.map(s=>({...s,done:t.dailyQuests.completed.includes(s.id),canClaim:s.check(d)&&!t.dailyQuests.completed.includes(s.id)})),[t.dailyQuests,d]),Te=Z.every(s=>s.done),ee=l.useMemo(()=>_.filter(s=>s.category==="food"&&t.ownedItems.includes(s.id)),[t.ownedItems]),$=l.useRef(a==null?void 0:a.evolution);l.useEffect(()=>{a&&($.current!=null&&a.evolution>$.current&&u("evolve_ok",{stage:a.evolution+1}),$.current=a.evolution)},[a==null?void 0:a.evolution,u]),l.useEffect(()=>{if((c==null?void 0:c.stage)==="animation"&&c.newEvo){const s=(c.newEvo.stage??((a==null?void 0:a.evolution)||0))+1;u("evolve_ok",{stage:s})}},[c,u]);function Pe(s){!s||!a||A(s.id)&&(u("feed"),T(`${a.customName} rất thích ${s.name}!`,"success"))}if(!a||!m){const s=Object.keys(t.collection||{}).length===0;return N&&s?e.jsx(as,{starterState:h,onRetry:()=>I()}):e.jsxs("div",{className:"text-center py-5 fade-in",children:[e.jsx("div",{style:{fontSize:"5rem"},className:"emoji-big",children:e.jsx(n,{name:"egg",size:96})}),e.jsx("h2",{className:"fw-bold mt-3",children:"Đang tải pet..."})]})}function se(){O.trim()&&v(t.activePetId,O.trim()),H(!1)}return e.jsxs("div",{className:"fade-in",children:[e.jsx("div",{className:"text-center mb-4",children:e.jsxs("h2",{className:"fw-bold",children:[e.jsx("span",{className:"me-2",children:e.jsx(n,{name:"paw",size:32})}),"Pet của bạn"]})}),e.jsxs("div",{className:"pet-display-card mb-4",children:[(()=>{var he,ge,xe,ue,be,ve;const s=(he=a==null?void 0:a.cosmetics)==null?void 0:he.room,i=s?C.map[s]||je[s]||_.find(x=>x.id===s):null,r=(ge=a==null?void 0:a.cosmetics)==null?void 0:ge.effect,f=r?C.map[r]||je[r]||_.find(x=>x.id===r):null,pe=(i==null?void 0:i.bgImage)||(i==null?void 0:i.imageUrl),D=s&&ye[s]||(pe?`url('${pe}') center / cover no-repeat${i!=null&&i.bgStyle?`, ${i.bgStyle}`:""}`:null)||(i==null?void 0:i.bgStyle)||(s==="room_beach"?ye.room_beach:void 0);return e.jsxs("div",{className:`pet-stage-container ${B} ${D?"has-custom-bg":""}`,style:{background:D||void 0,transition:"background 0.3s ease"},children:[((xe=a.cosmetics)==null?void 0:xe.hat)&&e.jsx("div",{className:"pet-hat-img",children:e.jsx(j,{e:((ue=_.find(x=>x.id===a.cosmetics.hat))==null?void 0:ue.emoji)||"",size:42})}),e.jsxs("div",{className:"pet-image-wrapper position-relative d-inline-flex align-items-center justify-content-center",children:[r&&e.jsx(we,{effectId:r,auraItem:f,speciesId:a.speciesId,stage:a.evolution||0,layer:"behind",petSize:150,overrides:C.overrides}),e.jsx("div",{style:{position:"relative",zIndex:2},children:e.jsx(Qe,{ref:W,petId:a.speciesId,stage:(a.evolution||0)+1,group:m.group,bond:We(a.skills),topSkill:Ue(a.skills),mode:"home",canvasBubble:!1,fallbackSrc:o==null?void 0:o.image,alt:(o==null?void 0:o.name)||a.customName,className:"pet-character-img",onClip:x=>x==="tap"&&u("pet_tap")})}),r&&e.jsx(we,{effectId:r,auraItem:f,speciesId:a.speciesId,stage:a.evolution||0,layer:"front",petSize:150,overrides:C.overrides})]}),((be=a.cosmetics)==null?void 0:be.outfit)&&e.jsx("div",{className:"pet-outfit-badge",children:e.jsx(j,{e:((ve=_.find(x=>x.id===a.cosmetics.outfit))==null?void 0:ve.emoji)||"",size:28})}),e.jsx("div",{className:"pet-mood-indicator",children:e.jsx(n,{name:B==="happy"?"smile":B==="sad"?"sad":"sick",size:26})})]})})(),e.jsxs("div",{className:"pet-info-section",children:[e.jsx("div",{className:"pet-name-area",children:Ee?e.jsxs("div",{className:"d-flex justify-content-center gap-2",children:[e.jsx("input",{type:"text",className:"form-control form-control-sm pet-name-input",value:O,onChange:s=>Q(s.target.value),maxLength:20,autoFocus:!0,onKeyDown:s=>s.key==="Enter"&&se()}),e.jsx("button",{className:"btn btn-sm btn-cowdi-primary",onClick:se,children:"✓"})]}):e.jsxs("h3",{className:"pet-name",children:[a.customName,e.jsx("button",{className:"btn btn-sm btn-link text-muted ms-1",onClick:()=>{H(!0),Q(a.customName)},title:"Đổi tên",children:e.jsx(n,{name:"pencil",size:16})})]})}),e.jsxs("div",{className:"pet-badges",children:[e.jsx("span",{className:"pet-badge",style:{background:(ae=M[m.element])==null?void 0:ae.bg,color:(ie=M[m.element])==null?void 0:ie.text},children:(te=M[m.element])==null?void 0:te.name}),e.jsx("span",{className:"pet-badge",style:{background:(ne=Y[m.rarity])==null?void 0:ne.bg,color:(ce=Y[m.rarity])==null?void 0:ce.text},children:(oe=Y[m.rarity])==null?void 0:oe.name}),e.jsxs("span",{className:"pet-badge pet-badge-power",children:[e.jsx(n,{name:"bolt",size:14})," ",q]})]}),e.jsx("div",{className:"pet-evolution-label",children:(o==null?void 0:o.name)||"Trứng"}),e.jsx("div",{style:{maxWidth:320,margin:"8px auto 0",minHeight:44},children:J?e.jsx(es,{speech:J,placement:"top"}):e.jsxs("div",{className:"text-muted small",children:["Chạm vào ",a.customName," để chơi cùng nha!"]})})]})]}),y&&e.jsxs("div",{className:"pet-section-card mb-3",children:[e.jsxs("div",{className:"pet-section-header",children:[e.jsx("span",{className:"pet-section-icon",children:e.jsx(n,{name:"bolt",size:22})}),e.jsx("span",{children:"Chỉ số chiến đấu"}),e.jsxs("span",{className:"badge bg-primary ms-auto",children:["Lực chiến: ",q]})]}),e.jsxs("div",{className:"row g-2 text-center",children:[e.jsx("div",{className:"col-6 col-sm-3",children:e.jsxs("div",{className:"p-2 border rounded bg-light d-flex flex-column align-items-center",children:[e.jsx("img",{src:P.hp,alt:"HP",style:{width:24,height:24,objectFit:"contain"},className:"mb-1"}),e.jsx("div",{className:"small text-muted fw-bold",children:"HP"}),e.jsx("div",{className:"fs-5 fw-bold text-success",children:y.hp})]})}),e.jsx("div",{className:"col-6 col-sm-3",children:e.jsxs("div",{className:"p-2 border rounded bg-light d-flex flex-column align-items-center",children:[e.jsx("img",{src:P.atk,alt:"ATK",style:{width:24,height:24,objectFit:"contain"},className:"mb-1"}),e.jsx("div",{className:"small text-muted fw-bold",children:"ATK"}),e.jsx("div",{className:"fs-5 fw-bold text-danger",children:y.atk})]})}),e.jsx("div",{className:"col-6 col-sm-3",children:e.jsxs("div",{className:"p-2 border rounded bg-light d-flex flex-column align-items-center",children:[e.jsx("img",{src:P.def,alt:"DEF",style:{width:24,height:24,objectFit:"contain"},className:"mb-1"}),e.jsx("div",{className:"small text-muted fw-bold",children:"DEF"}),e.jsx("div",{className:"fs-5 fw-bold text-primary",children:y.def.toFixed(1)})]})}),e.jsx("div",{className:"col-6 col-sm-3",children:e.jsxs("div",{className:"p-2 border rounded bg-light d-flex flex-column align-items-center",children:[e.jsx("img",{src:P.agi,alt:"AGI",style:{width:24,height:24,objectFit:"contain"},className:"mb-1"}),e.jsx("div",{className:"small text-muted fw-bold",children:"AGI"}),e.jsx("div",{className:"fs-5 fw-bold text-warning",children:y.agi.toFixed(1)})]})})]}),e.jsxs("div",{className:"small text-muted text-center mt-2",children:["Sát thương chí mạng: ",e.jsxs("span",{className:"fw-bold",children:["×",y.critMult.toFixed(2)]})]})]}),b?e.jsxs("div",{className:"pet-section-card mb-3",children:[e.jsxs("div",{className:"pet-section-header",children:[e.jsx("span",{className:"pet-section-icon",children:e.jsx(n,{name:"sparkle",size:22})}),e.jsxs("span",{children:["Tiến hóa tiếp theo: ",b.name]})]}),e.jsxs("div",{className:"pet-evo-preview d-flex align-items-center gap-3 mb-3",children:[b.image?e.jsx("img",{src:b.image,alt:b.name,className:"pet-evo-next-img",style:{width:64,height:64,objectFit:"contain"}}):e.jsx("span",{className:"pet-evo-next-emoji",children:e.jsx(j,{e:b.emoji,size:48})}),e.jsxs("div",{children:[e.jsx("div",{className:"fw-bold fs-5",children:b.name}),e.jsxs("div",{className:"small text-muted",children:["Cấp ",(o==null?void 0:o.stage)??0," → Cấp ",((o==null?void 0:o.stage)??0)+1]})]})]}),e.jsxs("div",{className:"mb-3",children:[e.jsx("div",{className:"small fw-bold text-muted mb-2",children:"Điều kiện tiến hóa:"}),e.jsx("div",{className:"d-flex flex-column gap-2",children:E.checks.map((s,i)=>e.jsxs("div",{className:"d-flex justify-content-between align-items-center small p-2 rounded border bg-light",children:[e.jsxs("span",{children:[s.key==="milk"&&"🥛 Sữa",s.key==="gem"&&"💎 Gem",s.key==="stone"&&"🪨 Đá nguyên tố",s.key==="totalSkills"&&"📚 Tổng điểm 4 kỹ năng",s.kind==="skill"&&`🎯 Kỹ năng ${s.key}`]}),e.jsxs("span",{className:s.ok?"text-success fw-bold":"text-danger fw-bold",children:[s.have," / ",s.need," ",s.ok?"✓":"✗"]})]},i))})]}),e.jsx("button",{type:"button",className:`btn w-100 py-2 fw-bold ${E.ok?"btn-success":"btn-secondary"}`,disabled:!E.ok||R,onClick:Fe,children:R?"Đang tiến hóa...":E.ok?"✨ Tiến hóa ngay!":"Chưa đủ điều kiện"})]}):e.jsx("div",{className:"pet-section-card mb-3 text-center py-3",children:e.jsx("span",{className:"badge bg-warning text-dark fs-6",children:"👑 Pet đã đạt cấp tối đa"})}),e.jsxs("div",{className:"pet-section-card mb-3",children:[e.jsxs("div",{className:"pet-section-header",children:[e.jsx("span",{className:"pet-section-icon",children:e.jsx(n,{name:"heart",size:22})}),e.jsx("span",{children:"Trạng thái"})]}),e.jsx("div",{className:"pet-needs-grid",children:[{key:"energy",icon:"🍎",label:"Năng lượng",color:"#4CAF50",gradient:"linear-gradient(90deg, #66BB6A, #43A047)"},{key:"happiness",icon:"😊",label:"Vui vẻ",color:"#FFC107",gradient:"linear-gradient(90deg, #FFD54F, #FFC107)"},{key:"health",icon:"💤",label:"Sức khỏe",color:"#EF5350",gradient:"linear-gradient(90deg, #EF5350, #E53935)"},{key:"knowledge",icon:"📚",label:"Kiến thức",color:"#AB47BC",gradient:"linear-gradient(90deg, #CE93D8, #AB47BC)"}].map(s=>e.jsxs("div",{className:"pet-need-item",children:[e.jsx("div",{className:"pet-need-icon",children:e.jsx(j,{e:s.icon,size:26})}),e.jsxs("div",{className:"pet-need-info",children:[e.jsxs("div",{className:"pet-need-label",children:[e.jsx("span",{children:s.label}),e.jsxs("span",{className:a.needs[s.key]<30?"pet-need-critical":"",children:[a.needs[s.key],"%"]})]}),e.jsx("div",{className:"pet-need-bar",children:e.jsx("div",{className:"pet-need-fill",style:{width:`${a.needs[s.key]}%`,background:a.needs[s.key]<30?"#EF5350":s.gradient}})})]})]},s.key))}),ee.length>0&&e.jsx("div",{className:"d-flex flex-wrap gap-2 mt-3 pt-2 border-top",children:ee.map(s=>e.jsxs("button",{type:"button",className:"btn btn-sm btn-outline-cowdi d-inline-flex align-items-center gap-1",onClick:()=>Pe(s),children:[e.jsx(j,{e:s.emoji,size:16})," Cho ăn ",s.name]},s.id))})]}),e.jsxs("div",{className:"pet-section-card mb-3",children:[e.jsxs("div",{className:"pet-section-header",children:[e.jsx("span",{className:"pet-section-icon",children:e.jsx(n,{name:"chart",size:22})}),e.jsx("span",{children:"Kỹ năng"})]}),e.jsx("div",{className:"pet-skills-grid",children:Object.entries(Xe).map(([s,i])=>{const r=a.skills[s]||0,f=Ze(r);return e.jsxs("div",{className:"pet-skill-card",style:{"--skill-color":i.color},children:[e.jsx("div",{className:"pet-skill-icon",children:Ne[s]?e.jsx("img",{src:Ne[s],alt:i.name,style:{width:34,height:34,objectFit:"contain"}}):e.jsx(n,{name:Ve[s],size:30})}),e.jsxs("div",{className:"pet-skill-level",children:["Lv.",f]}),e.jsx("div",{className:"pet-skill-name",children:i.name}),e.jsx("div",{className:"pet-skill-bar",children:e.jsx("div",{className:"pet-skill-fill",style:{width:`${Math.min(100,r%50*2)}%`}})}),e.jsxs("div",{className:"pet-skill-pts",children:[r," pts"]})]},s)})})]}),e.jsxs("div",{className:"pet-section-card mb-3",children:[e.jsxs("div",{className:"pet-section-header",children:[e.jsx("span",{className:"pet-section-icon",children:e.jsx(n,{name:"clipboard",size:22})}),e.jsx("span",{children:"Nhiệm vụ hàng ngày"}),Te&&e.jsx("span",{className:"pet-badge-done",children:"Hoàn thành!"})]}),Z.map(s=>e.jsxs("div",{className:`pet-quest-item ${s.done?"done":""}`,children:[e.jsx("span",{className:"pet-quest-check",children:e.jsx(n,{name:s.done?"check":"square",size:20})}),e.jsxs("div",{className:"pet-quest-info",children:[e.jsx("div",{className:"pet-quest-title",children:s.title}),e.jsx("div",{className:"pet-quest-desc",children:s.desc})]}),s.canClaim?e.jsxs("button",{className:"pet-quest-claim",onClick:()=>p(s.id),children:["+",s.reward," 🥛 Sữa"]}):e.jsxs("span",{className:"pet-quest-reward",children:["+",s.reward," 🥛"]})]},s.id))]}),e.jsxs("div",{className:"pet-quick-actions",children:[e.jsxs(S,{to:N!=null&&N.is_admin?"/lessons":"/",className:"pet-action-card",children:[e.jsx("div",{className:"pet-action-icon",children:e.jsx(n,{name:"grad",size:36})}),e.jsx("div",{className:"pet-action-label",children:"Học bài"}),e.jsxs("div",{className:"pet-action-hint",children:["+",e.jsx(n,{name:"apple",size:12})," +Skills"]})]}),e.jsxs(S,{to:"/practice",className:"pet-action-card",children:[e.jsx("div",{className:"pet-action-icon",children:e.jsx(n,{name:"gamepad",size:36})}),e.jsx("div",{className:"pet-action-label",children:"Luyện tập"}),e.jsxs("div",{className:"pet-action-hint",children:["+",e.jsx(n,{name:"smile",size:12})," +Skills"]})]}),e.jsxs(S,{to:"/collection",className:"pet-action-card",children:[e.jsx("div",{className:"pet-action-icon",children:e.jsx(n,{name:"box",size:36})}),e.jsx("div",{className:"pet-action-label",children:"Bộ sưu tập"}),e.jsxs("div",{className:"pet-action-hint",children:[Object.keys(t.collection).length,"/",Object.keys(fe).length," pet"]})]}),e.jsxs(S,{to:`/shop?from=pet&pet=${t.activePetId||""}`,className:"pet-action-card",children:[e.jsx("div",{className:"pet-action-icon",children:e.jsx(n,{name:"bag",size:36})}),e.jsx("div",{className:"pet-action-label",children:"Cửa hàng"}),e.jsxs("div",{className:"pet-action-hint",children:["🥛 ",(((le=d.wallet)==null?void 0:le.milk)||d.availableXP||0).toLocaleString("vi-VN")]})]})]}),(c==null?void 0:c.stage)==="animation"&&e.jsx(ss,{oldEvo:c.oldEvo,newEvo:c.newEvo,petName:c.petName,onComplete:()=>k(s=>s&&{...s,stage:"result"}),onSkip:()=>k(s=>s&&{...s,stage:"result"})}),(c==null?void 0:c.stage)==="result"&&e.jsxs("div",{className:"cowdi-evo-result-overlay",role:"dialog",children:[e.jsxs("div",{className:"cowdi-evo-result-card",children:[e.jsxs("div",{className:"cowdi-evo-result-title",children:[e.jsx(n,{name:"party",size:24})," ",c.petName," vừa tiến hóa!"]}),e.jsx("div",{className:"cowdi-evo-result-pet",children:(re=c.newEvo)!=null&&re.image?e.jsx("img",{src:c.newEvo.image,alt:c.newEvo.name}):e.jsx("span",{style:{fontSize:"6rem"},className:"emoji-big",children:e.jsx(j,{e:((de=c.newEvo)==null?void 0:de.emoji)||"✨",size:96})})}),e.jsx("div",{className:"cowdi-evo-result-name",children:(me=c.newEvo)==null?void 0:me.name}),e.jsxs("div",{className:"cowdi-evo-result-actions",children:[e.jsxs("button",{type:"button",className:"btn btn-cowdi-primary fw-bold",onClick:Ce,children:[e.jsx(n,{name:"gift",size:18})," Khoe & mời bạn"]}),e.jsx("button",{type:"button",className:"btn btn-outline-secondary",onClick:()=>k(null),children:"Đóng"})]})]}),e.jsx("style",{children:`
            .cowdi-evo-result-overlay {
              position: fixed; inset: 0; z-index: 1201;
              background: rgba(10, 6, 20, 0.78);
              display: flex; align-items: center; justify-content: center;
              padding: 20px;
              animation: cowdiEvoResultIn 0.3s ease-out;
            }
            @keyframes cowdiEvoResultIn { from { opacity: 0; } to { opacity: 1; } }
            .cowdi-evo-result-card {
              background: linear-gradient(180deg, #fff 0%, #fff7e3 100%);
              border-radius: 20px;
              padding: 28px 24px;
              max-width: 360px; width: 100%;
              text-align: center;
              box-shadow: 0 20px 60px rgba(0,0,0,0.5), 0 0 0 4px rgba(255,215,100,0.4);
              animation: cowdiEvoResultPop 0.45s cubic-bezier(.2,1.4,.4,1);
            }
            @keyframes cowdiEvoResultPop {
              0%   { transform: scale(0.7) translateY(20px); opacity: 0; }
              100% { transform: scale(1) translateY(0); opacity: 1; }
            }
            .cowdi-evo-result-title {
              font-size: 1.15rem; font-weight: 700; color: #6a3d00;
              margin-bottom: 14px;
            }
            .cowdi-evo-result-pet {
              width: 180px; height: 180px; margin: 0 auto 12px;
              display: flex; align-items: center; justify-content: center;
              background: radial-gradient(circle, #fffbe4 0%, transparent 70%);
            }
            .cowdi-evo-result-pet img {
              width: 100%; height: 100%; object-fit: contain;
              filter: drop-shadow(0 6px 14px rgba(0,0,0,0.2));
              animation: cowdiEvoResultBob 2s ease-in-out infinite;
            }
            @keyframes cowdiEvoResultBob {
              0%, 100% { transform: translateY(0); }
              50%      { transform: translateY(-8px); }
            }
            .cowdi-evo-result-name {
              font-size: 1.4rem; font-weight: 800;
              background: linear-gradient(90deg, #ff8c42, #ff5e62);
              -webkit-background-clip: text; background-clip: text;
              -webkit-text-fill-color: transparent;
              margin-bottom: 18px;
            }
            .cowdi-evo-result-actions {
              display: flex; flex-direction: column; gap: 10px;
            }
            .cowdi-evo-result-actions .btn { padding: 10px 18px; border-radius: 12px; }
          `})]}),e.jsx(qe,{open:_e,onClose:()=>V(!1),prefilledMessage:Se})]})}function as({starterState:t,onRetry:g}){const w=(t==null?void 0:t.status)||"idle",v=t==null?void 0:t.pendingInvite;return e.jsxs("div",{className:"text-center py-5 fade-in",style:{maxWidth:420,margin:"0 auto"},children:[e.jsx("div",{style:{fontSize:"5rem"},className:"emoji-big",children:e.jsx(n,{name:"egg",size:96})}),e.jsx("h2",{className:"fw-bold mt-3",children:"Chọn pet đầu tiên"}),w==="pending"&&v?e.jsxs(e.Fragment,{children:[e.jsx("p",{className:"text-muted",children:"Bạn có quà pet khởi đầu từ lời mời của bạn bè: nhận Cowdi hoặc quay 1 lượt miễn phí."}),e.jsx(S,{to:`/i/${v}`,className:"btn btn-cowdi-primary btn-lg w-100",children:"🎁 Chọn pet đầu tiên →"})]}):w==="error"?e.jsxs(e.Fragment,{children:[e.jsx("p",{className:"text-muted",children:(t==null?void 0:t.error)||"Không tải được pet."}),e.jsxs("button",{type:"button",className:"btn btn-cowdi-primary btn-lg w-100",onClick:g,children:[e.jsx(n,{name:"refresh",size:18})," Thử lại"]})]}):w==="checking"?e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"spinner-border text-cowdi-primary my-3",role:"status"}),e.jsx("p",{className:"text-muted",children:"Đang chuẩn bị pet cho bạn..."})]}):e.jsxs(e.Fragment,{children:[e.jsx("p",{className:"text-muted",children:"Bạn chưa có pet nào."}),e.jsx("button",{type:"button",className:"btn btn-cowdi-primary btn-lg w-100",onClick:g,children:"🐮 Nhận Cowdi"})]})]})}export{xs as default};
