import { db } from '../db';
import { academicYearsTable } from '../db/schema';
import { type AcademicYear, type CreateAcademicYearInput, type UpdateAcademicYearInput } from '../schema';
import { eq } from 'drizzle-orm';

/**
 * Get all academic years from the database
 */
export async function getAcademicYears(): Promise<AcademicYear[]> {
  try {
    const results = await db.select()
      .from(academicYearsTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch academic years:', error);
    throw error;
  }
}

/**
 * Create a new academic year in the database
 */
export async function createAcademicYear(input: CreateAcademicYearInput): Promise<AcademicYear> {
  try {
    const result = await db.insert(academicYearsTable)
      .values({
        year: input.year,
        semester: input.semester,
        curriculum: input.curriculum,
        total_time_allocation: input.total_time_allocation
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Academic year creation failed:', error);
    throw error;
  }
}

/**
 * Update an existing academic year in the database
 */
export async function updateAcademicYear(input: UpdateAcademicYearInput): Promise<AcademicYear> {
  try {
    // Build update object with only provided fields
    const updateData: Partial<typeof academicYearsTable.$inferInsert> = {};
    
    if (input.year !== undefined) updateData.year = input.year;
    if (input.semester !== undefined) updateData.semester = input.semester;
    if (input.curriculum !== undefined) updateData.curriculum = input.curriculum;
    if (input.total_time_allocation !== undefined) updateData.total_time_allocation = input.total_time_allocation;
    
    // Always update the timestamp
    updateData.updated_at = new Date();

    const result = await db.update(academicYearsTable)
      .set(updateData)
      .where(eq(academicYearsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Academic year with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Academic year update failed:', error);
    throw error;
  }
}

/**
 * Delete an academic year from the database
 */
export async function deleteAcademicYear(id: number): Promise<{ success: boolean; message: string }> {
  try {
    const result = await db.delete(academicYearsTable)
      .where(eq(academicYearsTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Academic year with id ${id} not found`);
    }

    return {
      success: true,
      message: `Academic year with id ${id} deleted successfully`
    };
  } catch (error) {
    console.error('Academic year deletion failed:', error);
    throw error;
  }
}