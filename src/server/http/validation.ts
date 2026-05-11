import { z } from 'zod';

const nonEmptyTrimmedString = z.string().trim().min(1);
const optionalTrimmedString = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : null))
  .nullable()
  .optional();
const tagArraySchema = z.array(nonEmptyTrimmedString).max(50).optional();

export const createBookmarkSchema = z.object({
  title: nonEmptyTrimmedString,
  url: z.string().trim().url(),
  description: optionalTrimmedString,
  tags: tagArraySchema
});

export const patchBookmarkSchema = z
  .object({
    title: nonEmptyTrimmedString.optional(),
    url: z.string().trim().url().optional(),
    description: optionalTrimmedString,
    tags: tagArraySchema
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field must be provided.' });

export const bookmarkParamsSchema = z.object({
  id: z.coerce.number().int().positive()
});

export const bookmarkQuerySchema = z
  .object({
    q: z.string().trim().optional(),
    tag: z.string().trim().optional()
  })
  .transform((value) => ({
    q: value.q && value.q.length > 0 ? value.q : undefined,
    tag: value.tag && value.tag.length > 0 ? value.tag : undefined
  }));

export function formatZodError(error: z.ZodError): Array<{ path: string; message: string }> {
  return error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
}
