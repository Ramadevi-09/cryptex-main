import { Shield } from "lucide-react";
import { Link } from "react-router-dom";

const Navbar = () => (
  <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/90 backdrop-blur-md">
    <div className="container max-w-5xl mx-auto flex items-center justify-between h-14 px-4">
      <Link to="/" className="flex items-center gap-2 group">
        <Shield className="w-5 h-5 text-primary group-hover:animate-pulse-glow" />
        <span className="text-sm font-cyber font-bold tracking-widest">
          <span className="text-primary glow-text">CRYPT</span>
          <span className="text-accent glow-text-purple">EX</span>
        </span>
      </Link>
      <div className="flex items-center gap-1">
        <button
          onClick={() => document.getElementById("encrypt")?.scrollIntoView({ behavior: "smooth" })}
          className="text-[10px] text-muted-foreground hover:text-primary transition-colors font-terminal tracking-widest hidden sm:block px-3 py-1.5 border border-transparent hover:border-primary/30 rounded-sm"
        >
          ENCRYPT
        </button>
        <Link
          to="/decrypt"
          className="text-[10px] text-muted-foreground hover:text-primary transition-colors font-terminal tracking-widest px-3 py-1.5 border border-transparent hover:border-primary/30 rounded-sm"
        >
          DECRYPT
        </Link>
      </div>
    </div>
  </nav>
);

export default Navbar;