import { Shield } from "lucide-react";

const Footer = () => (
  <footer className="border-t border-border py-8 px-4 relative">
    <div className="absolute inset-x-0 top-0 h-px cyber-line" />
    <div className="container max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Shield className="w-4 h-4 text-primary" />
        <span className="font-cyber text-xs tracking-widest font-bold">
          <span className="text-primary">CRYPT</span>
          <span className="text-accent">EX</span>
        </span>
      </div>
      <p className="text-[10px] text-muted-foreground font-terminal tracking-wider">
        ZERO_KNOWLEDGE · NO_TRACKING · CLIENT_SIDE_ENCRYPTION
      </p>
    </div>
  </footer>
);

export default Footer;