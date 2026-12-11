"use client";
import { useState, useEffect, useRef } from "react";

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

const YEARS  = ["年を選択",...Array.from({length:80},(_,i)=>`${2005-i}`)];
const MONTHS = ["月を選択","1","2","3","4","5","6","7","8","9","10","11","12"];
const getDays = (y,m) => {
  const cnt = (y&&m) ? new Date(parseInt(y),parseInt(m),0).getDate() : 31;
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
  const [bplace,    setBplace]    = useState("");
  const [moon,      setMoon]      = useState("不明");
  const [asc,       setAsc]       = useState("不明");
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

  const generate = async () => {
    setStep("loading"); setError(""); setRawDebug("");
        window.gtag && window.gtag("event", "diagnosis_start");
    try {
      const prompt =
        "占星術師・調香師として香水占いを行い、以下のタグ形式のみで日本語回答せよ。前置き不要。\n" +
        "太陽:" + (sun?sun.sign:"不明") + " 月:" + moon + " ASC:" + asc + " 生年月日:" + yi + "/" + mi + "/" + di + (bplace?" 出生地:"+bplace:"") + "\n" +
        "[ARCHETYPE]この人の本質を表す詩的なタイトル（8文字以内）\n" +
        "[STORY]この人の魅力と香りの世界を結ぶ導入文（誰にでもわかる言葉で2文）\n" +
        "[PERSONA]あなたはどんな人か（3文。性格・感性・人との関わり方を平易な言葉で。あなたは〜という語りかけ口調）\n" +
        "[SUN_READ]太陽星座から読む外側の個性（〜座の太陽を持つあなたはで始め、強みや魅力を平易な言葉で1文）\n" +
        "[MOON_READ]月星座から読む内面と感情（月が〜座にあるあなたはで始め、心の動きを平易な言葉で1文）\n" +
        "[ASC_READ]アセンダントから読む他者への印象（〜座のアセンダントを持つあなたはで始め、周囲からの印象を平易な言葉で1文）\n" +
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
                {["☀ 太陽星座（自動）","🌙 月星座","⬆ ASC","🛒 楽天・Amazon連携"].map(s=>(
                  <span key={s} style={{fontSize:11,color:"#5a9aaa",padding:"5px 12px",
                    border:"1px solid rgba(90,154,170,0.3)",borderRadius:20}}>{s}</span>
                ))}
              </div>
            </Card>
            <button onClick={()=>setStep("form")} style={BM}>鑑定を始める</button>
          </div>
        )}

        {/* FORM */}
        {step==="form"&&(
          <div style={{display:"flex",flexDirection:"column",gap:14,animation:"up .5s ease"}}>
            <Card>
              <L>✦ あなたの星 — 生年月日を選ぶと太陽星座が自動表示</L>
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
                  {sun.sym} 太陽星座：<strong style={{color:"#c8e0e4"}}>{sun.sign}</strong>（{sun.en}）
                </div>
              )}
            </Card>

            <Card>
              <L>その他の情報（任意）</L>
              <div style={{display:"flex",flexDirection:"column",gap:10,marginTop:10}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <div>
                    <div style={{fontSize:10,color:"#5a8898",marginBottom:5}}>出生時刻</div>
                    <input type="time" value={btime} onChange={e=>setBtime(e.target.value)} style={IS}/>
                  </div>
                  <div>
                    <div style={{fontSize:10,color:"#5a8898",marginBottom:5}}>出生地</div>
                    <input value={bplace} onChange={e=>setBplace(e.target.value)} placeholder="例：東京都、大阪府" style={IS}/>
                  </div>
                </div>
              </div>
            </Card>

            <Card>
              <L>月星座・アセンダント（任意 — 選ぶと精度UP）</L>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginTop:10}}>
                <div>
                  <div style={{fontSize:10,color:"#5a8898",marginBottom:5}}>🌙 月星座</div>
                  <select value={moon} onChange={e=>setMoon(e.target.value)} style={IS}>
                    {SIGNS.map(s=><option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <div style={{fontSize:10,color:"#5a8898",marginBottom:5}}>⬆ アセンダント</div>
                  <select value={asc} onChange={e=>setAsc(e.target.value)} style={IS}>
                    {SIGNS.map(s=><option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <p style={{fontSize:11,color:"#3a5a68",margin:"10px 0 0",lineHeight:1.8}}>※ 不明の場合は「不明」のままで鑑定できます。</p>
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
              <div style={{display:"flex",flexDirection:"column",gap:14}}>
                {reading.perfumes.map((p,i)=>(
                  <PerfumeCard key={i} rank={i} brand={p.brand} name={p.name} price={p.price}
                    notes={p.notes} link={p.link} reason={p.reason} planet={p.planet}
                    trait={[reading.trait1,reading.trait2,reading.trait3][i]}/>
                ))}
              </div>
            </div>

            <div style={{background:"rgba(90,154,170,0.03)",border:"1px solid rgba(90,154,170,0.1)",borderRadius:10,padding:"10px 14px"}}>
              <p style={{color:"#3a5870",fontSize:11,margin:0,lineHeight:1.8}}>※ 購入リンクはアフィリエイトリンクです。ご購入いただくとサイト運営の支援になります。</p>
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
