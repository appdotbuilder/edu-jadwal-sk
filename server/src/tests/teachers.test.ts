import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { teachersTable } from '../db/schema';
import { type CreateTeacherInput, type UpdateTeacherInput } from '../schema';
import { getTeachers, createTeacher, updateTeacher, deleteTeacher } from '../handlers/teachers';
import { eq } from 'drizzle-orm';

// Test data
const testTeacherInput: CreateTeacherInput = {
  name: 'Dr. Ahmad Syahid',
  nip_nuptk: '196503151990031002',
  start_date: '2020-01-15',
  education: 'S2 Pendidikan Matematika'
};

const anotherTeacherInput: CreateTeacherInput = {
  name: 'Siti Nurhaliza, S.Pd',
  nip_nuptk: '198705201010122003',
  start_date: new Date('2021-03-10'),
  education: 'S1 Bahasa Indonesia'
};

describe('Teachers Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('getTeachers', () => {
    it('should return empty array when no teachers exist', async () => {
      const result = await getTeachers();
      expect(result).toEqual([]);
    });

    it('should return all teachers when they exist', async () => {
      // Create test teachers first
      await createTeacher(testTeacherInput);
      await createTeacher(anotherTeacherInput);

      const result = await getTeachers();
      expect(result).toHaveLength(2);
      expect(result[0].name).toEqual('Dr. Ahmad Syahid');
      expect(result[1].name).toEqual('Siti Nurhaliza, S.Pd');
    });
  });

  describe('createTeacher', () => {
    it('should create a teacher with string date', async () => {
      const result = await createTeacher(testTeacherInput);

      expect(result.name).toEqual('Dr. Ahmad Syahid');
      expect(result.nip_nuptk).toEqual('196503151990031002');
      expect(result.start_date).toBeInstanceOf(Date);
      expect(result.start_date.toISOString().split('T')[0]).toEqual('2020-01-15');
      expect(result.education).toEqual('S2 Pendidikan Matematika');
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should create a teacher with Date object', async () => {
      const result = await createTeacher(anotherTeacherInput);

      expect(result.name).toEqual('Siti Nurhaliza, S.Pd');
      expect(result.nip_nuptk).toEqual('198705201010122003');
      expect(result.start_date).toBeInstanceOf(Date);
      expect(result.start_date.toISOString().split('T')[0]).toEqual('2021-03-10');
      expect(result.education).toEqual('S1 Bahasa Indonesia');
    });

    it('should save teacher to database', async () => {
      const result = await createTeacher(testTeacherInput);

      const teachers = await db.select()
        .from(teachersTable)
        .where(eq(teachersTable.id, result.id))
        .execute();

      expect(teachers).toHaveLength(1);
      expect(teachers[0].name).toEqual('Dr. Ahmad Syahid');
      expect(teachers[0].nip_nuptk).toEqual('196503151990031002');
      expect(teachers[0].start_date).toEqual('2020-01-15'); // Raw DB returns string
      expect(teachers[0].education).toEqual('S2 Pendidikan Matematika');
    });

    it('should throw error for duplicate nip_nuptk', async () => {
      await createTeacher(testTeacherInput);

      const duplicateInput = {
        ...testTeacherInput,
        name: 'Different Name'
      };

      expect(createTeacher(duplicateInput)).rejects.toThrow();
    });
  });

  describe('updateTeacher', () => {
    it('should update teacher with all fields', async () => {
      const created = await createTeacher(testTeacherInput);

      const updateInput: UpdateTeacherInput = {
        id: created.id,
        name: 'Dr. Ahmad Syahid Updated',
        nip_nuptk: '196503151990031999',
        start_date: '2021-06-01',
        education: 'S3 Pendidikan Matematika'
      };

      const result = await updateTeacher(updateInput);

      expect(result.id).toEqual(created.id);
      expect(result.name).toEqual('Dr. Ahmad Syahid Updated');
      expect(result.nip_nuptk).toEqual('196503151990031999');
      expect(result.start_date.toISOString().split('T')[0]).toEqual('2021-06-01');
      expect(result.education).toEqual('S3 Pendidikan Matematika');
      expect(result.updated_at > created.updated_at).toBe(true);
    });

    it('should update teacher with partial fields', async () => {
      const created = await createTeacher(testTeacherInput);

      const updateInput: UpdateTeacherInput = {
        id: created.id,
        name: 'Only Name Updated'
      };

      const result = await updateTeacher(updateInput);

      expect(result.name).toEqual('Only Name Updated');
      expect(result.nip_nuptk).toEqual(created.nip_nuptk);
      expect(result.education).toEqual(created.education);
      expect(result.start_date).toEqual(created.start_date);
    });

    it('should update teacher with Date object for start_date', async () => {
      const created = await createTeacher(testTeacherInput);

      const updateInput: UpdateTeacherInput = {
        id: created.id,
        start_date: new Date('2022-08-15')
      };

      const result = await updateTeacher(updateInput);

      expect(result.start_date.toISOString().split('T')[0]).toEqual('2022-08-15');
    });

    it('should save updated teacher to database', async () => {
      const created = await createTeacher(testTeacherInput);

      const updateInput: UpdateTeacherInput = {
        id: created.id,
        name: 'Database Updated Name',
        education: 'Updated Education'
      };

      await updateTeacher(updateInput);

      const teachers = await db.select()
        .from(teachersTable)
        .where(eq(teachersTable.id, created.id))
        .execute();

      expect(teachers).toHaveLength(1);
      expect(teachers[0].name).toEqual('Database Updated Name');
      expect(teachers[0].education).toEqual('Updated Education');
      expect(teachers[0].nip_nuptk).toEqual(created.nip_nuptk);
    });

    it('should throw error for non-existent teacher', async () => {
      const updateInput: UpdateTeacherInput = {
        id: 99999,
        name: 'Non-existent Teacher'
      };

      expect(updateTeacher(updateInput)).rejects.toThrow(/not found/i);
    });

    it('should throw error for duplicate nip_nuptk', async () => {
      const teacher1 = await createTeacher(testTeacherInput);
      const teacher2 = await createTeacher(anotherTeacherInput);

      const updateInput: UpdateTeacherInput = {
        id: teacher2.id,
        nip_nuptk: teacher1.nip_nuptk // Try to use existing NIP/NUPTK
      };

      expect(updateTeacher(updateInput)).rejects.toThrow();
    });
  });

  describe('deleteTeacher', () => {
    it('should delete existing teacher', async () => {
      const created = await createTeacher(testTeacherInput);

      const result = await deleteTeacher(created.id);

      expect(result.success).toBe(true);
      expect(result.message).toEqual(`Teacher with id ${created.id} deleted successfully`);
    });

    it('should remove teacher from database', async () => {
      const created = await createTeacher(testTeacherInput);

      await deleteTeacher(created.id);

      const teachers = await db.select()
        .from(teachersTable)
        .where(eq(teachersTable.id, created.id))
        .execute();

      expect(teachers).toHaveLength(0);
    });

    it('should throw error for non-existent teacher', async () => {
      expect(deleteTeacher(99999)).rejects.toThrow(/not found/i);
    });
  });

  describe('Integration tests', () => {
    it('should handle complete CRUD workflow', async () => {
      // Create
      const created = await createTeacher(testTeacherInput);
      expect(created.name).toEqual(testTeacherInput.name);

      // Read all
      let allTeachers = await getTeachers();
      expect(allTeachers).toHaveLength(1);

      // Update
      const updated = await updateTeacher({
        id: created.id,
        name: 'CRUD Workflow Teacher'
      });
      expect(updated.name).toEqual('CRUD Workflow Teacher');

      // Verify update in list
      allTeachers = await getTeachers();
      expect(allTeachers[0].name).toEqual('CRUD Workflow Teacher');

      // Delete
      const deleteResult = await deleteTeacher(created.id);
      expect(deleteResult.success).toBe(true);

      // Verify deletion
      allTeachers = await getTeachers();
      expect(allTeachers).toHaveLength(0);
    });

    it('should handle multiple teachers correctly', async () => {
      // Create multiple teachers
      const teacher1 = await createTeacher(testTeacherInput);
      const teacher2 = await createTeacher(anotherTeacherInput);

      // Get all
      const allTeachers = await getTeachers();
      expect(allTeachers).toHaveLength(2);

      // Update one
      await updateTeacher({
        id: teacher1.id,
        name: 'First Teacher Updated'
      });

      // Delete another
      await deleteTeacher(teacher2.id);

      // Verify final state
      const finalTeachers = await getTeachers();
      expect(finalTeachers).toHaveLength(1);
      expect(finalTeachers[0].name).toEqual('First Teacher Updated');
    });
  });
});