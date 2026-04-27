import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Features from "@/components/Features";
import EncryptForm from "@/components/EncryptForm";
import Footer from "@/components/Footer";
import FloatingParticles from "@/components/FloatingParticles";

const Index = () => {
  return (
    <div className="min-h-screen relative grid-bg">
      {/* Radial glow accents */}
      <FloatingParticles />
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/[0.03] rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-accent/[0.03] rounded-full blur-[100px]" />
        <div className="absolute top-1/2 left-0 w-[300px] h-[400px] bg-terminal-blue/[0.02] rounded-full blur-[80px]" />
      </div>
      {/* CRT scanlines overlay */}
      <div className="fixed inset-0 crt-scanlines pointer-events-none z-[1]" />
      <div className="relative z-[2]">
        <Navbar />
        <Hero />
        <Features />
        <EncryptForm />
        <Footer />
      </div>
    </div>
  );
};

export default Index;