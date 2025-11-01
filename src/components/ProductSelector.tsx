import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

interface ProductSelectorProps {
  selected: string;
  onSelect: (product: string) => void;
  onTemplateSelect?: (templateId: string, templateUrl: string) => void;
}

interface ProductTemplate {
  id: string;
  name: string;
  category: string;
  image_url: string;
}

export const ProductSelector = ({ selected, onSelect, onTemplateSelect }: ProductSelectorProps) => {
  const [templates, setTemplates] = useState<ProductTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const { data, error } = await supabase
        .from("product_templates")
        .select("*")
        .eq("is_active", true)
        .order("name");

      if (error) throw error;
      setTemplates(data || []);
      
      // Auto-select first template if available
      if (data && data.length > 0 && !selectedTemplateId) {
        const firstTemplate = data[0];
        setSelectedTemplateId(firstTemplate.id);
        onSelect(firstTemplate.category);
        onTemplateSelect?.(firstTemplate.id, firstTemplate.image_url);
      }
    } catch (error) {
      console.error("Error fetching templates:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTemplateSelect = (template: ProductTemplate) => {
    setSelectedTemplateId(template.id);
    onSelect(template.category);
    onTemplateSelect?.(template.id, template.image_url);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (templates.length === 0) {
    return (
      <Card className="p-6 bg-muted/50 border-border">
        <p className="text-center text-muted-foreground">
          No product templates available. Please add templates in the admin panel.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {templates.map((template) => (
        <Card
          key={template.id}
          onClick={() => handleTemplateSelect(template)}
          className={`p-3 cursor-pointer transition-all hover:shadow-md ${
            selectedTemplateId === template.id
              ? "border-primary bg-primary/5 shadow-glow"
              : "border-border hover:border-primary/50"
          }`}
        >
          <div className="flex flex-col items-center gap-2">
            <img
              src={template.image_url}
              alt={template.name}
              className="w-16 h-16 object-contain"
            />
            <span className={`text-xs font-medium text-center ${
              selectedTemplateId === template.id ? "text-primary" : "text-foreground"
            }`}>
              {template.name}
            </span>
          </div>
        </Card>
      ))}
    </div>
  );
};
