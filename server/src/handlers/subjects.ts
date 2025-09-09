import { db } from '../db';
import { subjectsTable } from '../db/schema';
import { type Subject, type CreateSubjectInput, type UpdateSubjectInput } from '../schema';
import { eq } from 'drizzle-orm';

/**
 * Get all subjects from the database
 */
export async function getSubjects(): Promise<Subject[]> {
  try {
    const results = await db.select()
      .from(subjectsTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch subjects:', error);
    throw error;
  }
}

/**
 * Create a new subject in the database
 */
export async function createSubject(input: CreateSubjectInput): Promise<Subject> {
  try {
    const result = await db.insert(subjectsTable)
      .values({
        code: input.code,
        name: input.name,
        time_allocation: input.time_allocation
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Failed to create subject:', error);
    throw error;
  }
}

/**
 * Update an existing subject in the database
 */
export async function updateSubject(input: UpdateSubjectInput): Promise<Subject> {
  try {
    // Build update values object, only including fields that are provided
    const updateValues: Partial<typeof subjectsTable.$inferInsert> = {
      updated_at: new Date()
    };

    if (input.code !== undefined) {
      updateValues.code = input.code;
    }
    if (input.name !== undefined) {
      updateValues.name = input.name;
    }
    if (input.time_allocation !== undefined) {
      updateValues.time_allocation = input.time_allocation;
    }

    const result = await db.update(subjectsTable)
      .set(updateValues)
      .where(eq(subjectsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Subject with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Failed to update subject:', error);
    throw error;
  }
}

/**
 * Delete a subject from the database
 */
export async function deleteSubject(id: number): Promise<{ success: boolean; message: string }> {
  try {
    const result = await db.delete(subjectsTable)
      .where(eq(subjectsTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Subject with id ${id} not found`);
    }

    return {
      success: true,
      message: `Subject with id ${id} deleted successfully`
    };
  } catch (error) {
    console.error('Failed to delete subject:', error);
    throw error;
  }
}