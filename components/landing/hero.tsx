"use client";

import { ArrowDown, ArrowUpRight, Crosshair } from "lucide-react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { OrbitalHeroSection, SOLAR_SYSTEM } from "@/components/ui/orbital-hero-section";
import { useMedia } from "@/hooks/use-media";

const colors = ["#B5F5D8", "#729BEC", "#B5F5D8", "#A480FF", "#6BBADC", "#A887EE", "#9CAFFF", "#7760DF"];
const planets = SOLAR_SYSTEM.map((planet, index) => ({ ...planet, color: colors[index] }));

export function Hero() {
  const narrow = useMedia("(max-width: 760px)");
  const reduce = useReducedMotion();

  return (
    <section className="landing-hero" aria-labelledby="hero-title">
      <div className="hero-art" aria-hidden="true">
        <OrbitalHeroSection planets={planets} focus={narrow ? [0.54, 0.43] : [0.72, 0.47]}
          scrim={narrow ? "top" : "left"} scrimStrength={narrow ? 0.55 : 0.96}
          viewRadius={narrow ? 2.35 : 3.2} lead={0.06} starCount={narrow ? 850 : 2150}
          sunColor="#B5F5D8" glow={narrow ? 1.05 : 1.4} driftSpeed={1.6} yearSeconds={25}
          showOrbits roll={23} interactive={!narrow} />
      </div>
      <div className="hero-veil" aria-hidden="true" />
      <div className="site-wrap hero-content">
        <motion.div initial={reduce ? false : { y: 12 }} animate={{ y: 0 }} transition={{ duration: 0.7 }}>
          <p className="eyebrow"><span className="signal" /> A new perspective on blockchain</p>
          <h1 id="hero-title">The universe<br />is <em>on-chain.</em></h1>
          <p className="hero-description">Explore Solana and Ethereum through an immersive cosmic visualization. Every wallet is a star. Every transaction leaves a trail.</p>
          <div className="hero-actions">
            <Button asChild><Link href="/explorer">Enter Orbit <ArrowUpRight size={17} /></Link></Button>
            <Button asChild variant="outline"><a href="#about">How it works <ArrowDown size={15} /></a></Button>
          </div>
        </motion.div>
      </div>
      <div className="site-wrap hero-footer">
        <a href="#networks" className="micro scroll-link"><ArrowDown size={14} /> Scroll to explore</a>
        <span className="micro art-label"><Crosshair size={13} /> Orbital simulation</span>
      </div>
    </section>
  );
}
