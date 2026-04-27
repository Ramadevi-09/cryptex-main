import { motion } from "framer-motion";
import { Shield, ArrowDown, Lock, Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import cyberLock from "@/assets/cyber-lock.webp";

const Hero = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-screen flex items-center justify-center px-4 overflow-hidden">
      <div className="absolute inset-0 grid-bg" />
      <div className="absolute inset-0 crt-scanlines" />

      {/* Cybersecurity radial glows */}
      <div className="absolute top-1/3 left-1/4 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[120px]" />
      <div className="absolute bottom-1/3 right-1/4 w-[350px] h-[350px] bg-accent/4 rounded-full blur-[100px]" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-terminal-blue/3 rounded-full blur-[150px]" />

      {/* Decorative cyber lines */}
      <div className="absolute top-20 left-0 w-32 h-px cyber-line" />
      <div className="absolute top-20 right-0 w-32 h-px cyber-line" />
      <div className="absolute bottom-32 left-0 w-48 h-px cyber-line" />
      <div className="absolute bottom-32 right-0 w-48 h-px cyber-line" />

      <div className="relative z-10 max-w-3xl mx-auto text-center">
        {/* Cyber lock hero visual */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
          className="mb-8 relative inline-block"
        >
          <div className="absolute inset-0 rounded-full bg-primary/20 blur-3xl animate-pulse-ring" />
          <div className="relative w-40 h-40 md:w-48 md:h-48 mx-auto rounded-2xl overflow-hidden border border-primary/30 glow-box">
            <img
              src={cyberLock}
              alt="Glowing cyber padlock on a circuit board representing encrypted data"
              className="w-full h-full object-cover"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.3 }}
          className="mb-4"
        >
          <span className="text-[10px] font-terminal text-muted-foreground tracking-[0.3em] uppercase">
            ▹ Secure Encryption Protocol v2.0
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="text-5xl md:text-7xl lg:text-8xl font-cyber font-black tracking-tight mb-6 animate-flicker"
        >
          <span className="text-primary glow-text">CRYPT</span>
          <span className="text-accent glow-text-purple">EX</span>
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="space-y-2 mb-10"
        >
          <p className="text-sm md:text-base text-foreground/80 font-terminal flex items-center justify-center gap-2">
            <Lock className="w-3.5 h-3.5 text-primary" />
            AES-256 + ECDH Encryption · Self-Destructing Links
          </p>
          <p className="text-xs text-muted-foreground font-terminal flex items-center justify-center gap-2">
            <Fingerprint className="w-3 h-3 text-accent" />
            Zero-Knowledge Architecture · No Tracking · No Accounts
            <span className="blink-cursor" />
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="flex flex-col sm:flex-row gap-3 justify-center"
        >
          <Button
            size="lg"
            onClick={() => document.getElementById("encrypt")?.scrollIntoView({ behavior: "smooth" })}
            className="h-12 px-8 text-xs font-cyber font-bold tracking-wider bg-primary text-primary-foreground hover:bg-primary/90 gap-2 glow-box"
          >
            <Shield className="w-4 h-4" />
            ENCRYPT NOW
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => navigate("/decrypt")}
            className="h-12 px-8 text-xs font-cyber font-bold tracking-wider border-accent/40 text-accent hover:bg-accent/10 hover:border-accent/60"
          >
            DECRYPT
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1.5 }}
          className="mt-20"
        >
          <ArrowDown className="w-4 h-4 text-primary/50 mx-auto animate-bounce" />
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;