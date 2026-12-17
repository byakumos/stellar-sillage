"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";

const RAKUTEN_ID = "52c7e217.89994b2b.52c7e218.9d2cc961";
const AMAZON_TAG = "msmt0d-22";
const rakutenUrl = (q) => `https://hb.afl.rakuten.co.jp/hgc/${RAKUTEN_ID}/?pc=${encodeURIComponent("https://search.rakuten.co.jp/search/mall/" + q + "/")}`;
const amazonUrl  = (q) => `https://www.amazon.co.jp/s?k=${encodeURIComponent(q)}&tag=${AMAZON_TAG}`;

function getSunSign(y, m, d) {
  if (!y || !m || !d) return null;
  const list = [
    [3,21,4,19,"牡羊座","♈","Aries"],  [4,20,5,20,"牡牛座","♉","Taurus"],
    [5,21,6,20,"双子座","♊","Gemini"], [6,21,7,22,"蟹座","♋","Cancer"],
    [7,23,8,22,"獅子座","♌","Leo"],    [8,23,9,22,"乙女座","♍","Virgo"],
    [9,23,10,22,"天秤座","♎","Libra"], [10,23,11,21,"蠍座","♏","Scorpio"],
    [11,22,12,21,"射手座","♐","Sagittarius"],[12,22,1,19,"山羊座","♑","Capricorn"],
    [1,20,2,18,"水瓶座","♒","Aquarius"],
  ];
  for (const [m1,d1,m2,d2,sign,sym,en] of list)
    if ((m===m1&&d>=d1)||(m===m2&&d<=d2)) return {sign,sym,en};
  return {sign:"魚座",sym:"♓",en:"Pisces"};
}

// ── 月星座の計算（月の黄経を求める簡易計算。誤差は約0.01度で、星座の判定には十分） ──
const MOON_TERMS = [
  // [D, M, M', F, 係数(1e-6度)]
  [0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],
  [0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],
  [2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],
  [0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],
  [4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],
  [2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],
  [2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],
  [2,0,-1,2,-2602],[2,-1,-2,0,2390],[1,0,1,0,-2348],[2,-2,0,0,2236],
  [0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],[2,0,1,-2,-1773],
  [2,0,0,2,-1595],[4,-1,-1,0,1215],[0,0,2,2,-1110],
];
function moonLongitude(jd) {
  const rad = Math.PI/180;
  const T = (jd - 2451545.0) / 36525;
  const norm = (x) => ((x % 360) + 360) % 360;
  const Lp = norm(218.3164477 + 481267.88123421*T - 0.0015786*T*T + T*T*T/538841 - T*T*T*T/65194000);
  const D  = norm(297.8501921 + 445267.1114034*T - 0.0018819*T*T + T*T*T/545868 - T*T*T*T/113065000);
  const M  = norm(357.5291092 + 35999.0502909*T - 0.0001536*T*T + T*T*T/24490000);
  const Mp = norm(134.9633964 + 477198.8675055*T + 0.0087414*T*T + T*T*T/69699 - T*T*T*T/14712000);
  const F  = norm(93.2720950 + 483202.0175233*T - 0.0036539*T*T - T*T*T/3526000 + T*T*T*T/863310000);
  const A1 = norm(119.75 + 131.849*T);
  const A2 = norm(53.09 + 479264.290*T);
  const E  = 1 - 0.002516*T - 0.0000074*T*T;
  let sum = 0;
  for (const [d,m,mp,f,c] of MOON_TERMS) {
    const e = Math.abs(m)===1 ? E : Math.abs(m)===2 ? E*E : 1;
    sum += c * e * Math.sin((d*D + m*M + mp*Mp + f*F) * rad);
  }
  sum += 3958*Math.sin(A1*rad) + 1962*Math.sin((Lp-F)*rad) + 318*Math.sin(A2*rad);
  return norm(Lp + sum/1e6);
}
// 生年月日（と出生時刻）から月星座を返す。出生時刻が未入力なら日本時間の正午で計算する
function getMoonSign(y, m, d, hhmm) {
  if (!y || !m || !d) return null;
  let h = 12, mn = 0;
  if (hhmm && /^\d{1,2}:\d{2}/.test(hhmm)) {
    const p = hhmm.split(":");
    h = parseInt(p[0]); mn = parseInt(p[1]);
  }
  const utcMs = Date.UTC(y, m-1, d, h-9, mn); // 日本時間(UTC+9)を世界時へ
  const jd = utcMs/86400000 + 2440587.5;
  const idx = Math.floor(moonLongitude(jd) / 30);
  const list = [
    ["牡羊座","♈","Aries"],["牡牛座","♉","Taurus"],["双子座","♊","Gemini"],["蟹座","♋","Cancer"],
    ["獅子座","♌","Leo"],["乙女座","♍","Virgo"],["天秤座","♎","Libra"],["蠍座","♏","Scorpio"],
    ["射手座","♐","Sagittarius"],["山羊座","♑","Capricorn"],["水瓶座","♒","Aquarius"],["魚座","♓","Pisces"],
  ];
  const [sign,sym,en] = list[idx];
  return {sign,sym,en};
}

