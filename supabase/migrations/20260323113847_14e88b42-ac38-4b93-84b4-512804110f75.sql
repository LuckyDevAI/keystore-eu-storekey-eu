
-- Storage bucket for product files (APK, executables, etc.)
INSERT INTO storage.buckets (id, name, public) VALUES ('product-files', 'product-files', false);

-- Storage policies for product-files bucket
CREATE POLICY "Vendors can upload product files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-files' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Vendors can view own files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'product-files' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Admins can view all product files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'product-files' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete product files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-files' AND public.has_role(auth.uid(), 'admin'));

-- Blocked accounts table
CREATE TABLE public.blocked_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  blocked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  blocked_by TEXT NOT NULL DEFAULT 'system',
  unblocked_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE(user_id, is_active)
);

ALTER TABLE public.blocked_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage blocked accounts" ON public.blocked_accounts FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can view own block status" ON public.blocked_accounts FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Malware scans table
CREATE TABLE public.malware_scans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  file_hash TEXT,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL,
  scan_status TEXT NOT NULL DEFAULT 'pending',
  internal_result JSONB,
  virustotal_result JSONB,
  is_malware BOOLEAN NOT NULL DEFAULT false,
  threat_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE public.malware_scans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all scans" ON public.malware_scans FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Vendors can view own scans" ON public.malware_scans FOR SELECT TO authenticated USING (auth.uid() = uploaded_by);
CREATE POLICY "System can insert scans" ON public.malware_scans FOR INSERT TO authenticated WITH CHECK (auth.uid() = uploaded_by);

-- Add file_url column to products
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS file_url TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS file_scan_status TEXT DEFAULT 'none';
