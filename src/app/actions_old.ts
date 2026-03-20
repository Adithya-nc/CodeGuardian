'use server';

import { redirect } from 'next/navigation';
import { codeSchema } from '@/lib/types';

/**
 * Handles the initial analysis redirection.
 * Validates the input code and redirects to the results page.
 */
export async function analyzeCode(
  prevState: any,
  formData: FormData
): Promise<any> {
  const code = formData.get('code');
  
  if (typeof code !== 'string') {
    return { status: 'error', error: 'Invalid input provided.' };
  }

  const validation = codeSchema.safeParse(code);
  if (!validation.success) {
    return { status: 'error', error: validation.error.errors[0].message };
  }
  
  const validatedCode = validation.data;

  // We redirect to the results page where the high-performance AI analysis occurs.
  // Using a Server Action redirect is the standard Next.js 15 pattern.
  redirect(`/analyzer/results?code=${encodeURIComponent(validatedCode)}`);
}
