import { describe, expect, it } from 'vitest';
import { reviewCreateSchema, reviewModerationSchema, reviewPatchSchema } from '../src/validators';

describe('customer review validation', () => {
  it('accepts a complete review and trims whitespace', () => {
    const result = reviewCreateSchema.parse({ rating: 5, title: '  Great everyday choice  ', body: '  This has been reliable and comfortable through daily use.  ' });
    expect(result.title).toBe('Great everyday choice');
    expect(result.body).toBe('This has been reliable and comfortable through daily use.');
  });

  it('rejects ratings outside one to five stars and short review text', () => {
    expect(reviewCreateSchema.safeParse({ rating: 0, title: 'No stars', body: 'This text is long enough for validation.' }).success).toBe(false);
    expect(reviewCreateSchema.safeParse({ rating: 4, title: 'Nice', body: 'Too short' }).success).toBe(false);
  });

  it('requires at least one field for edits and a boolean for moderation', () => {
    expect(reviewPatchSchema.safeParse({}).success).toBe(false);
    expect(reviewPatchSchema.safeParse({ rating: 4 }).success).toBe(true);
    expect(reviewModerationSchema.safeParse({ isPublished: false }).success).toBe(true);
    expect(reviewModerationSchema.safeParse({ isPublished: 'false' }).success).toBe(false);
  });
});