const PREFS = [
  ["北海道",43.06,141.35],
  ["青森県",40.82,140.74],
  ["岩手県",39.7,141.15],
  ["宮城県",38.27,140.87],
  ["秋田県",39.72,140.1],
  ["山形県",38.24,140.36],
  ["福島県",37.75,140.47],
  ["茨城県",36.34,140.45],
  ["栃木県",36.57,139.88],
  ["群馬県",36.39,139.06],
  ["埼玉県",35.86,139.65],
  ["千葉県",35.61,140.12],
  ["東京都",35.69,139.69],
  ["神奈川県",35.45,139.64],
  ["新潟県",37.9,139.02],
  ["富山県",36.7,137.21],
  ["石川県",36.59,136.63],
  ["福井県",36.07,136.22],
  ["山梨県",35.66,138.57],
  ["長野県",36.65,138.18],
  ["岐阜県",35.39,136.72],
  ["静岡県",34.98,138.38],
  ["愛知県",35.18,136.91],
  ["三重県",34.73,136.51],
  ["滋賀県",35.0,135.87],
  ["京都府",35.02,135.76],
  ["大阪府",34.69,135.52],
  ["兵庫県",34.69,135.18],
  ["奈良県",34.69,135.83],
  ["和歌山県",34.23,135.17],
  ["鳥取県",35.5,134.24],
  ["島根県",35.47,133.05],
  ["岡山県",34.66,133.93],
  ["広島県",34.4,132.46],
  ["山口県",34.19,131.47],
  ["徳島県",34.07,134.56],
  ["香川県",34.34,134.04],
  ["愛媛県",33.84,132.77],
  ["高知県",33.56,133.53],
  ["福岡県",33.61,130.42],
  ["佐賀県",33.25,130.3],
  ["長崎県",32.74,129.87],
  ["熊本県",32.79,130.74],
  ["大分県",33.24,131.61],
  ["宮崎県",31.91,131.42],
  ["鹿児島県",31.56,130.56],
  ["沖縄県",26.21,127.68]
];
// 生年月日・出生時刻（日本時間）・出生地の緯度経度から、アセンダント（上昇点）の星座を求める
function getAscSign(y, m, d, hhmm, lat, lon) {
  if (!y || !m || !d || !hhmm || !/^\d{1,2}:\d{2}/.test(hhmm) || lat==null) return null;
  const rad = Math.PI/180;
  const p = hhmm.split(":");
  const utcMs = Date.UTC(y, m-1, d, parseInt(p[0])-9, parseInt(p[1]));
  const jd = utcMs/86400000 + 2440587.5;
  const T = (jd - 2451545.0)/36525;
  const gmst = 280.46061837 + 360.98564736629*(jd-2451545.0) + 0.000387933*T*T - T*T*T/38710000;
  const ramc = (((gmst + lon) % 360) + 360) % 360;
  const eps = 23.4392911 - 0.0130042*T;
  const asc = Math.atan2(Math.cos(ramc*rad), -(Math.sin(ramc*rad)*Math.cos(eps*rad) + Math.tan(lat*rad)*Math.sin(eps*rad))) / rad;
  const idx = Math.floor((((asc % 360) + 360) % 360) / 30);
  const names = ["牡羊座","牡牛座","双子座","蟹座","獅子座","乙女座","天秤座","蠍座","射手座","山羊座","水瓶座","魚座"];
  const syms = ["♈","♉","♊","♋","♌","♍","♎","♏","♐","♑","♒","♓"];
  return {sign:names[idx], sym:syms[idx]};
}

const YEARS  = ["年を選択",...Array.from({length:80},(_,i)=>`${2005-i}`)];
const MONTHS = ["月を選択","1","2","3","4","5","6","7","8","9","10","11","12"];
const getDays = (y,m) => {
  const yy = parseInt(y), mm = parseInt(m);
  const cnt = (yy&&mm) ? new Date(yy,mm,0).getDate() : 31;
  return ["日を選択",...Array.from({length:cnt},(_,i)=>`${i+1}`)];
};
const SIGNS = ["不明","牡羊座","牡牛座","双子座","蟹座","獅子座","乙女座","天秤座","蠍座","射手座","山羊座","水瓶座","魚座"];

function parseTag(text, tag) {
  const re = new RegExp("\\[" + tag + "\\]\\s*([\\s\\S]*?)(?=\\[[A-Z0-9_]+\\]|$)", "i");
  const m = text.match(re);
  return m ? m[1].trim() : "";
}
function parseReading(text) {
  return {
    archetype: parseTag(text,"ARCHETYPE"),
    story:     parseTag(text,"STORY"),
    persona:   parseTag(text,"PERSONA"),
    sunRead:   parseTag(text,"SUN_READ"),
    moonRead:  parseTag(text,"MOON_READ"),
    ascRead:   parseTag(text,"ASC_READ"),
    scentKey:  parseTag(text,"SCENT_KEY"),
    trait1:    parseTag(text,"TRAIT1"),
    trait2:    parseTag(text,"TRAIT2"),
    trait3:    parseTag(text,"TRAIT3"),
    topNote:   parseTag(text,"TOP"),
    midNote:   parseTag(text,"MIDDLE"),
    baseNote:  parseTag(text,"BASE"),
    ritual:    parseTag(text,"RITUAL"),
    perfumes:  [1,2,3].map(i=>({
      brand:  parseTag(text,"BRAND"+i),
      name:   parseTag(text,"NAME"+i),
      price:  parseTag(text,"PRICE"+i),
      notes:  parseTag(text,"NOTES"+i),
      link:   parseTag(text,"LINK"+i),
      reason: parseTag(text,"REASON"+i),
      planet: parseTag(text,"PLANET"+i),
    }))
  };
}

