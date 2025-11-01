
-- Migration: 20251101092428
-- Create storage bucket for product template images
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-templates', 'product-templates', true);

-- Create product_templates table
CREATE TABLE public.product_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  printify_id TEXT,
  image_url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.product_templates ENABLE ROW LEVEL SECURITY;

-- Public read access for templates
CREATE POLICY "Templates are publicly viewable"
ON public.product_templates
FOR SELECT
USING (is_active = true);

-- Admin full access (for now, anyone can manage - you can add auth later)
CREATE POLICY "Anyone can manage templates"
ON public.product_templates
FOR ALL
USING (true)
WITH CHECK (true);

-- Storage policies for template uploads
CREATE POLICY "Template images are publicly accessible"
ON storage.objects
FOR SELECT
USING (bucket_id = 'product-templates');

CREATE POLICY "Anyone can upload template images"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'product-templates');

CREATE POLICY "Anyone can update template images"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'product-templates');

CREATE POLICY "Anyone can delete template images"
ON storage.objects
FOR DELETE
USING (bucket_id = 'product-templates');

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updated_at
CREATE TRIGGER update_product_templates_updated_at
BEFORE UPDATE ON public.product_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Migration: 20251101092439
-- Fix function search path security issue
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
SET search_path = public;
