import Link from "next/link";
import Image from "next/image";
import { Trophy } from "lucide-react";
import { db } from "@/lib/db";
import { setariStorefront } from "@/lib/db/schema";
import { getLeaderboard } from "@/features/game/server";

const teaserCss = `
@keyframes flappyBob {
  0%, 100% { transform: translateY(-8px) rotate(-8deg); }
  50% { transform: translateY(10px) rotate(10deg); }
}
@keyframes flappyBlink { 0%, 60% { opacity: 1; } 61%, 100% { opacity: 0.25; } }
@keyframes flappyScroll { from { background-position: 0 0; } to { background-position: -64px 0; } }
.flappy-bird { animation: flappyBob 1.1s ease-in-out infinite; }
.flappy-blink { animation: flappyBlink 1.1s steps(1) infinite; }
.flappy-pipes {
  background-image:
    linear-gradient(#73bf2e, #73bf2e), linear-gradient(#73bf2e, #73bf2e),
    linear-gradient(#5a9e22, #5a9e22), linear-gradient(#5a9e22, #5a9e22);
  background-repeat: no-repeat;
  background-size: 40px 38%, 40px 42%, 40px 26%, 40px 30%;
  background-position: 14% 0, 14% 100%, 64% 0, 64% 100%;
  animation: flappyScroll 2.4s linear infinite;
}
`;

export default async function GameTeaser() {
  const [settings] = await db
    .select({ jocActiv: setariStorefront.jocActiv })
    .from(setariStorefront)
    .limit(1);
  if (!settings?.jocActiv) return null;

  const leaderboard = await getLeaderboard(5);

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <style dangerouslySetInnerHTML={{ __html: teaserCss }} />

      <div
        className="relative overflow-hidden border-[5px] border-[#2a1404] shadow-[10px_10px_0_0_#2a1404]"
        style={{
          fontFamily: '"Courier New", ui-monospace, monospace',
          background: "linear-gradient(180deg,#4ec0ca 0%,#7fd4da 60%,#bfe9ec 100%)",
        }}
      >
        {/* tevi decorative care deruleaza in fundal */}
        <div className="flappy-pipes pointer-events-none absolute inset-0 opacity-30" />
        {/* scanlines CRT */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg,#000 0,#000 1px,transparent 1px,transparent 3px)",
          }}
        />

        <div className="relative grid gap-6 p-6 sm:p-10 md:grid-cols-[1.25fr_0.75fr] md:items-center">
          {/* stanga: titlu + CTA */}
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-[0.35em] text-[#2a1404]/70">
              ▸ Arcade · e-Cinstit
            </p>

            <h2 className="mt-3 text-[clamp(2.1rem,8vw,3.6rem)] font-black uppercase leading-[0.9] tracking-tight text-[#f8f4e1] [text-shadow:4px_4px_0_#2a1404]">
              FLAPPY
              <br />
              <span className="text-[#feba17] [text-shadow:4px_4px_0_#2a1404]">
                CINSTIT
              </span>
            </h2>

            <div className="mt-5 inline-flex items-center gap-2 border-2 border-[#2a1404] bg-[#c21807] px-3 py-1.5 text-[11px] font-black uppercase tracking-widest text-[#f8f4e1] shadow-[3px_3px_0_0_#2a1404]">
              <span className="flappy-blink">●</span> Aproape imposibil
            </div>

            <p className="mt-4 max-w-md text-sm font-bold uppercase leading-6 tracking-wide text-[#2a1404]/85">
              Zboară printre țevi. Cele câteva puncte pe care le prinzi devin
              coduri de reducere sau produse gratuite.
            </p>

            <Link
              href="/joc"
              className="mt-7 inline-flex items-center gap-3 border-[3px] border-[#2a1404] bg-[#73bf2e] px-8 py-4 text-base font-black uppercase tracking-wider text-[#2a1404] shadow-[5px_5px_0_0_#2a1404] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_0_#2a1404]"
            >
              <span className="flappy-bird inline-block">
                <Image
                  src="/logo.png"
                  alt=""
                  width={26}
                  height={26}
                  className="[image-rendering:pixelated]"
                />
              </span>
              Joacă acum
            </Link>
          </div>

          {/* dreapta: leaderboard retro */}
          <div className="border-4 border-[#2a1404] bg-[#ded895] p-4 shadow-[6px_6px_0_0_#2a1404]">
            <p className="flex items-center justify-center gap-2 border-b-4 border-double border-[#2a1404] pb-2 text-xs font-black uppercase tracking-[0.2em] text-[#2a1404]">
              <Trophy className="h-4 w-4" /> Top Scoruri
            </p>
            {leaderboard.length > 0 ? (
              <ol className="mt-3 space-y-1.5">
                {leaderboard.map((entry, index) => (
                  <li
                    key={`${entry.name}-${index}`}
                    className="flex items-center justify-between text-sm font-black uppercase text-[#2a1404]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={
                          index === 0 ? "text-[#c21807]" : "text-[#2a1404]/55"
                        }
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="truncate">{entry.name}</span>
                    </span>
                    <span className="tabular-nums">
                      {String(entry.score).padStart(3, "0")}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-4 text-center text-sm font-black uppercase leading-6 text-[#2a1404]/70">
                Niciun scor încă.
                <br />
                <span className="flappy-blink">Fii primul!</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
