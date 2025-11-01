import { Upload } from "lucide-react";
import { useCallback } from "react";

interface UploadZoneProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  label?: string;
}

export const UploadZone = ({ onFileSelect, accept = "image/*", label = "Upload Design" }: UploadZoneProps) => {
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith("image/")) {
        onFileSelect(file);
      }
    },
    [onFileSelect]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
    }
  };

  return (
    <label
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-xl cursor-pointer bg-card hover:bg-muted/50 border-border transition-all duration-300 hover:border-primary"
    >
      <div className="flex flex-col items-center justify-center pt-5 pb-6">
        <Upload className="w-12 h-12 mb-4 text-muted-foreground" />
        <p className="mb-2 text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">PNG, JPG or WEBP (MAX. 10MB)</p>
      </div>
      <input type="file" className="hidden" accept={accept} onChange={handleChange} />
    </label>
  );
};
