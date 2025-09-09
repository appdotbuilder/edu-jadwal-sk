import { db } from '../db';
import { scheduleTemplatesTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type ScheduleTemplate, type CreateScheduleTemplateInput, type UpdateScheduleTemplateInput } from '../schema';

/**
 * Get all schedule templates from the database
 */
export async function getScheduleTemplates(): Promise<ScheduleTemplate[]> {
  try {
    const results = await db.select()
      .from(scheduleTemplatesTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch schedule templates:', error);
    throw error;
  }
}

/**
 * Create a new schedule template in the database
 */
export async function createScheduleTemplate(input: CreateScheduleTemplateInput): Promise<ScheduleTemplate> {
  try {
    const result = await db.insert(scheduleTemplatesTable)
      .values({
        name: input.name,
        description: input.description === undefined ? null : input.description
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Schedule template creation failed:', error);
    throw error;
  }
}

/**
 * Update an existing schedule template in the database
 */
export async function updateScheduleTemplate(input: UpdateScheduleTemplateInput): Promise<ScheduleTemplate> {
  try {
    const updateData: Partial<typeof scheduleTemplatesTable.$inferInsert> = {
      updated_at: new Date()
    };

    if (input.name !== undefined) {
      updateData.name = input.name;
    }

    if (input.description !== undefined) {
      updateData.description = input.description;
    }

    const result = await db.update(scheduleTemplatesTable)
      .set(updateData)
      .where(eq(scheduleTemplatesTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Schedule template with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Schedule template update failed:', error);
    throw error;
  }
}

/**
 * Delete a schedule template from the database
 */
export async function deleteScheduleTemplate(id: number): Promise<{ success: boolean; message: string }> {
  try {
    const result = await db.delete(scheduleTemplatesTable)
      .where(eq(scheduleTemplatesTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Schedule template with id ${id} not found`);
    }

    return {
      success: true,
      message: `Schedule template with id ${id} deleted successfully`
    };
  } catch (error) {
    console.error('Schedule template deletion failed:', error);
    throw error;
  }
}