import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Download, Loader2, Palette, Pipette, Move } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

const colorHexMap: Record<string, string> = {
  'Black': '#000000',
  'White': '#FFFFFF',
  'Red': '#FF0000',
  'Blue': '#0000FF',
  'Green': '#00FF00',
  'Yellow': '#FFFF00',
  'Purple': '#800080',
  'Pink': '#FFC0CB',
  'Orange': '#FFA500',
};

interface MockupPreviewProps {
  imageUrl?: string;
  isGenerating?: boolean;
  onRegenerateWithPlacement?: (size: number, vertical: string, horizontal: string) => void;
  originalDesign?: string;
  productType?: string;
}

const colorOptions = [
  { name: "Original", hex: "" },
  { name: "Black", hex: colorHexMap['Black'] },
  { name: "White", hex: colorHexMap['White'] },
  { name: "Red", hex: colorHexMap['Red'] },
  { name: "Blue", hex: colorHexMap['Blue'] },
  { name: "Green", hex: colorHexMap['Green'] },
  { name: "Yellow", hex: colorHexMap['Yellow'] },
  { name: "Purple", hex: colorHexMap['Purple'] },
  { name: "Pink", hex: colorHexMap['Pink'] },
  { name: "Orange", hex: colorHexMap['Orange'] },
];

