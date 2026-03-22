-- Licenses table for tracking sold licenses and subscriptions
CREATE TABLE public.licenses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id),
  product_id UUID NOT NULL REFERENCES public.products(id),
  buyer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vendor_id UUID NOT NULL REFERENCES auth.users(id),
  license_key TEXT NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
  license_type TEXT NOT NULL DEFAULT 'perpetual', -- perpetual, subscription
  status TEXT NOT NULL DEFAULT 'active', -- active, expired, suspended, revoked
  activated_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ,
  suspended_at TIMESTAMPTZ,
  reactivated_at TIMESTAMPTZ,
  max_activations INTEGER DEFAULT 1,
  current_activations INTEGER DEFAULT 0,
  device_ids TEXT[] DEFAULT '{}',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.licenses ENABLE ROW LEVEL SECURITY;

-- Buyers can view their own licenses
CREATE POLICY "Buyers can view own licenses" ON public.licenses FOR SELECT USING (auth.uid() = buyer_id);

-- Vendors can view licenses for their products
CREATE POLICY "Vendors can view sold licenses" ON public.licenses FOR SELECT USING (auth.uid() = vendor_id);

-- Vendors can update licenses they sold (for reactivation, suspension etc)
CREATE POLICY "Vendors can update sold licenses" ON public.licenses FOR UPDATE USING (auth.uid() = vendor_id);

-- Buyers can update their own licenses (for restore/reactivation requests)
CREATE POLICY "Buyers can update own licenses" ON public.licenses FOR UPDATE USING (auth.uid() = buyer_id);

-- Admins can view and manage all licenses
CREATE POLICY "Admins can view all licenses" ON public.licenses FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update all licenses" ON public.licenses FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can insert licenses" ON public.licenses FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin') OR auth.uid() = vendor_id);

-- Vendors can insert licenses for their products
CREATE POLICY "Vendors can insert licenses" ON public.licenses FOR INSERT WITH CHECK (auth.uid() = vendor_id);

-- License activity log
CREATE TABLE public.license_activity (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  license_id UUID NOT NULL REFERENCES public.licenses(id) ON DELETE CASCADE,
  action TEXT NOT NULL, -- activated, suspended, restored, reactivated, expired, revoked
  performed_by UUID NOT NULL REFERENCES auth.users(id),
  device_id TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.license_activity ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Buyers can view own license activity" ON public.license_activity FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.licenses WHERE licenses.id = license_id AND licenses.buyer_id = auth.uid()));
CREATE POLICY "Vendors can view license activity" ON public.license_activity FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.licenses WHERE licenses.id = license_id AND licenses.vendor_id = auth.uid()));
CREATE POLICY "Admins can view all license activity" ON public.license_activity FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can insert own license activity" ON public.license_activity FOR INSERT
  WITH CHECK (auth.uid() = performed_by);

-- Trigger for updated_at
CREATE TRIGGER update_licenses_updated_at BEFORE UPDATE ON public.licenses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();