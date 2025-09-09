import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { schoolsTable } from '../db/schema';
import { type CreateSchoolInput, type UpdateSchoolInput } from '../schema';
import { getSchools, createSchool, updateSchool, deleteSchool } from '../handlers/schools';
import { eq } from 'drizzle-orm';

// Test input data
const testSchoolInput: CreateSchoolInput = {
  name: 'Test School',
  npsn: 'TEST123456',
  address: '123 Test Street, Test City',
  principal_name: 'Dr. Test Principal',
  principal_nip: 'NIP123456789',
  logo_url: 'https://example.com/logo.png',
  letterhead_url: 'https://example.com/letterhead.png'
};

const minimalSchoolInput: CreateSchoolInput = {
  name: 'Minimal School',
  npsn: 'MIN123456',
  address: '456 Minimal Ave',
  principal_name: 'Principal Min',
  principal_nip: 'NIP987654321'
};

describe('School Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('createSchool', () => {
    it('should create a school with all fields', async () => {
      const result = await createSchool(testSchoolInput);

      expect(result.name).toEqual('Test School');
      expect(result.npsn).toEqual('TEST123456');
      expect(result.address).toEqual('123 Test Street, Test City');
      expect(result.principal_name).toEqual('Dr. Test Principal');
      expect(result.principal_nip).toEqual('NIP123456789');
      expect(result.logo_url).toEqual('https://example.com/logo.png');
      expect(result.letterhead_url).toEqual('https://example.com/letterhead.png');
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should create a school with minimal required fields', async () => {
      const result = await createSchool(minimalSchoolInput);

      expect(result.name).toEqual('Minimal School');
      expect(result.npsn).toEqual('MIN123456');
      expect(result.address).toEqual('456 Minimal Ave');
      expect(result.principal_name).toEqual('Principal Min');
      expect(result.principal_nip).toEqual('NIP987654321');
      expect(result.logo_url).toBeNull();
      expect(result.letterhead_url).toBeNull();
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save school to database', async () => {
      const result = await createSchool(testSchoolInput);

      const schools = await db.select()
        .from(schoolsTable)
        .where(eq(schoolsTable.id, result.id))
        .execute();

      expect(schools).toHaveLength(1);
      expect(schools[0].name).toEqual('Test School');
      expect(schools[0].npsn).toEqual('TEST123456');
      expect(schools[0].address).toEqual('123 Test Street, Test City');
      expect(schools[0].principal_name).toEqual('Dr. Test Principal');
      expect(schools[0].principal_nip).toEqual('NIP123456789');
      expect(schools[0].logo_url).toEqual('https://example.com/logo.png');
      expect(schools[0].letterhead_url).toEqual('https://example.com/letterhead.png');
      expect(schools[0].created_at).toBeInstanceOf(Date);
    });

    it('should reject duplicate NPSN', async () => {
      await createSchool(testSchoolInput);

      const duplicateInput: CreateSchoolInput = {
        ...testSchoolInput,
        name: 'Duplicate School'
      };

      await expect(createSchool(duplicateInput))
        .rejects.toThrow(/duplicate key value violates unique constraint|UNIQUE constraint failed/i);
    });
  });

  describe('getSchools', () => {
    it('should return empty array when no schools exist', async () => {
      const result = await getSchools();
      expect(result).toEqual([]);
    });

    it('should return all schools', async () => {
      await createSchool(testSchoolInput);
      await createSchool(minimalSchoolInput);

      const result = await getSchools();

      expect(result).toHaveLength(2);
      expect(result[0].name).toEqual('Test School');
      expect(result[1].name).toEqual('Minimal School');
    });

    it('should return schools with all fields', async () => {
      await createSchool(testSchoolInput);

      const result = await getSchools();

      expect(result).toHaveLength(1);
      const school = result[0];
      expect(school.id).toBeDefined();
      expect(school.name).toEqual('Test School');
      expect(school.npsn).toEqual('TEST123456');
      expect(school.address).toEqual('123 Test Street, Test City');
      expect(school.principal_name).toEqual('Dr. Test Principal');
      expect(school.principal_nip).toEqual('NIP123456789');
      expect(school.logo_url).toEqual('https://example.com/logo.png');
      expect(school.letterhead_url).toEqual('https://example.com/letterhead.png');
      expect(school.created_at).toBeInstanceOf(Date);
      expect(school.updated_at).toBeInstanceOf(Date);
    });
  });

  describe('updateSchool', () => {
    it('should update all fields when provided', async () => {
      const created = await createSchool(testSchoolInput);

      const updateInput: UpdateSchoolInput = {
        id: created.id,
        name: 'Updated School Name',
        npsn: 'UPD123456',
        address: 'Updated Address',
        principal_name: 'Updated Principal',
        principal_nip: 'UPDNIP123',
        logo_url: 'https://updated.com/logo.png',
        letterhead_url: 'https://updated.com/letterhead.png'
      };

      const result = await updateSchool(updateInput);

      expect(result.id).toEqual(created.id);
      expect(result.name).toEqual('Updated School Name');
      expect(result.npsn).toEqual('UPD123456');
      expect(result.address).toEqual('Updated Address');
      expect(result.principal_name).toEqual('Updated Principal');
      expect(result.principal_nip).toEqual('UPDNIP123');
      expect(result.logo_url).toEqual('https://updated.com/logo.png');
      expect(result.letterhead_url).toEqual('https://updated.com/letterhead.png');
      expect(result.created_at).toEqual(created.created_at);
      expect(result.updated_at).not.toEqual(created.updated_at);
    });

    it('should update only provided fields', async () => {
      const created = await createSchool(testSchoolInput);

      const updateInput: UpdateSchoolInput = {
        id: created.id,
        name: 'Partially Updated Name'
      };

      const result = await updateSchool(updateInput);

      expect(result.id).toEqual(created.id);
      expect(result.name).toEqual('Partially Updated Name');
      expect(result.npsn).toEqual(created.npsn);
      expect(result.address).toEqual(created.address);
      expect(result.principal_name).toEqual(created.principal_name);
      expect(result.principal_nip).toEqual(created.principal_nip);
      expect(result.logo_url).toEqual(created.logo_url);
      expect(result.letterhead_url).toEqual(created.letterhead_url);
    });

    it('should set nullable fields to null when explicitly provided', async () => {
      const created = await createSchool(testSchoolInput);

      const updateInput: UpdateSchoolInput = {
        id: created.id,
        logo_url: null,
        letterhead_url: null
      };

      const result = await updateSchool(updateInput);

      expect(result.id).toEqual(created.id);
      expect(result.logo_url).toBeNull();
      expect(result.letterhead_url).toBeNull();
    });

    it('should update record in database', async () => {
      const created = await createSchool(testSchoolInput);

      const updateInput: UpdateSchoolInput = {
        id: created.id,
        name: 'Database Updated Name'
      };

      await updateSchool(updateInput);

      const schools = await db.select()
        .from(schoolsTable)
        .where(eq(schoolsTable.id, created.id))
        .execute();

      expect(schools).toHaveLength(1);
      expect(schools[0].name).toEqual('Database Updated Name');
    });

    it('should throw error when school does not exist', async () => {
      const updateInput: UpdateSchoolInput = {
        id: 99999,
        name: 'Non-existent School'
      };

      await expect(updateSchool(updateInput))
        .rejects.toThrow(/School with id 99999 not found/i);
    });

    it('should reject duplicate NPSN on update', async () => {
      const school1 = await createSchool(testSchoolInput);
      const school2 = await createSchool(minimalSchoolInput);

      const updateInput: UpdateSchoolInput = {
        id: school2.id,
        npsn: school1.npsn // Try to use existing NPSN
      };

      await expect(updateSchool(updateInput))
        .rejects.toThrow(/duplicate key value violates unique constraint|UNIQUE constraint failed/i);
    });
  });

  describe('deleteSchool', () => {
    it('should delete existing school', async () => {
      const created = await createSchool(testSchoolInput);

      const result = await deleteSchool(created.id);

      expect(result.success).toBe(true);
      expect(result.message).toEqual(`School with id ${created.id} deleted successfully`);

      // Verify school is deleted from database
      const schools = await db.select()
        .from(schoolsTable)
        .where(eq(schoolsTable.id, created.id))
        .execute();

      expect(schools).toHaveLength(0);
    });

    it('should throw error when school does not exist', async () => {
      await expect(deleteSchool(99999))
        .rejects.toThrow(/School with id 99999 not found/i);
    });

    it('should not affect other schools when deleting one', async () => {
      const school1 = await createSchool(testSchoolInput);
      const school2 = await createSchool(minimalSchoolInput);

      await deleteSchool(school1.id);

      const remainingSchools = await db.select()
        .from(schoolsTable)
        .execute();

      expect(remainingSchools).toHaveLength(1);
      expect(remainingSchools[0].id).toEqual(school2.id);
    });
  });
});