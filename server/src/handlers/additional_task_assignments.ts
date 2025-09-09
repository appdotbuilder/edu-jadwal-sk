import { db } from '../db';
import { additionalTaskAssignmentsTable, additionalTasksTable } from '../db/schema';
import { type AdditionalTaskAssignment, type CreateAdditionalTaskAssignmentInput, type UpdateAdditionalTaskAssignmentInput } from '../schema';
import { eq, and } from 'drizzle-orm';

/**
 * Get all additional task assignments from the database (previously getAssignments)
 */
export async function getAdditionalTaskAssignments(): Promise<AdditionalTaskAssignment[]> {
  try {
    const results = await db.select()
      .from(additionalTaskAssignmentsTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get additional task assignments:', error);
    throw error;
  }
}

/**
 * Get additional task assignments by teacher ID to show teacher's additional tasks
 */
export async function getAdditionalTaskAssignmentsByTeacher(teacherId: number, academicYearId: number): Promise<{
  assignments: AdditionalTaskAssignment[];
  totalEquivalent: number;
}> {
  try {
    // Get assignments with additional task details to calculate total equivalent
    const results = await db.select({
      id: additionalTaskAssignmentsTable.id,
      additional_task_id: additionalTaskAssignmentsTable.additional_task_id,
      teacher_id: additionalTaskAssignmentsTable.teacher_id,
      academic_year_id: additionalTaskAssignmentsTable.academic_year_id,
      created_at: additionalTaskAssignmentsTable.created_at,
      updated_at: additionalTaskAssignmentsTable.updated_at,
      equivalent: additionalTasksTable.equivalent
    })
    .from(additionalTaskAssignmentsTable)
    .innerJoin(
      additionalTasksTable,
      eq(additionalTaskAssignmentsTable.additional_task_id, additionalTasksTable.id)
    )
    .where(
      and(
        eq(additionalTaskAssignmentsTable.teacher_id, teacherId),
        eq(additionalTaskAssignmentsTable.academic_year_id, academicYearId)
      )
    )
    .execute();

    // Calculate total equivalent
    const totalEquivalent = results.reduce((sum, result) => sum + result.equivalent, 0);

    // Transform results to match AdditionalTaskAssignment type
    const assignments: AdditionalTaskAssignment[] = results.map(result => ({
      id: result.id,
      additional_task_id: result.additional_task_id,
      teacher_id: result.teacher_id,
      academic_year_id: result.academic_year_id,
      created_at: result.created_at,
      updated_at: result.updated_at
    }));

    return {
      assignments,
      totalEquivalent
    };
  } catch (error) {
    console.error('Failed to get additional task assignments by teacher:', error);
    throw error;
  }
}

/**
 * Create a new additional task assignment in the database
 */
export async function createAdditionalTaskAssignment(input: CreateAdditionalTaskAssignmentInput): Promise<AdditionalTaskAssignment> {
  try {
    const result = await db.insert(additionalTaskAssignmentsTable)
      .values({
        additional_task_id: input.additional_task_id,
        teacher_id: input.teacher_id,
        academic_year_id: input.academic_year_id
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Failed to create additional task assignment:', error);
    throw error;
  }
}

/**
 * Update an existing additional task assignment in the database
 */
export async function updateAdditionalTaskAssignment(input: UpdateAdditionalTaskAssignmentInput): Promise<AdditionalTaskAssignment> {
  try {
    const updateData: Partial<typeof additionalTaskAssignmentsTable.$inferInsert> = {
      updated_at: new Date()
    };

    if (input.additional_task_id !== undefined) {
      updateData.additional_task_id = input.additional_task_id;
    }
    if (input.teacher_id !== undefined) {
      updateData.teacher_id = input.teacher_id;
    }
    if (input.academic_year_id !== undefined) {
      updateData.academic_year_id = input.academic_year_id;
    }

    const result = await db.update(additionalTaskAssignmentsTable)
      .set(updateData)
      .where(eq(additionalTaskAssignmentsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Additional task assignment with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Failed to update additional task assignment:', error);
    throw error;
  }
}

/**
 * Delete an additional task assignment from the database
 */
export async function deleteAdditionalTaskAssignment(id: number): Promise<{ success: boolean; message: string }> {
  try {
    const result = await db.delete(additionalTaskAssignmentsTable)
      .where(eq(additionalTaskAssignmentsTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Additional task assignment with id ${id} not found`);
    }

    return {
      success: true,
      message: `Additional task assignment with id ${id} deleted successfully`
    };
  } catch (error) {
    console.error('Failed to delete additional task assignment:', error);
    throw error;
  }
}