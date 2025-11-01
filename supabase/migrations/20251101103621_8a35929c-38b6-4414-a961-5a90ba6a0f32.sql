-- Trigger types regeneration by adding a helpful comment to the table
COMMENT ON TABLE public.product_templates IS 'Stores product template images for mockup generation';

-- Ensure RLS is properly enabled
ALTER TABLE public.product_templates ENABLE ROW LEVEL SECURITY;