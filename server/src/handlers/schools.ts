import { db } from '../db';
import { schoolsTable } from '../db/schema';
import { type School, type CreateSchoolInput, type UpdateSchoolInput } from '../schema';
import { eq } from 'drizzle-orm';

/**
 * Get all schools from the database
 */
export async function getSchools(): Promise<School[]> {
  try {
    const results = await db.select()
      .from(schoolsTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch schools:', error);
    throw error;
  }
}

/**
 * Create a new school in the database
 */
export async function createSchool(input: CreateSchoolInput): Promise<School> {
  try {
    const result = await db.insert(schoolsTable)
      .values({
        name: input.name,
        npsn: input.npsn,
        address: input.address,
        principal_name: input.principal_name,
        principal_nip: input.principal_nip,
        logo_url: input.logo_url || null,
        letterhead_url: input.letterhead_url || null
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('School creation failed:', error);
    throw error;
  }
}

/**
 * Update an existing school in the database
 */
export async function updateSchool(input: UpdateSchoolInput): Promise<School> {
  try {
    // Build update values only for provided fields
    const updateValues: any = {};
    
    if (input.name !== undefined) updateValues.name = input.name;
    if (input.npsn !== undefined) updateValues.npsn = input.npsn;
    if (input.address !== undefined) updateValues.address = input.address;
    if (input.principal_name !== undefined) updateValues.principal_name = input.principal_name;
    if (input.principal_nip !== undefined) updateValues.principal_nip = input.principal_nip;
    if (input.logo_url !== undefined) updateValues.logo_url = input.logo_url;
    if (input.letterhead_url !== undefined) updateValues.letterhead_url = input.letterhead_url;
    
    // Always update the updated_at timestamp
    updateValues.updated_at = new Date();

    const result = await db.update(schoolsTable)
      .set(updateValues)
      .where(eq(schoolsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`School with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('School update failed:', error);
    throw error;
  }
}

/**
 * Delete a school from the database
 */
export async function deleteSchool(id: number): Promise<{ success: boolean; message: string }> {
  try {
    const result = await db.delete(schoolsTable)
      .where(eq(schoolsTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`School with id ${id} not found`);
    }

    return {
      success: true,
      message: `School with id ${id} deleted successfully`
    };
  } catch (error) {
    console.error('School deletion failed:', error);
    throw error;
  }
}