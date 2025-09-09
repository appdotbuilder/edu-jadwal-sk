import { db } from '../db';
import { timeSlotsTable, scheduleTemplatesTable } from '../db/schema';
import { type TimeSlot, type CreateTimeSlotInput, type UpdateTimeSlotInput } from '../schema';
import { eq, SQL } from 'drizzle-orm';

/**
 * Get time slots for a specific template
 */
export async function getTimeSlots(templateId: number): Promise<TimeSlot[]> {
  try {
    // Verify template exists
    const template = await db.select()
      .from(scheduleTemplatesTable)
      .where(eq(scheduleTemplatesTable.id, templateId))
      .execute();

    if (template.length === 0) {
      throw new Error(`Schedule template with id ${templateId} not found`);
    }

    const results = await db.select()
      .from(timeSlotsTable)
      .where(eq(timeSlotsTable.template_id, templateId))
      .execute();

    return results;
  } catch (error) {
    console.error('Get time slots failed:', error);
    throw error;
  }
}

/**
 * Get all time slots from the database
 */
export async function getAllTimeSlots(): Promise<TimeSlot[]> {
  try {
    const results = await db.select()
      .from(timeSlotsTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Get all time slots failed:', error);
    throw error;
  }
}

/**
 * Create a new time slot in the database
 */
export async function createTimeSlot(input: CreateTimeSlotInput): Promise<TimeSlot> {
  try {
    // Verify template exists
    const template = await db.select()
      .from(scheduleTemplatesTable)
      .where(eq(scheduleTemplatesTable.id, input.template_id))
      .execute();

    if (template.length === 0) {
      throw new Error(`Schedule template with id ${input.template_id} not found`);
    }

    const result = await db.insert(timeSlotsTable)
      .values({
        template_id: input.template_id,
        day: input.day,
        period: input.period,
        start_time: input.start_time,
        end_time: input.end_time,
        duration: input.duration,
        slot_type: input.slot_type
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Time slot creation failed:', error);
    throw error;
  }
}

/**
 * Update an existing time slot in the database
 */
export async function updateTimeSlot(input: UpdateTimeSlotInput): Promise<TimeSlot> {
  try {
    // Verify time slot exists
    const existing = await db.select()
      .from(timeSlotsTable)
      .where(eq(timeSlotsTable.id, input.id))
      .execute();

    if (existing.length === 0) {
      throw new Error(`Time slot with id ${input.id} not found`);
    }

    // If template_id is being updated, verify the new template exists
    if (input.template_id !== undefined) {
      const template = await db.select()
        .from(scheduleTemplatesTable)
        .where(eq(scheduleTemplatesTable.id, input.template_id))
        .execute();

      if (template.length === 0) {
        throw new Error(`Schedule template with id ${input.template_id} not found`);
      }
    }

    // Build update object with only provided fields
    const updateData: any = {};
    if (input.template_id !== undefined) updateData.template_id = input.template_id;
    if (input.day !== undefined) updateData.day = input.day;
    if (input.period !== undefined) updateData.period = input.period;
    if (input.start_time !== undefined) updateData.start_time = input.start_time;
    if (input.end_time !== undefined) updateData.end_time = input.end_time;
    if (input.duration !== undefined) updateData.duration = input.duration;
    if (input.slot_type !== undefined) updateData.slot_type = input.slot_type;

    const result = await db.update(timeSlotsTable)
      .set(updateData)
      .where(eq(timeSlotsTable.id, input.id))
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Time slot update failed:', error);
    throw error;
  }
}

/**
 * Delete a time slot from the database
 */
export async function deleteTimeSlot(id: number): Promise<{ success: boolean; message: string }> {
  try {
    // Verify time slot exists
    const existing = await db.select()
      .from(timeSlotsTable)
      .where(eq(timeSlotsTable.id, id))
      .execute();

    if (existing.length === 0) {
      throw new Error(`Time slot with id ${id} not found`);
    }

    await db.delete(timeSlotsTable)
      .where(eq(timeSlotsTable.id, id))
      .execute();

    return {
      success: true,
      message: `Time slot with id ${id} deleted successfully`
    };
  } catch (error) {
    console.error('Time slot deletion failed:', error);
    throw error;
  }
}

/**
 * Create multiple time slots for a template (bulk create)
 */
export async function createBulkTimeSlots(templateId: number, slots: Omit<CreateTimeSlotInput, 'template_id'>[]): Promise<TimeSlot[]> {
  try {
    // Verify template exists
    const template = await db.select()
      .from(scheduleTemplatesTable)
      .where(eq(scheduleTemplatesTable.id, templateId))
      .execute();

    if (template.length === 0) {
      throw new Error(`Schedule template with id ${templateId} not found`);
    }

    if (slots.length === 0) {
      return [];
    }

    // Prepare bulk insert data
    const insertData = slots.map(slot => ({
      template_id: templateId,
      day: slot.day,
      period: slot.period,
      start_time: slot.start_time,
      end_time: slot.end_time,
      duration: slot.duration,
      slot_type: slot.slot_type
    }));

    const results = await db.insert(timeSlotsTable)
      .values(insertData)
      .returning()
      .execute();

    return results;
  } catch (error) {
    console.error('Bulk time slots creation failed:', error);
    throw error;
  }
}