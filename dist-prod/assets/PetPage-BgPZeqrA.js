import{r as o,j as e}from"./react-CNvHvvCs.js";import{I as t,E as b,u as Ce,c as Fe,a as Ie,b as Te,n as Pe,e as Ae,P as ue,g as Re,ak as Oe,al as Le,d as Be,am as $e,an as De,ao as k,i as Me,t as Ke,j as Ye,K as $,ap as D,D as Ge,C as He,k as Qe,S as We,z as Xe}from"./index-CnSwI5bb.js";import{L as E}from"./router-Czaw9YMG.js";import{a as be}from"./cosmetics-data-MDsu8QFB.js";import{P as Ue}from"./PetSpeech-C431cZ_h.js";import{B as T,S as fe}from"./CollectionPage-DELKCtPe.js";import"./react-dom-CxvtPLOl.js";import"./vendor-DVzZvczY.js";import"./data-lessons-vhlzF641.js";import"./data-vocab-DnLIfkrT.js";function Ve({oldEvo:i,newEvo:h,petName:j,onComplete:f,onSkip:P}){const[m,_]=o.useState("intro");o.useEffect(()=>{const S=setTimeout(()=>_("flashing"),500),l=setTimeout(()=>_("reveal"),3e3),z=setTimeout(()=>{_("done"),f&&f()},3800);return()=>{clearTimeout(S),clearTimeout(l),clearTimeout(z)}},[]);const p=m==="reveal"||m==="done"?h:i;return e.jsxs("div",{className:"cowdi-evo-overlay",role:"dialog","aria-label":"Pet đang tiến hóa",children:[e.jsx("div",{className:`cowdi-evo-rays ${m}`}),e.jsx("div",{className:"cowdi-evo-sparkles",children:Array.from({length:14}).map((S,l)=>e.jsx("span",{className:"cowdi-evo-spark",style:{left:`${l*73%100}%`,top:`${l*41%100}%`,animationDelay:`${l*137%1800}ms`},children:e.jsx(t,{name:"sparkles",size:22})},l))}),e.jsxs("div",{className:`cowdi-evo-stage ${m}`,children:[e.jsxs("div",{className:"cowdi-evo-pet-wrap",children:[p!=null&&p.image?e.jsx("img",{src:p.image,alt:p.name,className:"cowdi-evo-pet-img",draggable:!1}):e.jsx("span",{className:"cowdi-evo-pet-emoji emoji-big",children:e.jsx(b,{e:(p==null?void 0:p.emoji)||"🥚",size:144})}),e.jsx("div",{className:"cowdi-evo-flash"})]}),e.jsxs("div",{className:"cowdi-evo-caption",children:[m==="intro"&&e.jsxs("span",{children:[j||(i==null?void 0:i.name)," đang tiến hóa…"]}),m==="flashing"&&e.jsx("span",{children:"Một luồng sáng bao trùm…"}),(m==="reveal"||m==="done")&&e.jsxs("span",{className:"cowdi-evo-newname",children:[e.jsx(t,{name:"party",size:28})," ",h==null?void 0:h.name,"!"]})]})]}),e.jsx("button",{type:"button",className:"cowdi-evo-skip",onClick:P,children:"Bỏ qua ›"}),e.jsx("style",{children:`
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
      `})]})}const ve={room_beach:"linear-gradient(180deg, rgba(79, 195, 247, 0.35) 0%, rgba(255, 224, 130, 0.5) 100%), url('/image/icons-ui/cosmetics/bg_beach.webp') center / cover no-repeat",room_forest:"linear-gradient(180deg, rgba(129, 199, 132, 0.35) 0%, rgba(200, 230, 201, 0.5) 100%), url('/image/icons-ui/cosmetics/bg_forest.webp') center / cover no-repeat",room_volcano:"linear-gradient(180deg, rgba(239, 83, 80, 0.35) 0%, rgba(255, 205, 210, 0.5) 100%), url('/image/icons-ui/cosmetics/bg_volcano.webp') center / cover no-repeat",room_bamboo:"linear-gradient(180deg, rgba(174, 213, 129, 0.35) 0%, rgba(220, 237, 200, 0.5) 100%), url('/image/icons-ui/cosmetics/bg_bamboo.webp') center / cover no-repeat",room_space:"linear-gradient(180deg, rgba(26, 35, 126, 0.6) 0%, rgba(40, 53, 147, 0.75) 100%), url('/image/icons-ui/cosmetics/bg_space.webp') center / cover no-repeat",room_ocean:"linear-gradient(180deg, rgba(2, 119, 189, 0.45) 0%, rgba(3, 155, 229, 0.6) 100%), url('/image/icons-ui/cosmetics/bg_ocean.webp') center / cover no-repeat",room_deep_sea:"linear-gradient(180deg, rgba(2, 119, 189, 0.45) 0%, rgba(3, 155, 229, 0.6) 100%), url('/image/icons-ui/cosmetics/bg_ocean.webp') center / cover no-repeat",room_library:"url('/image/background_character/bg_library.webp') center / cover no-repeat",room_collection:"url('/image/background_character/bg_collection.webp') center / cover no-repeat",room_game_category:"url('/image/background_character/bg_game_category.webp') center / cover no-repeat",room_discovery:"url('/image/background_character/bg_discovery.webp') center / cover no-repeat",room_latest_updates:"url('/image/background_character/bg_latest_updates.webp') center / cover no-repeat",room_featured_events:"url('/image/background_character/bg_featured_events.webp') center / cover no-repeat"};function ls(){var Z,ee,se,ae,ie,te,ne,ce,oe,le;Ce(We["/pet"]);const{petData:i,getActivePetWithDecay:h,feedPet:j,renamePet:f,useFood:P,completeDailyQuest:m,addCoins:_,evolvePet:M,starterState:p,resolveStarter:S}=Fe(),{userData:l,refreshWallet:z}=Ie(),{user:C}=Te(),F=Pe(),[je,K]=o.useState(!1),[A,Y]=o.useState(""),[R,G]=o.useState(!1),H=o.useRef(null),{register:Q,dispatch:x,speech:O}=Ae();o.useEffect(()=>{const s=Q("pet",H);return x("screen_enter",{screen:"pet"}),s},[Q,x]);const[n,N]=o.useState(null),[we,W]=o.useState(!1),[Ne,ye]=o.useState(""),a=h();i.activePetId||a!=null&&a.instanceId;const d=a?ue[a.speciesId]:null,c=a&&d?Re(a.speciesId,a.evolution):null,u=d&&c&&d.evolutions[c.stage+1]||null,w=a?Oe(a):null,X=a?Le(a):0,L=a?Be(a.needs):"happy",U=O&&O.slot==="pet"?O:null,ke=l.wallet||{milk:l.availableXP||0,gem:0,stone:0},y=a?$e(a,ke):{ok:!1,checks:[]};async function Ee(){if(!(!y.ok||R||!i.activePetId)){G(!0);try{const s=await M(i.activePetId);s.ok?(z&&await z(),N({stage:"animation",oldEvo:c,newEvo:u,petName:a.customName}),F("Tiến hóa thành công! 🎉","success")):F(s.error||"Tiến hóa thất bại.","danger")}catch{F("Lỗi mạng khi tiến hóa.","danger")}finally{G(!1)}}}function _e(){var r;if(!n)return;const s=`Cowdi của mình vừa tiến hóa thành ${((r=n.newEvo)==null?void 0:r.name)||"pet mới"}! 🎉
Học tiếng Anh chung cho vui nha 🐾`;ye(s),N(null),W(!0)}const V=o.useMemo(()=>De.map(s=>({...s,done:i.dailyQuests.completed.includes(s.id),canClaim:s.check(l)&&!i.dailyQuests.completed.includes(s.id)})),[i.dailyQuests,l]),Se=V.every(s=>s.done),q=o.useMemo(()=>k.filter(s=>s.category==="food"&&i.ownedItems.includes(s.id)),[i.ownedItems]),B=o.useRef(a==null?void 0:a.evolution);o.useEffect(()=>{a&&(B.current!=null&&a.evolution>B.current&&x("evolve_ok",{stage:a.evolution+1}),B.current=a.evolution)},[a==null?void 0:a.evolution,x]),o.useEffect(()=>{if((n==null?void 0:n.stage)==="animation"&&n.newEvo){const s=(n.newEvo.stage??((a==null?void 0:a.evolution)||0))+1;x("evolve_ok",{stage:s})}},[n,x]);function ze(s){!s||!a||P(s.id)&&(x("feed"),F(`${a.customName} rất thích ${s.name}!`,"success"))}if(!a||!d){const s=Object.keys(i.collection||{}).length===0;return C&&s?e.jsx(qe,{starterState:p,onRetry:()=>S()}):e.jsxs("div",{className:"text-center py-5 fade-in",children:[e.jsx("div",{style:{fontSize:"5rem"},className:"emoji-big",children:e.jsx(t,{name:"egg",size:96})}),e.jsx("h2",{className:"fw-bold mt-3",children:"Đang tải pet..."})]})}function J(){A.trim()&&f(i.activePetId,A.trim()),K(!1)}return e.jsxs("div",{className:"fade-in",children:[e.jsx("div",{className:"text-center mb-4",children:e.jsxs("h2",{className:"fw-bold",children:[e.jsx("span",{className:"me-2",children:e.jsx(t,{name:"paw",size:32})}),"Pet của bạn"]})}),e.jsxs("div",{className:"pet-display-card mb-4",children:[(()=>{var I,re,de,me,pe,he,ge,xe;const s=(I=a==null?void 0:a.cosmetics)==null?void 0:I.room,r=s?be[s]||k.find(g=>g.id===s):null,v=s&&ve[s]||(r==null?void 0:r.bgStyle)||(s==="room_beach"?ve.room_beach:void 0);return e.jsxs("div",{className:`pet-stage-container ${L} ${v?"has-custom-bg":""}`,style:{background:v||void 0,transition:"background 0.3s ease"},children:[e.jsx("div",{className:"pet-floating-decor",children:((re=a.cosmetics)==null?void 0:re.effect)&&e.jsx("span",{className:"pet-effect-icon",children:e.jsx(b,{e:((de=be[a.cosmetics.effect])==null?void 0:de.emoji)||((me=k.find(g=>g.id===a.cosmetics.effect))==null?void 0:me.emoji)||"",size:30})})}),((pe=a.cosmetics)==null?void 0:pe.hat)&&e.jsx("div",{className:"pet-hat-img",children:e.jsx(b,{e:((he=k.find(g=>g.id===a.cosmetics.hat))==null?void 0:he.emoji)||"",size:42})}),e.jsx("div",{className:"pet-image-wrapper",children:e.jsx(Me,{ref:H,petId:a.speciesId,stage:(a.evolution||0)+1,group:d.group,bond:Ye(a.skills),topSkill:Ke(a.skills),mode:"home",canvasBubble:!1,fallbackSrc:c==null?void 0:c.image,alt:(c==null?void 0:c.name)||a.customName,className:"pet-character-img",onClip:g=>g==="tap"&&x("pet_tap")})}),((ge=a.cosmetics)==null?void 0:ge.outfit)&&e.jsx("div",{className:"pet-outfit-badge",children:e.jsx(b,{e:((xe=k.find(g=>g.id===a.cosmetics.outfit))==null?void 0:xe.emoji)||"",size:28})}),e.jsx("div",{className:"pet-mood-indicator",children:e.jsx(t,{name:L==="happy"?"smile":L==="sad"?"sad":"sick",size:26})})]})})(),e.jsxs("div",{className:"pet-info-section",children:[e.jsx("div",{className:"pet-name-area",children:je?e.jsxs("div",{className:"d-flex justify-content-center gap-2",children:[e.jsx("input",{type:"text",className:"form-control form-control-sm pet-name-input",value:A,onChange:s=>Y(s.target.value),maxLength:20,autoFocus:!0,onKeyDown:s=>s.key==="Enter"&&J()}),e.jsx("button",{className:"btn btn-sm btn-cowdi-primary",onClick:J,children:"✓"})]}):e.jsxs("h3",{className:"pet-name",children:[a.customName,e.jsx("button",{className:"btn btn-sm btn-link text-muted ms-1",onClick:()=>{K(!0),Y(a.customName)},title:"Đổi tên",children:e.jsx(t,{name:"pencil",size:16})})]})}),e.jsxs("div",{className:"pet-badges",children:[e.jsx("span",{className:"pet-badge",style:{background:(Z=$[d.element])==null?void 0:Z.bg,color:(ee=$[d.element])==null?void 0:ee.text},children:(se=$[d.element])==null?void 0:se.name}),e.jsx("span",{className:"pet-badge",style:{background:(ae=D[d.rarity])==null?void 0:ae.bg,color:(ie=D[d.rarity])==null?void 0:ie.text},children:(te=D[d.rarity])==null?void 0:te.name}),e.jsxs("span",{className:"pet-badge pet-badge-power",children:[e.jsx(t,{name:"bolt",size:14})," ",X]})]}),e.jsx("div",{className:"pet-evolution-label",children:(c==null?void 0:c.name)||"Trứng"}),e.jsx("div",{style:{maxWidth:320,margin:"8px auto 0",minHeight:44},children:U?e.jsx(Ue,{speech:U,placement:"top"}):e.jsxs("div",{className:"text-muted small",children:["Chạm vào ",a.customName," để chơi cùng nha!"]})})]})]}),w&&e.jsxs("div",{className:"pet-section-card mb-3",children:[e.jsxs("div",{className:"pet-section-header",children:[e.jsx("span",{className:"pet-section-icon",children:e.jsx(t,{name:"bolt",size:22})}),e.jsx("span",{children:"Chỉ số chiến đấu"}),e.jsxs("span",{className:"badge bg-primary ms-auto",children:["Lực chiến: ",X]})]}),e.jsxs("div",{className:"row g-2 text-center",children:[e.jsx("div",{className:"col-6 col-sm-3",children:e.jsxs("div",{className:"p-2 border rounded bg-light d-flex flex-column align-items-center",children:[e.jsx("img",{src:T.hp,alt:"HP",style:{width:24,height:24,objectFit:"contain"},className:"mb-1"}),e.jsx("div",{className:"small text-muted fw-bold",children:"HP"}),e.jsx("div",{className:"fs-5 fw-bold text-success",children:w.hp})]})}),e.jsx("div",{className:"col-6 col-sm-3",children:e.jsxs("div",{className:"p-2 border rounded bg-light d-flex flex-column align-items-center",children:[e.jsx("img",{src:T.atk,alt:"ATK",style:{width:24,height:24,objectFit:"contain"},className:"mb-1"}),e.jsx("div",{className:"small text-muted fw-bold",children:"ATK"}),e.jsx("div",{className:"fs-5 fw-bold text-danger",children:w.atk})]})}),e.jsx("div",{className:"col-6 col-sm-3",children:e.jsxs("div",{className:"p-2 border rounded bg-light d-flex flex-column align-items-center",children:[e.jsx("img",{src:T.def,alt:"DEF",style:{width:24,height:24,objectFit:"contain"},className:"mb-1"}),e.jsx("div",{className:"small text-muted fw-bold",children:"DEF"}),e.jsx("div",{className:"fs-5 fw-bold text-primary",children:w.def.toFixed(1)})]})}),e.jsx("div",{className:"col-6 col-sm-3",children:e.jsxs("div",{className:"p-2 border rounded bg-light d-flex flex-column align-items-center",children:[e.jsx("img",{src:T.agi,alt:"AGI",style:{width:24,height:24,objectFit:"contain"},className:"mb-1"}),e.jsx("div",{className:"small text-muted fw-bold",children:"AGI"}),e.jsx("div",{className:"fs-5 fw-bold text-warning",children:w.agi.toFixed(1)})]})})]}),e.jsxs("div",{className:"small text-muted text-center mt-2",children:["Sát thương chí mạng: ",e.jsxs("span",{className:"fw-bold",children:["×",w.critMult.toFixed(2)]})]})]}),u?e.jsxs("div",{className:"pet-section-card mb-3",children:[e.jsxs("div",{className:"pet-section-header",children:[e.jsx("span",{className:"pet-section-icon",children:e.jsx(t,{name:"sparkle",size:22})}),e.jsxs("span",{children:["Tiến hóa tiếp theo: ",u.name]})]}),e.jsxs("div",{className:"pet-evo-preview d-flex align-items-center gap-3 mb-3",children:[u.image?e.jsx("img",{src:u.image,alt:u.name,className:"pet-evo-next-img",style:{width:64,height:64,objectFit:"contain"}}):e.jsx("span",{className:"pet-evo-next-emoji",children:e.jsx(b,{e:u.emoji,size:48})}),e.jsxs("div",{children:[e.jsx("div",{className:"fw-bold fs-5",children:u.name}),e.jsxs("div",{className:"small text-muted",children:["Cấp ",(c==null?void 0:c.stage)??0," → Cấp ",((c==null?void 0:c.stage)??0)+1]})]})]}),e.jsxs("div",{className:"mb-3",children:[e.jsx("div",{className:"small fw-bold text-muted mb-2",children:"Điều kiện tiến hóa:"}),e.jsx("div",{className:"d-flex flex-column gap-2",children:y.checks.map((s,r)=>e.jsxs("div",{className:"d-flex justify-content-between align-items-center small p-2 rounded border bg-light",children:[e.jsxs("span",{children:[s.key==="milk"&&"🥛 Sữa",s.key==="gem"&&"💎 Gem",s.key==="stone"&&"🪨 Đá nguyên tố",s.key==="totalSkills"&&"📚 Tổng điểm 4 kỹ năng",s.kind==="skill"&&`🎯 Kỹ năng ${s.key}`]}),e.jsxs("span",{className:s.ok?"text-success fw-bold":"text-danger fw-bold",children:[s.have," / ",s.need," ",s.ok?"✓":"✗"]})]},r))})]}),e.jsx("button",{type:"button",className:`btn w-100 py-2 fw-bold ${y.ok?"btn-success":"btn-secondary"}`,disabled:!y.ok||R,onClick:Ee,children:R?"Đang tiến hóa...":y.ok?"✨ Tiến hóa ngay!":"Chưa đủ điều kiện"})]}):e.jsx("div",{className:"pet-section-card mb-3 text-center py-3",children:e.jsx("span",{className:"badge bg-warning text-dark fs-6",children:"👑 Pet đã đạt cấp tối đa"})}),e.jsxs("div",{className:"pet-section-card mb-3",children:[e.jsxs("div",{className:"pet-section-header",children:[e.jsx("span",{className:"pet-section-icon",children:e.jsx(t,{name:"heart",size:22})}),e.jsx("span",{children:"Trạng thái"})]}),e.jsx("div",{className:"pet-needs-grid",children:[{key:"energy",icon:"🍎",label:"Năng lượng",color:"#4CAF50",gradient:"linear-gradient(90deg, #66BB6A, #43A047)"},{key:"happiness",icon:"😊",label:"Vui vẻ",color:"#FFC107",gradient:"linear-gradient(90deg, #FFD54F, #FFC107)"},{key:"health",icon:"💤",label:"Sức khỏe",color:"#EF5350",gradient:"linear-gradient(90deg, #EF5350, #E53935)"},{key:"knowledge",icon:"📚",label:"Kiến thức",color:"#AB47BC",gradient:"linear-gradient(90deg, #CE93D8, #AB47BC)"}].map(s=>e.jsxs("div",{className:"pet-need-item",children:[e.jsx("div",{className:"pet-need-icon",children:e.jsx(b,{e:s.icon,size:26})}),e.jsxs("div",{className:"pet-need-info",children:[e.jsxs("div",{className:"pet-need-label",children:[e.jsx("span",{children:s.label}),e.jsxs("span",{className:a.needs[s.key]<30?"pet-need-critical":"",children:[a.needs[s.key],"%"]})]}),e.jsx("div",{className:"pet-need-bar",children:e.jsx("div",{className:"pet-need-fill",style:{width:`${a.needs[s.key]}%`,background:a.needs[s.key]<30?"#EF5350":s.gradient}})})]})]},s.key))}),q.length>0&&e.jsx("div",{className:"d-flex flex-wrap gap-2 mt-3 pt-2 border-top",children:q.map(s=>e.jsxs("button",{type:"button",className:"btn btn-sm btn-outline-cowdi d-inline-flex align-items-center gap-1",onClick:()=>ze(s),children:[e.jsx(b,{e:s.emoji,size:16})," Cho ăn ",s.name]},s.id))})]}),e.jsxs("div",{className:"pet-section-card mb-3",children:[e.jsxs("div",{className:"pet-section-header",children:[e.jsx("span",{className:"pet-section-icon",children:e.jsx(t,{name:"chart",size:22})}),e.jsx("span",{children:"Kỹ năng"})]}),e.jsx("div",{className:"pet-skills-grid",children:Object.entries(Ge).map(([s,r])=>{const v=a.skills[s]||0,I=Xe(v);return e.jsxs("div",{className:"pet-skill-card",style:{"--skill-color":r.color},children:[e.jsx("div",{className:"pet-skill-icon",children:fe[s]?e.jsx("img",{src:fe[s],alt:r.name,style:{width:34,height:34,objectFit:"contain"}}):e.jsx(t,{name:He[s],size:30})}),e.jsxs("div",{className:"pet-skill-level",children:["Lv.",I]}),e.jsx("div",{className:"pet-skill-name",children:r.name}),e.jsx("div",{className:"pet-skill-bar",children:e.jsx("div",{className:"pet-skill-fill",style:{width:`${Math.min(100,v%50*2)}%`}})}),e.jsxs("div",{className:"pet-skill-pts",children:[v," pts"]})]},s)})})]}),e.jsxs("div",{className:"pet-section-card mb-3",children:[e.jsxs("div",{className:"pet-section-header",children:[e.jsx("span",{className:"pet-section-icon",children:e.jsx(t,{name:"clipboard",size:22})}),e.jsx("span",{children:"Nhiệm vụ hàng ngày"}),Se&&e.jsx("span",{className:"pet-badge-done",children:"Hoàn thành!"})]}),V.map(s=>e.jsxs("div",{className:`pet-quest-item ${s.done?"done":""}`,children:[e.jsx("span",{className:"pet-quest-check",children:e.jsx(t,{name:s.done?"check":"square",size:20})}),e.jsxs("div",{className:"pet-quest-info",children:[e.jsx("div",{className:"pet-quest-title",children:s.title}),e.jsx("div",{className:"pet-quest-desc",children:s.desc})]}),s.canClaim?e.jsxs("button",{className:"pet-quest-claim",onClick:()=>m(s.id),children:["+",s.reward," 🥛 Sữa"]}):e.jsxs("span",{className:"pet-quest-reward",children:["+",s.reward," 🥛"]})]},s.id))]}),e.jsxs("div",{className:"pet-quick-actions",children:[e.jsxs(E,{to:C!=null&&C.is_admin?"/lessons":"/",className:"pet-action-card",children:[e.jsx("div",{className:"pet-action-icon",children:e.jsx(t,{name:"grad",size:36})}),e.jsx("div",{className:"pet-action-label",children:"Học bài"}),e.jsxs("div",{className:"pet-action-hint",children:["+",e.jsx(t,{name:"apple",size:12})," +Skills"]})]}),e.jsxs(E,{to:"/practice",className:"pet-action-card",children:[e.jsx("div",{className:"pet-action-icon",children:e.jsx(t,{name:"gamepad",size:36})}),e.jsx("div",{className:"pet-action-label",children:"Luyện tập"}),e.jsxs("div",{className:"pet-action-hint",children:["+",e.jsx(t,{name:"smile",size:12})," +Skills"]})]}),e.jsxs(E,{to:"/collection",className:"pet-action-card",children:[e.jsx("div",{className:"pet-action-icon",children:e.jsx(t,{name:"box",size:36})}),e.jsx("div",{className:"pet-action-label",children:"Bộ sưu tập"}),e.jsxs("div",{className:"pet-action-hint",children:[Object.keys(i.collection).length,"/",Object.keys(ue).length," pet"]})]}),e.jsxs(E,{to:`/shop?from=pet&pet=${i.activePetId||""}`,className:"pet-action-card",children:[e.jsx("div",{className:"pet-action-icon",children:e.jsx(t,{name:"bag",size:36})}),e.jsx("div",{className:"pet-action-label",children:"Cửa hàng"}),e.jsxs("div",{className:"pet-action-hint",children:["🥛 ",(((ne=l.wallet)==null?void 0:ne.milk)||l.availableXP||0).toLocaleString("vi-VN")]})]})]}),(n==null?void 0:n.stage)==="animation"&&e.jsx(Ve,{oldEvo:n.oldEvo,newEvo:n.newEvo,petName:n.petName,onComplete:()=>N(s=>s&&{...s,stage:"result"}),onSkip:()=>N(s=>s&&{...s,stage:"result"})}),(n==null?void 0:n.stage)==="result"&&e.jsxs("div",{className:"cowdi-evo-result-overlay",role:"dialog",children:[e.jsxs("div",{className:"cowdi-evo-result-card",children:[e.jsxs("div",{className:"cowdi-evo-result-title",children:[e.jsx(t,{name:"party",size:24})," ",n.petName," vừa tiến hóa!"]}),e.jsx("div",{className:"cowdi-evo-result-pet",children:(ce=n.newEvo)!=null&&ce.image?e.jsx("img",{src:n.newEvo.image,alt:n.newEvo.name}):e.jsx("span",{style:{fontSize:"6rem"},className:"emoji-big",children:e.jsx(b,{e:((oe=n.newEvo)==null?void 0:oe.emoji)||"✨",size:96})})}),e.jsx("div",{className:"cowdi-evo-result-name",children:(le=n.newEvo)==null?void 0:le.name}),e.jsxs("div",{className:"cowdi-evo-result-actions",children:[e.jsxs("button",{type:"button",className:"btn btn-cowdi-primary fw-bold",onClick:_e,children:[e.jsx(t,{name:"gift",size:18})," Khoe & mời bạn"]}),e.jsx("button",{type:"button",className:"btn btn-outline-secondary",onClick:()=>N(null),children:"Đóng"})]})]}),e.jsx("style",{children:`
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
          `})]}),e.jsx(Qe,{open:we,onClose:()=>W(!1),prefilledMessage:Ne})]})}function qe({starterState:i,onRetry:h}){const j=(i==null?void 0:i.status)||"idle",f=i==null?void 0:i.pendingInvite;return e.jsxs("div",{className:"text-center py-5 fade-in",style:{maxWidth:420,margin:"0 auto"},children:[e.jsx("div",{style:{fontSize:"5rem"},className:"emoji-big",children:e.jsx(t,{name:"egg",size:96})}),e.jsx("h2",{className:"fw-bold mt-3",children:"Chọn pet đầu tiên"}),j==="pending"&&f?e.jsxs(e.Fragment,{children:[e.jsx("p",{className:"text-muted",children:"Bạn có quà pet khởi đầu từ lời mời của bạn bè: nhận Cowdi hoặc quay 1 lượt miễn phí."}),e.jsx(E,{to:`/i/${f}`,className:"btn btn-cowdi-primary btn-lg w-100",children:"🎁 Chọn pet đầu tiên →"})]}):j==="error"?e.jsxs(e.Fragment,{children:[e.jsx("p",{className:"text-muted",children:(i==null?void 0:i.error)||"Không tải được pet."}),e.jsxs("button",{type:"button",className:"btn btn-cowdi-primary btn-lg w-100",onClick:h,children:[e.jsx(t,{name:"refresh",size:18})," Thử lại"]})]}):j==="checking"?e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"spinner-border text-cowdi-primary my-3",role:"status"}),e.jsx("p",{className:"text-muted",children:"Đang chuẩn bị pet cho bạn..."})]}):e.jsxs(e.Fragment,{children:[e.jsx("p",{className:"text-muted",children:"Bạn chưa có pet nào."}),e.jsx("button",{type:"button",className:"btn btn-cowdi-primary btn-lg w-100",onClick:h,children:"🐮 Nhận Cowdi"})]})]})}export{ls as default};
