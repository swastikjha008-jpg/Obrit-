import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Circle, Orbit as OrbitIcon, Sparkles, Telescope } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Hero } from "@/components/landing/hero";
import { NetworkArt } from "@/components/landing/network-art";
import { ExplorerPreview } from "@/components/landing/explorer-preview";
import { Button } from "@/components/ui/button";

const visualKey = [
  { name: "Galaxies", meaning: "Blockchain networks", detail: "Each network forms a galaxy with its own color and activity.", icon: OrbitIcon },
  { name: "Stars", meaning: "Observed wallet addresses", detail: "Select a star to inspect a wallet and its recent activity.", icon: Sparkles },
  { name: "Comets", meaning: "Transactions", detail: "A comet traces a transaction between two addresses.", icon: ArrowRight },
  { name: "Planets", meaning: "Smart contracts and programs", detail: "Distinct bodies mark Ethereum contracts and Solana programs.", icon: Circle },
];

export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="site-wrap nav-inner">
          <Logo />
          <nav className="site-nav" aria-label="Main navigation">
            <Link href="/explorer">Explorer</Link><a href="#networks">Networks</a><a href="#about">About</a>
          </nav>
          <Button variant="outline" size="small" asChild><Link href="/explorer">Launch Explorer <ArrowUpRight size={15} /></Link></Button>
        </div>
      </header>
      <main>
        <Hero />
        <section id="networks" className="site-wrap landing-section">
          <p className="eyebrow"><span className="signal" /> Supported networks</p>
          <h2>Two networks.<br />One <em>universe.</em></h2>
          <div className="network-grid">
            <Link href="/explorer?network=solana" className="network-card">
              <NetworkArt network="solana" />
              <div className="network-copy"><div><h3>Solana</h3><p>Explore slots, wallets, and on-chain programs.</p></div><ArrowUpRight size={21} /></div>
            </Link>
            <Link href="/explorer?network=ethereum" className="network-card">
              <NetworkArt network="ethereum" />
              <div className="network-copy"><div><h3>Ethereum</h3><p>Explore blocks, transfers, and smart contracts.</p></div><ArrowUpRight size={21} /></div>
            </Link>
          </div>
        </section>
        <section id="about" className="landing-section explanation">
          <div className="site-wrap explanation-grid">
            <div><p className="eyebrow"><span className="signal" /> How it works</p><h2>More than blocks<br />and <em>numbers.</em></h2><p className="section-description">Read the shape of on-chain activity through four familiar objects.</p><a href="#preview" className="text-link">See the explorer <ArrowDown size={15} /></a></div>
            <div className="visual-key">
              {visualKey.map(({ name, meaning, detail, icon: Icon }) => (
                <article key={name} className="visual-row">
                  <span aria-hidden="true" className={`visual-glyph glyph-${name.toLowerCase()}`}><Icon size={25} strokeWidth={1.35} /></span>
                  <div><h3>{name} <span>{meaning}</span></h3><p>{detail}</p></div>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="preview" className="site-wrap landing-section">
          <p className="eyebrow"><span className="signal" /> Explorer preview</p>
          <h2>See the <em>unseen.</em></h2>
          <p className="section-description">Switch networks and see how the explorer maps activity from the demo dataset.</p>
          <ExplorerPreview />
        </section>
        <section className="final-cta">
          <div className="site-wrap">
            <Telescope size={36} strokeWidth={1.25} aria-hidden="true" />
            <h2>Your next discovery<br />is one orbit away.</h2>
            <Button asChild><Link href="/explorer">Launch Explorer <ArrowUpRight size={17} /></Link></Button>
          </div>
        </section>
      </main>
      <footer className="site-wrap site-footer">
        <Logo /><span>Explore the on-chain universe.</span>
        <nav aria-label="Footer navigation"><Link href="/explorer">Explorer</Link><a href="#networks">Networks</a><a href="#about">About</a></nav>
      </footer>
    </>
  );
}
