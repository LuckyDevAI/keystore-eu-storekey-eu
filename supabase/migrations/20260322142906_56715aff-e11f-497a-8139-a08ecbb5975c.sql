-- Allow admins and managers to view all products (for approval)
CREATE POLICY "Admins can view all products" ON public.products FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Managers can view all products" ON public.products FOR SELECT USING (public.has_role(auth.uid(), 'manager'));

-- Allow admins and managers to update any product (for approval/rejection)
CREATE POLICY "Admins can update all products" ON public.products FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Managers can update all products" ON public.products FOR UPDATE USING (public.has_role(auth.uid(), 'manager'));

-- Allow admins to view all profiles
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Allow admins to update any profile
CREATE POLICY "Admins can update all profiles" ON public.profiles FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- Managers can view all orders
CREATE POLICY "Managers can view all orders" ON public.orders FOR SELECT USING (public.has_role(auth.uid(), 'manager'));