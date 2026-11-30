import { z } from 'astro/zod';
import { base, description, repeated } from './diagram-base';
import { textSchema } from './problem-schema';

/**
 * Test levels as growing pictures of one app (diagram spec, Test levels, growing pictures). The drawing is
 * fixed: a second field on its own, the first field joined to it, the whole form, the form joined to
 * another system, and a person's question apart from them. The data holds its words. `entries` are the
 * first four levels in the order of the drawing, and `shows` says in words what a level's picture draws.
 */
export const levels = z.strictObject({
  ...base,
  type: z.literal('levels'),
  description,
  /** The form, drawn whole for the third and fourth levels. Its first field has no label in the drawing. */
  app: z.strictObject({
    title: textSchema,
    first: textSchema,
    second: z.strictObject({ label: textSchema, value: textSchema }),
    button: textSchema,
  }),
  /** The other system the form connects to. */
  other: z.strictObject({ title: textSchema, message: textSchema }),
  entries: z.array(z.strictObject({ name: textSchema, words: textSchema, shows: textSchema }))
    .length(4, 'give the four levels the drawing grows through: one part, two parts, the whole app and the app with another system'),
  /** The level set apart under the drawings: a person and the question they ask. */
  apart: z.strictObject({ name: textSchema, words: textSchema, person: textSchema, question: textSchema }),
}).superRefine(({ entries, apart }, context) => {
  for (const name of repeated([...entries, apart].map((level) => level.name))) {
    context.addIssue({ code: 'custom', message: `the level "${name}" is listed twice`, path: ['entries'] });
  }
});
