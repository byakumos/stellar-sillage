"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import CARDS from "./cards.json";

// 色・書体（参考試作品に合わせる）
const BG = "#10131f";
const INK = "#ece9e2";
const GOLD = "#c9b896";
const MINCHO = "'Hiragino Mincho ProN','Hiragino Mincho Pro','Yu Mincho','YuMincho','Noto Serif JP','Noto Serif CJK JP',serif";
const FLIP_MS = 550;

// フィッシャー–イェーツ法で 0〜35 の並びを混ぜる（重複なし）
function shuffledDeck() {
  const a = CARDS.map((_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const pad2 = (n) => String(n).padStart(2, "0");

const CSS = `
.sc-page{min-height:100vh;min-height:100svh;background:${BG};color:${INK};font-family:${MINCHO};
  -webkit-text-size-adjust:100%;text-size-adjust:100%;}
.sc-wrap{max-width:440px;margin:0 auto;padding:40px 22px 28px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;}
.sc-brand{font-size:11px;letter-spacing:.3em;color:${GOLD};margin:0 0 10px;}
.sc-title{font-weight:400;font-size:clamp(24px,7vw,30px);letter-spacing:.12em;margin:0;}
.sc-rule{width:44px;height:1px;background:linear-gradient(90deg,transparent,${GOLD},transparent);margin:18px auto;}
.sc-lead{font-size:14px;line-height:2;color:rgba(236,233,226,.78);text-align:center;margin:0 0 28px;}

.sc-stage{width:min(100%,340px);aspect-ratio:3/4.4;perspective:1400px;}
.sc-inner{position:relative;width:100%;height:100%;transform-style:preserve-3d;
  transition:transform ${FLIP_MS}ms cubic-bezier(.22,.61,.36,1);}
.sc-inner.is-flipped{transform:rotateY(180deg);}
.sc-face{position:absolute;inset:0;border-radius:14px;box-sizing:border-box;
  -webkit-backface-visibility:hidden;backface-visibility:hidden;overflow:hidden;}
.sc-back{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:28px;
  border:1px solid rgba(201,184,150,.55);
  background:
    radial-gradient(circle at 50% 42%,rgba(201,184,150,.10),transparent 62%),
    repeating-linear-gradient(45deg,rgba(201,184,150,.045) 0 1px,transparent 1px 11px),
    #151a2b;
  box-shadow:inset 0 0 0 7px #151a2b,inset 0 0 0 8px rgba(201,184,150,.28),0 18px 40px rgba(0,0,0,.45);}
.sc-star{color:${GOLD};font-size:22px;line-height:1;}
.sc-back-text{text-align:center;font-size:15px;line-height:2.1;letter-spacing:.06em;color:${INK};margin:0;}
.sc-back-text span{display:block;}

.sc-front{transform:rotateY(180deg);display:flex;flex-direction:column;padding:24px 22px 18px;
  border:1px solid rgba(201,184,150,.45);background:linear-gradient(170deg,#1a2034,#12172a 70%);
  box-shadow:0 18px 40px rgba(0,0,0,.45);}
.sc-no{font-size:11px;letter-spacing:.18em;color:${GOLD};}
.sc-copy{flex:1;display:flex;align-items:center;font-size:clamp(19px,5.6vw,22px);line-height:1.75;
  letter-spacing:.04em;margin:8px 0;text-wrap:balance;}
.sc-copy.is-miss{color:${GOLD};}
.sc-rows{border-top:1px solid rgba(201,184,150,.28);padding-top:12px;display:flex;flex-direction:column;gap:9px;margin:0;}
.sc-row{display:grid;grid-template-columns:2.6em 1fr;gap:8px;align-items:baseline;margin:0;}
.sc-row dt{font-size:11px;letter-spacing:.12em;color:${GOLD};}
.sc-row dd{margin:0;font-size:13px;line-height:1.7;color:rgba(236,233,226,.9);}
.sc-sign{align-self:flex-end;font-size:13px;letter-spacing:.08em;color:${GOLD};margin-top:12px;font-style:italic;}

.sc-btn{margin-top:28px;width:min(100%,340px);min-height:52px;font-family:inherit;font-size:16px;letter-spacing:.2em;
  color:${BG};background:${GOLD};border:0;border-radius:999px;cursor:pointer;
  touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;
  transition:transform .08s ease-out,filter .08s ease-out;}
.sc-btn:active{transform:scale(.97);filter:brightness(.9);}
.sc-btn:disabled{cursor:default;}
.sc-btn.is-reshuffle{color:${GOLD};background:transparent;border:1px solid ${GOLD};}
.sc-count{margin:14px 0 0;font-size:12px;letter-spacing:.14em;color:rgba(236,233,226,.6);}

.sc-guide{margin-top:44px;text-align:center;}
.sc-guide p{text-wrap:balance;font-size:14px;line-height:2;color:rgba(236,233,226,.8);margin:0 0 16px;}
.sc-link{display:inline-block;padding:12px 26px;border:1px solid rgba(201,184,150,.6);border-radius:999px;
  color:${GOLD};text-decoration:none;font-size:15px;letter-spacing:.14em;
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:background .08s ease-out;}
.sc-link:active{background:rgba(201,184,150,.14);}
@media (hover:hover) and (pointer:fine){
  .sc-btn:hover{filter:brightness(1.06);}
  .sc-link:hover{background:rgba(201,184,150,.08);}
}
.sc-foot{margin:48px 0 0;font-size:11px;line-height:1.9;color:rgba(236,233,226,.45);text-align:center;}
@media (prefers-reduced-motion:reduce){ .sc-inner{transition-duration:1ms;} }
`;

export default function CardPage() {
  const [deck, setDeck] = useState(null);   // 混ぜた山札（カード番号の並び）
  const [pos, setPos] = useState(0);        // 何枚引いたか
  const [current, setCurrent] = useState(null);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const timers = useRef([]);

  // 山札はブラウザ側で混ぜる（サーバーと結果がずれないように）
  useEffect(() => {
    setDeck(shuffledDeck());
    return () => timers.current.forEach(clearTimeout);
  }, []);

  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };

  const remaining = CARDS.length - pos;
  const empty = deck !== null && remaining === 0;

  const draw = useCallback(() => {
    if (busy || !deck || remaining === 0) return;
    const idx = deck[pos];
    setPos(pos + 1);
    setBusy(true);
    if (typeof window !== "undefined" && window.gtag) {
      window.gtag("event", "card_draw", { card_no: idx + 1, miss: !!CARDS[idx].miss });
    }
    if (!flipped) {
      setCurrent(idx);
      setFlipped(true);
      later(() => setBusy(false), FLIP_MS);
    } else {
      // いったん裏に戻し、見えない間に中身を差し替えてから再びめくる
      setFlipped(false);
      later(() => {
        setCurrent(idx);
        setFlipped(true);
        later(() => setBusy(false), FLIP_MS);
      }, FLIP_MS);
    }
  }, [busy, deck, pos, remaining, flipped]);

  const reshuffle = useCallback(() => {
    if (busy) return;
    setBusy(true);
    setFlipped(false);
    later(() => {
      setDeck(shuffledDeck());
      setPos(0);
      setCurrent(null);
      setBusy(false);
    }, flipped ? FLIP_MS : 0);
  }, [busy, flipped]);

  const card = current !== null ? CARDS[current] : null;

  return (
    <main className="sc-page">
      <style>{CSS}</style>
      <div className="sc-wrap">
        <header style={{ textAlign: "center" }}>
          <p className="sc-brand">Stellar Sillage</p>
          <h1 className="sc-title">今日の香りカード</h1>
          <div className="sc-rule" />
          <p className="sc-lead">選ばないで、引いてみる。<br />出た香りと音と、小さな行動を、今日だけ試す。</p>
        </header>

        <div className="sc-stage">
          <div className={"sc-inner" + (flipped ? " is-flipped" : "")}>
            <div className="sc-face sc-back" aria-hidden={flipped}>
              <div className="sc-star">✦</div>
              <p className="sc-back-text">
                <span>山札は36枚。</span>
                <span>運命は、外れの顔をしてやってくる。</span>
              </p>
              <div className="sc-star" style={{ fontSize: 12, opacity: 0.7 }}>✧ ✦ ✧</div>
            </div>

            <div className="sc-face sc-front" aria-hidden={!flipped} aria-live="polite">
              {card && (
                <>
                  <div className="sc-no">No. {pad2(current + 1)}{card.miss ? " — 外れ札" : ""}</div>
                  <p className={"sc-copy" + (card.miss ? " is-miss" : "")}>{card.copy}</p>
                  <dl className="sc-rows">
                    <div className="sc-row"><dt>香り</dt><dd>{card.scent}</dd></div>
                    <div className="sc-row"><dt>音</dt><dd>{card.sound}</dd></div>
                    <div className="sc-row"><dt>行動</dt><dd>{card.action}</dd></div>
                  </dl>
                  <div className="sc-sign">- Sia</div>
                </>
              )}
            </div>
          </div>
        </div>

        {empty ? (
          <button type="button" className="sc-btn is-reshuffle" onClick={reshuffle} disabled={busy}>混ぜ直す</button>
        ) : (
          <button type="button" className="sc-btn" onClick={draw} disabled={busy || !deck}>カードを引く</button>
        )}
        <p className="sc-count" aria-live="polite">
          {empty ? "山が尽きました" : `山札 残り ${remaining}枚`}
        </p>

        <section className="sc-guide">
          <p>偶然が気に入ったら、生年月日で少しだけ自分に寄せてみる。</p>
          <Link
            href="/"
            className="sc-link"
            onClick={() => typeof window !== "undefined" && window.gtag && window.gtag("event", "card_to_oracle")}
          >
            星の香水占いへ
          </Link>
        </section>

        <p className="sc-foot">偶然エンタメの試作品。カードは引くたびに減り、山が尽きたら混ぜ直す。</p>
      </div>
    </main>
  );
}
