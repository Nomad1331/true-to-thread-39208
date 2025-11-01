-- Create app_role enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies (users can view their own profile)
CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
USING (auth.uid() = id);

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create trigger function for new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  
  -- First user becomes admin, others become regular users
  INSERT INTO public.user_roles (user_id, role)
  VALUES (
    new.id,
    CASE 
      WHEN (SELECT COUNT(*) FROM auth.users) = 1 THEN 'admin'::app_role
      ELSE 'user'::app_role
    END
  );
  
  RETURN new;
END;
$$;

-- Create trigger for new user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Drop existing permissive policies on product_templates
DROP POLICY IF EXISTS "Anyone can manage templates" ON public.product_templates;

-- Create admin-only policy for product_templates management
CREATE POLICY "Admins can manage templates"
ON public.product_templates
FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Keep public read access for active templates
CREATE POLICY "Anyone can view active templates"
ON public.product_templates
FOR SELECT
USING (is_active = true);

-- Drop existing permissive storage policies
DROP POLICY IF EXISTS "Anyone can upload template images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can update template images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete template images" ON storage.objects;

-- Create admin-only storage policies
CREATE POLICY "Admins can upload template images"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'product-templates' AND
  public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins can update template images"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'product-templates' AND
  public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins can delete template images"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'product-templates' AND
  public.has_role(auth.uid(), 'admin')
);

-- Public read access for template images
CREATE POLICY "Anyone can view template images"
ON storage.objects
FOR SELECT
USING (bucket_id = 'product-templates');