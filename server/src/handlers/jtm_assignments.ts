import { db } from '../db';
import { jtmAssignmentsTable, academicYearsTable, classesTable, subjectsTable, teachersTable } from '../db/schema';
import { type JtmAssignment, type CreateJtmAssignmentInput, type UpdateJtmAssignmentInput } from '../schema';
import { eq, sum, and } from 'drizzle-orm';
import { SQL } from 'drizzle-orm';

/**
 * Get all JTM assignments from the database (previously getTimeAllocations)
 */
export async function getJtmAssignments(): Promise<JtmAssignment[]> {
  try {
    const results = await db.select()
      .from(jtmAssignmentsTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch JTM assignments:', error);
    throw error;
  }
}

/**
 * Get JTM assignments by class ID to show class progress and allocation details
 */
export async function getJtmAssignmentsByClass(classId: number, academicYearId: number): Promise<{
  assignments: JtmAssignment[];
  totalAllocated: number;
  maxAllocation: number;
  progress: number;
}> {
  try {
    // Fetch assignments for the specific class and academic year
    const assignments = await db.select()
      .from(jtmAssignmentsTable)
      .where(
        and(
          eq(jtmAssignmentsTable.class_id, classId),
          eq(jtmAssignmentsTable.academic_year_id, academicYearId)
        )
      )
      .execute();

    // Calculate total allocated time
    const totalAllocated = assignments.reduce((sum, assignment) => sum + assignment.time_allocation, 0);

    // Get max allocation from academic year
    const academicYear = await db.select({ total_time_allocation: academicYearsTable.total_time_allocation })
      .from(academicYearsTable)
      .where(eq(academicYearsTable.id, academicYearId))
      .execute();

    const maxAllocation = academicYear[0]?.total_time_allocation || 0;

    // Calculate progress percentage
    const progress = maxAllocation > 0 ? Math.round((totalAllocated / maxAllocation) * 100) : 0;

    return {
      assignments,
      totalAllocated,
      maxAllocation,
      progress
    };
  } catch (error) {
    console.error('Failed to fetch JTM assignments by class:', error);
    throw error;
  }
}

/**
 * Create a new JTM assignment in the database
 */
export async function createJtmAssignment(input: CreateJtmAssignmentInput): Promise<JtmAssignment> {
  try {
    // Verify foreign key references exist
    const [academicYear, classEntity, subject, teacher] = await Promise.all([
      db.select({ id: academicYearsTable.id })
        .from(academicYearsTable)
        .where(eq(academicYearsTable.id, input.academic_year_id))
        .execute(),
      db.select({ id: classesTable.id })
        .from(classesTable)
        .where(eq(classesTable.id, input.class_id))
        .execute(),
      db.select({ id: subjectsTable.id })
        .from(subjectsTable)
        .where(eq(subjectsTable.id, input.subject_id))
        .execute(),
      db.select({ id: teachersTable.id })
        .from(teachersTable)
        .where(eq(teachersTable.id, input.teacher_id))
        .execute()
    ]);

    if (!academicYear[0]) {
      throw new Error(`Academic year with id ${input.academic_year_id} not found`);
    }
    if (!classEntity[0]) {
      throw new Error(`Class with id ${input.class_id} not found`);
    }
    if (!subject[0]) {
      throw new Error(`Subject with id ${input.subject_id} not found`);
    }
    if (!teacher[0]) {
      throw new Error(`Teacher with id ${input.teacher_id} not found`);
    }

    // Insert the new JTM assignment
    const result = await db.insert(jtmAssignmentsTable)
      .values({
        academic_year_id: input.academic_year_id,
        class_id: input.class_id,
        subject_id: input.subject_id,
        teacher_id: input.teacher_id,
        time_allocation: input.time_allocation
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Failed to create JTM assignment:', error);
    throw error;
  }
}

/**
 * Update an existing JTM assignment in the database
 */
export async function updateJtmAssignment(input: UpdateJtmAssignmentInput): Promise<JtmAssignment> {
  try {
    // Check if the JTM assignment exists
    const existing = await db.select()
      .from(jtmAssignmentsTable)
      .where(eq(jtmAssignmentsTable.id, input.id))
      .execute();

    if (!existing[0]) {
      throw new Error(`JTM assignment with id ${input.id} not found`);
    }

    // Verify foreign key references exist for updated fields
    const verificationPromises = [];
    
    if (input.academic_year_id !== undefined) {
      verificationPromises.push(
        db.select({ id: academicYearsTable.id })
          .from(academicYearsTable)
          .where(eq(academicYearsTable.id, input.academic_year_id))
          .execute()
          .then(result => ({ type: 'academic_year', id: input.academic_year_id, found: result[0] }))
      );
    }

    if (input.class_id !== undefined) {
      verificationPromises.push(
        db.select({ id: classesTable.id })
          .from(classesTable)
          .where(eq(classesTable.id, input.class_id))
          .execute()
          .then(result => ({ type: 'class', id: input.class_id, found: result[0] }))
      );
    }

    if (input.subject_id !== undefined) {
      verificationPromises.push(
        db.select({ id: subjectsTable.id })
          .from(subjectsTable)
          .where(eq(subjectsTable.id, input.subject_id))
          .execute()
          .then(result => ({ type: 'subject', id: input.subject_id, found: result[0] }))
      );
    }

    if (input.teacher_id !== undefined) {
      verificationPromises.push(
        db.select({ id: teachersTable.id })
          .from(teachersTable)
          .where(eq(teachersTable.id, input.teacher_id))
          .execute()
          .then(result => ({ type: 'teacher', id: input.teacher_id, found: result[0] }))
      );
    }

    const verificationResults = await Promise.all(verificationPromises);
    for (const result of verificationResults) {
      if (!result.found) {
        throw new Error(`${result.type} with id ${result.id} not found`);
      }
    }

    // Build update object with only provided fields
    const updateValues: Partial<typeof jtmAssignmentsTable.$inferInsert> = {};

    if (input.academic_year_id !== undefined) updateValues.academic_year_id = input.academic_year_id;
    if (input.class_id !== undefined) updateValues.class_id = input.class_id;
    if (input.subject_id !== undefined) updateValues.subject_id = input.subject_id;
    if (input.teacher_id !== undefined) updateValues.teacher_id = input.teacher_id;
    if (input.time_allocation !== undefined) updateValues.time_allocation = input.time_allocation;

    // Update the JTM assignment
    const result = await db.update(jtmAssignmentsTable)
      .set(updateValues)
      .where(eq(jtmAssignmentsTable.id, input.id))
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Failed to update JTM assignment:', error);
    throw error;
  }
}

/**
 * Delete a JTM assignment from the database
 */
export async function deleteJtmAssignment(id: number): Promise<{ success: boolean; message: string }> {
  try {
    // Check if the JTM assignment exists
    const existing = await db.select()
      .from(jtmAssignmentsTable)
      .where(eq(jtmAssignmentsTable.id, id))
      .execute();

    if (!existing[0]) {
      throw new Error(`JTM assignment with id ${id} not found`);
    }

    // Delete the JTM assignment
    await db.delete(jtmAssignmentsTable)
      .where(eq(jtmAssignmentsTable.id, id))
      .execute();

    return {
      success: true,
      message: `JTM assignment with id ${id} deleted successfully`
    };
  } catch (error) {
    console.error('Failed to delete JTM assignment:', error);
    throw error;
  }
}