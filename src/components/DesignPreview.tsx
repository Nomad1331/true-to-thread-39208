import { useEffect, useRef, useState } from "react";
import { Canvas as FabricCanvas, FabricImage, util } from "fabric";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface DesignPreviewProps {
  templateUrl: string;
  designUrl: string;
  onPositionChange: (size: number, vertical: string, horizontal: string) => void;
}

export const DesignPreview = ({
  templateUrl,
  designUrl,
  onPositionChange,
}: DesignPreviewProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new FabricCanvas(canvasRef.current, {
      width: 600,
      height: 600,
      backgroundColor: "#f5f5f5",
    });

    setFabricCanvas(canvas);

    return () => {
      canvas.dispose();
    };
  }, []);

  useEffect(() => {
    if (!fabricCanvas || !templateUrl || !designUrl) return;

    setIsLoading(true);

    // Load template image as background
    util.loadImage(templateUrl, { crossOrigin: 'anonymous' }).then((img) => {
      const templateImage = new FabricImage(img, {
        selectable: false,
        evented: false,
      });

      // Scale template to fit canvas
      const scale = Math.min(
        fabricCanvas.width! / templateImage.width!,
        fabricCanvas.height! / templateImage.height!
      );
      templateImage.scale(scale);
      
      // Center manually
      templateImage.set({
        left: (fabricCanvas.width! - templateImage.getScaledWidth()) / 2,
        top: (fabricCanvas.height! - templateImage.getScaledHeight()) / 2,
      });

      fabricCanvas.add(templateImage);
      fabricCanvas.sendObjectToBack(templateImage);

      // Load design image
      util.loadImage(designUrl, { crossOrigin: 'anonymous' }).then((designImg) => {
        const designImage = new FabricImage(designImg, {
          selectable: true,
          hasControls: true,
          hasBorders: true,
          lockRotation: true,
        });

        // Initial positioning - center and scale to 30% of canvas
        const initialScale = (fabricCanvas.width! * 0.3) / designImage.width!;
        designImage.scale(initialScale);
        
        // Center manually
        designImage.set({
          left: (fabricCanvas.width! - designImage.getScaledWidth()) / 2,
          top: (fabricCanvas.height! - designImage.getScaledHeight()) / 2,
        });

        fabricCanvas.add(designImage);
        fabricCanvas.setActiveObject(designImage);
        fabricCanvas.renderAll();
        setIsLoading(false);

        // Update position when design is moved/scaled
        designImage.on('modified', () => {
          calculatePosition(designImage, fabricCanvas);
        });
      });
    });
  }, [fabricCanvas, templateUrl, designUrl]);

  const calculatePosition = (designObj: FabricImage, canvas: FabricCanvas) => {
    const canvasCenter = { x: canvas.width! / 2, y: canvas.height! / 2 };
    const objCenter = designObj.getCenterPoint();

    // Calculate size as percentage (100% = 30% of canvas width as baseline)
    const baselineWidth = canvas.width! * 0.3;
    const currentWidth = designObj.getScaledWidth();
    const sizePercentage = Math.round((currentWidth / baselineWidth) * 100);

    // Calculate vertical position
    let vertical = "center";
    const verticalOffset = objCenter.y - canvasCenter.y;
    const verticalThreshold = canvas.height! * 0.15;
    if (verticalOffset < -verticalThreshold) vertical = "top";
    else if (verticalOffset > verticalThreshold) vertical = "bottom";

    // Calculate horizontal position
    let horizontal = "center";
    const horizontalOffset = objCenter.x - canvasCenter.x;
    const horizontalThreshold = canvas.width! * 0.15;
    if (horizontalOffset < -horizontalThreshold) horizontal = "left";
    else if (horizontalOffset > horizontalThreshold) horizontal = "right";

    onPositionChange(sizePercentage, vertical, horizontal);
  };

  return (
    <Card className="p-4 bg-card border-border">
      <div className="space-y-4">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-foreground mb-1">Design Preview</h3>
          <p className="text-sm text-muted-foreground">
            Drag and resize your design to position it
          </p>
        </div>

        <div className="relative flex items-center justify-center bg-muted rounded-lg p-4">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-lg z-10">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          )}
          <canvas ref={canvasRef} className="border border-border rounded" />
        </div>

        <p className="text-xs text-muted-foreground text-center">
          This preview shows approximate placement. The final AI mockup will apply realistic lighting and wrinkles.
        </p>
      </div>
    </Card>
  );
};
