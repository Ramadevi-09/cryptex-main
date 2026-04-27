
CREATE TABLE public.encrypted_secrets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  secret_id TEXT NOT NULL UNIQUE,
  data TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  has_password BOOLEAN NOT NULL DEFAULT false,
  ephemeral_public_key TEXT,
  mode TEXT NOT NULL CHECK (mode IN ('password', 'keypair')),
  is_file BOOLEAN DEFAULT false,
  file_name TEXT,
  file_type TEXT,
  file_size BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.encrypted_secrets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read secrets" ON public.encrypted_secrets FOR SELECT USING (true);
CREATE POLICY "Anyone can create secrets" ON public.encrypted_secrets FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can delete secrets" ON public.encrypted_secrets FOR DELETE USING (true);

CREATE INDEX idx_encrypted_secrets_secret_id ON public.encrypted_secrets (secret_id);
CREATE INDEX idx_encrypted_secrets_expires_at ON public.encrypted_secrets (expires_at);
