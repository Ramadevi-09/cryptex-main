import { useState, useEffect } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Lock, Unlock, AlertTriangle, Key, FileKey2, Terminal, Trash2, ShieldCheck, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { decryptData, decryptWithPrivateKey, decryptFile, decryptFileWithPrivateKey, getSecret, deleteSecret } from "@/lib/crypto";
import { toast } from "sonner";

const Decrypt = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const keyFromUrl = searchParams.get("key");

  const [password, setPassword] = useState("");
  const [privateKeyInput, setPrivateKeyInput] = useState("");
  const [decryptedText, setDecryptedText] = useState("");
  const [decryptedFile, setDecryptedFile] = useState<{ name: string; type: string; data: Uint8Array } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [secretMode, setSecretMode] = useState<"password" | "keypair">("password");
  const [isFileSecret, setIsFileSecret] = useState(false);
  const [needsInput, setNeedsInput] = useState(false);
  const [secretDestroyed, setSecretDestroyed] = useState(false);
  const [usedSecretId, setUsedSecretId] = useState("");
  const [initialLoading, setInitialLoading] = useState(!!id);

  const [manualId, setManualId] = useState("");

  useEffect(() => {
    if (!id) return;
    const loadSecret = async () => {
      const secret = await getSecret(id);
      if (!secret) {
        setNotFound(true);
        setInitialLoading(false);
        return;
      }
      setSecretMode(secret.mode);
      setIsFileSecret(!!secret.isFile);

      if (secret.mode === "password" && keyFromUrl && !secret.hasPassword) {
        if (secret.isFile) {
          await handleDecryptFilePassword(keyFromUrl, id);
        } else {
          await handleDecryptPassword(keyFromUrl, id);
        }
      } else {
        setNeedsInput(true);
      }
      setInitialLoading(false);
    };
    loadSecret();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleDecryptPassword = async (key: string, secretId: string) => {
    const secret = await getSecret(secretId);
    if (!secret) { setNotFound(true); return; }
    setLoading(true);
    setError("");
    try {
      const result = await decryptData(secret.data, key);
      setDecryptedText(result);
      setUsedSecretId(secretId);
      toast.success("Decrypted successfully!");
    } catch {
      setError("Decryption failed. Wrong password or corrupted data.");
      toast.error("Decryption failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDecryptFilePassword = async (key: string, secretId: string) => {
    const secret = await getSecret(secretId);
    if (!secret) { setNotFound(true); return; }
    setLoading(true);
    setError("");
    try {
      const result = await decryptFile(secret.data, key);
      setDecryptedFile({ name: result.name, type: result.type, data: result.data });
      setUsedSecretId(secretId);
      toast.success("File decrypted successfully!");
    } catch {
      setError("Decryption failed. Wrong password or corrupted data.");
      toast.error("Decryption failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDecryptKeyPair = async (secretId: string) => {
    const secret = await getSecret(secretId);
    if (!secret || !secret.ephemeralPublicKey) { setNotFound(true); return; }
    if (!privateKeyInput.trim()) {
      toast.error("Private key required.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      if (secret.isFile) {
        const result = await decryptFileWithPrivateKey(secret.data, secret.ephemeralPublicKey, privateKeyInput);
        setDecryptedFile({ name: result.name, type: result.type, data: result.data });
      } else {
        const result = await decryptWithPrivateKey(secret.data, secret.ephemeralPublicKey, privateKeyInput);
        setDecryptedText(result);
      }
      setUsedSecretId(secretId);
      toast.success("Decrypted successfully!");
    } catch {
      setError("Decryption failed. Wrong private key.");
      toast.error("Decryption failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadFile = () => {
    if (!decryptedFile) return;
    const blob = new Blob([decryptedFile.data.buffer as ArrayBuffer], { type: decryptedFile.type || "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = decryptedFile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("File downloaded!");
  };

  const handleDestroySecret = async () => {
    if (usedSecretId) {
      await deleteSecret(usedSecretId);
      setSecretDestroyed(true);
      toast.success("Secret permanently destroyed.");
    }
  };

  const extractSecretId = (input: string): string => {
    const trimmed = input.trim();
    const match = trimmed.match(/\/decrypt\/([a-f0-9]+)/i);
    if (match) return match[1];
    try {
      const url = new URL(trimmed);
      const key = url.searchParams.get("key");
      const idMatch = url.pathname.match(/\/decrypt\/([a-f0-9]+)/i);
      if (idMatch) {
        if (key) setPassword(key);
        return idMatch[1];
      }
    } catch { /* not a URL */ }
    return trimmed;
  };

  const handleSubmit = async () => {
    const rawInput = id || manualId.trim();
    if (!rawInput) { toast.error("Enter a secret ID or paste a decrypt link."); return; }

    const secretId = id || extractSecretId(rawInput);
    if (!secretId) { toast.error("Could not extract a valid secret ID."); return; }

    const secret = await getSecret(secretId);
    if (!secret) {
      setError("Secret not found — it may have expired, been destroyed, or the ID is incorrect.");
      toast.error("Secret not found.");
      return;
    }

    const currentMode = secret.mode;
    setSecretMode(currentMode);
    setIsFileSecret(!!secret.isFile);

    if (currentMode === "keypair") {
      handleDecryptKeyPair(secretId);
    } else if (secret.isFile) {
      handleDecryptFilePassword(password, secretId);
    } else {
      handleDecryptPassword(password, secretId);
    }
  };

  const hasDecrypted = !!(decryptedText || decryptedFile);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-24 relative overflow-hidden">
        <div className="absolute inset-0 grid-bg" />
        <div className="absolute inset-0 crt-scanlines" />
        <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-primary/5 blur-[100px] animate-pulse-glow" />
        <div className="absolute bottom-1/3 right-1/4 w-48 h-48 rounded-full bg-primary/3 blur-[80px] animate-pulse-glow" style={{ animationDelay: "1s" }} />
        <div className="absolute top-20 left-0 w-px h-32 bg-gradient-to-b from-transparent via-primary/30 to-transparent" />
        <div className="absolute top-20 right-0 w-px h-32 bg-gradient-to-b from-transparent via-primary/30 to-transparent" />
        <div className="absolute bottom-20 left-8 w-24 h-px bg-gradient-to-r from-primary/20 to-transparent" />
        <div className="absolute bottom-20 right-8 w-24 h-px bg-gradient-to-l from-primary/20 to-transparent" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-lg relative z-10"
        >
          <div className="flex items-center gap-1.5 px-4 py-2 bg-secondary/80 border border-border border-b-0 rounded-t-sm">
            <div className="w-2.5 h-2.5 rounded-full bg-destructive/70" />
            <div className="w-2.5 h-2.5 rounded-full bg-terminal-amber/70" />
            <div className="w-2.5 h-2.5 rounded-full bg-primary/70" />
            <span className="ml-2 text-[10px] text-muted-foreground font-terminal">cryptex://decrypt</span>
          </div>

          <div className="rounded-b-sm bg-card/95 backdrop-blur-sm border border-border p-5 md:p-7 glow-border relative">
            <div className="absolute inset-0 crt-scanlines rounded-b-sm" />

            <div className="relative z-10">
              {initialLoading ? (
                <div className="text-center py-8">
                  <div className="w-8 h-8 mx-auto border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs text-muted-foreground mt-3 font-terminal">LOADING...</p>
                </div>
              ) : notFound ? (
                <div className="text-center space-y-4">
                  <AlertTriangle className="w-10 h-10 text-destructive mx-auto" />
                  <h2 className="text-lg font-terminal text-destructive">SECRET_NOT_FOUND</h2>
                  <p className="text-xs text-muted-foreground font-terminal">
                    Expired, already viewed, or invalid ID.
                  </p>
                </div>
              ) : hasDecrypted ? (
                <div className="space-y-4">
                  <div className="text-center">
                    <ShieldCheck className="w-8 h-8 text-primary mx-auto mb-3" />
                    <h2 className="text-lg font-terminal glow-text">DECRYPTED</h2>
                    <p className="text-[10px] text-muted-foreground font-terminal mt-1">
                      {secretDestroyed
                        ? "Secret permanently destroyed."
                        : "Secret is still stored. Destroy it when done."}
                    </p>
                  </div>

                  {decryptedFile ? (
                    <div className="space-y-3">
                      <div className="bg-input rounded-sm p-4 border border-border flex items-center gap-3">
                        <div className="w-10 h-10 rounded-sm bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                          <Download className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-terminal text-foreground truncate">{decryptedFile.name}</p>
                          <p className="text-[10px] font-terminal text-muted-foreground">
                            {decryptedFile.type || "unknown type"}
                          </p>
                        </div>
                      </div>
                      <Button
                        onClick={handleDownloadFile}
                        className="w-full h-10 text-xs font-terminal bg-primary text-primary-foreground hover:bg-primary/90 gap-2 glow-box"
                      >
                        <Download className="w-3.5 h-3.5" />
                        DOWNLOAD FILE
                      </Button>
                    </div>
                  ) : (
                    <div className="bg-input rounded-sm p-4 font-terminal text-xs whitespace-pre-wrap break-all border border-border">
                      {decryptedText}
                    </div>
                  )}

                  {!secretDestroyed && (
                    <Button
                      onClick={handleDestroySecret}
                      variant="outline"
                      className="w-full h-10 text-xs font-terminal border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive gap-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      DESTROY SECRET
                    </Button>
                  )}
                  {secretDestroyed && (
                    <div className="flex items-center justify-center gap-2 text-[10px] text-primary font-terminal">
                      <ShieldCheck className="w-3 h-3" />
                      SECURE_WIPE_COMPLETE
                    </div>
                  )}
                </div>
              ) : !id ? (
                <div className="space-y-5">
                  <div className="text-center">
                    <Terminal className="w-8 h-8 text-primary mx-auto mb-3" />
                    <h2 className="text-lg font-terminal glow-text">DECRYPT</h2>
                    <p className="text-xs text-muted-foreground font-terminal mt-1">
                      Enter your secret ID and credentials.
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] text-muted-foreground font-terminal mb-1 block">SECRET_ID</span>
                    <Input
                      value={manualId}
                      onChange={(e) => setManualId(e.target.value)}
                      placeholder="Paste secret ID or full decrypt link..."
                      className="bg-input border-border focus:border-primary font-terminal text-xs"
                      onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                    />
                  </div>

                  <div>
                    <span className="text-[10px] text-muted-foreground font-terminal mb-1 block">PASSWORD</span>
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password (if password mode)..."
                      className="bg-input border-border focus:border-primary font-terminal text-xs"
                    />
                  </div>

                  <div>
                    <span className="text-[10px] text-muted-foreground font-terminal mb-1 block">PRIVATE_KEY</span>
                    <Textarea
                      value={privateKeyInput}
                      onChange={(e) => setPrivateKeyInput(e.target.value)}
                      placeholder="Paste private key (if key pair mode)..."
                      className="min-h-[80px] bg-input border-border focus:border-primary font-terminal text-xs resize-none"
                    />
                  </div>

                  {error && (
                    <div className="bg-destructive/10 border border-destructive/20 rounded-sm p-2.5 text-xs text-destructive font-terminal">
                      {error}
                    </div>
                  )}

                  <Button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="w-full h-11 text-sm font-terminal bg-primary text-primary-foreground hover:bg-primary/90 gap-2 glow-box"
                  >
                    <Unlock className="w-4 h-4" />
                    {loading ? "DECRYPTING..." : "DECRYPT"}
                  </Button>
                </div>
              ) : needsInput ? (
                <div className="space-y-5">
                  <div className="text-center">
                    <Lock className="w-8 h-8 text-primary mx-auto mb-3" />
                    <h2 className="text-lg font-terminal glow-text">
                      {secretMode === "keypair" ? "PRIVATE_KEY_REQUIRED" : "PASSWORD_REQUIRED"}
                    </h2>
                    {isFileSecret && (
                      <p className="text-[10px] text-primary font-terminal mt-1">📎 ENCRYPTED_FILE</p>
                    )}
                  </div>

                  {error && (
                    <div className="bg-destructive/10 border border-destructive/20 rounded-sm p-2.5 text-xs text-destructive font-terminal">
                      {error}
                    </div>
                  )}

                  {secretMode === "keypair" ? (
                    <div>
                      <span className="text-[10px] text-muted-foreground font-terminal mb-1 flex items-center gap-1">
                        <FileKey2 className="w-3 h-3" />
                        PRIVATE_KEY
                      </span>
                      <Textarea
                        value={privateKeyInput}
                        onChange={(e) => setPrivateKeyInput(e.target.value)}
                        placeholder="Paste your private key..."
                        className="min-h-[80px] bg-input border-border focus:border-primary font-terminal text-xs resize-none"
                      />
                    </div>
                  ) : (
                    <div>
                      <span className="text-[10px] text-muted-foreground font-terminal mb-1 flex items-center gap-1">
                        <Key className="w-3 h-3" />
                        PASSWORD
                      </span>
                      <Input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password..."
                        className="bg-input border-border focus:border-primary font-terminal text-xs"
                        onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                      />
                    </div>
                  )}

                  <Button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="w-full h-11 text-sm font-terminal bg-primary text-primary-foreground hover:bg-primary/90 gap-2 glow-box"
                  >
                    <Unlock className="w-4 h-4" />
                    {loading ? "DECRYPTING..." : "DECRYPT"}
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-8 h-8 mx-auto border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs text-muted-foreground mt-3 font-terminal">DECRYPTING...</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
      <Footer />
    </div>
  );
};

export default Decrypt;