import React from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame } from "remotion";
import { lerpPose, STAND, Stick, StickDefs, walk, type Look, type Pose } from "../../kit/Stick";
import { C, FONT } from "../../kit/style";
import { OfficeBg } from "../../kit/Backgrounds";

/**
 * CONTOH komik panel hidup (bukan episode tayang, 20 dtk, tanpa VO).
 * Orang pertama, angka konkret di panel 1, masalah naik tiap panel,
 * bukti slip/chat FIKTIF berlabel dramatisasi, tutup pertanyaan biner.
 * Karakter/aset chibi kit Cerita Pekerja sendiri.
 */
export const KOMIK_PANEL_TOTAL = 480; // 20s @24fps

const RINA: Look = { body: "#c8241c", bun: true, hair: "#1d1d1f", pants: "#23232a", nameTag: "RINA" };
const BOS: Look = { body: "#2f3e5c", shortHair: "#3a3a3f", glasses: true, tie: "#e2a748", pants: "#23232a", nameTag: "ATASAN" };
const INK = "#171310";
const PAPER = "#f3e6c8";
const YEL = "#ffc338";
const RED = "#c8241c";

const cl = (f: number, a: number, b: number, x = 0, y = 1) =>
  interpolate(f, [a, b], [x, y], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });

const Idle: React.FC<{ x: number; floor: number; phase?: number; amp?: number; children: React.ReactNode }> = ({ x, floor, phase = 0, amp = 1, children }) => {
  const f = useCurrentFrame();
  const t = ((f + phase) / 44) * Math.PI * 2;
  return <g transform={`translate(0 ${(Math.sin(t) * 5 * amp).toFixed(2)}) rotate(${(Math.sin(t) * 1.4 * amp).toFixed(2)} ${x} ${floor})`}>{children}</g>;
};

const Dots: React.FC<{ color?: string }> = ({ color = "rgba(23,19,16,0.16)" }) => (
  <g>{Array.from({ length: 9 }).map((_, j) => Array.from({ length: 12 }).map((_, i) => (
    <circle key={`${i}-${j}`} cx={70 + i * 86 + (j % 2) * 40} cy={90 + j * 160} r={7} fill={color} />
  )))}</g>
);

