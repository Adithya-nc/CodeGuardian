'use server';

import { z } from 'zod';

const ErrorDetailSchema = z.object({
  line: z.number().optional().default(0),
  severity: z.string().catch("Medium"),
  message: z.string().catch("Unknown Error"),
  explanation: z.string().catch("No explanation provided."),
});

const MetricDiffSchema = z.object({
  before: z.string().catch(""),
  after: z.string().catch(""),
});

const ProposedFixSchema = z.object({
  id: z.string().catch("unknown"),
  description: z.string().catch(""),
  type: z.string().catch("General"),
  estimatedBenefit: z.string().catch(""),
});

const GeneratePerfectCodeOutputSchema = z.object({
  success: z.boolean().catch(false),
  language: z.string().catch("auto"),
  errors: z.array(ErrorDetailSchema).catch([]),
  warnings: z.array(z.string()).catch([]),
  fixes: z.array(z.string()).catch([]),
  proposedFixes: z.array(ProposedFixSchema).catch([]),
  complexity: MetricDiffSchema.catch({ before: "", after: "" }),
  performance: MetricDiffSchema.catch({ before: "", after: "" }),
  security: MetricDiffSchema.catch({ before: "", after: "" }),
  qualityScore: z.number().catch(0),
  confidenceScore: z.number().catch(100),
  selectedMode: z.string().catch(""),
  explanation: z.string().catch(""),
  perfectCode: z.string().catch(""),
  reason: z.string().nullish().transform(v => v ?? ""),
  stage: z.string().nullish().transform(v => v ?? ""),
});

export type GeneratePerfectCodeOutput = z.infer<typeof GeneratePerfectCodeOutputSchema>;

export async function generatePerfectCode(input: { code: string, optimization_mode?: string, preserve_style?: boolean, excluded_fixes?: string[] }): Promise<GeneratePerfectCodeOutput> {
  try {
    const res = await fetch(`${process.env.PYTHON_BACKEND_URL || 'http://127.0.0.1:8000'}/api/generate-perfect-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        code: input.code,
        optimization_mode: input.optimization_mode || "improve",
        preserve_style: input.preserve_style || false,
        excluded_fixes: input.excluded_fixes || []
      }),
    });
    
    // Log raw AI response before validation
    const textData = await res.text();
    console.log("Raw AI API Response:", textData);
    
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    
    let data;
    try {
      data = JSON.parse(textData);
    } catch (e) {
      throw new Error("API returned invalid JSON");
    }
    
    const parsed = GeneratePerfectCodeOutputSchema.safeParse(data);
    
    if (!parsed.success) {
      console.error("Zod Schema Validation Error:", parsed.error.issues);
      return {
        success: false,
        language: "auto",
        errors: [],
        warnings: [],
        fixes: [],
        proposedFixes: [],
        complexity: { before: "", after: "" },
        performance: { before: "", after: "" },
        security: { before: "", after: "" },
        qualityScore: 0,
        confidenceScore: 0,
        selectedMode: input.optimization_mode || "improve",
        explanation: "",
        perfectCode: input.code,
        reason: "Schema validation failed on AI response.",
        stage: "validation"
      };
    }
    
    if (!parsed.data.success) {
      throw new Error(parsed.data.reason || "AI Generation failed during perfection stage.");
    }
    
    return parsed.data;
  } catch (error: any) {
    console.error("Error in generatePerfectCode:", error);
    // Structured fallback response
    return {
        success: false,
        language: "auto",
        errors: [],
        warnings: [],
        fixes: [],
        proposedFixes: [],
        complexity: { before: "", after: "" },
        performance: { before: "", after: "" },
        security: { before: "", after: "" },
        qualityScore: 0,
        confidenceScore: 0,
        selectedMode: input.optimization_mode || "improve",
        explanation: "",
        perfectCode: input.code,
        reason: error.message || "Unknown error",
        stage: "api_call"
    };
  }
}
