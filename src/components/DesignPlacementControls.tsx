import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Move, Maximize2 } from "lucide-react";

interface DesignPlacementControlsProps {
  size: number;
  onSizeChange: (size: number) => void;
  verticalPosition: string;
  onVerticalPositionChange: (position: string) => void;
  horizontalPosition: string;
  onHorizontalPositionChange: (position: string) => void;
}

export const DesignPlacementControls = ({
  size,
  onSizeChange,
  verticalPosition,
  onVerticalPositionChange,
  horizontalPosition,
  onHorizontalPositionChange,
}: DesignPlacementControlsProps) => {
  return (
    <Card className="p-4 bg-card border-border">
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Move className="w-4 h-4" />
          <span>Design Placement</span>
        </div>

        <div className="space-y-2">
          <Label htmlFor="size-slider" className="text-sm text-foreground">
            Size: {size}%
          </Label>
          <Slider
            id="size-slider"
            min={50}
            max={150}
            step={5}
            value={[size]}
            onValueChange={(values) => onSizeChange(values[0])}
            className="w-full"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="vertical-position" className="text-sm text-foreground">
              Vertical
            </Label>
            <Select value={verticalPosition} onValueChange={onVerticalPositionChange}>
              <SelectTrigger id="vertical-position">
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
            <Label htmlFor="horizontal-position" className="text-sm text-foreground">
              Horizontal
            </Label>
            <Select value={horizontalPosition} onValueChange={onHorizontalPositionChange}>
              <SelectTrigger id="horizontal-position">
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

        <p className="text-xs text-muted-foreground">
          Adjust design size and position to match your actual product
        </p>
      </div>
    </Card>
  );
};
