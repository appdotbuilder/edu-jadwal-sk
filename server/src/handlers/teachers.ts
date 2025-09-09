import { db } from '../db';
import { teachersTable } from '../db/schema';
import { type Teacher, type CreateTeacherInput, type UpdateTeacherInput } from '../schema';
import { eq } from 'drizzle-orm';

/**
 * Get all teachers from the database
 */
export async function getTeachers(): Promise<Teacher[]> {
  try {
    const results = await db.select()
      .from(teachersTable)
      .execute();

    return results.map(teacher => ({
      ...teacher,
      start_date: new Date(teacher.start_date)
    }));
  } catch (error) {
    console.error('Failed to fetch teachers:', error);
    throw error;
  }
}

/**
 * Create a new teacher in the database
 */
export async function createTeacher(input: CreateTeacherInput): Promise<Teacher> {
  try {
    const startDate = typeof input.start_date === 'string' ? new Date(input.start_date) : input.start_date;
    
    const result = await db.insert(teachersTable)
      .values({
        name: input.name,
        nip_nuptk: input.nip_nuptk,
        start_date: startDate.toISOString().split('T')[0], // Convert to YYYY-MM-DD string
        education: input.education
      })
      .returning()
      .execute();

    return {
      ...result[0],
      start_date: new Date(result[0].start_date)
    };
  } catch (error) {
    console.error('Teacher creation failed:', error);
    throw error;
  }
}

/**
 * Update an existing teacher in the database
 */
export async function updateTeacher(input: UpdateTeacherInput): Promise<Teacher> {
  try {
    const updateData: any = {};

    if (input.name !== undefined) {
      updateData.name = input.name;
    }
    if (input.nip_nuptk !== undefined) {
      updateData.nip_nuptk = input.nip_nuptk;
    }
    if (input.start_date !== undefined) {
      const date = typeof input.start_date === 'string' ? 
        new Date(input.start_date) : input.start_date;
      updateData.start_date = date.toISOString().split('T')[0]; // Convert to YYYY-MM-DD string
    }
    if (input.education !== undefined) {
      updateData.education = input.education;
    }

    updateData.updated_at = new Date();

    const result = await db.update(teachersTable)
      .set(updateData)
      .where(eq(teachersTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Teacher with id ${input.id} not found`);
    }

    return {
      ...result[0],
      start_date: new Date(result[0].start_date)
    };
  } catch (error) {
    console.error('Teacher update failed:', error);
    throw error;
  }
}

/**
 * Delete a teacher from the database
 */
export async function deleteTeacher(id: number): Promise<{ success: boolean; message: string }> {
  try {
    const result = await db.delete(teachersTable)
      .where(eq(teachersTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Teacher with id ${id} not found`);
    }

    return {
      success: true,
      message: `Teacher with id ${id} deleted successfully`
    };
  } catch (error) {
    console.error('Teacher deletion failed:', error);
    throw error;
  }
}