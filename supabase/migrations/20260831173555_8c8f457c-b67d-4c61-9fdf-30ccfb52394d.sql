-- PRODUCTS
DROP POLICY IF EXISTS "Admins can update all products" ON public.products;
DROP POLICY IF EXISTS "Admins can view all products" ON public.products;
DROP POLICY IF EXISTS "Managers can update all products" ON public.products;
DROP POLICY IF EXISTS "Managers can view all products" ON public.products;
DROP POLICY IF EXISTS "Products visible to all when published" ON public.products;
DROP POLICY IF EXISTS "Vendors can delete own products" ON public.products;
DROP POLICY IF EXISTS "Vendors can insert own products" ON public.products;
DROP POLICY IF EXISTS "Vendors can update own products" ON public.products;

CREATE POLICY "Published products readable by anon" ON public.products
  FOR SELECT TO anon USING (status = 'published');
CREATE POLICY "Products visible to all when published" ON public.products
  FOR SELECT TO authenticated USING (status = 'published' OR auth.uid() = vendor_id);
CREATE POLICY "Admins can view all products" ON public.products
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Managers can view all products" ON public.products
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'manager'::app_role));
CREATE POLICY "Admins can update all products" ON public.products
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Managers can update all products" ON public.products
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'manager'::app_role));
CREATE POLICY "Vendors can insert own products" ON public.products
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = vendor_id);
CREATE POLICY "Vendors can update own products" ON public.products
  FOR UPDATE TO authenticated USING (auth.uid() = vendor_id);
CREATE POLICY "Vendors can delete own products" ON public.products
  FOR DELETE TO authenticated USING (auth.uid() = vendor_id);

-- ORDERS
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
DROP POLICY IF EXISTS "Managers can view all orders" ON public.orders;
DROP POLICY IF EXISTS "Buyers can view own orders" ON public.orders;
DROP POLICY IF EXISTS "Vendors can view own sales" ON public.orders;

CREATE POLICY "Admins can view all orders" ON public.orders
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Managers can view all orders" ON public.orders
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'manager'::app_role));
CREATE POLICY "Buyers can view own orders" ON public.orders
  FOR SELECT TO authenticated USING (auth.uid() = buyer_id);
CREATE POLICY "Vendors can view own sales" ON public.orders
  FOR SELECT TO authenticated USING (auth.uid() = vendor_id);

-- LICENSES
DROP POLICY IF EXISTS "Admins can insert licenses" ON public.licenses;
DROP POLICY IF EXISTS "Admins can update all licenses" ON public.licenses;
DROP POLICY IF EXISTS "Admins can view all licenses" ON public.licenses;
DROP POLICY IF EXISTS "Buyers can update own licenses" ON public.licenses;
DROP POLICY IF EXISTS "Buyers can view own licenses" ON public.licenses;
DROP POLICY IF EXISTS "Vendors can insert licenses" ON public.licenses;
DROP POLICY IF EXISTS "Vendors can update sold licenses" ON public.licenses;
DROP POLICY IF EXISTS "Vendors can view sold licenses" ON public.licenses;

CREATE POLICY "Admins can insert licenses" ON public.licenses
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR auth.uid() = vendor_id);
CREATE POLICY "Admins can update all licenses" ON public.licenses
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can view all licenses" ON public.licenses
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Buyers can update own licenses" ON public.licenses
  FOR UPDATE TO authenticated USING (auth.uid() = buyer_id);
CREATE POLICY "Buyers can view own licenses" ON public.licenses
  FOR SELECT TO authenticated USING (auth.uid() = buyer_id);
CREATE POLICY "Vendors can insert licenses" ON public.licenses
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = vendor_id);
CREATE POLICY "Vendors can update sold licenses" ON public.licenses
  FOR UPDATE TO authenticated USING (auth.uid() = vendor_id);
CREATE POLICY "Vendors can view sold licenses" ON public.licenses
  FOR SELECT TO authenticated USING (auth.uid() = vendor_id);

-- LICENSE ACTIVITY
DROP POLICY IF EXISTS "Admins can view all license activity" ON public.license_activity;
DROP POLICY IF EXISTS "Buyers can view own license activity" ON public.license_activity;
DROP POLICY IF EXISTS "Vendors can view license activity" ON public.license_activity;
DROP POLICY IF EXISTS "Users can insert own license activity" ON public.license_activity;

CREATE POLICY "Admins can view all license activity" ON public.license_activity
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Buyers can view own license activity" ON public.license_activity
  FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.licenses l WHERE l.id = license_activity.license_id AND l.buyer_id = auth.uid()));
CREATE POLICY "Vendors can view license activity" ON public.license_activity
  FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.licenses l WHERE l.id = license_activity.license_id AND l.vendor_id = auth.uid()));
CREATE POLICY "Users can insert own license activity" ON public.license_activity
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = performed_by);

-- USER ROLES
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;

CREATE POLICY "Admins can manage roles" ON public.user_roles
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Users can view own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- PROFILES (users can insert/update policies default to PUBLIC)
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- Ensure anon can still read the public catalog
GRANT SELECT ON public.products TO anon;
GRANT SELECT ON public.categories TO anon;