const Burst: React.FC<{ cx: number; cy: number; r: number; color: string; rot?: number }> = ({ cx, cy, r, color, rot = 0 }) => {
  const pts = Array.from({ length: 28 }).map((_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const rr = i % 2 ? r * 0.72 : r;
    return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr * 0.82).toFixed(1)}`;
  }).join(" ");
  return <polygon points={pts} fill={color} stroke={INK} strokeWidth={7} transform={`rotate(${rot} ${cx} ${cy})`} />;
};

/** Satu panel komik: bingkai tebal, nomor panel, kotak narasi kuning,
 *  masuk dengan punch-zoom cepat lalu push-in pelan selama panel hidup. */
const Panel: React.FC<{ n: string; narasi?: string[]; bg: string; caption: string[]; redCaption?: boolean; children: React.ReactNode }> =
({ n, narasi, bg, caption, redCaption, children }) => {
  const f = useCurrentFrame();
  const punch = cl(f, 0, 7, 1.14, 1);
  const push = 1 + Math.min(f, 90) * 0.00045;
  const s = punch * push;
  const capIn = cl(f, 3, 11);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <StickDefs />
        <defs><clipPath id={`p${n}`}><rect x={42} y={42} width={996} height={1396} /></clipPath></defs>
        <rect x={42} y={42} width={996} height={1396} fill={bg} />
        <g clipPath={`url(#p${n})`}>
          <g transform={`translate(540 740) scale(${s.toFixed(4)}) translate(-540 -740)`}>{children}</g>
        </g>
        <rect x={42} y={42} width={996} height={1396} fill="none" stroke={INK} strokeWidth={14} />
        <g transform="rotate(-3 120 105)">
          <rect x={58} y={62} width={128} height={76} fill={INK} />
          <text x={122} y={116} fontFamily={FONT.title} fontSize={46} fill="#fff7e0" textAnchor="middle">{n}</text>
        </g>
        {narasi ? (
          <g transform={`translate(0 ${((1 - cl(f, 2, 10)) * -26).toFixed(1)})`}>
            <rect x={212} y={62} width={786} height={62 + narasi.length * 58} fill={YEL} stroke={INK} strokeWidth={7} />
            {narasi.map((l, i) => (
              <text key={l} x={605} y={128 + i * 58} fontFamily={FONT.caption} fontWeight={900} fontSize={43} fill={INK} textAnchor="middle">{l}</text>
            ))}
          </g>
        ) : null}
        {/* caption tengah, satu gaya di semua panel */}
        <g opacity={capIn} transform={`translate(0 ${((1 - capIn) * 34).toFixed(1)})`}>
          <rect x={42} y={1486} width={996} height={372} fill={redCaption ? RED : INK} stroke={INK} strokeWidth={10} />
          {caption.map((l, i) => (
            <text key={l} x={540} y={1672 + (i - (caption.length - 1) / 2) * 92} fontFamily={FONT.title} fontSize={caption.some((x) => x.length > 22) ? 66 : 82} fill="#fff7e0" textAnchor="middle" letterSpacing={1}>{l}</text>
          ))}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const SlipMini: React.FC = () => (
  <g transform="rotate(-7)">
    <rect x={-8} y={-20} width={190} height={250} fill="#fffdf2" stroke={INK} strokeWidth={7} />
    <text x={87} y={32} fontFamily={FONT.mono} fontWeight={800} fontSize={27} fill={INK} textAnchor="middle">SLIP GAJI</text>
    {[62, 96, 130].map((y) => <line key={y} x1={18} y1={y} x2={156} y2={y} stroke="#9a9280" strokeWidth={7} />)}
    <text x={87} y={202} fontFamily={FONT.title} fontSize={52} fill={RED} textAnchor="middle">Rp0</text>
  </g>
);

const PhoneMini: React.FC = () => (
  <g transform="rotate(6)">
    <rect x={-10} y={-30} width={112} height={210} rx={18} fill="#23232a" stroke={INK} strokeWidth={7} />
    <rect x={4} y={-12} width={84} height={168} rx={8} fill="#dcead9" />
    <rect x={14} y={18} width={62} height={34} rx={12} fill="#fff" />
    <rect x={20} y={72} width={58} height={34} rx={12} fill="#b9e3ae" />
  </g>
);

/* 1 — HOOK 0-3 dtk: angka dulu, tanpa perkenalan */
const P1: React.FC = () => {
  const f = useCurrentFrame();
  const shock = cl(f, 4, 12);
  const calm: Pose = { ...STAND, armF: [0.85, 0.75], armB: [0.25, 0.5], lean: 0.08, headTilt: 0.22 };
  const shocked: Pose = { ...STAND, armF: [1.15, 0.55], armB: [2.55, -0.35], legF: [0.22, 0.1], legB: [-0.2, 0], lean: -0.1, headTilt: -0.14 };
  const shake = f > 10 && f < 26 ? Math.sin(f * 2.4) * 7 : 0;
  return (
    <Panel n="1" bg="#f6c453" caption={["LEMBUR 20 JAM.", "DIBAYAR Rp0."]} redCaption>
      <Dots />
      <Burst cx={540} cy={760} r={470 + shock * 40} color="#fff0c2" rot={f * 0.25} />
      <g transform={`translate(${shake.toFixed(1)} 0)`}>
        <Idle x={470} floor={1390} amp={1.4}>
          <Stick x={470} floor={1390} scale={1.32} look={RINA} pose={lerpPose(calm, shocked, shock)} mood={f < 8 ? "worried" : "shocked"} lookAt={0.9}
            holdF={<g transform="translate(18,-6)"><SlipMini /></g>} />
        </Idle>
      </g>
      <g opacity={cl(f, 12, 18)} transform={`translate(820 330) rotate(8) scale(${(0.7 + cl(f, 12, 18) * 0.3).toFixed(3)}) translate(-820 -330)`}>
        <Burst cx={820} cy={330} r={185} color={RED} />
        <text x={820} y={318} fontFamily={FONT.title} fontSize={62} fill="#fff7e0" textAnchor="middle">20 JAM</text>
        <text x={820} y={386} fontFamily={FONT.title} fontSize={62} fill="#fff7e0" textAnchor="middle">= Rp0?!</text>
      </g>
    </Panel>
  );
};

/* 2 — sebulan lembur: kantor malam, jam jalan, tangan ngetik */
const P2: React.FC = () => {
  const f = useCurrentFrame();
  const type = Math.sin(f * 1.7);
  const walkIn = cl(f, 0, 26);
  const x = 190 + walkIn * 210;
  const typing: Pose = { ...STAND, armF: [1.05 + type * 0.14, 0.45], armB: [0.9 - type * 0.14, 0.5], lean: 0.16, headTilt: 0.2 };
  const pose = f < 26 ? walk(f / 13, 1) : typing;
  const jam = f < 30 ? "19.00" : f < 58 ? "21.30" : "23.00";
  return (
    <Panel n="2" bg="#39415e" narasi={["Sebulan ini aku pulang", "jam sebelas malam."]} caption={["20 JAM LEMBUR,", "BUKAN SEKALI DUA KALI."]}>
      <OfficeBg floor={1390} night />
      <g>
        <rect x={726} y={250} width={270} height={118} rx={16} fill="#171310" stroke={YEL} strokeWidth={6} />
        <text x={861} y={336} fontFamily={FONT.mono} fontWeight={800} fontSize={78} fill={YEL} textAnchor="middle">{jam}</text>
      </g>
      <Idle x={x} floor={1390} amp={f < 26 ? 0.3 : 1}>
        <Stick x={x} floor={1390} scale={1.18} look={RINA} pose={pose} mood={f < 58 ? "tired" : "worried"} eyesClosed={f >= 58 && f % 28 < 7} lookAt={0.9} />
      </Idle>
      {f >= 52 ? <text x={690} y={560} fontFamily={FONT.hand} fontSize={64} fill="#fff7e0" transform="rotate(-8 690 560)">lagi… lagi…</text> : null}
    </Panel>
  );
};

/* 3 — BUKTI: slip gaji fiktif besar, baris lembur disorot */
const P3: React.FC = () => {
  const f = useCurrentFrame();
  const docIn = cl(f, 0, 12);
  const hl = cl(f, 26, 40);
  const cut = cl(f, 56, 68);
  const point: Pose = { ...STAND, armF: [1.5, 0.05], armB: [0.15, 0.35], lean: 0.06, headTilt: 0.05 };
  const rows: [string, string][] = [
    ["Gaji pokok", "Rp4.200.000"],
    ["Lembur 20 jam", "Rp0"],
    ["Telat 5 menit", "-Rp150.000"],
  ];
  return (
    <Panel n="3" bg="#dfe7dd" narasi={["Lalu slip gajinya keluar."]} caption={["TELAT 5 MENIT DIPOTONG.", "LEMBURNYA HILANG."]}>
      <Dots />
      <Idle x={215} floor={1390}>
        <Stick x={215} floor={1390} scale={1.12} look={RINA} pose={lerpPose({ ...STAND, armF: [0.8, 0.7], lean: 0.1, headTilt: 0.18 }, point, hl)} mood={f < 26 ? "worried" : "indignant"} lookAt={1} />
      </Idle>
      <g transform={`translate(${((1 - docIn) * 180).toFixed(1)} 0) rotate(2 680 800)`} opacity={docIn}>
        <rect x={392} y={300} width={606} height={920} fill="#fffdf2" stroke={INK} strokeWidth={9} />
        <text x={695} y={392} fontFamily={FONT.title} fontSize={62} fill={INK} textAnchor="middle">SLIP GAJI</text>
        <text x={695} y={448} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#7a7263" textAnchor="middle">DRAMATISASI — BUKAN DOKUMEN ASLI</text>
        <line x1={438} y1={492} x2={952} y2={492} stroke={INK} strokeWidth={5} />
        {rows.map(([a, b], i) => {
          const y = 610 + i * 168;
          const on = i === 1 ? hl : i === 2 ? cut : 0;
          return (
            <g key={a}>
              {on > 0 ? <rect x={424} y={y - 72} width={542 * on} height={112} fill={i === 1 ? "rgba(255,195,56,0.75)" : "rgba(200,36,28,0.22)"} /> : null}
              <text x={446} y={y} fontFamily={FONT.caption} fontWeight={900} fontSize={42} fill={INK}>{a}</text>
              <text x={950} y={y + 62} fontFamily={FONT.mono} fontWeight={800} fontSize={i === 1 ? 76 : 50} fill={i === 0 ? INK : RED} textAnchor="end">{b}</text>
            </g>
          );
        })}
        <g transform="rotate(-12 800 1130)" opacity={cut}>
          <rect x={650} y={1076} width={300} height={92} fill="none" stroke={RED} strokeWidth={8} />
          <text x={800} y={1140} fontFamily={FONT.title} fontSize={54} fill={RED} textAnchor="middle">Rp0?!</text>
        </g>
      </g>
    </Panel>
  );
};

/* 4 — BUKTI 2: chat atasan */
const P4: React.FC = () => {
  const f = useCurrentFrame();
  const b1 = cl(f, 6, 14), b2 = cl(f, 34, 42), b3 = cl(f, 60, 68);
  return (
    <Panel n="4" bg="#2e3a46" narasi={["Aku tanya baik-baik."]} caption={["“LEMBUR ITU", "LOYALITAS.”"]}>
      <Dots color="rgba(255,247,224,0.13)" />
      <Idle x={225} floor={1390}>
        <Stick x={225} floor={1390} scale={1.14} look={RINA}
          pose={lerpPose({ ...STAND, armF: [0.9, 0.85], armB: [0.3, 0.5], lean: 0.1, headTilt: 0.24 }, { ...STAND, armF: [1.05, 0.7], armB: [2.3, -0.3], lean: -0.07, headTilt: -0.1 }, b2)}
          mood={f < 34 ? "worried" : "shocked"} lookAt={0.9} holdF={<PhoneMini />} />
      </Idle>
      <g transform="rotate(2 680 780)">
        <rect x={408} y={262} width={560} height={1040} rx={52} fill="#23232a" stroke={INK} strokeWidth={9} />
        <rect x={438} y={318} width={500} height={928} rx={30} fill="#dcead9" />
        <rect x={438} y={318} width={500} height={104} rx={30} fill="#245c4a" />
        <text x={688} y={386} fontFamily={FONT.caption} fontWeight={900} fontSize={42} fill="#fff" textAnchor="middle">Atasan</text>
        <text x={688} y={466} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#5c6a5e" textAnchor="middle">DRAMATISASI</text>
        <g opacity={b1} transform={`translate(0 ${((1 - b1) * 30).toFixed(1)})`}>
          <rect x={512} y={500} width={400} height={206} rx={30} fill="#b9e3ae" stroke={INK} strokeWidth={4} />
          <text x={712} y={566} fontFamily={FONT.caption} fontWeight={900} fontSize={41} fill={INK} textAnchor="middle">Pak, lembur</text>
          <text x={712} y={620} fontFamily={FONT.caption} fontWeight={900} fontSize={41} fill={INK} textAnchor="middle">20 jam saya</text>
          <text x={712} y={674} fontFamily={FONT.caption} fontWeight={900} fontSize={41} fill={INK} textAnchor="middle">kok Rp0 ya?</text>
        </g>
        <g opacity={b2} transform={`translate(0 ${((1 - b2) * 30).toFixed(1)})`}>
          <rect x={462} y={738} width={408} height={216} rx={30} fill="#ffffff" stroke={INK} strokeWidth={4} />
          <text x={666} y={806} fontFamily={FONT.caption} fontWeight={900} fontSize={43} fill={INK} textAnchor="middle">Lembur itu</text>
          <text x={666} y={862} fontFamily={FONT.caption} fontWeight={900} fontSize={43} fill={INK} textAnchor="middle">loyalitas.</text>
          <text x={666} y={918} fontFamily={FONT.caption} fontWeight={900} fontSize={43} fill={INK} textAnchor="middle">Jangan dihitung.</text>
        </g>
        <g opacity={b3}>
          <rect x={716} y={986} width={196} height={92} rx={30} fill="#b9e3ae" stroke={INK} strokeWidth={4} />
          <text x={814} y={1052} fontFamily={FONT.caption} fontWeight={900} fontSize={54} fill={INK} textAnchor="middle">{".".repeat(1 + (Math.floor(f / 8) % 3))}</text>
        </g>
      </g>
    </Panel>
  );
};

/* 5 — hadap-hadapan */
const P5: React.FC = () => {
  const f = useCurrentFrame();
  const step = cl(f, 8, 34);
  const rx = 230 + step * 60;
  const jab = f > 38 ? Math.sin(Math.min(f - 38, 20) * 0.9) * 0.1 : 0;
  return (
    <Panel n="5" bg="#e8dcc0" narasi={["Telatku dihitung menit.", "Lemburku dianggap angin."]} caption={["5 MENIT DIHITUNG.", "20 JAM ENGGAK?"]}>
      <OfficeBg floor={1390} />
      <Idle x={rx} floor={1390} amp={1.2}>
        <Stick x={rx} floor={1390} scale={1.2} look={RINA}
          pose={f < 34 ? walk(f / 13, 0.9) : { ...STAND, armF: [1.5 + jab, 0.05], armB: [-0.25, 0.3], legF: [0.18, 0.05], legB: [-0.16, 0], lean: 0.12, headTilt: -0.05 }}
          mood="indignant" lookAt={1} holdF={f >= 34 ? <g transform="translate(10,-40) scale(0.72)"><SlipMini /></g> : undefined} />
      </Idle>
      <Idle x={845} floor={1390} phase={20} amp={0.55}>
        <Stick x={845} floor={1390} scale={1.26} facing={-1} look={BOS}
          pose={lerpPose({ ...STAND, armF: [0.55, 1.15], armB: [0.5, 1.1], lean: -0.04, headTilt: -0.08 }, { ...STAND, armF: [0.7, 0.9], armB: [0.2, 0.4], lean: 0.08, headTilt: 0.04 }, cl(f, 48, 62))}
          mood={f < 48 ? "determined" : "angry"} lookAt={0.8} />
      </Idle>
      <g opacity={cl(f, 40, 48)}>
        <Burst cx={565} cy={430} r={130} color={YEL} rot={-6} />
        <text x={565} y={462} fontFamily={FONT.title} fontSize={76} fill={INK} textAnchor="middle">?!</text>
      </g>
    </Panel>
  );
};

/* 6 — pertanyaan biner */
const P6: React.FC = () => {
  const f = useCurrentFrame();
  const pulse = 1 + Math.sin(f * 0.55) * 0.025;
  return (
    <Panel n="6" bg="#f6c453" caption={["KALAU KAMU JADI AKU…"]} redCaption>
      <Dots />
      <Burst cx={540} cy={800} r={460} color="#fff0c2" rot={-f * 0.2} />
      <Idle x={540} floor={1390} amp={1.2}>
        <Stick x={540} floor={1390} scale={1.28} look={RINA}
          pose={{ ...STAND, armF: [2.25, -0.15], armB: [-2.25, 0.15], lean: 0.02, headTilt: Math.sin(f * 0.3) * 0.07 }}
          mood="determined" lookAt={0.2} />
      </Idle>
      <g transform={`translate(540 330) scale(${pulse.toFixed(3)}) translate(-540 -330)`}>
        <rect x={92} y={210} width={400} height={190} fill={RED} stroke={INK} strokeWidth={9} transform="rotate(-3 292 305)" />
        <text x={292} y={338} fontFamily={FONT.title} fontSize={92} fill="#fff7e0" textAnchor="middle" transform="rotate(-3 292 305)">TEGUR</text>
        <rect x={588} y={210} width={400} height={190} fill="#fffdf2" stroke={INK} strokeWidth={9} transform="rotate(3 788 305)" />
        <text x={788} y={338} fontFamily={FONT.title} fontSize={92} fill={INK} textAnchor="middle" transform="rotate(3 788 305)">DIAM?</text>
      </g>
    </Panel>
  );
};

const End: React.FC = () => {
  const f = useCurrentFrame();
  const s = cl(f, 0, 10, 0.86, 1);
  return (
    <AbsoluteFill style={{ background: INK }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <StickDefs />
        <Dots color="rgba(255,195,56,0.18)" />
        <g transform={`translate(540 900) scale(${s.toFixed(3)}) translate(-540 -900)`}>
          <rect x={70} y={560} width={940} height={620} fill={PAPER} stroke={YEL} strokeWidth={12} />
          <text x={540} y={720} fontFamily={FONT.mono} fontWeight={800} fontSize={42} fill={RED} textAnchor="middle">CERITA PEKERJA</text>
          <text x={540} y={850} fontFamily={FONT.title} fontSize={104} fill={INK} textAnchor="middle">SETIAP PEKERJA</text>
          <text x={540} y={982} fontFamily={FONT.title} fontSize={104} fill={INK} textAnchor="middle">PUNYA CERITA</text>
          <rect x={340} y={1046} width={400} height={16} fill={RED} />
        </g>
        <Idle x={540} floor={1760}>
          <Stick x={540} floor={1760} scale={0.86} look={RINA} pose={{ ...STAND, armF: [2.5 + Math.sin(f * 0.8) * 0.18, -0.25], armB: [0.1, 0.3] }} mood="hopeful" lookAt={0.2} />
        </Idle>
      </svg>
    </AbsoluteFill>
  );
};

export const KomikPanelTest: React.FC = () => (
  <AbsoluteFill>
    <Sequence from={0} durationInFrames={72}><P1 /></Sequence>
    <Sequence from={72} durationInFrames={84}><P2 /></Sequence>
    <Sequence from={156} durationInFrames={88}><P3 /></Sequence>
    <Sequence from={244} durationInFrames={84}><P4 /></Sequence>
    <Sequence from={328} durationInFrames={80}><P5 /></Sequence>
    <Sequence from={408} durationInFrames={40}><P6 /></Sequence>
    <Sequence from={448} durationInFrames={32}><End /></Sequence>
  </AbsoluteFill>
);