function StarField() {
  const ref = useRef();
  useEffect(()=>{
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext("2d");
    cv.width = cv.offsetWidth; cv.height = cv.offsetHeight;
    const stars = Array.from({length:80},()=>({
      x:Math.random()*cv.width, y:Math.random()*cv.height,
      r:Math.random()*1.1+0.2, spd:Math.random()*0.4+0.05
    }));
    let raf;
    const draw = () => {
      ctx.clearRect(0,0,cv.width,cv.height);
      stars.forEach(s=>{
        const a = 0.08+0.3*(0.5+0.5*Math.sin(Date.now()*s.spd*0.001));
        ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,Math.PI*2);
        ctx.fillStyle = "rgba(180,215,225,"+a+")"; ctx.fill();
      });
      raf = requestAnimationFrame(draw);
    };
    draw(); return ()=>cancelAnimationFrame(raf);
  },[]);
  return <canvas ref={ref} style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none"}}/>;
}

function ZBadge({label,sym,name,sub,dim}) {
  return (
    <div style={{flex:1,textAlign:"center",padding:"14px 8px",borderRadius:14,transition:"all 0.4s",
      background:dim?"rgba(255,255,255,0.02)":"linear-gradient(135deg,rgba(80,150,160,0.15),rgba(100,80,150,0.1))",
      border:"1px solid "+(dim?"rgba(90,154,170,0.1)":"rgba(90,154,170,0.35)")}}>
      <div style={{fontSize:22,marginBottom:4,opacity:dim?0.15:1}}>{sym||"？"}</div>
      <div style={{fontSize:9,letterSpacing:2,color:"#5a9aaa",fontFamily:"serif",marginBottom:3}}>{label}</div>
      <div style={{fontSize:13,color:dim?"#334a55":"#e8dcc8"}}>{dim?"---":(name||"---")}</div>
      {!dim&&sub&&<div style={{fontSize:9,color:"#5a7a88",marginTop:2}}>{sub}</div>}
    </div>
  );
}

const RC = ["#c8a870","#a0b8c0","#c8906a"];
const RL = ["✦ FIRST CHOICE","◇ SECOND CHOICE","✧ THIRD CHOICE"];
const RB = ["rgba(200,168,112,0.07)","rgba(160,184,192,0.05)","rgba(200,144,106,0.06)"];

