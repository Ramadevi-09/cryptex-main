import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Copy, Check, Terminal, Key, Clock, FileKey2, Upload, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  encryptData,
  encryptWithPublicKey,
  encryptFile,
  encryptFileWithPublicKey,
  generateId,
  generateKeyPair,
  storeSecret,
} from "@/lib/crypto";
import { toast } from "sonner";

const EXPIRY_OPTIONS = [
  { label: "5 min", value: 5 * 60 * 1000 },
  { label: "1 hr", value: 60 * 60 * 1000 },
  { label: "24 hr", value: 24 * 60 * 60 * 1000 },
  { label: "7 days", value: 7 * 24 * 60 * 60 * 1000 },
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

type Mode = "password" | "keypair";
type PayloadType = "text" | "file";

const EncryptForm = () => {
  const [text, setText] = useState("");
  const [password, setPassword] = useState("");
  const [expiry, setExpiry] = useState(EXPIRY_OPTIONS[1].value);
  const [shareLink, setShareLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState<Mode>("keypair");
  const [payloadType, setPayloadType] = useState<PayloadType>("text");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Key pair state
  const [publicKey, setPublicKey] = useState("");
  const [privateKey, setPrivateKey] = useState("");
  const [generatedKeys, setGeneratedKeys] = useState(false);
  const [copiedPub, setCopiedPub] = useState(false);
  const [copiedPriv, setCopiedPriv] = useState(false);

  const handleGenerateKeys = async () => {
    const kp = await generateKeyPair();
    setPublicKey(kp.publicKey);
    setPrivateKey(kp.privateKey);
    setGeneratedKeys(true);
    toast.success("Key pair generated!");
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      toast.error("File too large. Max 10MB.");
      return;
    }
    setSelectedFile(file);
  };

  const handleEncrypt = async () => {
    if (payloadType === "text" && !text.trim()) {
      toast.error("No data to encrypt.");
      return;
    }
    if (payloadType === "file" && !selectedFile) {
      toast.error("No file selected.");
      return;
    }

    setLoading(true);
    try {
      const id = generateId();
      const isFile = payloadType === "file";

      if (mode === "keypair") {
        if (!publicKey.trim()) {
          toast.error("Public key required for key pair encryption.");
          setLoading(false);
          return;
        }
        if (isFile && selectedFile) {
          const result = await encryptFileWithPublicKey(selectedFile, publicKey);
          await storeSecret({
            id,
            data: result.ciphertext,
            expiresAt: Date.now() + expiry,
            hasPassword: false,
            ephemeralPublicKey: result.ephemeralPublicKey,
            mode: "keypair",
            isFile: true,
            fileName: selectedFile.name,
            fileType: selectedFile.type,
            fileSize: selectedFile.size,
          });
        } else {
          const result = await encryptWithPublicKey(text, publicKey);
          await storeSecret({
            id,
            data: result.ciphertext,
            expiresAt: Date.now() + expiry,
            hasPassword: false,
            ephemeralPublicKey: result.ephemeralPublicKey,
            mode: "keypair",
          });
        }
        setShareLink(`${window.location.origin}/decrypt/${id}`);
      } else {
        const encryptionKey = password || generateId().slice(0, 16);
        if (isFile && selectedFile) {
          const encrypted = await encryptFile(selectedFile, encryptionKey);
          await storeSecret({
            id,
            data: encrypted,
            expiresAt: Date.now() + expiry,
            hasPassword: !!password,
            mode: "password",
            isFile: true,
            fileName: selectedFile.name,
            fileType: selectedFile.type,
            fileSize: selectedFile.size,
          });
        } else {
          const encrypted = await encryptData(text, encryptionKey);
          await storeSecret({
            id,
            data: encrypted,
            expiresAt: Date.now() + expiry,
            hasPassword: !!password,
            mode: "password",
          });
        }
        const link = password
          ? `${window.location.origin}/decrypt/${id}`
          : `${window.location.origin}/decrypt/${id}?key=${encodeURIComponent(encryptionKey)}`;
        setShareLink(link);
      }

      toast.success("Encrypted successfully.");
    } catch {
      toast.error("Encryption failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string, setter: (v: boolean) => void) => {
    await navigator.clipboard.writeText(text);
    setter(true);
    toast.success("Copied!");
    setTimeout(() => setter(false), 2000);
  };

  const handleReset = () => {
    setText("");
    setPassword("");
    setShareLink("");
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const isReady = payloadType === "text" ? text.trim().length > 0 : !!selectedFile;

  return (
    <section id="encrypt" className="py-20 px-4">
      <div className="container max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="mb-8"
        >
          <div className="flex items-center gap-2 mb-4">
            <Terminal className="w-4 h-4 text-primary" />
            <span className="text-sm text-primary font-terminal tracking-widest">
              ENCRYPT_DATA
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-terminal font-bold mb-2 glow-text">
            {'>'} Secure Your Data_
          </h2>
          <p className="text-muted-foreground text-sm font-terminal">
            Choose encryption mode, enter your payload, and generate a secure link.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          viewport={{ once: true }}
          className="rounded-sm bg-card border border-border p-5 md:p-7 glow-border relative"
        >
          {/* CRT scanlines overlay */}
          <div className="absolute inset-0 crt-scanlines rounded-sm" />

          <AnimatePresence mode="wait">
            {!shareLink ? (
              <motion.div
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-5 relative z-10"
              >
                {/* Mode Toggle */}
                <div>
                  <span className="text-xs text-muted-foreground font-terminal mb-2 block">
                    ENCRYPTION_MODE
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setMode("keypair")}
                      className={`flex-1 px-3 py-2.5 rounded-sm text-xs font-terminal transition-all border ${
                        mode === "keypair"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-secondary text-secondary-foreground border-border hover:border-primary/40"
                      }`}
                    >
                      <FileKey2 className="w-3.5 h-3.5 inline mr-1.5" />
                      KEY PAIR (ECDH)
                    </button>
                    <button
                      onClick={() => setMode("password")}
                      className={`flex-1 px-3 py-2.5 rounded-sm text-xs font-terminal transition-all border ${
                        mode === "password"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-secondary text-secondary-foreground border-border hover:border-primary/40"
                      }`}
                    >
                      <Key className="w-3.5 h-3.5 inline mr-1.5" />
                      PASSWORD (AES)
                    </button>
                  </div>
                </div>

                {/* Key Pair Section */}
                {mode === "keypair" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-terminal">
                        KEY_PAIR
                      </span>
                      <Button
                        size="sm"
                        onClick={handleGenerateKeys}
                        className="h-7 text-xs font-terminal bg-primary text-primary-foreground hover:bg-primary/90"
                      >
                        Generate Keys
                      </Button>
                    </div>

                    {generatedKeys && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="space-y-2"
                      >
                        <div className="relative">
                          <span className="text-[10px] text-terminal-amber font-terminal block mb-1">
                            PUBLIC_KEY (share this)
                          </span>
                          <div className="flex gap-1">
                            <input
                              readOnly
                              value={publicKey}
                              className="flex-1 bg-input border border-border rounded-sm px-2 py-1.5 text-[11px] font-terminal text-foreground truncate"
                            />
                            <Button
                              size="sm"
                              onClick={() => handleCopy(publicKey, setCopiedPub)}
                              className="h-8 w-8 p-0 bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground"
                            >
                              {copiedPub ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            </Button>
                          </div>
                        </div>
                        <div className="relative">
                          <span className="text-[10px] text-destructive font-terminal block mb-1">
                            PRIVATE_KEY (keep secret!)
                          </span>
                          <div className="flex gap-1">
                            <input
                              readOnly
                              value={privateKey}
                              className="flex-1 bg-input border border-border rounded-sm px-2 py-1.5 text-[11px] font-terminal text-foreground truncate"
                            />
                            <Button
                              size="sm"
                              onClick={() => handleCopy(privateKey, setCopiedPriv)}
                              className="h-8 w-8 p-0 bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground"
                            >
                              {copiedPriv ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    <div>
                      <span className="text-[10px] text-muted-foreground font-terminal block mb-1">
                        RECIPIENT_PUBLIC_KEY
                      </span>
                      <Input
                        value={publicKey}
                        onChange={(e) => setPublicKey(e.target.value)}
                        placeholder="Paste recipient's public key..."
                        className="bg-input border-border focus:border-primary font-terminal text-xs"
                      />
                    </div>
                  </div>
                )}

                {/* Password Section */}
                {mode === "password" && (
                  <div>
                    <span className="text-xs text-muted-foreground font-terminal mb-1.5 flex items-center gap-1.5">
                      <Key className="w-3 h-3" />
                      PASSWORD (optional)
                    </span>
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Set encryption password..."
                      className="bg-input border-border focus:border-primary font-terminal text-xs"
                      maxLength={128}
                    />
                  </div>
                )}

                {/* Payload Type Toggle */}
                <div>
                  <span className="text-xs text-muted-foreground font-terminal mb-2 block">
                    PAYLOAD_TYPE
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPayloadType("text")}
                      className={`flex-1 px-3 py-2 rounded-sm text-xs font-terminal transition-all border ${
                        payloadType === "text"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-secondary text-secondary-foreground border-border hover:border-primary/40"
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5 inline mr-1.5" />
                      TEXT
                    </button>
                    <button
                      onClick={() => setPayloadType("file")}
                      className={`flex-1 px-3 py-2 rounded-sm text-xs font-terminal transition-all border ${
                        payloadType === "file"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-secondary text-secondary-foreground border-border hover:border-primary/40"
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5 inline mr-1.5" />
                      FILE
                    </button>
                  </div>
                </div>

                {/* Payload */}
                {payloadType === "text" ? (
                  <div>
                    <span className="text-xs text-muted-foreground font-terminal mb-1.5 block">
                      PAYLOAD
                    </span>
                    <Textarea
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Enter secret text or URL..."
                      className="min-h-[100px] bg-input border-border focus:border-primary font-terminal text-xs resize-none"
                      maxLength={10000}
                    />
                    <span className="text-[10px] text-muted-foreground mt-0.5 block text-right font-terminal">
                      {text.length}/10000
                    </span>
                  </div>
                ) : (
                  <div>
                    <span className="text-xs text-muted-foreground font-terminal mb-1.5 block">
                      FILE_PAYLOAD
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    {selectedFile ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-input border border-border rounded-sm p-4 flex items-center gap-3"
                      >
                        <div className="w-10 h-10 rounded-sm bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                          <Upload className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-terminal text-foreground truncate">
                            {selectedFile.name}
                          </p>
                          <p className="text-[10px] font-terminal text-muted-foreground">
                            {formatFileSize(selectedFile.size)} • {selectedFile.type || "unknown type"}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setSelectedFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = "";
                          }}
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </motion.div>
                    ) : (
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full bg-input border border-dashed border-border rounded-sm p-8 flex flex-col items-center gap-2 hover:border-primary/40 transition-colors group"
                      >
                        <Upload className="w-8 h-8 text-muted-foreground group-hover:text-primary transition-colors" />
                        <span className="text-xs font-terminal text-muted-foreground group-hover:text-foreground transition-colors">
                          Click to select file
                        </span>
                        <span className="text-[10px] font-terminal text-muted-foreground">
                          Max 10MB
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {/* Expiry */}
                <div>
                  <span className="text-xs text-muted-foreground font-terminal mb-1.5 flex items-center gap-1.5">
                    <Clock className="w-3 h-3" />
                    SELF_DESTRUCT
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {EXPIRY_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setExpiry(opt.value)}
                        className={`px-2 py-2 rounded-sm text-[11px] font-terminal transition-all border ${
                          expiry === opt.value
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-secondary text-secondary-foreground border-border hover:border-primary/40"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  onClick={handleEncrypt}
                  disabled={loading || !isReady}
                  className="w-full h-11 text-sm font-terminal bg-primary text-primary-foreground hover:bg-primary/90 gap-2 glow-box"
                >
                  <Terminal className="w-4 h-4" />
                  {loading ? "ENCRYPTING..." : payloadType === "file" ? "ENCRYPT FILE & GENERATE LINK" : "ENCRYPT & GENERATE LINK"}
                </Button>
              </motion.div>
            ) : (
              <motion.div
                key="result"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-5 text-center relative z-10"
              >
                <div className="text-primary text-4xl font-terminal glow-text">✓</div>
                <h3 className="text-lg font-terminal glow-text">
                  ENCRYPTION_COMPLETE
                </h3>
                <p className="text-xs text-muted-foreground font-terminal">
                  {mode === "keypair"
                    ? "Recipient needs their private key to decrypt."
                    : password
                    ? "Password required to decrypt."
                    : "Decryption key embedded in link."}
                </p>

                <div className="flex items-center gap-1.5 bg-input rounded-sm p-1.5 border border-border">
                  <input
                    readOnly
                    value={shareLink}
                    className="flex-1 bg-transparent text-[11px] font-terminal text-foreground outline-none px-2 truncate"
                  />
                  <Button
                    size="sm"
                    onClick={() => handleCopy(shareLink, setCopied)}
                    className="shrink-0 gap-1 bg-primary text-primary-foreground hover:bg-primary/90 font-terminal text-xs"
                  >
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copied ? "COPIED" : "COPY"}
                  </Button>
                </div>

                <Button
                  variant="outline"
                  onClick={handleReset}
                  className="border-border text-foreground hover:bg-secondary font-terminal text-xs"
                >
                  ENCRYPT_ANOTHER
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
};

export default EncryptForm;
