import { db } from '../db';
import { additionalTasksTable } from '../db/schema';
import { type AdditionalTask, type CreateAdditionalTaskInput, type UpdateAdditionalTaskInput } from '../schema';
import { eq } from 'drizzle-orm';

/**
 * Get all additional tasks from the database
 */
export async function getAdditionalTasks(): Promise<AdditionalTask[]> {
  try {
    const results = await db.select()
      .from(additionalTasksTable)
      .execute();

    return results.map(task => ({
      ...task,
      created_at: new Date(task.created_at),
      updated_at: new Date(task.updated_at)
    }));
  } catch (error) {
    console.error('Failed to fetch additional tasks:', error);
    throw error;
  }
}

/**
 * Create a new additional task in the database
 */
export async function createAdditionalTask(input: CreateAdditionalTaskInput): Promise<AdditionalTask> {
  try {
    const result = await db.insert(additionalTasksTable)
      .values({
        name: input.name,
        description: input.description ?? null,
        equivalent: input.equivalent
      })
      .returning()
      .execute();

    const task = result[0];
    return {
      ...task,
      created_at: new Date(task.created_at),
      updated_at: new Date(task.updated_at)
    };
  } catch (error) {
    console.error('Additional task creation failed:', error);
    throw error;
  }
}

/**
 * Update an existing additional task in the database
 */
export async function updateAdditionalTask(input: UpdateAdditionalTaskInput): Promise<AdditionalTask> {
  try {
    const result = await db.update(additionalTasksTable)
      .set({
        ...(input.name !== undefined && { name: input.name }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.equivalent !== undefined && { equivalent: input.equivalent }),
        updated_at: new Date()
      })
      .where(eq(additionalTasksTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Additional task with id ${input.id} not found`);
    }

    const task = result[0];
    return {
      ...task,
      created_at: new Date(task.created_at),
      updated_at: new Date(task.updated_at)
    };
  } catch (error) {
    console.error('Additional task update failed:', error);
    throw error;
  }
}

/**
 * Delete an additional task from the database
 */
export async function deleteAdditionalTask(id: number): Promise<{ success: boolean; message: string }> {
  try {
    const result = await db.delete(additionalTasksTable)
      .where(eq(additionalTasksTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Additional task with id ${id} not found`);
    }

    return {
      success: true,
      message: `Additional task with id ${id} deleted successfully`
    };
  } catch (error) {
    console.error('Additional task deletion failed:', error);
    throw error;
  }
}