function PerfumeCard({rank,brand,name,price,notes,link,reason,planet,trait}) {
  if (!brand||!name) return null;
  const q = brand+" "+name+" 香水";
  const c = RC[rank];
  return (
    <div style={{borderRadius:18,overflow:"hidden",border:"1px solid "+c+"40",background:"linear-gradient(160deg,"+RB[rank]+",rgba(255,255,255,0.01))"}}>
      <div style={{padding:"8px 18px",background:"linear-gradient(90deg,"+c+"22,transparent)",
        borderBottom:"1px solid "+c+"28",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <span style={{fontSize:9,letterSpacing:3,color:c,fontFamily:"serif"}}>{RL[rank]}</span>
        {planet&&<span style={{fontSize:11,color:"#8ab8c8"}}>⬡ {planet}</span>}
      </div>
      <div style={{padding:"20px 20px 18px"}}>
        <div style={{marginBottom:12}}>
          <div style={{fontSize:10,letterSpacing:3,color:"#6a9aaa",fontFamily:"serif",textTransform:"uppercase",marginBottom:3}}>{brand}</div>
          <div style={{fontSize:19,color:"#ede0c8",fontFamily:"'Cormorant Garamond',serif",fontWeight:400,letterSpacing:1,lineHeight:1.3}}>{name}</div>
          {price&&<div style={{fontSize:12,color:"#7aaa78",marginTop:5}}>参考価格: {price}</div>}
        </div>
        {notes&&(
          <div style={{fontSize:12,color:"#7a9aaa",marginBottom:12,padding:"7px 12px",
            background:"rgba(255,255,255,0.025)",borderRadius:8,borderLeft:"2px solid "+c+"70"}}>
            <span style={{color:c,fontSize:9,letterSpacing:2,fontFamily:"serif"}}>KEY NOTES　</span>{notes}
          </div>
        )}
        {(link||trait)&&(
          <div style={{marginBottom:12,borderRadius:12,overflow:"hidden",border:"1px solid rgba(90,154,170,0.22)"}}>
            <div style={{padding:"7px 14px",background:"rgba(90,154,170,0.1)",
              fontSize:9,letterSpacing:2,color:"#7ab8c8",fontFamily:"serif"}}>
              ✦ あなたの星とこの香水がつながる理由
            </div>
            <div style={{padding:"12px 14px",background:"rgba(90,154,170,0.04)"}}>
              {trait&&(
                <div style={{display:"inline-flex",alignItems:"center",gap:6,marginBottom:8,
                  padding:"4px 12px",background:"rgba(90,154,170,0.15)",borderRadius:20,
                  fontSize:12,color:"#a0d0dc"}}>
                  ⬡ あなたの特質：{trait}
                </div>
              )}
              {trait&&<div style={{fontSize:10,color:"#5a8898",letterSpacing:1,marginBottom:6,paddingLeft:2}}>↓ この特質がこの香水に響く理由</div>}
              <p style={{color:"#a8c8d4",fontSize:13,lineHeight:1.9,margin:0,fontWeight:300}}>{link}</p>
            </div>
          </div>
        )}
        {reason&&(
          <div style={{marginBottom:16,padding:"10px 14px",background:"rgba(200,168,112,0.06)",
            borderRadius:10,border:"1px solid "+c+"25"}}>
            <div style={{fontSize:9,letterSpacing:3,color:c,marginBottom:6,fontFamily:"serif"}}>◇ この香りをまとったあなたは</div>
            <p style={{color:"#d4c8a8",fontSize:13,lineHeight:1.9,margin:0,fontStyle:"italic",fontWeight:300}}>{reason}</p>
          </div>
        )}
        <div style={{display:"flex",gap:8}}>
          <a href={rakutenUrl(q)} target="_blank" rel="noopener noreferrer" onClick={()=>window.gtag&&window.gtag("event","affiliate_click",{shop:"rakuten",perfume:name})}
            style={{flex:1,display:"block",textAlign:"center",padding:"11px 6px",textDecoration:"none",
              background:"rgba(220,80,60,0.18)",border:"1px solid rgba(220,80,80,0.3)",borderRadius:9,
              color:"#e8a8a0",fontSize:12,letterSpacing:1,fontFamily:"serif"}}>🛒 楽天で購入</a>
          <a href={amazonUrl(q)} target="_blank" rel="noopener noreferrer" onClick={()=>window.gtag&&window.gtag("event","affiliate_click",{shop:"amazon",perfume:name})}
            style={{flex:1,display:"block",textAlign:"center",padding:"11px 6px",textDecoration:"none",
              background:"rgba(200,160,40,0.15)",border:"1px solid rgba(200,160,60,0.28)",borderRadius:9,
              color:"#d4bc78",fontSize:12,letterSpacing:1,fontFamily:"serif"}}>📦 Amazonで購入</a>
        </div>
      </div>
    </div>
  );
}

function NoteCard({label,items,color}) {
  return (
    <div style={{flex:1,minWidth:110,padding:"14px 14px",borderRadius:12,
      background:"rgba(255,255,255,0.03)",border:"1px solid "+color+"40"}}>
      <div style={{fontSize:9,letterSpacing:3,color,textTransform:"uppercase",fontFamily:"serif",marginBottom:8}}>{label}</div>
      <div style={{fontSize:13,color:"#e0d4c0",lineHeight:1.8}}>{items||"—"}</div>
    </div>
  );
}

const IS = {background:"rgba(255,255,255,0.04)",border:"1px solid rgba(120,180,190,0.25)",
  borderRadius:8,padding:"10px 14px",color:"#e8dcc8",fontSize:14,
  outline:"none",width:"100%",boxSizing:"border-box",appearance:"none",WebkitAppearance:"none"};
const BM = {background:"linear-gradient(135deg,rgba(80,150,160,0.28),rgba(100,80,150,0.22))",
  border:"1px solid rgba(90,154,170,0.4)",borderRadius:10,color:"#c8e0e4",
  fontSize:14,letterSpacing:2,padding:"14px 24px",cursor:"pointer",
  fontFamily:"'Cormorant Garamond',serif",width:"100%"};
const BS = {background:"transparent",border:"1px solid rgba(90,154,170,0.22)",
  borderRadius:10,color:"#7a9aaa",fontSize:13,padding:"12px 24px",
  cursor:"pointer",fontFamily:"'Cormorant Garamond',serif"};
function L({children}) {
  return <div style={{fontSize:10,letterSpacing:2,color:"#7a9aaa",fontFamily:"serif",textTransform:"uppercase",marginBottom:6}}>{children}</div>;
}
function Card({children,style={}}) {
  return <div style={{background:"rgba(255,255,255,0.02)",border:"1px solid rgba(90,154,170,0.12)",borderRadius:16,padding:"20px 18px",...style}}>{children}</div>;
}

export default function App() {
  const [step,      setStep]      = useState("landing");
  const [by,        setBy]        = useState("年を選択");
  const [bm,        setBm]        = useState("月を選択");
  const [bd,        setBd]        = useState("日を選択");
  const [btime,     setBtime]     = useState("");
  const [bpref,     setBpref]     = useState("不明");
  const [reading,   setReading]   = useState(null);
  const [error,     setError]     = useState("");
  const [rawDebug,  setRawDebug]  = useState("");
  const [dots,      setDots]      = useState("");

  useEffect(()=>{
    const el = document.createElement("link");
    el.rel = "stylesheet";
    el.href = "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,400&display=swap";
    document.head.appendChild(el);
    return ()=>{ if(document.head.contains(el)) document.head.removeChild(el); };
  },[]);

  useEffect(()=>{
    if(step!=="loading") return;
    const t = setInterval(()=>setDots(d=>d.length>=3?"":d+"."),500);
    return ()=>clearInterval(t);
  },[step]);

  useEffect(()=>{ setBd("日を選択"); },[bm,by]);

  const yi = by!=="年を選択"  ? parseInt(by) : null;
  const mi = bm!=="月を選択"  ? parseInt(bm) : null;
  const di = bd!=="日を選択"  ? parseInt(bd) : null;
  const sun = getSunSign(yi,mi,di);
  const ok  = yi&&mi&&di;
  const moonInfo = ok ? getMoonSign(yi,mi,di,btime) : null;
  const moon = moonInfo ? moonInfo.sign : "不明";
  const prefRow = PREFS.find(p=>p[0]===bpref);
  const ascInfo = ok && prefRow ? getAscSign(yi,mi,di,btime,prefRow[1],prefRow[2]) : null;
  const asc = ascInfo ? ascInfo.sign : "不明";

  const generate = async () => {
    setStep("loading"); setError(""); setRawDebug("");
        window.gtag && window.gtag("event", "diagnosis_start");
    try {
      const prompt =
        "占星術師・調香師として香水占いを行い、以下のタグ形式のみで日本語回答せよ。前置き不要。月やASCが「不明」の場合は、それらには触れないこと。\n" +
        "太陽:" + (sun?sun.sign:"不明") + " 月:" + moon + " ASC:" + asc + " 生年月日:" + yi + "/" + mi + "/" + di + (bpref!=="不明"?" 出生地:"+bpref:"") + "\n" +
        "[ARCHETYPE]この人の本質を表す詩的なタイトル（8文字以内）\n" +
        "[STORY]この人の魅力と香りの世界を結ぶ導入文（誰にでもわかる言葉で2文）\n" +
        "[PERSONA]あなたはどんな人か（3文。性格・感性・人との関わり方を平易な言葉で。あなたは〜という語りかけ口調）\n" +
        "[SUN_READ]太陽星座から読む外側の個性（〜座の太陽を持つあなたはで始め、強みや魅力を平易な言葉で1文）\n" +
        (moon!=="不明" ? "[MOON_READ]月星座から読む内面と感情（月が〜座にあるあなたはで始め、心の動きを平易な言葉で1文）\n" : "") +
        (asc!=="不明" ? "[ASC_READ]アセンダントから読む他者への印象（〜座のアセンダントを持つあなたはで始め、周囲からの印象を平易な言葉で1文）\n" : "") +
        "[SCENT_KEY]この人の星が導く香りの方向性（例：温かく深みのある甘さ×知的な清涼感、15文字以内）\n" +
        "[TRAIT1]あなたを表すキーワード1（例：情熱的な行動力、10文字以内）\n" +
        "[TRAIT2]あなたを表すキーワード2（例：繊細な感受性、10文字以内）\n" +
        "[TRAIT3]あなたを表すキーワード3（例：知的な探求心、10文字以内）\n" +
        "[TOP]トップノート素材3つ\n[MIDDLE]ミドルノート素材3つ\n[BASE]ベースノート素材3つ\n" +
        "[BRAND1]実在ブランド名\n[NAME1]実在商品名\n[PRICE1]価格帯\n[NOTES1]主要ノート\n" +
        "[LINK1]あなたのTRAIT1の特質が、この香水のどの特徴に対応するかを誰でもわかる言葉で1文（あなたの〜な一面が、この香水の〜なノートと深く共鳴しますの形で）\n" +
        "[REASON1]この香水をまとったあなたに起きる変化（詩的かつ具体的に1文）\n[PLANET1]対応惑星\n" +
        "[BRAND2]実在ブランド名\n[NAME2]実在商品名\n[PRICE2]価格帯\n[NOTES2]主要ノート\n" +
        "[LINK2]あなたのTRAIT2の特質が、この香水のどの特徴に対応するかを誰でもわかる言葉で1文\n" +
        "[REASON2]この香水をまとったあなたに起きる変化（詩的かつ具体的に1文）\n[PLANET2]対応惑星\n" +
        "[BRAND3]実在ブランド名\n[NAME3]実在商品名\n[PRICE3]価格帯\n[NOTES3]主要ノート\n" +
        "[LINK3]あなたのTRAIT3の特質が、この香水のどの特徴に対応するかを誰でもわかる言葉で1文\n" +
        "[REASON3]この香水をまとったあなたに起きる変化（詩的かつ具体的に1文）\n[PLANET3]対応惑星\n" +
        "[RITUAL]この人にとって最良の香りのまとい方・場面（平易な言葉で1文)";

      // サーバーサイドAPIルート経由でAnthropicを呼ぶ（APIキーを安全に管理）
      const res = await fetch("/api/oracle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt })
      });

      if (!res.ok) {
        const e = await res.json().catch(()=>({}));
        throw new Error("APIエラー: " + JSON.stringify(e).slice(0,200));
      }

      const data = await res.json();
      if (!data.text) throw new Error("空のレスポンス");

      const txt = data.text;
      const r = parseReading(txt);
      if (!r.archetype) throw new Error("タグ未検出:\n" + txt.slice(0,300));
      const incomplete = r.perfumes.some(p => !p.brand || !p.name || !p.link || !p.reason);
      if (incomplete) throw new Error("鑑定結果が不完全でした。もう一度お試しください。");
      setReading(r);
      setStep("result");
            window.gtag && window.gtag("event", "diagnosis_complete");
    } catch(e) {
      setError(e.message);
      setStep("form");
    }
  };

  return (
    <div style={{minHeight:"100vh",background:"linear-gradient(160deg,#060d14,#0b1820 50%,#0d1a14)",
      position:"relative",overflow:"hidden",fontFamily:"'Cormorant Garamond',Georgia,serif"}}>
      <style>{"@keyframes spin{to{transform:rotate(360deg)}}@keyframes up{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}select option{background:#0b1820;color:#e8dcc8}a:hover{opacity:.8}"}</style>
      <StarField/>
      <div style={{position:"absolute",top:"6%",left:"50%",transform:"translateX(-50%)",
        width:480,height:480,background:"radial-gradient(circle,rgba(80,160,170,0.07),transparent 70%)",pointerEvents:"none"}}/>

      <div style={{position:"relative",zIndex:1,maxWidth:640,margin:"0 auto",padding:"36px 20px"}}>

        {/* ヘッダー */}
        <div style={{textAlign:"center",marginBottom:40}}>
          <div style={{fontSize:10,letterSpacing:6,color:"#5a9aaa",marginBottom:14}}>✦ STELLAR SILLAGE ✦</div>
          <h1 style={{fontWeight:300,fontSize:"clamp(28px,7vw,48px)",color:"#e8dcc8",margin:0,letterSpacing:2,lineHeight:1.2}}>星の香水占い</h1>
          <div style={{width:50,height:1,background:"linear-gradient(90deg,transparent,#5a9aaa,transparent)",margin:"16px auto"}}/>
          <p style={{color:"#7a9aaa",fontSize:13,lineHeight:1.9,fontWeight:300,margin:0}}>あなたの星座と、魂が纏うべき香りを読み解きます</p>
        </div>

        {/* LANDING */}
        {step==="landing"&&(
          <div style={{textAlign:"center",animation:"up .6s ease"}}>
            <Card style={{marginBottom:24,padding:"32px 28px"}}>
              <div style={{fontSize:40,marginBottom:16}}>🌙</div>
              <p style={{color:"#b0c8d0",fontSize:14,lineHeight:2.2,marginBottom:22,fontWeight:300}}>
                生年月日を選ぶと太陽星座が自動判定されます。<br/>
                AIが星と香りの関係を読み解き、<br/>
                実在する香水を購入リンク付きでご提案します。
              </p>
              <div style={{display:"flex",justifyContent:"center",gap:12,flexWrap:"wrap"}}>
                {["☀ 太陽星座（自動）","🌙 月星座（自動）","⬆ アセンダント（時刻と場所から自動）","🛒 楽天・Amazon連携"].map(s=>(
                  <span key={s} style={{fontSize:11,color:"#5a9aaa",padding:"5px 12px",
                    border:"1px solid rgba(90,154,170,0.3)",borderRadius:20}}>{s}</span>
                ))}
              </div>
            </Card>
            <button onClick={()=>setStep("form")} style={BM}>鑑定を始める</button>
            <Link href="/card" onClick={()=>window.gtag&&window.gtag("event","card_entry")}
              style={{display:"inline-block",marginTop:18,padding:"10px 20px",color:"#c9b896",fontSize:13,
                letterSpacing:2,textDecoration:"none",borderBottom:"1px solid rgba(201,184,150,0.35)",
                WebkitTapHighlightColor:"transparent"}}>
              今日の香りカードを引く
            </Link>
          </div>
        )}

        {/* FORM */}
        {step==="form"&&(
          <div style={{display:"flex",flexDirection:"column",gap:14,animation:"up .5s ease"}}>
            <Card>
              <L>✦ あなたの星 — 生年月日を選ぶと太陽星座・月星座が自動表示</L>
              <div style={{display:"flex",gap:10,marginTop:12}}>
                <ZBadge label="☀ 太陽星座" sym={sun?.sym} name={sun?.sign} sub={sun?.en} dim={!sun}/>
                <ZBadge label="🌙 月星座" sym="🌙" name={moon!=="不明"?moon:null} dim={moon==="不明"}/>
                <ZBadge label="⬆ ASC" sym="⬆" name={asc!=="不明"?asc:null} dim={asc==="不明"}/>
              </div>
            </Card>

            <Card>
              <L>☀ 生年月日（必須）</L>
              <div style={{display:"grid",gridTemplateColumns:"2fr 1.4fr 1.4fr",gap:8,marginTop:10}}>
                <div>
                  <div style={{fontSize:10,color:"#5a8898",marginBottom:5}}>年</div>
                  <select value={by} onChange={e=>setBy(e.target.value)} style={IS}>
                    {YEARS.map(y=><option key={y} value={y}>{y==="年を選択"?y:y+"年"}</option>)}
                  </select>
                </div>
                <div>
                  <div style={{fontSize:10,color:"#5a8898",marginBottom:5}}>月</div>
                  <select value={bm} onChange={e=>setBm(e.target.value)} style={IS}>
                    {MONTHS.map(m=><option key={m} value={m}>{m==="月を選択"?m:m+"月"}</option>)}
                  </select>
                </div>
                <div>
                  <div style={{fontSize:10,color:"#5a8898",marginBottom:5}}>日</div>
                  <select value={bd} onChange={e=>setBd(e.target.value)} style={IS}>
                    {getDays(by,bm).map(d=><option key={d} value={d}>{d==="日を選択"?d:d+"日"}</option>)}
                  </select>
                </div>
              </div>
              {sun&&(
                <div style={{marginTop:10,padding:"8px 12px",background:"rgba(90,154,170,0.08)",borderRadius:8,fontSize:13,color:"#8ac8d0"}}>
                  {sun.sym} 太陽星座（ふだん「〇〇座」と言う星座）：<strong style={{color:"#c8e0e4"}}>{sun.sign}</strong>（{sun.en}）
                  {moonInfo&&<div style={{marginTop:4}}>🌙 月星座（心の内側の星座）：<strong style={{color:"#c8e0e4"}}>{moonInfo.sign}</strong>（生年月日から自動計算{btime?"":"・出生時刻が未入力のため正午で計算"}）</div>}
                </div>
              )}
            </Card>

            <Card>
              <L>出生時刻・出生地（わかる方だけ・任意）</L>
              <div style={{display:"flex",flexDirection:"column",gap:10,marginTop:10}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <div>
                    <div style={{fontSize:10,color:"#5a8898",marginBottom:5}}>出生時刻</div>
                    <input type="time" value={btime} onChange={e=>setBtime(e.target.value)} style={IS}/>
                  </div>
                  <div>
                    <div style={{fontSize:10,color:"#5a8898",marginBottom:5}}>出生地（都道府県まで）</div>
                    <select value={bpref} onChange={e=>setBpref(e.target.value)} style={IS}>
                      {["不明",...PREFS.map(p=>p[0]),"海外"].map(n=><option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>
                </div>
                <p style={{fontSize:11,color:"#3a5a68",margin:"0",lineHeight:1.8}}>※ 月星座は生年月日から自動で計算します（出生時刻を入れると、月星座が切り替わる日でもより正確になります）。アセンダントは「出生時刻」と「出生地」の両方を入れると自動で計算されます。どちらかがわからなくても大丈夫です。その場合は太陽星座と月星座で診断します。出生時刻は母子手帳に書かれていることが多いです。</p>
              </div>
            </Card>

            {error&&(
              <div style={{background:"rgba(160,60,60,0.1)",border:"1px solid rgba(160,60,60,0.3)",borderRadius:10,padding:"12px 16px"}}>
                <div style={{color:"#e09090",fontSize:12,lineHeight:1.8,whiteSpace:"pre-wrap",wordBreak:"break-all"}}>{error}</div>
                {rawDebug&&(
                  <details style={{marginTop:8}}>
                    <summary style={{color:"#7a9aaa",fontSize:11,cursor:"pointer"}}>詳細ログ</summary>
                    <pre style={{color:"#6a8888",fontSize:10,marginTop:6,overflow:"auto",maxHeight:160,whiteSpace:"pre-wrap",wordBreak:"break-all"}}>{rawDebug.slice(0,600)}</pre>
                  </details>
                )}
              </div>
            )}

            <div style={{display:"flex",gap:12}}>
              <button onClick={()=>setStep("landing")} style={BS}>戻る</button>
              <button onClick={generate} disabled={!ok}
                style={{...BM,flex:1,opacity:ok?1:0.4,cursor:ok?"pointer":"not-allowed"}}>
                星に問いかける ✦
              </button>
            </div>
          </div>
        )}

        {/* LOADING */}
        {step==="loading"&&(
          <div style={{textAlign:"center",padding:"60px 20px"}}>
            <div style={{fontSize:44,display:"inline-block",animation:"spin 7s linear infinite",marginBottom:24}}>✦</div>
            <p style={{color:"#7a9aaa",fontSize:14,lineHeight:2.3,fontWeight:300,margin:0}}>
              星の声に耳を澄ませています{dots}<br/>
              <span style={{fontSize:12,color:"#4a6a78"}}>あなたのための香水を探しています</span>
            </p>
          </div>
        )}

        {/* RESULT */}
        {step==="result"&&reading&&(
          <div style={{display:"flex",flexDirection:"column",gap:16,animation:"up .8s ease"}}>

            <div style={{background:"linear-gradient(135deg,rgba(80,140,150,0.13),rgba(100,70,140,0.09))",
              border:"1px solid rgba(90,154,170,0.3)",borderRadius:20,padding:"28px 24px",textAlign:"center"}}>
              <div style={{fontSize:9,letterSpacing:4,color:"#5a9aaa",marginBottom:10}}>YOUR SCENT ARCHETYPE</div>
              <h2 style={{fontWeight:300,fontSize:"clamp(22px,6vw,34px)",color:"#e8dcc8",margin:"0 0 14px",letterSpacing:2}}>
                「{reading.archetype}」
              </h2>
              <p style={{color:"#b0c0c8",fontSize:14,lineHeight:2.1,fontWeight:300,margin:"0 0 16px"}}>{reading.story}</p>
              {reading.scentKey&&(
                <div style={{display:"inline-block",padding:"7px 18px",
                  background:"rgba(90,154,170,0.1)",border:"1px solid rgba(90,154,170,0.25)",
                  borderRadius:20,fontSize:13,color:"#8ac8d4",letterSpacing:1,marginBottom:14}}>
                  ✦ {reading.scentKey}
                </div>
              )}
              {(reading.trait1||reading.trait2||reading.trait3)&&(
                <div>
                  <div style={{fontSize:10,color:"#5a7a88",letterSpacing:2,marginBottom:10,fontFamily:"serif"}}>
                    ─ あなたを表す3つのキーワード ─
                  </div>
                  <div style={{display:"flex",gap:8,justifyContent:"center",flexWrap:"wrap"}}>
                    {[
                      {t:reading.trait1,bg:"rgba(200,168,112,0.15)",bd:"rgba(200,168,112,0.4)",cl:"#d4bc78",ic:"✦"},
                      {t:reading.trait2,bg:"rgba(168,168,220,0.12)",bd:"rgba(168,168,220,0.35)",cl:"#a8a8e0",ic:"◇"},
                      {t:reading.trait3,bg:"rgba(112,200,180,0.12)",bd:"rgba(112,200,180,0.35)",cl:"#78c8b8",ic:"✧"},
                    ].filter(x=>x.t).map((x,i)=>(
                      <div key={i} style={{padding:"7px 16px",
                        background:x.bg,border:"1px solid "+x.bd,
                        borderRadius:20,fontSize:12,color:x.cl,letterSpacing:1}}>
                        {x.ic} {x.t}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {reading.persona&&(
              <div style={{background:"linear-gradient(135deg,rgba(180,150,220,0.08),rgba(80,140,170,0.08))",
                border:"1px solid rgba(160,120,200,0.25)",borderRadius:18,padding:"24px 22px"}}>
                <div style={{fontSize:9,letterSpacing:4,color:"#b090d0",marginBottom:14,fontFamily:"serif"}}>✦ あなたはこんな人</div>
                <p style={{color:"#d8cce8",fontSize:15,lineHeight:2.1,margin:0,fontWeight:300}}>{reading.persona}</p>
              </div>
            )}

            {(reading.sunRead||reading.moonRead||reading.ascRead)&&(
              <Card>
                <L>✦ 三星が語る、あなたの香りの個性</L>
                <div style={{display:"flex",flexDirection:"column",gap:10,marginTop:12}}>
                  {reading.sunRead&&(
                    <div style={{padding:"12px 14px",background:"rgba(255,200,80,0.05)",border:"1px solid rgba(255,200,80,0.15)",borderRadius:10}}>
                      <div style={{fontSize:9,letterSpacing:3,color:"#c8a840",marginBottom:6,fontFamily:"serif"}}>☀ 太陽星座 — 外に放つ個性</div>
                      <p style={{color:"#c8c0a0",fontSize:13,lineHeight:1.9,margin:0,fontWeight:300}}>{reading.sunRead}</p>
                    </div>
                  )}
                  {reading.moonRead&&(
                    <div style={{padding:"12px 14px",background:"rgba(100,150,200,0.05)",border:"1px solid rgba(100,150,200,0.15)",borderRadius:10}}>
                      <div style={{fontSize:9,letterSpacing:3,color:"#88aad0",marginBottom:6,fontFamily:"serif"}}>🌙 月星座 — 内なる感情と本音</div>
                      <p style={{color:"#a8b8d0",fontSize:13,lineHeight:1.9,margin:0,fontWeight:300}}>{reading.moonRead}</p>
                    </div>
                  )}
                  {reading.ascRead&&(
                    <div style={{padding:"12px 14px",background:"rgba(100,200,150,0.04)",border:"1px solid rgba(100,200,150,0.13)",borderRadius:10}}>
                      <div style={{fontSize:9,letterSpacing:3,color:"#78b898",marginBottom:6,fontFamily:"serif"}}>⬆ アセンダント — 周囲への第一印象</div>
                      <p style={{color:"#a0c0b0",fontSize:13,lineHeight:1.9,margin:0,fontWeight:300}}>{reading.ascRead}</p>
                    </div>
                  )}
                </div>
              </Card>
            )}

            <Card>
              <L>YOUR SCENT PYRAMID</L>
              <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:12}}>
                <NoteCard label="Top Note"    items={reading.topNote}  color="#a0d8df"/>
                <NoteCard label="Middle Note" items={reading.midNote}  color="#c8a8d8"/>
                <NoteCard label="Base Note"   items={reading.baseNote} color="#d4b896"/>
              </div>
            </Card>

            <div>
              <div style={{fontSize:9,letterSpacing:3,color:"#5a9aaa",marginBottom:12}}>✦ STELLAR RECOMMENDATIONS — 星が導く3本の香水</div>
              <p style={{color:"#8ab0bc",fontSize:12,margin:"0 0 14px",lineHeight:1.8}}><strong style={{color:"#a8c8d2"}}>【PR】</strong>以下の購入ボタンはアフィリエイトリンクです。ご購入いただくと、運営者に紹介料が入ります。</p>
              <div style={{display:"flex",flexDirection:"column",gap:14}}>
                {reading.perfumes.map((p,i)=>(
                  <PerfumeCard key={i} rank={i} brand={p.brand} name={p.name} price={p.price}
                    notes={p.notes} link={p.link} reason={p.reason} planet={p.planet}
                    trait={[reading.trait1,reading.trait2,reading.trait3][i]}/>
                ))}
              </div>
            </div>

            <div style={{background:"linear-gradient(135deg,rgba(100,70,140,0.1),rgba(80,140,150,0.07))",
              border:"1px solid rgba(140,100,180,0.22)",borderRadius:16,padding:"22px 20px",textAlign:"center"}}>
              <div style={{fontSize:9,letterSpacing:3,color:"#9a7ab8",marginBottom:10}}>✦ STELLAR RITUAL</div>
              <p style={{color:"#c8bcd8",fontSize:16,lineHeight:2,margin:0,fontStyle:"italic",fontWeight:300}}>{reading.ritual}</p>
            </div>

            <div style={{textAlign:"center",padding:"8px"}}>
              <p style={{color:"#4a6a78",fontSize:12,margin:0,lineHeight:1.9}}>
                ✦ スクリーンショットを撮ってシェア ✦<br/>
                <span style={{fontSize:11,color:"#3a5a68"}}>#星の香水占い #StellarSillage</span>
              </p>
            </div>

            <button onClick={()=>{setStep("form");setReading(null);setError("");setRawDebug("");}} style={BS}>
              もう一度占う
            </button>
          </div>
        )}

        <div style={{textAlign:"center",marginTop:40,paddingBottom:20}}>
          <div style={{width:36,height:1,background:"rgba(90,154,170,0.2)",margin:"0 auto 12px"}}/>
          <p style={{color:"#253a45",fontSize:9,letterSpacing:3,margin:0}}>STELLAR SILLAGE — POWERED BY CLAUDE AI</p>
        </div>
      </div>
    </div>
  );
}
