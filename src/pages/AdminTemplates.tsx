import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Trash2, Upload, LogOut } from "lucide-react";
import type { User } from "@supabase/supabase-js";

interface ProductTemplate {
  id: string;
  name: string;
  category: string;
  printify_id: string | null;
  image_url: string;
  is_active: boolean;
}

const AdminTemplates = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [templates, setTemplates] = useState<ProductTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  
  // Form state
  const [name, setName] = useState("");
  const [category, setCategory] = useState("tshirt");
  const [printifyId, setPrintifyId] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error("Please sign in to access admin panel");
        navigate("/auth");
        return;
      }

      const { data: hasAdminRole, error } = await supabase.rpc('has_role', {
        _user_id: user.id,
        _role: 'admin'
      });

      if (error || !hasAdminRole) {
        toast.error("Unauthorized: Admin access required");
        navigate("/");
        return;
      }

      setUser(user);
      setIsAdmin(true);
      setAuthLoading(false);
    };

    checkAuth();
  }, [navigate]);

  useEffect(() => {
    if (isAdmin) {
      fetchTemplates();
    }
  }, [isAdmin]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const fetchTemplates = async () => {
    try {
      const { data, error } = await supabase
        .from("product_templates")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setTemplates(data || []);
    } catch (error) {
      console.error("Error fetching templates:", error);
      toast.error("Failed to load templates");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpload = async () => {
    if (!name || !imageFile) {
      toast.error("Please fill in all fields");
      return;
    }

    setUploading(true);
    try {
      // Upload image to storage
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${category}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("product-templates")
        .upload(filePath, imageFile);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("product-templates")
        .getPublicUrl(filePath);

      // Insert template record
      const { error: insertError } = await supabase
        .from("product_templates")
        .insert({
          name,
          category,
          printify_id: printifyId || null,
          image_url: publicUrl,
        });

      if (insertError) throw insertError;

      toast.success("Template uploaded successfully!");
      
      // Reset form
      setName("");
      setPrintifyId("");
      setImageFile(null);
      
      // Refresh list
      fetchTemplates();
    } catch (error) {
      console.error("Error uploading template:", error);
      toast.error("Failed to upload template");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, imageUrl: string) => {
    if (!confirm("Are you sure you want to delete this template?")) return;

    try {
      // Extract file path from URL
      const url = new URL(imageUrl);
      const pathParts = url.pathname.split('/');
      const filePath = pathParts.slice(pathParts.indexOf('product-templates') + 1).join('/');

      // Delete from storage
      await supabase.storage
        .from("product-templates")
        .remove([filePath]);

      // Delete from database
      const { error } = await supabase
        .from("product_templates")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast.success("Template deleted");
      fetchTemplates();
    } catch (error) {
      console.error("Error deleting template:", error);
      toast.error("Failed to delete template");
    }
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Checking authentication...</div>;
  }

  if (!isAdmin) {
    return <div className="min-h-screen flex items-center justify-center">Unauthorized</div>;
  }

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading templates...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-4xl font-bold text-foreground">Template Management</h1>
              <p className="text-muted-foreground mt-2">Manage your mockup templates</p>
            </div>
            <Button onClick={handleSignOut} variant="outline" size="sm">
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>

          {/* Upload Form */}
          <Card className="p-6 mb-8 bg-card border-border">
            <h2 className="text-2xl font-semibold mb-4 text-foreground">Upload New Template</h2>
            <div className="grid gap-4">
              <div>
                <Label htmlFor="name">Template Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Comfort Colors 1717"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="category">Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tshirt">T-Shirt</SelectItem>
                    <SelectItem value="crewneck">Crewneck</SelectItem>
                    <SelectItem value="hoodie">Hoodie</SelectItem>
                    <SelectItem value="mug">Mug</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="printifyId">Printify ID (optional)</Label>
                <Input
                  id="printifyId"
                  placeholder="e.g., 1717"
                  value={printifyId}
                  onChange={(e) => setPrintifyId(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="image">Blank Product Image</Label>
                <Input
                  id="image"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Upload a high-quality photo of the blank product (no design)
                </p>
              </div>

              <Button
                onClick={handleUpload}
                disabled={uploading || !name || !imageFile}
                className="w-full"
              >
                <Upload className="w-4 h-4 mr-2" />
                {uploading ? "Uploading..." : "Upload Template"}
              </Button>
            </div>
          </Card>

          {/* Templates List */}
          <h2 className="text-2xl font-semibold mb-4 text-foreground">Existing Templates</h2>
          {isLoading ? (
            <p className="text-muted-foreground">Loading templates...</p>
          ) : templates.length === 0 ? (
            <p className="text-muted-foreground">No templates yet. Upload your first one above!</p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map((template) => (
                <Card key={template.id} className="p-4 bg-card border-border">
                  <img
                    src={template.image_url}
                    alt={template.name}
                    className="w-full h-48 object-contain bg-muted rounded mb-3"
                  />
                  <h3 className="font-semibold text-foreground">{template.name}</h3>
                  <p className="text-sm text-muted-foreground capitalize">{template.category}</p>
                  {template.printify_id && (
                    <p className="text-xs text-muted-foreground">ID: {template.printify_id}</p>
                  )}
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDelete(template.id, template.image_url)}
                    className="w-full mt-3"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminTemplates;
