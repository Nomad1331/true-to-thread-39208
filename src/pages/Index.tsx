import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { UploadZone } from "@/components/UploadZone";
import { ProductSelector } from "@/components/ProductSelector";
import { MockupPreview } from "@/components/MockupPreview";
import { DesignPreview } from "@/components/DesignPreview";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, Settings } from "lucide-react";

const Index = () => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [designFile, setDesignFile] = useState<File | null>(null);
  const [designPreview, setDesignPreview] = useState<string>("");
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [selectedTemplateUrl, setSelectedTemplateUrl] = useState<string>("");
  const [mockupUrl, setMockupUrl] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [designSize, setDesignSize] = useState<number>(100);
  const [verticalPosition, setVerticalPosition] = useState<string>("center");
  const [horizontalPosition, setHorizontalPosition] = useState<string>("center");

  useEffect(() => {
    const checkAdminStatus = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: hasAdminRole } = await supabase.rpc('has_role', {
          _user_id: user.id,
          _role: 'admin'
        });
        setIsAdmin(!!hasAdminRole);
      }
    };
    checkAdminStatus();
  }, []);

  const handleFileSelect = (file: File) => {
    setDesignFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setDesignPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
    toast.success("Design uploaded successfully!");
  };

  const handleTemplateSelect = (templateId: string, templateUrl: string) => {
    setSelectedTemplateId(templateId);
    setSelectedTemplateUrl(templateUrl);
  };

  const handlePositionChange = (size: number, vertical: string, horizontal: string) => {
    setDesignSize(size);
    setVerticalPosition(vertical);
    setHorizontalPosition(horizontal);
  };

  const handleRegenerateWithPlacement = (size: number, vertical: string, horizontal: string) => {
    generateMockup(size, vertical, horizontal);
  };

  const generateMockup = async (
    customSize?: number,
    customVertical?: string,
    customHorizontal?: string
  ) => {
    if (!designFile || !selectedProduct) {
      toast.error("Please upload a design and select a product");
      return;
    }

    setIsGenerating(true);
    toast.info("Generating photorealistic mockup...");

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const designImage = reader.result as string;
        
        const { data: { session } } = await supabase.auth.getSession();
        
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-mockup`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(session ? { Authorization: `Bearer ${session.access_token}` } : {
                Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`
              }),
            },
            body: JSON.stringify({
              designImage,
              productType: selectedProduct,
              designSize: customSize ?? designSize,
              verticalPosition: customVertical ?? verticalPosition,
              horizontalPosition: customHorizontal ?? horizontalPosition,
            }),
          }
        );

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Failed to generate mockup');
        }

        const data = await response.json();
        setMockupUrl(data.mockupUrl);
        toast.success("Mockup generated successfully!");
      };
      reader.readAsDataURL(designFile);
    } catch (error) {
      console.error("Error generating mockup:", error);
      toast.error(error instanceof Error ? error.message : "Failed to generate mockup");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12 space-y-4 relative">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
            AI Mockup Generator
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Create photorealistic product mockups with AI-powered fabric wrinkles, lighting, and shadows
          </p>
          {isAdmin && (
            <div className="absolute top-0 right-0">
              <Link to="/admin/templates">
                <Button variant="outline" size="sm">
                  <Settings className="w-4 h-4 mr-2" />
                  Admin
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
          {/* Left Column - Input */}
          <div className="space-y-6">
            <div className="bg-card rounded-2xl p-6 shadow-soft border border-border">
              <h2 className="text-2xl font-semibold mb-4 text-foreground">1. Upload Your Design</h2>
              <UploadZone onFileSelect={handleFileSelect} />
              
              {designPreview && (
                <div className="mt-4 p-4 bg-muted/50 rounded-lg">
                  <img
                    src={designPreview}
                    alt="Design preview"
                    className="w-full h-48 object-contain rounded"
                  />
                </div>
              )}
            </div>

            <div className="bg-card rounded-2xl p-6 shadow-soft border border-border">
              <h2 className="text-2xl font-semibold mb-4 text-foreground">2. Select Product Model</h2>
              <ProductSelector 
                selected={selectedProduct} 
                onSelect={setSelectedProduct}
                onTemplateSelect={handleTemplateSelect}
              />
            </div>

            {designPreview && selectedTemplateUrl && (
              <div className="bg-card rounded-2xl p-6 shadow-soft border border-border">
                <h2 className="text-2xl font-semibold mb-4 text-foreground">3. Position Your Design</h2>
                <DesignPreview
                  templateUrl={selectedTemplateUrl}
                  designUrl={designPreview}
                  onPositionChange={handlePositionChange}
                />
              </div>
            )}

            <Button
              onClick={() => generateMockup()}
              disabled={!designFile || isGenerating}
              size="lg"
              className="w-full text-lg h-14 bg-gradient-to-r from-primary to-primary-glow hover:opacity-90 transition-opacity shadow-lg"
            >
              <Sparkles className="w-5 h-5 mr-2" />
              Generate Realistic Mockup
            </Button>
          </div>

          {/* Right Column - Preview */}
          <div className="lg:sticky lg:top-8 h-fit">
            <MockupPreview 
              imageUrl={mockupUrl} 
              isGenerating={isGenerating}
              onRegenerateWithPlacement={handleRegenerateWithPlacement}
              originalDesign={designPreview}
              productType={selectedProduct}
            />
          </div>
        </div>

        {/* Info Section */}
        <div className="mt-16 max-w-4xl mx-auto">
          <div className="bg-card rounded-2xl p-8 shadow-soft border border-border">
            <h3 className="text-2xl font-semibold mb-4 text-foreground">How It Works</h3>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                  1
                </div>
                <h4 className="font-semibold text-foreground">Upload Design</h4>
                <p className="text-sm text-muted-foreground">
                  Upload your artwork or logo in any image format
                </p>
              </div>
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                  2
                </div>
                <h4 className="font-semibold text-foreground">Choose Product</h4>
                <p className="text-sm text-muted-foreground">
                  Select from t-shirts, hoodies, mugs, and more
                </p>
              </div>
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                  3
                </div>
                <h4 className="font-semibold text-foreground">Get Mockup</h4>
                <p className="text-sm text-muted-foreground">
                  AI generates photorealistic mockup with realistic details
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
