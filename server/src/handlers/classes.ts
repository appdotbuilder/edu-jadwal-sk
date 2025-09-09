import { db } from '../db';
import { classesTable } from '../db/schema';
import { type Class, type CreateClassInput, type UpdateClassInput } from '../schema';
import { eq } from 'drizzle-orm';

/**
 * Get all classes from the database
 */
export async function getClasses(): Promise<Class[]> {
  try {
    const results = await db.select()
      .from(classesTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch classes:', error);
    throw error;
  }
}

/**
 * Create a new class in the database
 */
export async function createClass(input: CreateClassInput): Promise<Class> {
  try {
    const result = await db.insert(classesTable)
      .values({
        level: input.level,
        group: input.group,
        name: input.name
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Class creation failed:', error);
    throw error;
  }
}

/**
 * Update an existing class in the database
 */
export async function updateClass(input: UpdateClassInput): Promise<Class> {
  try {
    const updateData: Partial<typeof classesTable.$inferInsert> = {};
    
    if (input.level !== undefined) updateData.level = input.level;
    if (input.group !== undefined) updateData.group = input.group;
    if (input.name !== undefined) updateData.name = input.name;
    
    // Always update the updated_at timestamp
    updateData.updated_at = new Date();

    const result = await db.update(classesTable)
      .set(updateData)
      .where(eq(classesTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Class with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Class update failed:', error);
    throw error;
  }
}

/**
 * Delete a class from the database
 */
export async function deleteClass(id: number): Promise<{ success: boolean; message: string }> {
  try {
    const result = await db.delete(classesTable)
      .where(eq(classesTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      return {
        success: false,
        message: `Class with id ${id} not found`
      };
    }

    return {
      success: true,
      message: `Class with id ${id} deleted successfully`
    };
  } catch (error) {
    console.error('Class deletion failed:', error);
    throw error;
  }
}