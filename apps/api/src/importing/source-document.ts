import { z } from 'zod';

export const sourceFormatSchema = z.enum(['csv', 'xml']);

export const sourceLocationSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('csv-row'),
    rowNumber: z.number().int().min(2),
  }),
  z.object({
    kind: z.literal('xml-element'),
    elementPath: z.string().trim().min(1),
    occurrence: z.number().int().positive(),
  }),
]);

export const rawSourceRecordSchema = z.object({
  recordIndex: z.number().int().nonnegative(),
  location: sourceLocationSchema,
  values: z.record(z.string().trim().min(1), z.string().nullable()),
});

export const parsedSourceDocumentSchema = z
  .object({
    format: sourceFormatSchema,
    sourceName: z.string().trim().min(1),
    discoveredFields: z.array(z.string().trim().min(1)),
    records: z.array(rawSourceRecordSchema),
  })
  .superRefine((document, context) => {
    if (
      new Set(document.discoveredFields).size !==
      document.discoveredFields.length
    ) {
      context.addIssue({
        code: 'custom',
        path: ['discoveredFields'],
        message: 'Kildens feltnavne skal være unikke.',
      });
    }

    const expectedLocationKind =
      document.format === 'csv' ? 'csv-row' : 'xml-element';
    document.records.forEach((record, index) => {
      if (record.location.kind !== expectedLocationKind) {
        context.addIssue({
          code: 'custom',
          path: ['records', index, 'location'],
          message: 'Postens placering passer ikke til kildeformatet.',
        });
      }
    });
  });

export type SourceFormat = z.infer<typeof sourceFormatSchema>;
export type SourceLocation = z.infer<typeof sourceLocationSchema>;
export type RawSourceRecord = z.infer<typeof rawSourceRecordSchema>;
export type ParsedSourceDocument = z.infer<typeof parsedSourceDocumentSchema>;