export const MockupPreview = ({ 
  imageUrl, 
  isGenerating,
  onRegenerateWithPlacement,
  originalDesign,
  productType
}: MockupPreviewProps) => {
  const [selectedColor, setSelectedColor] = useState(0);
  const [coloredImageUrl, setColoredImageUrl] = useState<string>("");
  const [isChangingColor, setIsChangingColor] = useState(false);
  const [colorProgress, setColorProgress] = useState("");
  const [customHex, setCustomHex] = useState("#000000");
  const [designSize, setDesignSize] = useState(100);
  const [verticalPosition, setVerticalPosition] = useState("center");
  const [horizontalPosition, setHorizontalPosition] = useState("center");
  const [isAdjustingPlacement, setIsAdjustingPlacement] = useState(false);

  useEffect(() => {
    if (imageUrl) {
      setColoredImageUrl(imageUrl);
      setSelectedColor(0);
    }
  }, [imageUrl]);

  const handleColorChange = async (index: number) => {
    if (!imageUrl || index === selectedColor) return;
    
    setSelectedColor(index);
    
    if (index === 0) {
      // Reset to original
      setColoredImageUrl(imageUrl);
      return;
    }
    
    setIsChangingColor(true);
    setColorProgress("Applying color with AI...");
    
    try {
      const { data, error } = await supabase.functions.invoke('change-apparel-color', {
        body: {
          imageUrl,
          colorHex: colorOptions[index].hex,
          colorName: colorOptions[index].name
        }
      });

      if (error) throw error;
      if (!data?.imageUrl) throw new Error('No image returned from AI');
      
      setColoredImageUrl(data.imageUrl);
      toast.success(`Changed to ${colorOptions[index].name}`);
    } catch (error) {
      console.error('Error changing color:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to change color';
      toast.error(errorMessage);
      setSelectedColor(0);
      setColoredImageUrl(imageUrl);
    } finally {
      setIsChangingColor(false);
      setColorProgress("");
    }
  };

  const handleCustomColorChange = async () => {
    if (!imageUrl || !customHex) return;
    
    // Validate hex color format
    const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    if (!hexRegex.test(customHex)) {
      toast.error("Please enter a valid hex color (e.g., #FF5733)");
      return;
    }
    
    setSelectedColor(-1); // Custom color indicator
    setIsChangingColor(true);
    setColorProgress("Applying custom color with AI...");
    
    try {
      const { data, error } = await supabase.functions.invoke('change-apparel-color', {
        body: {
          imageUrl,
          colorHex: customHex,
          colorName: `Custom (${customHex})`
        }
      });

      if (error) throw error;
      if (!data?.imageUrl) throw new Error('No image returned from AI');
      
      setColoredImageUrl(data.imageUrl);
      toast.success(`Changed to custom color ${customHex}`);
    } catch (error) {
      console.error('Error changing color:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to change color';
      toast.error(errorMessage);
      setSelectedColor(0);
      setColoredImageUrl(imageUrl);
    } finally {
      setIsChangingColor(false);
      setColorProgress("");
    }
  };

  const handleApplyPlacement = async () => {
    if (!onRegenerateWithPlacement) return;
    setIsAdjustingPlacement(true);
    try {
      await onRegenerateWithPlacement(designSize, verticalPosition, horizontalPosition);
      toast.success("Placement adjusted successfully!");
    } catch (error) {
      toast.error("Failed to adjust placement");
    } finally {
      setIsAdjustingPlacement(false);
    }
  };

  const handleDownload = () => {
    const downloadUrl = coloredImageUrl || imageUrl;
    if (!downloadUrl) return;
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = `mockup-${selectedColor === -1 ? 'custom' : colorOptions[selectedColor]?.name || 'color'}-${Date.now()}.png`;
    link.click();
  };

  return (
    <Card className="p-6 bg-card border-border shadow-card">
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-foreground">Generated Mockup</h3>
        
        <div className="aspect-square bg-muted rounded-lg overflow-hidden flex items-center justify-center relative">
          {isGenerating ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-12 h-12 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Generating realistic mockup...</p>
            </div>
          ) : isChangingColor ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-12 h-12 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">{colorProgress}</p>
            </div>
          ) : imageUrl ? (
            <img
              src={coloredImageUrl || imageUrl}
              alt="Generated mockup"
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="text-center text-muted-foreground">
              <p>Your mockup will appear here</p>
            </div>
          )}
        </div>

        {imageUrl && !isGenerating && !isChangingColor && (
          <>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Palette className="w-4 h-4" />
                <span>Try Different Colors</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {colorOptions.map((color, index) => (
                  <button
                    key={color.name}
                    onClick={() => handleColorChange(index)}
                    disabled={isChangingColor}
                    className={`px-3 py-2 text-xs rounded-lg border transition-all ${
                      selectedColor === index
                        ? "bg-primary text-primary-foreground border-primary shadow-sm"
                        : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:border-muted-foreground/20"
                    }`}
                  >
                    {color.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Pipette className="w-4 h-4" />
                <span>Custom Color</span>
              </div>
              <div className="flex gap-2 items-start">
                <div className="relative">
                  <input
                    type="color"
                    value={customHex}
                    onChange={(e) => {
                      const newColor = e.target.value.toUpperCase();
                      setCustomHex(newColor);
                    }}
                    className="w-16 h-16 rounded-lg border-2 border-border cursor-pointer bg-transparent"
                    title="Pick a color"
                  />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="relative">
                    <Input
                      type="text"
                      value={customHex}
                      onChange={(e) => {
                        const value = e.target.value.toUpperCase();
                        if (value.startsWith('#') || value === '') {
                          setCustomHex(value);
                        }
                      }}
                      placeholder="#FF5733"
                      className="pr-10 font-mono"
                      maxLength={7}
                    />
                    <div 
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded border border-border"
                      style={{ backgroundColor: customHex }}
                    />
                  </div>
                  <Button 
                    onClick={handleCustomColorChange}
                    disabled={isChangingColor}
                    variant="secondary"
                    className="w-full"
                  >
                    Apply with AI
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Enter a hex code or use the color picker, then click "Apply with AI"
              </p>
            </div>
            
            <Button onClick={handleDownload} className="w-full" variant="default">
              <Download className="w-4 h-4 mr-2" />
              Download Mockup
            </Button>

            {/* Design Placement Adjustment */}
            {originalDesign && onRegenerateWithPlacement && (
              <div className="mt-6 pt-6 border-t border-border">
                <h3 className="text-sm font-medium mb-4 flex items-center gap-2">
                  <Move className="w-4 h-4" />
                  Adjust Design Placement
                </h3>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="placement-size" className="text-sm">
                      Size: {designSize}%
                    </Label>
                    <Slider
                      id="placement-size"
                      min={50}
                      max={150}
                      step={5}
                      value={[designSize]}
                      onValueChange={(values) => setDesignSize(values[0])}
                      className="w-full"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="placement-vertical" className="text-sm">
                        Vertical
                      </Label>
                      <Select value={verticalPosition} onValueChange={setVerticalPosition}>
                        <SelectTrigger id="placement-vertical">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="top">Top</SelectItem>
                          <SelectItem value="center">Center</SelectItem>
                          <SelectItem value="bottom">Bottom</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="placement-horizontal" className="text-sm">
                        Horizontal
                      </Label>
                      <Select value={horizontalPosition} onValueChange={setHorizontalPosition}>
                        <SelectTrigger id="placement-horizontal">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="left">Left</SelectItem>
                          <SelectItem value="center">Center</SelectItem>
                          <SelectItem value="right">Right</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button
                    onClick={handleApplyPlacement}
                    disabled={isAdjustingPlacement}
                    className="w-full"
                  >
                    {isAdjustingPlacement ? "Adjusting..." : "Apply Placement"}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
};
