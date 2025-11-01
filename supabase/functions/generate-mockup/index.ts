import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { designImage, productType, designSize = 100, verticalPosition = "center", horizontalPosition = "center" } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    console.log("Generating mockup for product:", productType, "with size:", designSize, "position:", verticalPosition, horizontalPosition);

    // Build detailed, product-specific placement instructions
    let sizeInstruction = '';
    if (designSize < 80) {
      sizeInstruction = 'SMALL DESIGN SIZE: Make the printed design significantly smaller than typical - about pocket-size or small chest logo size (4-5 inches wide). ';
    } else if (designSize < 100) {
      sizeInstruction = 'MEDIUM-SMALL DESIGN SIZE: Make the printed design slightly smaller than typical - about 6-7 inches wide on the chest. ';
    } else if (designSize > 120) {
      sizeInstruction = 'LARGE DESIGN SIZE: Make the printed design significantly larger than typical - covering most of the chest area (10-12 inches wide). ';
    } else if (designSize > 100) {
      sizeInstruction = 'MEDIUM-LARGE DESIGN SIZE: Make the printed design slightly larger than typical - about 9-10 inches wide on the chest. ';
    } else {
      sizeInstruction = 'STANDARD DESIGN SIZE: Make the printed design standard size - about 8-9 inches wide, centered on the chest. ';
    }
    
    // Product-specific positioning instructions
    const positionInstructions: Record<string, Record<string, Record<string, string>>> = {
      tshirt: {
        top: {
          left: 'Position the design on the UPPER LEFT chest area, like a small logo placement (2-3 inches from collar, 3-4 inches from left shoulder seam). ',
          center: 'Position the design HIGH on the chest, closer to the collar/neckline (2-3 inches below the collar). Not centered - significantly HIGHER than typical. ',
          right: 'Position the design on the UPPER RIGHT chest area, like a small logo placement (2-3 inches from collar, 3-4 inches from right shoulder seam). '
        },
        center: {
          left: 'Position the design LEFT of center on the chest, offset toward the left side (about 2-3 inches left of the centerline). ',
          center: 'Position the design CENTERED on the chest - this is the standard placement, horizontally centered and positioned in the middle chest area (about 4-5 inches below the collar). ',
          right: 'Position the design RIGHT of center on the chest, offset toward the right side (about 2-3 inches right of the centerline). '
        },
        bottom: {
          left: 'Position the design LOW on the left side of the torso, closer to the waistline/hem (about 2-3 inches above the bottom hem, offset left). ',
          center: 'Position the design LOW on the chest/torso, closer to the waistline/hem (about 2-3 inches above the bottom hem, horizontally centered). ',
          right: 'Position the design LOW on the right side of the torso, closer to the waistline/hem (about 2-3 inches above the bottom hem, offset right). '
        }
      },
      crewneck: {
        top: {
          left: 'Position the design on the UPPER LEFT chest area (2-3 inches from neckline, 3-4 inches from left shoulder seam). ',
          center: 'Position the design HIGH on the chest, closer to the neckline (2-3 inches below the crew neck collar). Significantly HIGHER than typical center placement. ',
          right: 'Position the design on the UPPER RIGHT chest area (2-3 inches from neckline, 3-4 inches from right shoulder seam). '
        },
        center: {
          left: 'Position the design LEFT of center on the chest (about 2-3 inches left of centerline, mid-chest height). ',
          center: 'Position the design CENTERED on the chest - standard placement, horizontally and vertically centered in the chest area (about 5-6 inches below the neckline). ',
          right: 'Position the design RIGHT of center on the chest (about 2-3 inches right of centerline, mid-chest height). '
        },
        bottom: {
          left: 'Position the design LOW on the left torso area, closer to the waistband (about 2-3 inches above the hem, offset left). ',
          center: 'Position the design LOW on the torso, closer to the waistband (about 2-3 inches above the hem, horizontally centered). ',
          right: 'Position the design LOW on the right torso area, closer to the waistband (about 2-3 inches above the hem, offset right). '
        }
      },
      hoodie: {
        top: {
          left: 'Position the design on the UPPER LEFT chest area (2-3 inches from neckline, well above the pocket area if present). ',
          center: 'Position the design HIGH on the chest, closer to the neckline (2-3 inches below the hoodie collar). Significantly HIGHER than typical center placement. ',
          right: 'Position the design on the UPPER RIGHT chest area (2-3 inches from neckline, well above the pocket area if present). '
        },
        center: {
          left: 'Position the design LEFT of center on the chest (about 2-3 inches left of centerline, mid-chest height, avoiding pocket area if present). ',
          center: 'Position the design CENTERED on the chest - standard placement, horizontally and vertically centered in the chest area (about 5-6 inches below the neckline, above any pocket). ',
          right: 'Position the design RIGHT of center on the chest (about 2-3 inches right of centerline, mid-chest height, avoiding pocket area if present). '
        },
        bottom: {
          left: 'Position the design LOW on the left torso area, at or below the hoodie pocket level (about 2-3 inches above the hem, offset left). ',
          center: 'Position the design LOW on the torso, at or below the hoodie pocket level (about 2-3 inches above the hem, horizontally centered). ',
          right: 'Position the design LOW on the right torso area, at or below the hoodie pocket level (about 2-3 inches above the hem, offset right). '
        }
      },
      mug: {
        top: {
          left: 'Position the design on the UPPER LEFT portion of the mug, closer to the rim and offset to the left side. ',
          center: 'Position the design HIGH on the mug, closer to the rim (upper third of the mug height), horizontally centered. ',
          right: 'Position the design on the UPPER RIGHT portion of the mug, closer to the rim and offset to the right side. '
        },
        center: {
          left: 'Position the design LEFT of center on the mug (horizontally offset left, vertically centered). ',
          center: 'Position the design CENTERED on the mug - both horizontally and vertically centered on the visible face of the mug. ',
          right: 'Position the design RIGHT of center on the mug (horizontally offset right, vertically centered). '
        },
        bottom: {
          left: 'Position the design on the LOWER LEFT portion of the mug, closer to the base and offset to the left side. ',
          center: 'Position the design LOW on the mug, closer to the base (lower third of the mug height), horizontally centered. ',
          right: 'Position the design on the LOWER RIGHT portion of the mug, closer to the base and offset to the right side. '
        }
      }
    };
    
    const productInstructions = positionInstructions[productType] || positionInstructions.tshirt;
    const verticalInstructions = productInstructions[verticalPosition] || productInstructions.center;
    const positionInstruction = verticalInstructions[horizontalPosition] || verticalInstructions.center;

    // Prompts engineered to avoid AI aesthetics and create authentic e-commerce product photography
    const productPrompts: Record<string, string> = {
      tshirt: `Raw unedited product photo from iPhone 13 or basic DSLR. Real person wearing white t-shirt with this design. ${positionInstruction}${sizeInstruction}Shot indoors with consumer-grade softbox lighting creating flat, slightly harsh illumination. CRITICAL: Show MATTE skin with visible pores, skin texture, fine lines, minor blemishes, and natural imperfections - NO glossy or dewy skin whatsoever. Include: flyaway hairs, natural hair texture (not salon-perfect), casual asymmetric standing pose, plain backdrop with visible wrinkles. The printed design must show screen-print texture with slight ink buildup at edges. Add camera imperfections: ISO 800-1600 grain/noise throughout image especially in shadows, slight motion blur in extremities, minor chromatic aberration, uneven sharpness across frame, slightly blown highlights on forehead/nose, realistic color balance with slight magenta or green cast from fluorescent lights. REJECT: any skin smoothing, glossy/dewy appearance, perfect lighting, dramatic depth of field, sunset tones, AI-generated smoothness. Must look like a real Shopify merchant photo with consumer camera.`,
      crewneck: `Unretouched e-commerce product photo. Real person wearing crewneck sweatshirt with this design. ${positionInstruction}${sizeInstruction}Shot with entry-level DSLR (Canon Rebel/Nikon D3500) in bedroom or living room with ceiling lights on. CRITICAL: Natural MATTE skin showing real human texture - visible pores, fine lines around eyes, natural skin tone variations, maybe slight redness or uneven complexion - absolutely NO dewy or glossy skin. Show: fabric bunching realistically at waist/armpits, slight pilling on older fabric, person in relaxed stance with natural body posture (not model-perfect). Background: actual room wall with slight texture visible, maybe corner of doorframe or baseboard showing, slightly out of focus but not professional bokeh. Camera characteristics: visible digital noise (ISO 1000+), slight vignetting, uneven white balance creating warm/cool zones, minor focus hunting softness, realistic dynamic range with some lost shadow detail. Fabric should show real cotton texture with slight lint/fuzz. REJECT: smooth porcelain skin, professional retouching, dramatic lighting, perfect backdrop, AI smoothness. This must look like an Etsy seller's spare bedroom photo shoot.`,
      hoodie: `Standard e-commerce product photo: Real model wearing navy hoodie with this design. ${positionInstruction}${sizeInstruction}CRITICAL: HOOD MUST BE DOWN hanging behind the shoulders, NOT worn on the head. Indoor shoot with basic LED panel creating flat, slightly overexposed lighting. CRITICAL SKIN TEXTURE: Completely MATTE non-glossy skin with visible texture - individual pores clearly visible especially on nose/cheeks, natural skin irregularities, fine facial hair/peach fuzz visible, maybe slight natural oil only on forehead t-zone, under-eye texture and fine lines showing, natural complexion with slight color variations - absolutely ZERO glossy/dewy/doll-like appearance, ZERO beauty filter look, skin must look like real untouched human skin with all its natural imperfections. Show: drawstrings hanging slightly uneven lengths, hood hanging down naturally behind shoulders (NOT on head), fabric with realistic cotton texture including minor pilling or lint, sleeves showing natural arm position weight and wrinkles, hands in pockets or relaxed at sides. Model casual pose: slight weight shift, one shoulder maybe higher, natural relaxed everyday expression (not model face). Background: plain wall or paper roll with slight shadows and uneven lighting, visible seam where wall meets backdrop. Camera: consumer DSLR with kit lens creating slight barrel distortion, ISO 1200 grain visible throughout especially skin, uneven sharpness (face sharp but edges softer), slight color cast needing correction, realistic contrast with crushed blacks, slight chromatic aberration at edges. REJECT COMPLETELY: glossy skin, dewy skin, doll-like smooth skin, beauty retouching, makeup artist finish, golden hour lighting, professional bokeh, AI-perfect textures, hood worn on head. Must look like a real online clothing store product photo with zero retouching.`,
      mug: `Plain product photography: White ceramic mug with this design sitting on wood table. ${positionInstruction}${sizeInstruction}Shot with iPhone 12/13 Pro in normal room lighting - overhead LED bulb or desk lamp creating slightly harsh shadows. Show: ceramic surface with minor glaze irregularities, design with realistic CMYK printing showing slight dot pattern on close inspection, ink with natural saturation (not oversaturated), mug handle casting real shadow with soft edge. Surface: actual wood grain visible with minor scratches or wear, maybe coffee ring stain faintly visible, slight dust particles catching light. Camera: phone camera creating realistic perspective compression, slight lens distortion at edges, digital noise in darker areas, HDR processing creating slightly artificial local contrast, uneven sharpness across frame, natural color temperature (slightly cool LED or warm tungsten cast). Include minor imperfections: slight reflection of room light source on mug surface, maybe photographer's hand barely visible in reflection. REJECT: dramatic window light, artistic composition, perfect smooth surfaces, steam effects, color grading, AI-perfect rendering. This should look like a real Etsy/Amazon handmade seller product photo taken on their kitchen table.`
    };

    const prompt = productPrompts[productType] || productPrompts.tshirt;

    // Call Lovable AI image editing endpoint
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image-preview",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: prompt
              },
              {
                type: "image_url",
                image_url: {
                  url: designImage
                }
              }
            ]
          }
        ],
        modalities: ["image", "text"]
      })
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required. Please add credits to your workspace." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const generatedImageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!generatedImageUrl) {
      throw new Error("No image generated");
    }

    console.log("Mockup generated successfully");

    return new Response(
      JSON.stringify({ mockupUrl: generatedImageUrl }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Error in generate-mockup function:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
