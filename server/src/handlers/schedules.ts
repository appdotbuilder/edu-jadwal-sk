import { db } from '../db';
import { schedulesTable, timeSlotsTable, classesTable, subjectsTable, teachersTable, jtmAssignmentsTable, academicYearsTable } from '../db/schema';
import { type Schedule, type CreateScheduleInput, type UpdateScheduleInput, type GenerateScheduleInput } from '../schema';
import { eq, and, SQL } from 'drizzle-orm';

/**
 * Get schedules for a specific class
 */
export async function getSchedules(classId: number, academicYearId?: number): Promise<Schedule[]> {
  try {
    const conditions: SQL<unknown>[] = [eq(schedulesTable.class_id, classId)];

    if (academicYearId) {
      conditions.push(eq(schedulesTable.academic_year_id, academicYearId));
    }

    const results = await db.select()
      .from(schedulesTable)
      .where(conditions.length === 1 ? conditions[0] : and(...conditions))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get schedules:', error);
    throw error;
  }
}

/**
 * Get all schedules from the database
 */
export async function getAllSchedules(): Promise<Schedule[]> {
  try {
    const results = await db.select()
      .from(schedulesTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get all schedules:', error);
    throw error;
  }
}

/**
 * Generate automatic schedule for a class based on JTM assignments and template
 */
export async function generateSchedule(input: GenerateScheduleInput): Promise<{ 
  success: boolean; 
  message: string; 
  schedulesCreated: number;
  conflicts?: string[];
}> {
  try {
    const { class_id, template_id, academic_year_id } = input;

    // Get all JTM assignments for the class
    const jtmAssignments = await db.select()
      .from(jtmAssignmentsTable)
      .where(and(
        eq(jtmAssignmentsTable.class_id, class_id),
        eq(jtmAssignmentsTable.academic_year_id, academic_year_id)
      ))
      .execute();

    if (jtmAssignments.length === 0) {
      return {
        success: false,
        message: 'No JTM assignments found for this class',
        schedulesCreated: 0
      };
    }

    // Get available learning time slots from the template
    const availableSlots = await db.select()
      .from(timeSlotsTable)
      .where(and(
        eq(timeSlotsTable.template_id, template_id),
        eq(timeSlotsTable.slot_type, 'belajar')
      ))
      .execute();

    if (availableSlots.length === 0) {
      return {
        success: false,
        message: 'No learning time slots found in template',
        schedulesCreated: 0
      };
    }

    // Get existing schedules to avoid overwriting locked entries
    const existingSchedules = await db.select()
      .from(schedulesTable)
      .where(and(
        eq(schedulesTable.class_id, class_id),
        eq(schedulesTable.academic_year_id, academic_year_id)
      ))
      .execute();

    const lockedSlotIds = existingSchedules
      .filter(s => s.is_locked)
      .map(s => s.time_slot_id);

    // Filter out locked slots
    const freeSlots = availableSlots.filter(slot => !lockedSlotIds.includes(slot.id));

    // Delete existing non-locked schedules for the class
    await db.delete(schedulesTable)
      .where(and(
        eq(schedulesTable.class_id, class_id),
        eq(schedulesTable.academic_year_id, academic_year_id),
        eq(schedulesTable.is_locked, false)
      ))
      .execute();

    let schedulesCreated = 0;
    const conflicts: string[] = [];

    // Simple scheduling algorithm: distribute subjects evenly
    let slotIndex = 0;
    for (const assignment of jtmAssignments) {
      for (let i = 0; i < assignment.time_allocation; i++) {
        if (slotIndex >= freeSlots.length) {
          conflicts.push(`Not enough time slots for subject ${assignment.subject_id}`);
          break;
        }

        const slot = freeSlots[slotIndex];
        
        // Check for teacher conflicts
        const teacherConflict = await db.select()
          .from(schedulesTable)
          .where(and(
            eq(schedulesTable.teacher_id, assignment.teacher_id),
            eq(schedulesTable.time_slot_id, slot.id),
            eq(schedulesTable.academic_year_id, academic_year_id)
          ))
          .execute();

        if (teacherConflict.length > 0) {
          conflicts.push(`Teacher conflict for teacher ${assignment.teacher_id} at slot ${slot.id}`);
        }

        // Create schedule entry
        await db.insert(schedulesTable)
          .values({
            class_id: class_id,
            subject_id: assignment.subject_id,
            teacher_id: assignment.teacher_id,
            time_slot_id: slot.id,
            academic_year_id: academic_year_id,
            is_manual: false,
            is_locked: false
          })
          .execute();

        schedulesCreated++;
        slotIndex++;
      }
    }

    return {
      success: true,
      message: `Schedule generated successfully for class ${class_id}`,
      schedulesCreated,
      conflicts: conflicts.length > 0 ? conflicts : undefined
    };
  } catch (error) {
    console.error('Failed to generate schedule:', error);
    throw error;
  }
}

/**
 * Add manual schedule entry
 */
export async function addManualSchedule(input: CreateScheduleInput): Promise<Schedule> {
  try {
    const result = await db.insert(schedulesTable)
      .values({
        class_id: input.class_id,
        subject_id: input.subject_id || null,
        teacher_id: input.teacher_id || null,
        time_slot_id: input.time_slot_id,
        academic_year_id: input.academic_year_id,
        is_manual: input.is_manual ?? true,
        is_locked: input.is_locked ?? false
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Failed to add manual schedule:', error);
    throw error;
  }
}

/**
 * Update an existing schedule
 */
export async function updateSchedule(input: UpdateScheduleInput): Promise<Schedule> {
  try {
    const updateData: any = {};
    
    if (input.class_id !== undefined) updateData.class_id = input.class_id;
    if (input.subject_id !== undefined) updateData.subject_id = input.subject_id;
    if (input.teacher_id !== undefined) updateData.teacher_id = input.teacher_id;
    if (input.time_slot_id !== undefined) updateData.time_slot_id = input.time_slot_id;
    if (input.academic_year_id !== undefined) updateData.academic_year_id = input.academic_year_id;
    if (input.is_manual !== undefined) updateData.is_manual = input.is_manual;
    if (input.is_locked !== undefined) updateData.is_locked = input.is_locked;

    updateData.updated_at = new Date();

    const result = await db.update(schedulesTable)
      .set(updateData)
      .where(eq(schedulesTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Schedule with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Failed to update schedule:', error);
    throw error;
  }
}

/**
 * Delete a schedule from the database
 */
export async function deleteSchedule(id: number): Promise<{ success: boolean; message: string }> {
  try {
    const result = await db.delete(schedulesTable)
      .where(eq(schedulesTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      return {
        success: false,
        message: `Schedule with id ${id} not found`
      };
    }

    return {
      success: true,
      message: `Schedule with id ${id} deleted successfully`
    };
  } catch (error) {
    console.error('Failed to delete schedule:', error);
    throw error;
  }
}

/**
 * Lock/unlock a schedule to prevent automatic overwriting
 */
export async function toggleScheduleLock(id: number, isLocked: boolean): Promise<Schedule> {
  try {
    const result = await db.update(schedulesTable)
      .set({ 
        is_locked: isLocked,
        updated_at: new Date()
      })
      .where(eq(schedulesTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Schedule with id ${id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Failed to toggle schedule lock:', error);
    throw error;
  }
}

/**
 * Validate schedule conflicts for a specific teacher or class
 */
export async function validateScheduleConflicts(academicYearId: number, teacherId?: number, classId?: number): Promise<{
  hasConflicts: boolean;
  conflicts: Array<{
    timeSlotId: number;
    day: string;
    period: number;
    conflictType: 'teacher_conflict' | 'class_conflict';
    scheduleIds: number[];
  }>;
}> {
  try {
    const conflicts: Array<{
      timeSlotId: number;
      day: string;
      period: number;
      conflictType: 'teacher_conflict' | 'class_conflict';
      scheduleIds: number[];
    }> = [];

    // Check teacher conflicts if teacherId is provided
    if (teacherId) {
      const teacherSchedules = await db.select({
        id: schedulesTable.id,
        time_slot_id: schedulesTable.time_slot_id,
        day: timeSlotsTable.day,
        period: timeSlotsTable.period
      })
        .from(schedulesTable)
        .innerJoin(timeSlotsTable, eq(schedulesTable.time_slot_id, timeSlotsTable.id))
        .where(and(
          eq(schedulesTable.teacher_id, teacherId),
          eq(schedulesTable.academic_year_id, academicYearId)
        ))
        .execute();

      // Group by time slot to find duplicates
      const slotGroups: { [key: number]: typeof teacherSchedules } = {};
      for (const schedule of teacherSchedules) {
        if (!slotGroups[schedule.time_slot_id]) {
          slotGroups[schedule.time_slot_id] = [];
        }
        slotGroups[schedule.time_slot_id].push(schedule);
      }

      // Find conflicts (more than one schedule per slot)
      for (const [timeSlotId, schedules] of Object.entries(slotGroups)) {
        if (schedules.length > 1) {
          conflicts.push({
            timeSlotId: parseInt(timeSlotId),
            day: schedules[0].day,
            period: schedules[0].period,
            conflictType: 'teacher_conflict',
            scheduleIds: schedules.map(s => s.id)
          });
        }
      }
    }

    // Check class conflicts if classId is provided
    if (classId) {
      const classSchedules = await db.select({
        id: schedulesTable.id,
        time_slot_id: schedulesTable.time_slot_id,
        day: timeSlotsTable.day,
        period: timeSlotsTable.period
      })
        .from(schedulesTable)
        .innerJoin(timeSlotsTable, eq(schedulesTable.time_slot_id, timeSlotsTable.id))
        .where(and(
          eq(schedulesTable.class_id, classId),
          eq(schedulesTable.academic_year_id, academicYearId)
        ))
        .execute();

      // Group by time slot to find duplicates
      const slotGroups: { [key: number]: typeof classSchedules } = {};
      for (const schedule of classSchedules) {
        if (!slotGroups[schedule.time_slot_id]) {
          slotGroups[schedule.time_slot_id] = [];
        }
        slotGroups[schedule.time_slot_id].push(schedule);
      }

      // Find conflicts (more than one schedule per slot)
      for (const [timeSlotId, schedules] of Object.entries(slotGroups)) {
        if (schedules.length > 1) {
          conflicts.push({
            timeSlotId: parseInt(timeSlotId),
            day: schedules[0].day,
            period: schedules[0].period,
            conflictType: 'class_conflict',
            scheduleIds: schedules.map(s => s.id)
          });
        }
      }
    }

    return {
      hasConflicts: conflicts.length > 0,
      conflicts
    };
  } catch (error) {
    console.error('Failed to validate schedule conflicts:', error);
    throw error;
  }
}