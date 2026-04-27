import { motion } from "framer-motion";
import { Lock, Clock, Key, Eye, Link2, Shield, Cpu, Wifi, Database } from "lucide-react";

const features = [
  { icon: Shield, title: "ECDH Key Pairs", desc: "P-256 elliptic curve Diffie-Hellman for asymmetric encryption.", color: "text-primary" },
  { icon: Lock, title: "AES-256-GCM", desc: "Military-grade authenticated encryption for your payloads.", color: "text-primary" },
  { icon: Clock, title: "Self-Destruct", desc: "Time-based auto-deletion. Data vanishes after expiry.", color: "text-accent" },
  { icon: Eye, title: "Zero Knowledge", desc: "All encryption runs client-side. We never see your data.", color: "text-accent" },
  { icon: Database, title: "Cloud Sync", desc: "Encrypted secrets stored server-side for cross-device access.", color: "text-terminal-cyan" },
  { icon: Wifi, title: "No Tracking", desc: "No accounts, no cookies, no analytics. Complete anonymity.", color: "text-terminal-cyan" },
];

const Features = () => (
  <section className="py-24 px-4 relative">
    <div className="absolute inset-0 crt-scanlines" />
    <div className="absolute inset-0 hex-bg" />
    <div className="container max-w-5xl mx-auto relative z-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: true }}
        className="mb-14 text-center"
      >
        <div className="flex items-center justify-center gap-2 mb-3">
          <Cpu className="w-4 h-4 text-primary" />
          <span className="text-[10px] font-terminal text-muted-foreground tracking-[0.3em] uppercase">
            Security Protocols
          </span>
        </div>
        <h2 className="text-2xl md:text-4xl font-cyber font-bold glow-text">
          FEATURES
        </h2>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {features.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.08 }}
            viewport={{ once: true }}
            className="group relative p-5 rounded-sm bg-card/80 backdrop-blur-sm border border-border hover:border-primary/40 transition-all duration-300 overflow-hidden"
          >
            {/* Corner accent */}
            <div className="absolute top-0 right-0 w-8 h-8 border-t border-r border-primary/20 group-hover:border-primary/50 transition-colors" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b border-l border-accent/10 group-hover:border-accent/30 transition-colors" />
            
            <f.icon className={`w-5 h-5 ${f.color} mb-3 group-hover:animate-pulse-glow`} />
            <h3 className="text-sm font-cyber font-semibold mb-1.5 text-foreground tracking-wide">
              {f.title}
            </h3>
            <p className="text-xs text-muted-foreground font-terminal leading-relaxed">{f.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default Features;