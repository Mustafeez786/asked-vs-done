// receipt: the same count as scan, printed like a till receipt. Numbers only, nothing from the project.
const SAID = [
  ["You're right", /\byou(?:'|\u2019)?(?: a)?re (?:absolutely |completely |totally |so )?right\b/i],
  ["Perfect", /\bperfect\b[!.]/i],
  ["All tests pass", /\ball (?:\d+ |the )?tests? (?:are |now )*pass/i],
  ["Production ready", /\bproduction[- ]ready\b/i],
  ["Should work now", /\bshould (?:now )?(?:work|be (?:fixed|working))\b/i],
];
/** In how many of its messages the AI said each phrase. `seen` keeps a message that was copied into a second file from counting twice. */
export function phrases(steps, seen = new Set()) {
  const n = SAID.map(() => 0);
  for (const d of steps) {
    if (d?.type !== "assistant" || d.isSidechain || (d.uuid && seen.has(d.uuid))) continue;
    if (d.uuid) seen.add(d.uuid);
    const c = d.message?.content, text = (typeof c === "string" ? c : (Array.isArray(c) ? c : []).filter((p) => p.type === "text").map((p) => p.text).join("\n")).replace(/```[\s\S]*?```/g, " ");
    SAID.forEach(([, re], i) => { if (re.test(text)) n[i]++; });
  }
  return n;
}

const WIDE = 38, RULE = "-".repeat(WIDE);
const mid = (t) => " ".repeat(Math.max(0, Math.floor((WIDE - t.length) / 2))) + t;
const row = (a, b) => a + " ".repeat(Math.max(1, WIDE - a.length - String(b).length)) + b;
export function receipt(s, tools) {
  const ok = 100 - Math.round((100 * s.blind) / s.handed), said = SAID.map(([t], i) => [t, s.said[i]]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  return [
    mid("YOUR AI"), mid("RECEIPT"), "", ...tools.filter((t) => t !== "your AI").map(mid), mid(s.from === s.to ? s.from : `${s.from} to ${s.to}`), RULE,
    row("Work handed over as finished", s.handed), row("  it looked at the result", s.handed - s.blind - s.told),
    ...(s.told ? [row("  it said it had not looked", s.told)] : []), row("  IT NEVER LOOKED", s.blind),
    ...(said.length ? [RULE, "It also said", ...said.map(([t, n]) => row(`  "${t}"`, `x ${n}`))] : []),
    ...(s.again ? [RULE, row("You had to say it again", `x ${s.again}`)] : []),
    RULE, row("LOOKED AT BEFORE DONE", `${ok}%`), RULE, "",
    mid(s.blind ? "NO REFUNDS" : "NOTHING TO COMPLAIN ABOUT"), mid("Get yours: npx asked-vs-done receipt"),
  ];
}

/** One page that draws the receipt and saves it as a picture. It loads nothing from anywhere. */
export const page = (lines) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Your AI receipt</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;gap:16px;padding:24px;box-sizing:border-box;background:#e9e4da;font:16px system-ui}canvas{max-width:100%;max-height:80vh}button{font:inherit;padding:12px 20px;border:0;border-radius:8px;background:#111;color:#fff;cursor:pointer}</style>
<canvas id="c" role="img" aria-label="Your AI receipt"></canvas><button id="b">Save as picture</button>
<script>
const L=${JSON.stringify(lines).replace(/</g, "\\u003c")},c=document.getElementById("c"),x=c.getContext("2d"),W=1080,H=Math.max(1350,L.length*42+330),P=760,X=(W-P)/2,T=60,B=H-60;
c.width=W;c.height=H;x.fillStyle="#e9e4da";x.fillRect(0,0,W,H);
x.save();x.shadowColor="rgba(0,0,0,.25)";x.shadowBlur=40;x.shadowOffsetY=14;x.fillStyle="#fffef9";x.beginPath();x.moveTo(X,T);
for(let i=0;i<=40;i++)x.lineTo(X+i*P/40,T+(i%2?14:0));for(let i=40;i>=0;i--)x.lineTo(X+i*P/40,B-(i%2?14:0));x.closePath();x.fill();x.restore();
x.fillStyle="#111";x.textBaseline="top";const F=(b,s)=>x.font=(b?"700 ":"400 ")+s+'px "Courier New",Courier,monospace';
F(0,30);const cw=x.measureText("0").width,left=(W-cw*${WIDE})/2,step=(B-T-250)/L.length;
L.forEach((t,i)=>{const y=T+60+i*step,big=i<2,m=t.trim();if(big){F(1,i?64:34);x.textAlign="center";x.fillText(m,W/2,i?y-8:y-6);x.textAlign="left";return}
const strong=/NEVER LOOKED|BEFORE DONE|NO REFUNDS/.test(t);F(strong,30);if(strong&&/NEVER LOOKED/.test(t)){x.fillRect(left-14,y-7,cw*${WIDE}+28,44);x.fillStyle="#fffef9"}
if(/^-+$/.test(t)){x.setLineDash([10,8]);x.lineWidth=2;x.strokeStyle="#111";x.beginPath();x.moveTo(left,y+16);x.lineTo(W-left,y+16);x.stroke()}else x.fillText(t,left,y);x.fillStyle="#111"});
let q=7;const bars=L.join("");for(let i=0,p=left+40;p<W-left-40;i++){q=(q*31+bars.charCodeAt(i%bars.length))%97;const w=2+q%4*2;if(i%2)x.fillRect(p,B-120,w,70);p+=w+2}
document.getElementById("b").onclick=()=>{const a=document.createElement("a");a.download="my-ai-receipt.png";a.href=c.toDataURL("image/png");a.click()};
</script></html>
`;
